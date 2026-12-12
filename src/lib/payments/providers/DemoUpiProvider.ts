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

export class DemoUpiProvider implements IPaymentProvider {
  readonly id: PaymentGatewayId = "demo_upi";
  readonly name = "UPI Demo Checkout";
  readonly isSandbox = true;

  getUIInfo(): GatewayUIInfo {
    return {
      id: this.id,
      name: "UPI (GPay, PhonePe, Paytm — Demo)",
      category: "upi",
      tagline: "Instant Demo UPI Checkout via VPA ID or simulated QR scan",
      badge: "Demo Ready",
      popular: true,
      isSandbox: true,
      isConfigured: true,
      supportedCurrencies: ["INR"],
    };
  }

  async createOrder(input: CreatePaymentOrderInput): Promise<PaymentOrderResult> {
    const gatewayOrderId = `DUPI-${Date.now().toString().slice(-6)}`;
    const challengeToken = createDemoCheckoutToken(input.orderId, this.id, input.amountCents);
    const amountRupees = (input.amountCents / 100).toFixed(2);

    return {
      orderId: input.orderId,
      gatewayOrderId,
      gateway: this.id,
      amountCents: input.amountCents,
      currency: "INR",
      status: "created",
      clientSecret: challengeToken,
      gatewayPayload: {
        gatewayOrderId,
        merchantVpa: "gatherly.tickets@okaxis",
        upiUri: `upi://pay?pa=gatherly.tickets@okaxis&pn=Gatherly&am=${amountRupees}&cu=INR&tn=${encodeURIComponent(input.orderId)}`,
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
        errorMessage: "Invalid or missing demo UPI confirmation signature.",
      };
    }

    const upiIdRaw = typeof input.rawPayload?.upiId === "string" ? input.rawPayload.upiId.trim() : "";
    const upiApp = typeof input.rawPayload?.upiApp === "string" ? input.rawPayload.upiApp.trim() : "Demo UPI";

    if (!/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/.test(upiIdRaw)) {
      return {
        success: false,
        transactionId: "",
        status: "failed",
        amountCents: 0,
        currency: "INR",
        gateway: this.id,
        errorMessage: "Please enter a valid UPI ID (e.g., name@okaxis).",
      };
    }

    return {
      success: true,
      transactionId: input.gatewayPaymentId || `DUPI_TXN_${Date.now()}`,
      status: "succeeded",
      amountCents: input.amountCents,
      currency: "INR",
      gateway: this.id,
      paymentMethodDetails: {
        method: "demo_upi",
        upiId: upiIdRaw,
        brand: upiApp,
      },
    };
  }

  async refund(input: RefundPaymentInput): Promise<RefundPaymentResult> {
    return {
      success: true,
      refundId: `DUPI_REF_${Date.now()}`,
      amountCents: input.amountCents,
      status: "succeeded",
    };
  }
}
