/**
 * AI Service for Gatherly Platform
 * Supports AI Event Descriptions, Banner Suggestions, SEO Generation,
 * Fraud Risk Scoring, and Event Concierge Chatbot.
 */

export interface EventAIPrompt {
  title: string;
  category: string;
  location?: string;
  vibe?: string;
  targetAudience?: string;
}

export interface GeneratedEventContent {
  description: string;
  shortSummary: string;
  highlights: string[];
  suggestedTags: string[];
  suggestedSchedule: string[];
}

export interface SEOMetaContent {
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  ogTitle: string;
  ogDescription: string;
}

export interface BannerSuggestion {
  style: string;
  description: string;
  colorPalette: string[];
  recommendedKeywords: string;
}

export class AIService {
  /**
   * Generates production-ready event description & agenda
   */
  static generateEventDescription(params: EventAIPrompt): GeneratedEventContent {
    const { title, category, location = "City Center", vibe = "Energetic & Immersive" } = params;

    const highlightsByCategory: Record<string, string[]> = {
      Music: [
        "Acoustic and live amplified performances with studio-grade sound engineering",
        "Curated beverage and artisanal food pop-ups",
        "Exclusive merchandise booth and artist meet-and-greet passes",
      ],
      Tech: [
        "Keynote talks and deep-dive technical panels with industry leaders",
        "Hands-on interactive developer playground and hardware showcase",
        "High-velocity networking breaks with founders, angels, and recruiters",
      ],
      Comedy: [
        "Non-stop laughter with top-billed comedians and surprise opening acts",
        "Intimate cabaret seating with craft mocktails and dining options",
        "Uncensored, original sets and interactive crowd-work moments",
      ],
      Theatre: [
        "Critically acclaimed theatrical staging and evocative live set design",
        "Award-winning cast ensemble with musical overtures",
        "Post-show Q&A panel with director and lead performers",
      ],
      Sports: [
        "High-stakes competition with stadium-grade replay screens",
        "Fan zones with branded challenges, giveaways, and photo booths",
        "Post-match ceremonies and athlete appearances",
      ],
    };

    const highlights = highlightsByCategory[category] || [
      "Signature curated entertainment experience with premium seating",
      "Gourmet culinary stalls and beverage lounges",
      "Seamless contactless entry with instant digital ticketing",
    ];

    const description = `Get ready for an extraordinary experience at ${title}! Set in the vibrant heart of ${location}, this ${category.toLowerCase()} event brings together passionate audiences for a truly memorable celebration.

Whether you are a longtime enthusiast or discovering this for the first time, expect a ${vibe.toLowerCase()} atmosphere designed to captivate from opening curtain to final applause.

What to Expect:
${highlights.map((h) => `• ${h}`).join("\n")}

Doors open 45 minutes prior to start time. Valid digital or printed tickets required for gate admission. Reserve your seats early to secure preferred tiers!`;

    const shortSummary = `Join us at ${title} for a world-class ${category} event in ${location}. Experience ${highlights[0].toLowerCase()} and unforgettable moments.`;

    const suggestedTags = [
      category.toLowerCase(),
      "live-events",
      location.toLowerCase().replace(/[^a-z0-9]/g, "-"),
      "gatherly-experience",
      "tickets-live",
    ];

    const suggestedSchedule = [
      "18:00 - Priority & VIP Box Doors Open",
      "18:30 - General Admission Gate Access & Welcome Lounges",
      "19:00 - Main Show Begins: Act I",
      "20:15 - Intermission & Concessions",
      "20:35 - Act II & Grand Finale",
    ];

    return {
      description,
      shortSummary,
      highlights,
      suggestedTags,
      suggestedSchedule,
    };
  }

  /**
   * Generates AI SEO metadata optimized for search engine crawlability
   */
  static generateSEOMetadata(title: string, category: string, location: string): SEOMetaContent {
    const metaTitle = `${title} | Book Tickets Online | Gatherly ${category}`;
    const metaDescription = `Book tickets online for ${title} at ${location}. Explore seat maps, live ticket availability, reviews, and secure checkout on Gatherly.`;
    const keywords = [
      title.toLowerCase(),
      `${category.toLowerCase()} events`,
      `${location.toLowerCase()} events`,
      "book event tickets",
      "gatherly events",
      "buy tickets online",
    ];

    return {
      metaTitle,
      metaDescription,
      keywords,
      ogTitle: `${title} - Live ${category} in ${location}`,
      ogDescription: metaDescription,
    };
  }

  /**
   * Generates 4 curated banner prompt suggestions
   */
  static generateBannerSuggestions(category: string, title: string): BannerSuggestion[] {
    return [
      {
        style: "Cinematic Modern Neon",
        description: `Wide panoramic stage view of ${title}, dramatic atmospheric backlighting, moody cobalt blue and neon crimson stage haze, subtle crowd silhouettes.`,
        colorPalette: ["#0F172A", "#6366F1", "#F43F5E", "#F8FAFC"],
        recommendedKeywords: "stage lights, cinematic concert, crowd silhouette, volumetric lighting",
      },
      {
        style: "Clean Minimalist Editorial",
        description: `Minimalist high-contrast graphic poster for ${category} event, bold typography focal point, elegant geometric shapes, premium texture.`,
        colorPalette: ["#18181B", "#F43F5E", "#FAFAFA", "#E4E4E7"],
        recommendedKeywords: "minimalist event poster, typography design, modern editorial",
      },
      {
        style: "Vibrant Festival Warmth",
        description: `Golden hour sunset bokeh lighting over an open-air venue, festival pennants, joyful crowd laughing with confetti sparkles in the air.`,
        colorPalette: ["#FEF3C7", "#F59E0B", "#D97706", "#78350F"],
        recommendedKeywords: "festival golden hour, outdoor event, joyful attendees, confetti blur",
      },
      {
        style: "Sophisticated Executive Dark",
        description: `Sleek obsidian glass textures, sharp metallic copper accents, soft ambient spot illumination over an auditorium stage.`,
        colorPalette: ["#09090B", "#27272A", "#D97706", "#FFFFFF"],
        recommendedKeywords: "keynote auditorium, luxury summit, architectural lighting",
      },
    ];
  }

  /**
   * AI Fraud Scoring Heuristic
   */
  static scoreFraudRisk(bookingAttempt: {
    ipAddress?: string;
    email: string;
    quantity: number;
    totalCents: number;
    failedAttemptsCount?: number;
    cardCountry?: string;
    ipCountry?: string;
  }): { score: number; riskLevel: "low" | "medium" | "high"; reasons: string[] } {
    let score = 5;
    const reasons: string[] = [];

    // Disposable email check
    const disposableDomains = ["mailinator.com", "tempmail.com", "10minutemail.com", "guerrillamail.com", "trashmail.com"];
    const emailDomain = bookingAttempt.email.split("@")[1]?.toLowerCase();
    if (disposableDomains.includes(emailDomain)) {
      score += 45;
      reasons.push("Booking uses a known disposable temporary email domain");
    }

    // High velocity bulk ticket purchase
    if (bookingAttempt.quantity > 8) {
      score += 20;
      reasons.push(`High ticket quantity (${bookingAttempt.quantity} tickets) in single order`);
    }

    // Prior failed payments
    if (bookingAttempt.failedAttemptsCount && bookingAttempt.failedAttemptsCount >= 3) {
      score += 35;
      reasons.push(`${bookingAttempt.failedAttemptsCount} failed payment attempts recorded from this session`);
    }

    // High basket value
    if (bookingAttempt.totalCents > 5000000) { // > $500
      score += 15;
      reasons.push("Transaction value exceeds typical individual basket threshold");
    }

    const finalScore = Math.min(100, Math.max(0, score));
    const riskLevel: "low" | "medium" | "high" =
      finalScore >= 70 ? "high" : finalScore >= 40 ? "medium" : "low";

    if (reasons.length === 0) {
      reasons.push("Standard customer profile, normal transaction velocity");
    }

    return {
      score: finalScore,
      riskLevel,
      reasons,
    };
  }

  /**
   * Parses natural-language user messages (including follow-ups & Hinglish phrases)
   * into structured intents, categories, city, budget, timeframe, and search tokens.
   */
  static parseConciergeQuery(
    rawMessage: string,
    history: ConciergeHistoryItem[] = []
  ): ParsedConciergeQuery {
    const cleaned = normalizeText(rawMessage);
    const words = cleaned.split(/\s+/).filter(Boolean);

    // 1. Direct Account & Greeting Intents
    if (
      words.length <= 4 &&
      /^(hi|hello|hey|hii|hola|namaste|good morning|good evening|help|start|menu)$/i.test(
        cleaned
      )
    ) {
      return { intent: "greeting", cleanedQuery: cleaned, tokens: [] };
    }

    if (
      /\b(my booking|my bookings|my ticket|my tickets|my pass|my passes|meri booking|booked events|past bookings|upcoming bookings)\b/i.test(
        cleaned
      )
    ) {
      return { intent: "my_bookings", cleanedQuery: cleaned, tokens: [] };
    }

    // 2. Policy & Support Intents (checked carefully so "find concert tickets" isn't hijacked)
    if (/\b(refund|refunds|cancel|cancellation|money back|return ticket)\b/i.test(cleaned)) {
      return { intent: "policy_refund", cleanedQuery: cleaned, tokens: [] };
    }

    if (
      /\b(mfa|2fa|two factor|authenticator|totp|password|account security|secure)\b/i.test(
        cleaned
      )
    ) {
      return { intent: "policy_security", cleanedQuery: cleaned, tokens: [] };
    }

    if (
      /\b(organizer|organiser|host event|create event|publish event|sell tickets|my dashboard|revenue analytics|attendee roster)\b/i.test(
        cleaned
      )
    ) {
      return { intent: "policy_organizer", cleanedQuery: cleaned, tokens: [] };
    }

    if (
      /\b(where.*tickets?|download.*tickets?|download.*pass(?:es)?|qr code|barcode|invoices?|receipts?|tax invoices?|transfer tickets?|waitlists?|pdf tickets?|e-tickets?)\b/i.test(
        cleaned
      )
    ) {
      return { intent: "policy_tickets", cleanedQuery: cleaned, tokens: [] };
    }

    if (
      /\b(how.*seats?|book.*seats?|specific seats?|seats?\s+map|seats?\s+hold|hold time|vip seats?|wheelchair|accessible seats?|seats?\s+tiers?|chairs?)\b/i.test(
        cleaned
      )
    ) {
      return { intent: "policy_seats", cleanedQuery: cleaned, tokens: [] };
    }

    if (
      /\b(payment methods?|how to pay|payment options?|upi|gpay|phonepe|razorpay|stripe|cashfree|paypal|payu|ccavenue|wallet|gst|convenience fees?|platform fees?|coupons?|promo codes?|gift cards?)\b/i.test(
        cleaned
      )
    ) {
      return { intent: "policy_payments", cleanedQuery: cleaned, tokens: [] };
    }

    if (
      /\b(recommend|suggest|for me|trending|popular|top picks|best events|kya dekhu|suggest karo)\b/i.test(
        cleaned
      ) &&
      !detectCategoryFromText(cleaned) &&
      !detectCityFromText(cleaned)
    ) {
      return { intent: "recommendations", cleanedQuery: cleaned, tokens: [] };
    }

    // 3. Structured Event Search & Discovery Extraction
    let category = detectCategoryFromText(cleaned);
    let city = detectCityFromText(cleaned);
    const { minPriceCents, maxPriceCents, sortBy: priceSort } = extractBudgetFromText(cleaned);
    const timeframe = extractTimeframeFromText(cleaned);
    const tokens = extractSearchTokens(cleaned, category, city);

    // 4. Multi-Turn Follow-up Refinement (inherit prior category/city if purely refining filters)
    let inheritedFromHistory = false;
    const isRefinementOnly =
      !category &&
      tokens.length === 0 &&
      (maxPriceCents !== undefined ||
        minPriceCents !== undefined ||
        priceSort !== undefined ||
        timeframe !== undefined ||
        city !== undefined ||
        /\b(more|other|another|else|similar|aur)\b/i.test(cleaned));

    if (isRefinementOnly && history.length > 0) {
      for (let i = history.length - 1; i >= 0; i--) {
        const turn = history[i];
        if (turn.role !== "user") continue;
        const prevClean = normalizeText(turn.text);
        const prevCat = detectCategoryFromText(prevClean);
        const prevCity = detectCityFromText(prevClean);
        if (!category && prevCat) {
          category = prevCat;
          inheritedFromHistory = true;
        }
        if (!city && prevCity) {
          city = prevCity;
          inheritedFromHistory = true;
        }
        if (category || city) break;
      }
    }

    return {
      intent: "event_search",
      cleanedQuery: cleaned,
      tokens,
      category,
      city,
      minPriceCents,
      maxPriceCents,
      timeframe,
      sortBy: priceSort || "soonest",
      inheritedFromHistory,
    };
  }

  /**
   * Builds rich, accurate, Gatherly-specific responses for policy, help & greeting intents.
   */
  static buildPolicyReply(intent: ConciergeIntent): {
    reply: string;
    actions: ConciergeAction[];
    suggestions: string[];
  } {
    switch (intent) {
      case "greeting":
        return {
          reply:
            "Hi! I'm Gatherly AI Concierge. I can find events by category, city, date, or budget (e.g., \"Music in Surat under ₹1,000\"), check your bookings, recommend picks, or help with seats, payments, and refunds.",
          actions: [
            { label: "Browse All Events", href: "/events" },
            { label: "My Bookings", href: "/bookings" },
          ],
          suggestions: [
            "🎸 Music concerts under ₹2,000",
            "🎬 Movies in Surat",
            "📅 Events this weekend",
            "🎟️ Show my bookings",
          ],
        };

      case "policy_refund":
        return {
          reply:
            "You can cancel eligible bookings and request an automated refund directly from your ticket pass page (/tickets/[reference]) or My Bookings up to 24 hours before the event starts. Seats are released immediately back to inventory and refunds return to your original payment method (or Gatherly Wallet) within 3–5 business days.",
          actions: [{ label: "Open My Bookings", href: "/bookings" }],
          suggestions: [
            "🎟️ Where are my PDF tickets?",
            "💳 Supported payment methods",
            "🎉 Trending events right now",
          ],
        };

      case "policy_seats":
        return {
          reply:
            "Gatherly uses an interactive live seat map on reserved-seating events:\n• Tap 'Select Seats & Book' on any event page to pick up to 8 seats.\n• Tiers: VIP (1.5x base), Premium (1.25x), Standard, and Wheelchair-Accessible.\n• Selected seats get a transactional 10-minute hold lock during checkout so nobody else can double-book them.",
          actions: [{ label: "Explore Events", href: "/events" }],
          suggestions: [
            "🎬 Find movies with seat maps",
            "🎭 Plays & theatre shows",
            "💳 How does checkout work?",
          ],
        };

      case "policy_tickets":
        return {
          reply:
            "Confirmed tickets include a vector A4 PDF pass, scannable QR code, Code-39 barcode, and PDF receipt/tax invoice. Access them anytime under My Bookings (/bookings) or via your confirmation email. You can also transfer tickets to another attendee or join waitlists for sold-out shows.",
          actions: [{ label: "View My Bookings", href: "/bookings" }],
          suggestions: [
            "🎟️ Show my upcoming bookings",
            "🔄 How do refunds work?",
            "🔐 How to enable 2FA security?",
          ],
        };

      case "policy_payments":
        return {
          reply:
            "Gatherly verifies every payment server-side across 11 checkout options: Razorpay (UPI, GPay, Cards), Stripe, Cashfree, PhonePe, PayPal, PayU, CCAvenue, Gatherly Wallet, Direct Bank Transfer (NEFT/IMPS), Box Office Pay-Later, and Free Passes.\n• Transparent fees on paid orders: ₹5 platform fee + ₹25 convenience fee + 18% GST on fees.\n• You can also apply promo coupons, gift cards, and wallet balance at checkout.",
          actions: [{ label: "Browse Events", href: "/events" }],
          suggestions: [
            "🆓 Show free events",
            "💸 Budget events under ₹500",
            "💺 How do seat holds work?",
          ],
        };

      case "policy_organizer":
        return {
          reply:
            "Organizers can publish single or multi-day events, assign venues, configure custom row/column seat layouts (VIP & accessible rows), export attendee rosters (CSV), validate gate QR check-ins, and monitor live revenue analytics from the Organizer Dashboard.",
          actions: [
            { label: "Organizer Dashboard", href: "/dashboard" },
            { label: "Manage Venues", href: "/venues" },
          ],
          suggestions: [
            "🎉 Trending events right now",
            "💳 Fee & payment breakdown",
            "🔐 Security & 2FA setup",
          ],
        };

      case "policy_security":
        return {
          reply:
            "Your Gatherly account supports TOTP Two-Factor Authentication (Authenticator app + one-time backup codes), encrypted MFA secrets, HttpOnly rotating refresh sessions, and strict role-based access control. You can enable or manage 2FA anytime in Security Settings.",
          actions: [{ label: "Security & 2FA Settings", href: "/profile/security" }],
          suggestions: [
            "🎟️ Show my bookings",
            "💳 Payment options & verification",
            "🎉 Recommend events for me",
          ],
        };

      default:
        return {
          reply: "Here's what I found for you on Gatherly.",
          actions: [{ label: "Browse Events", href: "/events" }],
          suggestions: ["🎸 Live music", "🎬 Movies", "😂 Stand-up comedy"],
        };
    }
  }

  /**
   * Optionally enriches the deterministic reply with an LLM (Gemini or OpenAI)
   * when GEMINI_API_KEY or OPENAI_API_KEY is configured, grounded strictly in retrieved DB events.
   * Never throws: falls back to null on missing keys, timeout, or network error.
   */
  static async optionalEnhanceReplyWithLLM(params: {
    userMessage: string;
    history: ConciergeHistoryItem[];
    events: Array<{
      id: number;
      title: string;
      category: string;
      location: string;
      ticketPriceCents: number;
      startsAt: Date | string;
      ticketsRemaining: number;
    }>;
    fallbackReply: string;
  }): Promise<string | null> {
    const geminiKey = process.env.GEMINI_API_KEY;
    const openAiKey = process.env.OPENAI_API_KEY;
    if (!geminiKey && !openAiKey) return null;

    const eventContext = params.events
      .map(
        (e) =>
          `- [ID:${e.id}] ${e.title} | ${e.category} | ${e.location} | ₹${(e.ticketPriceCents / 100).toFixed(0)} | ${e.ticketsRemaining} seats left | ${new Date(e.startsAt).toDateString()}`
      )
      .join("\n");

    const systemPrompt =
      "You are Gatherly AI Concierge, a helpful Indian event ticketing assistant. Reply concisely (2-3 sentences max) in the user's tone (English or Hinglish). ONLY mention events and prices from the Grounded Events list below—never invent events, dates, or prices.\n\nGrounded Events:\n" +
      (eventContext || "No matching events returned.");

    try {
      if (geminiKey) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(3500),
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [
                ...params.history.slice(-4).map((h) => ({
                  role: h.role === "assistant" ? "model" : "user",
                  parts: [{ text: h.text }],
                })),
                { role: "user", parts: [{ text: params.userMessage }] },
              ],
              generationConfig: { maxOutputTokens: 180, temperature: 0.4 },
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text) return text;
        }
      }

      if (openAiKey) {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openAiKey}`,
          },
          signal: AbortSignal.timeout(3500),
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || "gpt-4o-mini",
            max_tokens: 180,
            temperature: 0.4,
            messages: [
              { role: "system", content: systemPrompt },
              ...params.history.slice(-4).map((h) => ({
                role: h.role,
                content: h.text,
              })),
              { role: "user", content: params.userMessage },
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const text = data?.choices?.[0]?.message?.content?.trim();
          if (text) return text;
        }
      }
    } catch {
      return null;
    }

    return null;
  }
}

export type ConciergeIntent =
  | "greeting"
  | "my_bookings"
  | "recommendations"
  | "policy_refund"
  | "policy_seats"
  | "policy_tickets"
  | "policy_payments"
  | "policy_organizer"
  | "policy_security"
  | "event_search";

export interface ConciergeHistoryItem {
  role: "user" | "assistant";
  text: string;
}

export interface ConciergeAction {
  label: string;
  href: string;
}

export interface ParsedConciergeQuery {
  intent: ConciergeIntent;
  cleanedQuery: string;
  tokens: string[];
  category?: string;
  city?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  timeframe?: "today" | "tomorrow" | "weekend" | "week";
  sortBy?: "soonest" | "price_asc" | "price_desc" | "popular";
  inheritedFromHistory?: boolean;
}

const CATEGORY_SYNONYMS: Array<{ category: string; patterns: RegExp[] }> = [
  {
    category: "Music",
    patterns: [/\b(music|concert|concerts|gig|gigs|singer|dj|band|sunburn|arijit|coldplay|diljit|rahman|nucleya|nh7|gaana)\b/i],
  },
  {
    category: "Movies",
    patterns: [/\b(movie|movies|film|films|cinema|imax|multiplex|blockbuster|pushpa|avengers|dune|stree|rrr|kalki|drishyam|jailer|interstellar)\b/i],
  },
  {
    category: "Stream",
    patterns: [/\b(stream|streaming|ott|online premiere|watch online|watch from home|digital premiere)\b/i],
  },
  {
    category: "Comedy",
    patterns: [/\b(comedy|stand[\s-]?up|comedian|open mic|laugh|zakir|vir das|hasna)\b/i],
  },
  {
    category: "Plays",
    patterns: [/\b(play|plays|theatre|theater|drama|natak|musical|stage show|auditorium)\b/i],
  },
  {
    category: "Sports",
    patterns: [/\b(sport|sports|cricket|ipl|kabaddi|marathon|football|match|tournament|stadium|t20)\b/i],
  },
  {
    category: "Activities",
    patterns: [/\b(activity|activities|theme park|water park|adventure|kayaking|paintball|zoo|planetarium|wonderla|imagicaa|amaazia|ramoji|vr\s+(zone|arena|gaming|park))\b/i],
  },
  {
    category: "Food",
    patterns: [/\b(food|dining|culinary|carnival|degustation|chef|tasting|feast)\b/i],
  },
  {
    category: "Tech",
    patterns: [/\b(tech|technology|ai summit|developer|coding|hackathon|software|cloud)\b/i],
  },
  {
    category: "Business",
    patterns: [/\b(business|startup|pitch|investor|networking|couture|comic con|conference|summit)\b/i],
  },
];

const KNOWN_CITIES: Array<{ city: string; pattern: RegExp }> = [
  { city: "Surat", pattern: /\bsurat\b/i },
  { city: "Mumbai", pattern: /\bmumbai\b/i },
  { city: "Delhi", pattern: /\b(delhi|new delhi)\b/i },
  { city: "Ahmedabad", pattern: /\bahmedabad\b/i },
  { city: "Pune", pattern: /\bpune\b/i },
  { city: "Bangalore", pattern: /\b(bangalore|bengaluru)\b/i },
  { city: "Goa", pattern: /\bgoa\b/i },
  { city: "Hyderabad", pattern: /\bhyderabad\b/i },
  { city: "Online", pattern: /\b(online|virtual|home)\b/i },
];

const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "for", "of", "in", "at", "on", "to", "with", "near", "nearby",
  "me", "my", "i", "we", "you", "find", "search", "show", "give", "list", "get", "tell", "any",
  "some", "good", "best", "top", "live", "upcoming", "event", "events", "show", "shows", "ticket",
  "tickets", "book", "booking", "please", "pls", "around", "here", "what", "are", "is", "there",
  "under", "below", "less", "than", "within", "upto", "up", "max", "above", "over", "more",
  "cheap", "cheapest", "budget", "affordable", "free", "cost", "price", "rs", "inr", "rupees",
  "today", "tomorrow", "weekend", "this", "week", "next", "dikhao", "batao", "chahiye", "kya",
  "hai", "ke", "niche", "ka", "ki", "ko", "sasta", "muft", "only", "just", "all",
]);

function normalizeText(input: string): string {
  return input
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
    .replace(/[₹]/g, " ")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function detectCategoryFromText(text: string): string | undefined {
  for (const entry of CATEGORY_SYNONYMS) {
    if (entry.patterns.some((re) => re.test(text))) {
      return entry.category;
    }
  }
  return undefined;
}

function detectCityFromText(text: string): string | undefined {
  for (const entry of KNOWN_CITIES) {
    if (entry.pattern.test(text)) {
      return entry.city;
    }
  }
  return undefined;
}

function extractBudgetFromText(text: string): {
  minPriceCents?: number;
  maxPriceCents?: number;
  sortBy?: "price_asc" | "price_desc";
} {
  if (/\b(free|muft|zero cost|no cost)\b/i.test(text)) {
    return { maxPriceCents: 0, sortBy: "price_asc" };
  }

  let maxPriceCents: number | undefined;
  let minPriceCents: number | undefined;
  let sortBy: "price_asc" | "price_desc" | undefined;

  const underMatch = text.match(
    /(?:under|below|less than|within|upto|up to|max|budget|ke niche)\s*(\d{2,6})/i
  );
  if (underMatch) {
    maxPriceCents = Number(underMatch[1]) * 100;
    sortBy = "price_asc";
  }

  const aboveMatch = text.match(/(?:above|over|more than|min|starting from)\s*(\d{2,6})/i);
  if (aboveMatch) {
    minPriceCents = Number(aboveMatch[1]) * 100;
  }

  if (/\b(cheap|cheapest|lowest|budget|sasta|affordable)\b/i.test(text)) {
    sortBy = "price_asc";
  } else if (/\b(expensive|luxury|highest)\b/i.test(text)) {
    sortBy = "price_desc";
  }

  return { minPriceCents, maxPriceCents, sortBy };
}

function extractTimeframeFromText(
  text: string
): "today" | "tomorrow" | "weekend" | "week" | undefined {
  if (/\b(today|tonight|aaj)\b/i.test(text)) return "today";
  if (/\b(tomorrow|kal)\b/i.test(text)) return "tomorrow";
  if (/\b(weekend|sat|sunday|saturday)\b/i.test(text)) return "weekend";
  if (/\b(this week|next 7 days)\b/i.test(text)) return "week";
  return undefined;
}

function extractSearchTokens(text: string, category?: string, city?: string): string[] {
  const categoryWords = category ? new Set([category.toLowerCase()]) : new Set<string>();
  const cityWords = city ? new Set(city.toLowerCase().split(/\s+/)) : new Set<string>();

  // Keep category synonym keywords out of raw title tokens when category already matched
  const genericCategoryTerms = new Set([
    "concert", "concerts", "music", "gig", "gigs", "movie", "movies", "film", "films",
    "cinema", "stream", "streaming", "ott", "online", "comedy", "stand-up", "standup",
    "comedian", "play", "plays", "theatre", "theater", "drama", "natak", "sport", "sports",
    "activity", "activities", "food", "dining", "tech", "technology", "business",
  ]);

  return text
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => {
      if (!token || token.length < 2) return false;
      if (STOP_WORDS.has(token)) return false;
      if (/^\d+$/.test(token) && token.length >= 3) return false; // likely budget number
      if (categoryWords.has(token)) return false;
      if (cityWords.has(token)) return false;
      if (category && genericCategoryTerms.has(token)) return false;
      return true;
    })
    .slice(0, 5);
}
