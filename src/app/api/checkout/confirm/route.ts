import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { stripe } from "@/lib/stripe";
import { createBookingFromSession } from "@/lib/booking";
import { paymentService } from "@/lib/payments/payment-service";
import { PaymentGatewayId } from "@/lib/payments/types";
import { getCurrentUser } from "@/lib/auth";
import { openScopedPayload } from "@/lib/jwt";
import { db } from "@/db";
import { bookings, orders } from "@/db/schema";
import { eq, or } from "drizzle-orm";

export async function GET() {
  return NextResponse.json(
    { error: "Method Not Allowed. Use POST to confirm checkout." },
    { status: 405, headers: { Allow: "POST" } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    const cookieStore = await cookies();
    const guestOrder = openScopedPayload<{ orderId: string; userId: number }>(
      "guest-order",
      cookieStore.get("order_access")?.value
    );

    if (!currentUser && !guestOrder) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const sessionId = typeof body.session_id === "string" ? body.session_id : null;
    const bookingRef = typeof body.booking_ref === "string" ? body.booking_ref : null;
    const gateway = typeof body.gateway === "string" ? (body.gateway as PaymentGatewayId) : null;
    const cfOrderId = typeof body.cf_order_id === "string" ? body.cf_order_id : null;
    const ppTxnId = typeof body.transactionId === "string" ? body.transactionId : null;
    const token = typeof body.token === "string" ? body.token : null;
    const txnid = typeof body.txnid === "string" ? body.txnid : null;
    const encResp = typeof body.encResp === "string" ? body.encResp : null;

    const isAuthorizedForUser = (targetUserId: number | null | undefined, targetOrderId?: string | null) => {
      if (currentUser) {
        return currentUser.role === "admin" || currentUser.id === targetUserId;
      }
      if (guestOrder) {
        if (targetOrderId && guestOrder.orderId === targetOrderId) return true;
        return guestOrder.userId === targetUserId;
      }
      return false;
    };

    // 1. Check if booking already confirmed and committed in database
    const identifier = bookingRef || sessionId || cfOrderId || ppTxnId || token || txnid;
    if (identifier) {
      const existing = await db.query.bookings.findFirst({
        where: or(eq(bookings.reference, identifier), eq(bookings.stripeSessionId, identifier)),
      });
      if (existing) {
        if (!isAuthorizedForUser(existing.userId, identifier)) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
        return NextResponse.json({ booking: existing });
      }
    }

    const authorizedUserId = currentUser ? currentUser.id : guestOrder?.userId;

    // 2. Stripe Checkout Session retrieval
    if (sessionId && sessionId.startsWith("cs_")) {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const sessionUserId = Number(session.metadata?.userId);
      if (!isAuthorizedForUser(sessionUserId, session.metadata?.orderId || session.id)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      if (session.payment_status !== "paid") {
        return NextResponse.json(
          { error: `Payment not completed. Stripe payment status is "${session.payment_status}".` },
          { status: 402 }
        );
      }

      // If this session corresponds to an application order (ORD-*), complete via paymentService
      // so orders, payments, invoices, receipts, and wallet deductions settle atomically.
      const orderLookupId = session.metadata?.orderId || session.id;
      const matchingOrder = await db.query.orders.findFirst({
        where: or(eq(orders.orderId, orderLookupId), eq(orders.gatewayOrderId, session.id)),
      });

      if (matchingOrder) {
        const result = await paymentService.verifyAndCompletePayment({
          gatewayId: "stripe",
          authorizedUserId: matchingOrder.userId ?? authorizedUserId,
          verifyInput: {
            orderId: matchingOrder.orderId,
            gatewayPaymentId: session.id,
            gatewayOrderId: session.id,
            amountCents: 0,
          },
        });
        return NextResponse.json(result);
      }

      const booking = await createBookingFromSession(session);
      return NextResponse.json({ booking });
    }

    // 3. Cashfree redirect return
    if (gateway === "cashfree" || cfOrderId) {
      const orderId = cfOrderId || sessionId;
      if (orderId) {
        const result = await paymentService.verifyAndCompletePayment({
          gatewayId: "cashfree",
          authorizedUserId,
          verifyInput: {
            orderId,
            gatewayPaymentId: orderId,
            gatewayOrderId: orderId,
            amountCents: 0,
          },
        });
        return NextResponse.json(result);
      }
    }

    // 4. PhonePe redirect return
    if (gateway === "phonepe" || ppTxnId) {
      const txnId = ppTxnId || sessionId;
      if (txnId) {
        const result = await paymentService.verifyAndCompletePayment({
          gatewayId: "phonepe",
          authorizedUserId,
          verifyInput: {
            orderId: txnId,
            gatewayPaymentId: txnId,
            gatewayOrderId: txnId,
            amountCents: 0,
          },
        });
        return NextResponse.json(result);
      }
    }

    // 5. PayPal redirect return
    if (gateway === "paypal" || token) {
      const orderId = token || sessionId;
      if (orderId) {
        const result = await paymentService.verifyAndCompletePayment({
          gatewayId: "paypal",
          authorizedUserId,
          verifyInput: {
            orderId,
            gatewayPaymentId: orderId,
            gatewayOrderId: orderId,
            amountCents: 0,
          },
        });
        return NextResponse.json(result);
      }
    }

    // 6. PayU redirect return
    if (gateway === "payu" || txnid) {
      const orderId = txnid || sessionId;
      if (orderId) {
        const result = await paymentService.verifyAndCompletePayment({
          gatewayId: "payu",
          authorizedUserId,
          verifyInput: {
            orderId,
            gatewayPaymentId: orderId,
            gatewayOrderId: orderId,
            amountCents: 0,
          },
        });
        return NextResponse.json(result);
      }
    }

    // 7. CCAvenue redirect return
    if (gateway === "ccavenue" || encResp) {
      const orderId = sessionId || (typeof body.order_id === "string" ? body.order_id : null);
      if (orderId) {
        const result = await paymentService.verifyAndCompletePayment({
          gatewayId: "ccavenue",
          authorizedUserId,
          verifyInput: {
            orderId,
            gatewayPaymentId: orderId,
            gatewaySignature: encResp || undefined,
            amountCents: 0,
            rawPayload: { encResp },
          },
        });
        return NextResponse.json(result);
      }
    }

    // 8. Database application order verification
    if (sessionId && sessionId.startsWith("ORD-")) {
      const order = await db.query.orders.findFirst({
        where: eq(orders.orderId, sessionId),
      });
      if (order) {
        if (!isAuthorizedForUser(order.userId, order.orderId)) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
        const result = await paymentService.verifyAndCompletePayment({
          gatewayId: order.gateway as PaymentGatewayId,
          authorizedUserId,
          verifyInput: {
            orderId: order.orderId,
            gatewayPaymentId: order.gatewayOrderId || order.orderId,
            gatewayOrderId: order.gatewayOrderId || undefined,
            amountCents: order.totalAmountCents,
          },
        });
        return NextResponse.json(result);
      }
    }

    return NextResponse.json(
      { error: "Unverified transaction. Real payment gateway confirmation is required before tickets can be issued." },
      { status: 400 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    console.error("Confirm checkout error:", message);
    const status = message.startsWith("Forbidden") ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
