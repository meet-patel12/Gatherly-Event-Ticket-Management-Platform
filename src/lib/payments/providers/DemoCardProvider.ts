import {
  IPaymentProvider,
  PaymentGatewayId,
  CreatePaymentOrderInput,
  PaymentOrderResult,
  VerifyPaymentInput,
  VerifyPaymentResult,
  RefundPaymentInput,
  RefundPaymentResult,
  GatewayUIInfo,
} from "../types";
import { createDemoCheckoutToken, verifyDemoCheckoutToken } from "../crypto-utils";

export class DemoCardProvider implements IPaymentProvider {
  readonly id: PaymentGatewayId = "demo_card";
  readonly name = "Credit / Debit Card (Demo Checkout)";
  readonly isSandbox = true;

  getUIInfo(): GatewayUIInfo {
    return {
      id: this.id,
      name: "Credit / Debit Cards (Demo)",
      category: "card",
      tagline: "Instant Demo Checkout with Visa, Mastercard & RuPay test cards",
      badge: "Demo Ready",
      popular: true,
      isSandbox: true,
      isConfigured: true,
      supportedCurrencies: ["INR", "USD"],
    };
  }

  async createOrder(input: CreatePaymentOrderInput): Promise<PaymentOrderResult> {
    const gatewayOrderId = `DCARD-${Date.now().toString().slice(-6)}`;
    const challengeToken = createDemoCheckoutToken(input.orderId, this.id, input.amountCents);

    return {
      orderId: input.orderId,
      gatewayOrderId,
      gateway: this.id,
      amountCents: input.amountCents,
      currency: input.currency || "INR",
      status: "created",
      clientSecret: challengeToken,
      gatewayPayload: {
        gatewayOrderId,
        supportedBrands: ["Visa", "Mastercard", "RuPay"],
      },
    };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
    if (!verifyDemoCheckoutToken(input.orderId, this.id, input.amountCents, input.gatewaySignature)) {
      return {
        success: false,
        transactionId: "",
        status: "failed",
        amountCents: 0,
        currency: "INR",
        gateway: this.id,
        errorMessage: "Invalid or missing demo card confirmation signature.",
      };
    }

    const last4 = typeof input.rawPayload?.last4 === "string" ? input.rawPayload.last4.trim() : "";
    const brand = typeof input.rawPayload?.brand === "string" ? input.rawPayload.brand.trim() : "Demo Card";

    if (!/^\d{4}$/.test(last4)) {
      return {
        success: false,
        transactionId: "",
        status: "failed",
        amountCents: 0,
        currency: "INR",
        gateway: this.id,
        errorMessage: "Invalid card details provided for demo verification.",
      };
    }

    return {
      success: true,
      transactionId: input.gatewayPaymentId || `DCARD_TXN_${Date.now()}`,
      status: "succeeded",
      amountCents: input.amountCents,
      currency: "INR",
      gateway: this.id,
      paymentMethodDetails: {
        method: "demo_card",
        brand,
        last4,
      },
    };
  }

  async refund(input: RefundPaymentInput): Promise<RefundPaymentResult> {
    return {
      success: true,
      refundId: `DCARD_REF_${Date.now()}`,
      amountCents: input.amountCents,
      status: "succeeded",
    };
  }
}
