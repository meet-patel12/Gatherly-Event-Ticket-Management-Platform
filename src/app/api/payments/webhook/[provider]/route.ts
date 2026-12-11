import { NextRequest, NextResponse } from "next/server";
import { paymentService } from "@/lib/payments/payment-service";
import { PaymentGatewayId } from "@/lib/payments/types";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  let providerName = "unknown";
  try {
    const { provider } = await params;
    providerName = provider;
    const rawBody = await req.text();

    const headersObj: Record<string, string> = {};
    req.headers.forEach((value, key) => {
      headersObj[key.toLowerCase()] = value;
    });

    const result = await paymentService.handleWebhook(provider as PaymentGatewayId, {
      headers: headersObj,
      rawBody,
    });

    if (!result.isValid) {
      return NextResponse.json(
        { received: false, error: result.error || "Invalid webhook signature" },
        { status: 400 }
      );
    }

    return NextResponse.json({ received: true, event: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook error";
    console.error(`Webhook processing error (${providerName}):`, message);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
