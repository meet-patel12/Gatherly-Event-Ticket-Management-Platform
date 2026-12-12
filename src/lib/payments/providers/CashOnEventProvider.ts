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

export class CashOnEventProvider implements IPaymentProvider {
  readonly id: PaymentGatewayId = "cash_on_event";
  readonly name = "Cash on Theatre / Box Office";
  readonly isSandbox = true;

  getUIInfo(): GatewayUIInfo {
    return {
      id: this.id,
      name: "Cash on Theatre (Box Office)",
      category: "offline",
      tagline: "Book seats now and pay cash or card at the theatre box office counter",
      badge: "Pay at Theatre",
      popular: true,
      isSandbox: true,
      isConfigured: true,
      supportedCurrencies: ["INR"],
    };
  }

  async createOrder(input: CreatePaymentOrderInput): Promise<PaymentOrderResult> {
    const boxOfficeToken = `BOX-${Date.now().toString().slice(-6)}`;
    const challengeToken = createDemoCheckoutToken(input.orderId, this.id, input.amountCents);

    return {
      orderId: input.orderId,
      gatewayOrderId: boxOfficeToken,
      gateway: this.id,
      amountCents: input.amountCents,
      currency: "INR",
      status: "created",
      clientSecret: challengeToken,
      gatewayPayload: {
        token: boxOfficeToken,
        amountPayable: `₹${(input.amountCents / 100).toLocaleString("en-IN")}`,
        instructions:
          "Show this reservation pass and pay the booking total at the Theatre Box Office Counter 30 minutes before showtime.",
      },
    };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
    if (!verifyDemoCheckoutToken(input.orderId, this.id, input.amountCents, input.gatewaySignature)) {
      return {
        success: false,
        transactionId: input.gatewayPaymentId || "",
        status: "pending",
        amountCents: 0,
        currency: "INR",
        gateway: this.id,
        errorMessage: "Cash on Theatre reservation requires a valid confirmation token.",
        paymentMethodDetails: {
          method: "cash_on_event",
          bankName: "Theatre Box Office Counter",
        },
      };
    }

    return {
      success: true,
      transactionId: input.gatewayPaymentId || `BOX_TXN_${Date.now()}`,
      status: "succeeded",
      amountCents: input.amountCents,
      currency: "INR",
      gateway: this.id,
      paymentMethodDetails: {
        method: "cash_on_theatre",
        bankName: "Theatre Box Office Counter (Pay at Gate)",
      },
    };
  }

  async refund(input: RefundPaymentInput): Promise<RefundPaymentResult> {
    return {
      success: true,
      refundId: `CASH_VOID_${Date.now()}`,
      amountCents: input.amountCents,
      status: "succeeded",
    };
  }
}
