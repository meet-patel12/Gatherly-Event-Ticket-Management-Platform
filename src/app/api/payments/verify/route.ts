import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { openScopedPayload } from "@/lib/jwt";
import { paymentService } from "@/lib/payments/payment-service";
import { PaymentGatewayId } from "@/lib/payments/types";

export async function POST(req: NextRequest) {
  try {
    const authUser = await getCurrentUser();
    const cookieStore = await cookies();
    const guestOrder = openScopedPayload<{ orderId: string; userId: number }>(
      "guest-order",
      cookieStore.get("order_access")?.value
    );

    const body = await req.json();
    const {
      gatewayId,
      orderId,
      gatewayPaymentId,
      gatewayOrderId,
      gatewaySignature,
      rawPayload,
    } = body;

    if (!orderId && !gatewayOrderId && !gatewayPaymentId) {
      return NextResponse.json({ error: "Missing required order identifier" }, { status: 400 });
    }

    const effectiveOrderId = orderId || gatewayOrderId || gatewayPaymentId;

    let authorizedUserId: number | undefined;
    if (authUser) {
      authorizedUserId = authUser.id;
    } else if (guestOrder && guestOrder.orderId === effectiveOrderId) {
      authorizedUserId = guestOrder.userId;
    } else {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await paymentService.verifyAndCompletePayment({
      gatewayId: gatewayId ? (gatewayId as PaymentGatewayId) : undefined,
      authorizedUserId,
      verifyInput: {
        orderId: effectiveOrderId,
        gatewayPaymentId: gatewayPaymentId || effectiveOrderId,
        gatewayOrderId: gatewayOrderId || undefined,
        gatewaySignature: gatewaySignature || undefined,
        amountCents: 0, // Strictly overridden with DB order amount inside paymentService
        rawPayload,
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Payment verification failed";
    console.error("Payment verification endpoint error:", message);
    const status = message.startsWith("Forbidden") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
