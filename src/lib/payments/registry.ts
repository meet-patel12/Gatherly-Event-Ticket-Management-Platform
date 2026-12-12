import { IPaymentProvider, PaymentGatewayId, GatewayUIInfo } from "./types";
import { StripeProvider } from "./providers/StripeProvider";
import { RazorpayProvider } from "./providers/RazorpayProvider";
import { CashfreeProvider } from "./providers/CashfreeProvider";
import { PhonePeProvider } from "./providers/PhonePeProvider";
import { PayPalProvider } from "./providers/PayPalProvider";
import { PayUProvider } from "./providers/PayUProvider";
import { CCAvenueProvider } from "./providers/CCAvenueProvider";
import { BankTransferProvider } from "./providers/BankTransferProvider";
import { CashOnEventProvider } from "./providers/CashOnEventProvider";
import { DemoCardProvider } from "./providers/DemoCardProvider";
import { DemoUpiProvider } from "./providers/DemoUpiProvider";
import { FreeEventProvider } from "./providers/FreeEventProvider";
import { WalletProvider } from "./providers/WalletProvider";

export class PaymentProviderRegistry {
  private static instance: PaymentProviderRegistry;
  private providers = new Map<PaymentGatewayId, IPaymentProvider>();

  private constructor() {
    this.registerDefaultProviders();
  }

  public static getInstance(): PaymentProviderRegistry {
    if (!PaymentProviderRegistry.instance) {
      PaymentProviderRegistry.instance = new PaymentProviderRegistry();
    }
    return PaymentProviderRegistry.instance;
  }

  private registerDefaultProviders() {
    // 1. Instant Demo & Built-In Checkout Options (Always Ready)
    this.register(new DemoUpiProvider());
    this.register(new DemoCardProvider());
    this.register(new CashOnEventProvider());
    this.register(new WalletProvider());
    this.register(new BankTransferProvider());
    this.register(new FreeEventProvider());

    // 2. Cards & Global Gateways
    this.register(new StripeProvider());
    this.register(new PayPalProvider());

    // 3. UPI & Indian Gateways
    this.register(new RazorpayProvider());
    this.register(new PhonePeProvider());
    this.register(new CashfreeProvider());
    this.register(new PayUProvider());
    this.register(new CCAvenueProvider());
  }

  /**
   * Register a new payment provider without altering existing application code.
   */
  public register(provider: IPaymentProvider): void {
    this.providers.set(provider.id, provider);
  }

  /**
   * Retrieve a specific provider by ID.
   */
  public getProvider(id: PaymentGatewayId): IPaymentProvider {
    const provider = this.providers.get(id);
    if (!provider) {
      throw new Error(`Unsupported payment gateway: "${id}". Ensure it is registered in PaymentProviderRegistry.`);
    }
    return provider;
  }

  /**
   * List all registered providers.
   */
  public getAllProviders(): IPaymentProvider[] {
    return Array.from(this.providers.values());
  }

  /**
   * Check whether a provider has usable credentials configured (built-in flows are always ready).
   */
  public isProviderConfigured(id: PaymentGatewayId): boolean {
    const hasEnv = (...keys: string[]) =>
      keys.every((k) => {
        const val = (process.env[k] || "").trim();
        return Boolean(val && !val.includes("your_") && !val.includes("placeholder"));
      });

    switch (id) {
      case "stripe":
        return hasEnv("STRIPE_SECRET_KEY");
      case "razorpay":
        return hasEnv("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET");
      case "cashfree":
        return hasEnv("CASHFREE_APP_ID", "CASHFREE_SECRET_KEY");
      case "phonepe":
        return hasEnv("PHONEPE_MERCHANT_ID", "PHONEPE_SALT_KEY");
      case "paypal":
        return hasEnv("PAYPAL_CLIENT_ID", "PAYPAL_CLIENT_SECRET");
      case "payu":
        return hasEnv("PAYU_MERCHANT_KEY", "PAYU_MERCHANT_SALT");
      case "ccavenue":
        return hasEnv("CCAVENUE_MERCHANT_ID", "CCAVENUE_ACCESS_CODE", "CCAVENUE_WORKING_KEY");
      case "demo_upi":
      case "demo_card":
      case "wallet":
      case "bank_transfer":
      case "cash_on_event":
      case "free":
        return true;
      default:
        return false;
    }
  }

  /**
   * Get UI info for all active gateways, optionally filtering by transaction amount.
   * Sorts configured gateways first so ready-to-pay options are always selected by default.
   */
  public getActiveGatewayInfos(amountCents: number, currency = "INR"): GatewayUIInfo[] {
    const all = Array.from(this.providers.values()).map((p) => ({
      ...p.getUIInfo(),
      isConfigured: this.isProviderConfigured(p.id),
    }));

    if (amountCents === 0) {
      return all.filter((g) => g.id === "free");
    }

    return all
      .filter((g) => g.id !== "free" && g.supportedCurrencies.includes(currency))
      .sort((a, b) => Number(b.isConfigured) - Number(a.isConfigured));
  }
}

export const paymentRegistry = PaymentProviderRegistry.getInstance();
