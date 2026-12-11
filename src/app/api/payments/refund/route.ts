import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { paymentService } from "@/lib/payments/payment-service";
import { db } from "@/db";
import { bookings, events } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const bookingId = Number(body.bookingId);
    const { amountCents, reason } = body;

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return NextResponse.json({ error: "Invalid bookingId" }, { status: 400 });
    }

    const [row] = await db
      .select({ booking: bookings, event: events })
      .from(bookings)
      .innerJoin(events, eq(bookings.eventId, events.id))
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    const isOwner = row.booking.userId === user.id;
    const isEventOrganizer = row.event.organizerId === user.id;
    const isAdmin = user.role === "admin";

    if (!isOwner && !isEventOrganizer && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const remainingRefundable = Math.max(
      0,
      row.booking.totalCents - (row.booking.refundAmountCents || 0)
    );
    let parsedAmount: number | undefined;
    if (amountCents !== undefined && amountCents !== null) {
      parsedAmount = Number(amountCents);
      if (
        !Number.isInteger(parsedAmount) ||
        parsedAmount <= 0 ||
        parsedAmount > remainingRefundable ||
        (!isAdmin && !isEventOrganizer)
      ) {
        return NextResponse.json(
          { error: "Invalid or unauthorized refund amount" },
          { status: 403 }
        );
      }
    }

    const result = await paymentService.processRefund({
      bookingId,
      amountCents: parsedAmount,
      reason: typeof reason === "string" ? reason.trim().slice(0, 300) : "User requested refund",
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Refund error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Refund could not be processed" }, { status: 400 });
  }
}
