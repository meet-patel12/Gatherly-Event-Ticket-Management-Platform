import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { events, bookings, favorites } from "@/db/schema";
import {
  AIService,
  type ConciergeAction,
  type ConciergeHistoryItem,
  type ParsedConciergeQuery,
} from "@/lib/ai-service";
import { getCurrentUser } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from "drizzle-orm";

type EventRow = {
  id: number;
  title: string;
  category: string;
  location: string;
  ticketPriceCents: number;
  startsAt: Date;
  ticketsRemaining: number;
  capacity: number;
  imageUrl: string | null;
  isFeatured: boolean;
  description: string;
};

type EnrichedEvent = Omit<EventRow, "description" | "isFeatured"> & {
  matchReason?: string;
};

function sanitizeHistory(raw: unknown): ConciergeHistoryItem[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: ConciergeHistoryItem[] = [];
  for (const item of raw.slice(-8)) {
    if (
      item &&
      typeof item === "object" &&
      ("role" in item || "sender" in item) &&
      "text" in item &&
      typeof item.text === "string"
    ) {
      const roleVal =
        (item as { role?: unknown; sender?: unknown }).role ??
        ((item as { sender?: unknown }).sender === "bot" ? "assistant" : "user");
      const role: "user" | "assistant" = roleVal === "assistant" ? "assistant" : "user";
      const text = item.text.trim().slice(0, 400);
      if (text) cleaned.push({ role, text });
    }
  }
  return cleaned;
}

function getTimeframeBounds(timeframe: ParsedConciergeQuery["timeframe"]): {
  start: Date;
  end: Date;
} | null {
  if (!timeframe) return null;
  const now = new Date();
  const start = new Date(now);

  if (timeframe === "today") {
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { start, end };
  }

  if (timeframe === "tomorrow") {
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() + 1);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { start, end };
  }

  if (timeframe === "weekend") {
    start.setHours(0, 0, 0, 0);
    const day = start.getDay();
    const daysUntilSat = day === 0 ? 0 : (6 - day + 7) % 7;
    const sat = new Date(start);
    if (day !== 0) {
      sat.setDate(sat.getDate() + daysUntilSat);
    }
    const mon = new Date(sat);
    mon.setDate(mon.getDate() + (day === 0 ? 1 : 2));
    return { start: day === 0 ? start : sat, end: mon };
  }

  // "week"
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return { start, end };
}

function buildSearchConditions(
  parsed: ParsedConciergeQuery,
  options: { includeBudget?: boolean; includeCity?: boolean; includeTimeframe?: boolean; includeTokens?: boolean }
): SQL | undefined {
  const conds: SQL[] = [eq(events.status, "published")];

  if (parsed.category) {
    conds.push(ilike(events.category, parsed.category));
  }

  if (options.includeCity && parsed.city) {
    conds.push(ilike(events.location, `%${parsed.city}%`));
  }

  if (options.includeBudget) {
    if (parsed.maxPriceCents !== undefined) {
      conds.push(lte(events.ticketPriceCents, parsed.maxPriceCents));
    }
    if (parsed.minPriceCents !== undefined) {
      conds.push(gte(events.ticketPriceCents, parsed.minPriceCents));
    }
  }

  if (options.includeTimeframe && parsed.timeframe) {
    const bounds = getTimeframeBounds(parsed.timeframe);
    if (bounds) {
      conds.push(gte(events.startsAt, bounds.start), lte(events.startsAt, bounds.end));
    }
  }

  if (options.includeTokens && parsed.tokens.length > 0) {
    const tokenConds = parsed.tokens
      .map((tok) =>
        or(
          ilike(events.title, `%${tok}%`),
          ilike(events.description, `%${tok}%`),
          ilike(events.location, `%${tok}%`),
          ilike(events.category, `%${tok}%`)
        )
      )
      .filter((c): c is SQL => Boolean(c));

    if (tokenConds.length > 0) {
      const combinedTokens = or(...tokenConds);
      if (combinedTokens) conds.push(combinedTokens);
    }
  }

  return and(...conds);
}

function scoreAndFormatEvents(rows: EventRow[], parsed: ParsedConciergeQuery): EnrichedEvent[] {
  const scored = rows.map((row) => {
    let score = 0;
    const titleLower = row.title.toLowerCase();
    const locLower = row.location.toLowerCase();
    const descLower = row.description.toLowerCase();

    if (row.ticketsRemaining > 0) score += 25;
    if (row.isFeatured) score += 10;

    if (parsed.category && row.category.toLowerCase() === parsed.category.toLowerCase()) {
      score += 20;
    }
    if (parsed.city && locLower.includes(parsed.city.toLowerCase())) {
      score += 18;
    }

    for (const token of parsed.tokens) {
      if (titleLower.includes(token)) score += 30;
      else if (locLower.includes(token)) score += 15;
      else if (descLower.includes(token)) score += 8;
    }

    // Build concise, informative badge
    let matchReason = row.category;
    if (row.ticketPriceCents === 0) {
      matchReason = "Free Entry";
    } else if (row.ticketsRemaining > 0 && row.ticketsRemaining <= 15) {
      matchReason = `Only ${row.ticketsRemaining} left`;
    } else if (row.ticketsRemaining === 0) {
      matchReason = "Waitlist Available";
    } else if (parsed.city && locLower.includes(parsed.city.toLowerCase())) {
      matchReason = `In ${parsed.city}`;
    } else if (row.isFeatured) {
      matchReason = "Featured Pick";
    }

    return { row, score, matchReason };
  });

  scored.sort((a, b) => {
    if (parsed.sortBy === "price_asc") {
      if (a.row.ticketPriceCents !== b.row.ticketPriceCents) {
        return a.row.ticketPriceCents - b.row.ticketPriceCents;
      }
    } else if (parsed.sortBy === "price_desc") {
      if (a.row.ticketPriceCents !== b.row.ticketPriceCents) {
        return b.row.ticketPriceCents - a.row.ticketPriceCents;
      }
    }
    if (b.score !== a.score) return b.score - a.score;
    return new Date(a.row.startsAt).getTime() - new Date(b.row.startsAt).getTime();
  });

  return scored.slice(0, 5).map(({ row, matchReason }) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    location: row.location,
    ticketPriceCents: row.ticketPriceCents,
    startsAt: row.startsAt,
    ticketsRemaining: row.ticketsRemaining,
    capacity: row.capacity,
    imageUrl: row.imageUrl,
    matchReason,
  }));
}

function buildSearchFollowUps(parsed: ParsedConciergeQuery): string[] {
  const suggestions: string[] = [];
  if (parsed.maxPriceCents === undefined) {
    suggestions.push(parsed.category ? `${parsed.category} under ₹1,000` : "💸 Events under ₹500");
  } else {
    suggestions.push("🆓 Show free events");
  }
  if (!parsed.city) {
    suggestions.push(parsed.category ? `${parsed.category} in Surat` : "📍 Events in Surat");
  }
  if (!parsed.timeframe) {
    suggestions.push("📅 Events this weekend");
  }
  if (parsed.category !== "Movies") {
    suggestions.push("🎬 Latest movies");
  } else {
    suggestions.push("🎸 Live concerts");
  }
  return suggestions.slice(0, 4);
}

function buildSearchActions(parsed: ParsedConciergeQuery): ConciergeAction[] {
  const params = new URLSearchParams();
  if (parsed.category) params.set("category", parsed.category);
  if (parsed.city) params.set("city", parsed.city);
  if (parsed.tokens.length > 0 && !parsed.category) {
    params.set("search", parsed.tokens.join(" "));
  }
  const qs = params.toString();
  const label = parsed.category ? `Browse All ${parsed.category}` : "Explore All Events";
  return [
    { label, href: qs ? `/events?${qs}` : "/events" },
    { label: "My Bookings", href: "/bookings" },
  ];
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const rawMessage = body?.message;

    if (!rawMessage || typeof rawMessage !== "string" || !rawMessage.trim()) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const message = rawMessage.trim().slice(0, 1000);
    const history = sanitizeHistory(body?.history);
    const parsed = AIService.parseConciergeQuery(message, history);

    // 1. Policy, Help & Greeting Intents (DB-independent, instant)
    if (
      parsed.intent === "greeting" ||
      parsed.intent.startsWith("policy_")
    ) {
      const policy = AIService.buildPolicyReply(parsed.intent);
      return NextResponse.json({
        reply: policy.reply,
        intent: parsed.intent,
        events: [],
        actions: policy.actions,
        suggestions: policy.suggestions,
        aiPowered: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
      });
    }

    // 2. Account Bookings Intent
    if (parsed.intent === "my_bookings") {
      try {
        const user = await getCurrentUser();
        if (!user) {
          return NextResponse.json({
            reply:
              "Please sign in to view your confirmed tickets, QR passes, and booking status. Once signed in, ask me anytime for your upcoming bookings!",
            intent: "my_bookings",
            events: [],
            actions: [
              { label: "Sign In", href: "/login?redirect=/bookings" },
              { label: "Browse Events", href: "/events" },
            ],
            suggestions: [
              "🎸 Find live music shows",
              "🎬 Movies in Surat",
              "🔄 How do refunds work?",
            ],
          });
        }

        const userBookings = await db
          .select({
            reference: bookings.reference,
            status: bookings.status,
            totalCents: bookings.totalCents,
            quantity: bookings.quantity,
            seats: bookings.seats,
            eventId: events.id,
            title: events.title,
            category: events.category,
            location: events.location,
            ticketPriceCents: events.ticketPriceCents,
            startsAt: events.startsAt,
            ticketsRemaining: events.ticketsRemaining,
            capacity: events.capacity,
            imageUrl: events.imageUrl,
          })
          .from(bookings)
          .innerJoin(events, eq(bookings.eventId, events.id))
          .where(eq(bookings.userId, user.id))
          .orderBy(desc(bookings.createdAt))
          .limit(4);

        if (userBookings.length === 0) {
          return NextResponse.json({
            reply: `Hi ${user.name}! You don't have any ticket bookings yet. Would you like me to recommend trending shows or movies near you?`,
            intent: "my_bookings",
            events: [],
            actions: [{ label: "Discover Events", href: "/events" }],
            suggestions: [
              "✨ Recommend events for me",
              "🎬 Movies in Surat",
              "🎸 Live music shows",
            ],
          });
        }

        const summaryLines = userBookings.map(
          (b) => `• ${b.title} (${b.reference}) — ${b.status.toUpperCase()}, ${b.quantity} ticket${b.quantity > 1 ? "s" : ""} (${formatPrice(b.totalCents)})`
        );

        const actions: ConciergeAction[] = [
          { label: "Open My Bookings", href: "/bookings" },
          {
            label: `Open Latest Pass (${userBookings[0].reference})`,
            href: `/tickets/${encodeURIComponent(userBookings[0].reference)}`,
          },
        ];

        return NextResponse.json({
          reply: `Here are your recent Gatherly bookings, ${user.name}:\n${summaryLines.join("\n")}`,
          intent: "my_bookings",
          events: userBookings.map((b) => ({
            id: b.eventId,
            title: b.title,
            category: b.category,
            location: b.location,
            ticketPriceCents: b.ticketPriceCents,
            startsAt: b.startsAt,
            ticketsRemaining: b.ticketsRemaining,
            capacity: b.capacity,
            imageUrl: b.imageUrl,
            matchReason: `Ref: ${b.reference} • ${b.status}`,
          })),
          actions,
          suggestions: [
            "🔄 How do refunds work?",
            "✨ Recommend similar events",
            "💳 View payment options",
          ],
        });
      } catch {
        return NextResponse.json({
          reply:
            "I couldn't fetch your booking records just now, but you can view and download all your passes directly from My Bookings.",
          intent: "my_bookings",
          events: [],
          actions: [{ label: "Open My Bookings", href: "/bookings" }],
          suggestions: ["🎬 Browse Movies", "🎸 Live Music", "🔄 Refund policy"],
          degraded: true,
        });
      }
    }

    // 3. Personalized Recommendations Intent
    if (parsed.intent === "recommendations") {
      try {
        const user = await getCurrentUser().catch(() => null);
        let preferredCategories: string[] = [];

        if (user?.id) {
          const [bookedCats, favCats] = await Promise.all([
            db
              .select({ category: events.category })
              .from(bookings)
              .innerJoin(events, eq(bookings.eventId, events.id))
              .where(eq(bookings.userId, user.id))
              .limit(10),
            db
              .select({ category: events.category })
              .from(favorites)
              .innerJoin(events, eq(favorites.eventId, events.id))
              .where(eq(favorites.userId, user.id))
              .limit(10),
          ]);
          preferredCategories = Array.from(
            new Set([...bookedCats, ...favCats].map((c) => c.category))
          );
        }

        const baseSelect = {
          id: events.id,
          title: events.title,
          category: events.category,
          location: events.location,
          ticketPriceCents: events.ticketPriceCents,
          startsAt: events.startsAt,
          ticketsRemaining: events.ticketsRemaining,
          capacity: events.capacity,
          imageUrl: events.imageUrl,
          isFeatured: events.isFeatured,
          description: events.description,
        };

        let picks: EventRow[] = [];
        if (preferredCategories.length > 0) {
          picks = await db
            .select(baseSelect)
            .from(events)
            .where(
              and(
                eq(events.status, "published"),
                sql`${events.ticketsRemaining} > 0`,
                inArray(events.category, preferredCategories)
              )
            )
            .orderBy(desc(events.isFeatured), asc(events.startsAt))
            .limit(5);
        }

        if (picks.length < 4) {
          const trending = await db
            .select(baseSelect)
            .from(events)
            .where(and(eq(events.status, "published"), sql`${events.ticketsRemaining} > 0`))
            .orderBy(desc(events.isFeatured), asc(events.startsAt))
            .limit(6);

          const seen = new Set(picks.map((p) => p.id));
          for (const item of trending) {
            if (!seen.has(item.id)) picks.push(item);
          }
        }

        const formatted: EnrichedEvent[] = picks.slice(0, 5).map((e) => ({
          id: e.id,
          title: e.title,
          category: e.category,
          location: e.location,
          ticketPriceCents: e.ticketPriceCents,
          startsAt: e.startsAt,
          ticketsRemaining: e.ticketsRemaining,
          capacity: e.capacity,
          imageUrl: e.imageUrl,
          matchReason: preferredCategories.includes(e.category)
            ? `Matches your ${e.category} taste`
            : e.isFeatured
              ? "Featured Pick"
              : "Trending Now",
        }));

        const baseReply =
          preferredCategories.length > 0
            ? `Based on your ${preferredCategories.join(", ")} activity, here are the best upcoming picks for you:`
            : "Here are the top trending events available on Gatherly right now:";

        const llmReply = await AIService.optionalEnhanceReplyWithLLM({
          userMessage: message,
          history,
          events: formatted,
          fallbackReply: baseReply,
        });

        return NextResponse.json({
          reply: llmReply || baseReply,
          intent: "recommendations",
          events: formatted,
          actions: [{ label: "Explore All Events", href: "/events" }],
          suggestions: [
            "💸 Events under ₹500",
            "📅 Events this weekend",
            "📍 Events in Surat",
            "🎟️ Show my bookings",
          ],
          aiPowered: Boolean(llmReply),
        });
      } catch {
        return NextResponse.json({
          reply:
            "Event recommendations are temporarily unavailable while connecting to the live catalog. You can browse all categories directly on the Events page.",
          intent: "recommendations",
          events: [],
          actions: [{ label: "Browse Events", href: "/events" }],
          suggestions: ["🔄 Refund policy", "💺 Seat booking guide", "💳 Payment methods"],
          degraded: true,
        });
      }
    }

    // 4. Smart Multi-Filter Event Search & Relaxation
    const baseSelect = {
      id: events.id,
      title: events.title,
      category: events.category,
      location: events.location,
      ticketPriceCents: events.ticketPriceCents,
      startsAt: events.startsAt,
      ticketsRemaining: events.ticketsRemaining,
      capacity: events.capacity,
      imageUrl: events.imageUrl,
      isFeatured: events.isFeatured,
      description: events.description,
    };

    try {
      const orderBy =
        parsed.sortBy === "price_asc"
          ? asc(events.ticketPriceCents)
          : parsed.sortBy === "price_desc"
            ? desc(events.ticketPriceCents)
            : asc(events.startsAt);

      const strictCond = buildSearchConditions(parsed, {
        includeBudget: true,
        includeCity: true,
        includeTimeframe: true,
        includeTokens: true,
      });

      let candidates = await db
        .select(baseSelect)
        .from(events)
        .where(strictCond)
        .orderBy(desc(events.isFeatured), orderBy)
        .limit(24);

      let relaxedNote = "";

      // Relaxation 1: keep category/city/tokens, relax timeframe/budget if strict query had 0 hits
      if (candidates.length === 0 && (parsed.maxPriceCents !== undefined || parsed.timeframe)) {
        const relaxedCond = buildSearchConditions(parsed, {
          includeBudget: false,
          includeCity: true,
          includeTimeframe: false,
          includeTokens: true,
        });
        candidates = await db
          .select(baseSelect)
          .from(events)
          .where(relaxedCond)
          .orderBy(desc(events.isFeatured), orderBy)
          .limit(24);

        if (candidates.length > 0) {
          relaxedNote = "I didn't find an exact match for that exact budget/date window, so here are the closest matching events:";
        }
      }

      // Relaxation 2: drop city filter while keeping category/tokens
      if (candidates.length === 0 && parsed.city) {
        const noCityCond = buildSearchConditions(parsed, {
          includeBudget: true,
          includeCity: false,
          includeTimeframe: false,
          includeTokens: true,
        });
        candidates = await db
          .select(baseSelect)
          .from(events)
          .where(noCityCond)
          .orderBy(desc(events.isFeatured), orderBy)
          .limit(24);

        if (candidates.length > 0) {
          relaxedNote = `No exact matches in ${parsed.city} right now, so here are top matches across other cities:`;
        }
      }

      // Relaxation 3: drop strict tokens if category matched
      if (candidates.length === 0 && parsed.category && parsed.tokens.length > 0) {
        const catOnlyCond = buildSearchConditions(parsed, {
          includeBudget: false,
          includeCity: false,
          includeTimeframe: false,
          includeTokens: false,
        });
        candidates = await db
          .select(baseSelect)
          .from(events)
          .where(catOnlyCond)
          .orderBy(desc(events.isFeatured), orderBy)
          .limit(24);

        if (candidates.length > 0) {
          relaxedNote = `Here are popular ${parsed.category} events currently available on Gatherly:`;
        }
      }

      // Relaxation 4: trending fallback across all published events
      if (candidates.length === 0) {
        candidates = await db
          .select(baseSelect)
          .from(events)
          .where(and(eq(events.status, "published"), sql`${events.ticketsRemaining} > 0`))
          .orderBy(desc(events.isFeatured), asc(events.startsAt))
          .limit(10);

        relaxedNote = `I couldn't find an exact match for "${message}", so here are top trending events on Gatherly right now:`;
      }

      const formatted = scoreAndFormatEvents(candidates, parsed);

      const filterParts: string[] = [];
      if (parsed.category) filterParts.push(parsed.category);
      if (parsed.city) filterParts.push(`in ${parsed.city}`);
      if (parsed.maxPriceCents === 0) filterParts.push("Free");
      else if (parsed.maxPriceCents !== undefined) {
        filterParts.push(`under ${formatPrice(parsed.maxPriceCents)}`);
      }
      if (parsed.timeframe) filterParts.push(`(${parsed.timeframe})`);

      const filterSummary = filterParts.length > 0 ? ` (${filterParts.join(" ")})` : "";
      const baseReply =
        relaxedNote ||
        (formatted.length > 0
          ? `Found ${formatted.length} great option${formatted.length > 1 ? "s" : ""}${filterSummary}. Tap any event below to view seat maps and book:`
          : "No published events are currently available. Please check back soon!");

      const llmReply =
        formatted.length > 0
          ? await AIService.optionalEnhanceReplyWithLLM({
              userMessage: message,
              history,
              events: formatted,
              fallbackReply: baseReply,
            })
          : null;

      return NextResponse.json({
        reply: llmReply || baseReply,
        intent: parsed.intent,
        events: formatted,
        actions: buildSearchActions(parsed),
        suggestions: buildSearchFollowUps(parsed),
        detectedFilters: {
          category: parsed.category,
          city: parsed.city,
          maxPriceCents: parsed.maxPriceCents,
          timeframe: parsed.timeframe,
          inheritedFromHistory: parsed.inheritedFromHistory,
        },
        aiPowered: Boolean(llmReply),
      });
    } catch (dbErr) {
      console.error("AI Chatbot DB error:", dbErr instanceof Error ? dbErr.message : dbErr);
      return NextResponse.json({
        reply:
          "The live event catalog is momentarily unreachable, so I couldn't run that event search right now. You can browse the Events directory directly or ask me about seat holds, payments, tickets, or refunds.",
        intent: parsed.intent,
        events: [],
        actions: [
          { label: "Browse Events", href: "/events" },
          { label: "My Bookings", href: "/bookings" },
        ],
        suggestions: [
          "💺 How do seat holds work?",
          "💳 Supported payment options",
          "🔄 How do refunds work?",
        ],
        degraded: true,
      });
    }
  } catch (error) {
    console.error("AI Chatbot error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Failed to process chat message" }, { status: 500 });
  }
}
