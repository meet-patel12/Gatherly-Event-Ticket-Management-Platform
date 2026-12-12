import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { events } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { getRequestAppOrigin } from "@/lib/app-url";
import { sendEmail } from "@/lib/email";
import { escapeHtml } from "@/lib/sanitize";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const currentUser = await requireAuth();
    const { id } = await params;
    const eventId = Number(id);

    if (Number.isNaN(eventId)) {
      return NextResponse.json({ error: "Invalid event id" }, { status: 400 });
    }

    const event = await db.query.events.findFirst({
      where: eq(events.id, eventId),
    });

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const body = await req.json();
    const { emails, message } = body;
    const safeMessage = typeof message === "string" ? message.trim().slice(0, 500) : "";

    const inviterName = currentUser.name || "A friend";
    const origin = getRequestAppOrigin(req);
    const inviteLink = `${origin}/events/${eventId}?ref=user_${currentUser.id}`;

    let sentCount = 0;
    if (Array.isArray(emails) && emails.length > 0) {
      const emailList = emails
        .map((e: unknown) => (typeof e === "string" ? e.trim().toLowerCase() : ""))
        .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
        .slice(0, 10);

      for (const email of emailList) {
        await sendEmail({
          to: email,
          subject: `${inviterName.replace(/[\r\n]/g, "")} invited you to ${event.title.replace(/[\r\n]/g, "")}!`,
          html: `
            <div style="font-family: sans-serif; background: #0f172a; color: #f8fafc; padding: 24px; border-radius: 12px;">
              <h2 style="color: #6366f1;">You're invited to ${escapeHtml(event.title)}</h2>
              <p>${escapeHtml(inviterName)} wants you to join them at <strong>${escapeHtml(event.title)}</strong>.</p>
              ${safeMessage ? `<p style="font-style: italic; background: #1e293b; padding: 12px; border-radius: 8px;">"${escapeHtml(safeMessage)}"</p>` : ""}
              <p>Location: ${escapeHtml(event.location)}<br/>Date: ${escapeHtml(new Date(event.startsAt).toLocaleString())}</p>
              <a href="${escapeHtml(inviteLink)}" style="display: inline-block; background: #6366f1; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold; margin-top: 12px;">Get Tickets</a>
            </div>
          `,
        });
        sentCount++;
      }
    }

    return NextResponse.json({
      success: true,
      inviteLink,
      sentCount,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    const status = message === "Unauthorized" ? 401 : 500;
    if (status === 500) console.error("Invite friends error:", message);
    return NextResponse.json({ error: status === 401 ? "Unauthorized" : "Internal server error" }, { status });
  }
}
