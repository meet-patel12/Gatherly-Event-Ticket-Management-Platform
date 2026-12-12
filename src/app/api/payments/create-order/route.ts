import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { paymentService } from "@/lib/payments/payment-service";
import { getRequestAppOrigin } from "@/lib/app-url";
import { sealScopedPayload } from "@/lib/jwt";
import { isSecureCookieEnv } from "@/lib/auth-service";
import { sanitizeText } from "@/lib/sanitize";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const authUser = await getCurrentUser();
    const body = await req.json();

    const {
      eventId,
      gatewayId = "razorpay",
      quantity = 1,
      seatNumbers,
      couponCode,
      guestEmail,
      guestName,
      guestPhone,
      useWallet = false,
    } = body;

    if (!eventId) {
      return NextResponse.json({ error: "Missing eventId" }, { status: 400 });
    }

    let userId: number;
    let customerName = "Attendee";
    let customerEmail = "";
    let isGuestCheckout = false;

    if (authUser) {
      userId = authUser.id;
      customerName = authUser.name;
      customerEmail = authUser.email;
    } else if (typeof guestEmail === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim())) {
      if (useWallet || gatewayId === "wallet") {
        return NextResponse.json(
          { error: "Wallet balance payments require signing in." },
          { status: 401 }
        );
      }
      isGuestCheckout = true;
      customerEmail = guestEmail.trim().toLowerCase();
      customerName = typeof guestName === "string" && guestName.trim()
        ? sanitizeText(guestName).slice(0, 120)
        : "Guest Attendee";

      let existingUser = await db.query.users.findFirst({
        where: eq(users.email, customerEmail),
      });

      if (existingUser && existingUser.passwordHash !== "GUEST_UNREGISTERED") {
        return NextResponse.json(
          { error: "An account already exists for this email. Please sign in to continue." },
          { status: 409 }
        );
      }

      if (!existingUser) {
        const [newUser] = await db
          .insert(users)
          .values({
            name: customerName,
            email: customerEmail,
            passwordHash: "GUEST_UNREGISTERED",
            role: "attendee",
            isEmailVerified: false,
          })
          .returning();
        existingUser = newUser;
      }
      userId = existingUser.id;
    } else {
      return NextResponse.json(
        { error: "Please log in or provide guest contact details to checkout." },
        { status: 401 }
      );
    }

    const origin = getRequestAppOrigin(req);
    const returnUrl = `${origin}/bookings/success?gateway=${encodeURIComponent(String(gatewayId))}`;
    const cancelUrl = `${origin}/checkout?eventId=${encodeURIComponent(String(eventId))}&cancelled=true`;

    const { orderResult, feeBreakdown, event } = await paymentService.createCheckoutOrder({
      eventId: Number(eventId),
      userId,
      customer: {
        name: customerName,
        email: customerEmail,
        phone: typeof guestPhone === "string" ? guestPhone.trim().slice(0, 30) : authUser?.phone || undefined,
      },
      quantity: Number(quantity) || 1,
      seatNumbers,
      couponCode,
      gatewayId,
      returnUrl,
      cancelUrl,
      isGuest: isGuestCheckout,
      useWallet: authUser ? Boolean(useWallet) : false,
    });

    if (isGuestCheckout) {
      const guestAccessToken = sealScopedPayload(
        "guest-order",
        { orderId: orderResult.orderId, userId },
        7200
      );
      const cookieStore = await cookies();
      cookieStore.set("order_access", guestAccessToken, {
        httpOnly: true,
        secure: isSecureCookieEnv(),
        sameSite: "lax",
        maxAge: 7200,
        path: "/",
      });
    }

    return NextResponse.json({
      orderResult,
      feeBreakdown,
      userId,
      event: {
        id: event.id,
        title: event.title,
        ticketPriceCents: event.ticketPriceCents,
        imageUrl: event.imageUrl,
        location: event.location,
        startsAt: event.startsAt,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    console.error("Create payment order error:", message);
    const status = message.includes("expired") || message.includes("held") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
