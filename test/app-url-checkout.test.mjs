import test from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const ROOT = process.cwd();

test("Checkout & Retry Routes: Return relative /checkout URLs instead of hardcoded localhost", () => {
  const checkoutRoute = fs.readFileSync(path.join(ROOT, "src/app/api/checkout/route.ts"), "utf8");
  assert.match(checkoutRoute, /const checkoutUrl = `\/checkout\?/);
  assert.doesNotMatch(checkoutRoute, /getTrustedAppOrigin/);

  const retryRoute = fs.readFileSync(
    path.join(ROOT, "src/app/api/bookings/[id]/retry/route.ts"),
    "utf8"
  );
  assert.match(retryRoute, /const retryCheckoutUrl = `\/checkout\?/);
  assert.doesNotMatch(retryRoute, /getTrustedAppOrigin/);

  const createOrderRoute = fs.readFileSync(
    path.join(ROOT, "src/app/api/payments/create-order/route.ts"),
    "utf8"
  );
  assert.match(createOrderRoute, /getRequestAppOrigin\(req\)/);
});

test("App URL Helper: Resolves LAN/Vercel origins safely without trusting spoofed external hosts", () => {
  const inlineScript = `
    import assert from "node:assert/strict";
    import { NextRequest } from "next/server";
    import { getRequestAppOrigin, getTrustedAppOrigin } from "./src/lib/app-url";

    // 1. Mobile LAN IP in development overrides localhost .env
    process.env.NODE_ENV = "development";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    delete process.env.VERCEL;
    delete process.env.VERCEL_URL;

    const lanReq = new NextRequest("http://192.168.1.42:3000/api/payments/create-order", {
      method: "POST",
      headers: {
        origin: "http://192.168.1.42:3000",
        host: "192.168.1.42:3000",
        "sec-fetch-site": "same-origin",
      },
    });
    assert.equal(getRequestAppOrigin(lanReq), "http://192.168.1.42:3000");

    // 2. Spoofed external origin/host is rejected and falls back to trusted origin
    const evilReq = new NextRequest("http://localhost:3000/api/payments/create-order", {
      method: "POST",
      headers: {
        origin: "https://evil.example",
        host: "evil.example",
      },
    });
    assert.equal(getRequestAppOrigin(evilReq), "http://localhost:3000");

    // 3. Vercel preview deployment resolves active preview URL safely
    process.env.NODE_ENV = "production";
    process.env.VERCEL = "1";
    process.env.VERCEL_URL = "gatherly-preview.vercel.app";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";

    const vercelReq = new NextRequest("https://gatherly-preview.vercel.app/api/payments/create-order", {
      method: "POST",
      headers: {
        origin: "https://gatherly-preview.vercel.app",
        host: "gatherly-preview.vercel.app",
        "sec-fetch-site": "same-origin",
      },
    });
    assert.equal(getRequestAppOrigin(vercelReq), "https://gatherly-preview.vercel.app");

    // 4. getTrustedAppOrigin uses VERCEL_PROJECT_PRODUCTION_URL if NEXT_PUBLIC_APP_URL absent
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXTAUTH_URL;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "gatherly.vercel.app";
    assert.equal(getTrustedAppOrigin(), "https://gatherly.vercel.app");
  `;

    execFileSync(
      process.execPath,
      [path.join(ROOT, "node_modules/tsx/dist/cli.mjs"), "--input-type=module", "-e", inlineScript],
      {
        cwd: ROOT,
        env: { ...process.env },
        stdio: "pipe",
      }
    );
});

test("Auth Registration Resilience: RLS session context, rollback, and safe error classification", () => {
  const authServiceSrc = fs.readFileSync(path.join(ROOT, "src/lib/auth-service.ts"), "utf8");
  assert.match(authServiceSrc, /withUserRlsContext/);

  const registerSrc = fs.readFileSync(
    path.join(ROOT, "src/app/api/auth/register/route.ts"),
    "utf8"
  );
  assert.match(registerSrc, /getJwtSecret\(\)/);
  assert.match(registerSrc, /classifyAuthServerError/);
  assert.match(registerSrc, /db\.delete\(users\)/);

  const inlineScript = `
    import assert from "node:assert/strict";
    import { classifyAuthServerError } from "./src/lib/auth-service";

    const jwtErr = classifyAuthServerError(new Error("JWT_SECRET must be set and at least 32 bytes long"));
    assert.equal(jwtErr.status, 500);
    assert.match(jwtErr.message, /JWT_SECRET/);

    const dbConnErr = classifyAuthServerError({ message: "Failed query", cause: { code: "ENOTFOUND" } });
    assert.equal(dbConnErr.status, 503);
    assert.match(dbConnErr.message, /DATABASE_URL/);

    const schemaErr = classifyAuthServerError({ message: "Failed query", cause: { code: "42P01" } });
    assert.equal(schemaErr.status, 500);
    assert.match(schemaErr.message, /db:push/);

    const dupErr = classifyAuthServerError({ cause: { code: "23505" } });
    assert.equal(dupErr.status, 409);
  `;

  execFileSync(
    process.execPath,
    [path.join(ROOT, "node_modules/tsx/dist/cli.mjs"), "--input-type=module", "-e", inlineScript],
    {
      cwd: ROOT,
      env: { ...process.env, DATABASE_URL: "postgresql://user:pass@127.0.0.1:5432/test" },
      stdio: "pipe",
    }
  );
});

test("Payment Gateways: Stripe string metadata serialization & configured provider sorting", () => {
  const stripeSrc = fs.readFileSync(
    path.join(ROOT, "src/lib/payments/providers/StripeProvider.ts"),
    "utf8"
  );
  assert.match(stripeSrc, /JSON\.stringify\(val\)/);
  assert.match(stripeSrc, /safeMetadata/);

  const paymentSvcSrc = fs.readFileSync(
    path.join(ROOT, "src/lib/payments/payment-service.ts"),
    "utf8"
  );
  assert.match(paymentSvcSrc, /eq\(orders\.gatewayOrderId, verifyInput\.orderId\)/);
  assert.match(paymentSvcSrc, /seats: validatedSeats\.length \? JSON\.stringify\(validatedSeats\) : ""/);

  const inlineScript = `
    import assert from "node:assert/strict";
    import { paymentRegistry } from "./src/lib/payments/registry";

    process.env.STRIPE_SECRET_KEY = "sk_test_example123";
    process.env.RAZORPAY_KEY_ID = "rzp_test_your_razorpay_key_id";
    process.env.RAZORPAY_KEY_SECRET = "your_razorpay_key_secret";

    assert.equal(paymentRegistry.isProviderConfigured("stripe"), true);
    assert.equal(paymentRegistry.isProviderConfigured("razorpay"), false);
    assert.equal(paymentRegistry.isProviderConfigured("wallet"), true);

    const infos = paymentRegistry.getActiveGatewayInfos(50000, "INR");
    assert.ok(infos.length > 0);
    assert.equal(infos[0].isConfigured, true);
    const firstUnconfiguredIdx = infos.findIndex((g) => g.isConfigured === false);
    if (firstUnconfiguredIdx !== -1) {
      assert.ok(infos.slice(firstUnconfiguredIdx).every((g) => g.isConfigured === false));
    }
  `;

  execFileSync(
    process.execPath,
    [path.join(ROOT, "node_modules/tsx/dist/cli.mjs"), "--input-type=module", "-e", inlineScript],
    {
      cwd: ROOT,
      env: { ...process.env },
      stdio: "pipe",
    }
  );
});

test("Demo Checkout Providers: Cash on Theatre, Demo UPI, and Demo Cards validate HMAC tokens", () => {
  const inlineScript = `
    import assert from "node:assert/strict";
    import { paymentRegistry } from "./src/lib/payments/registry";

    const baseInput = (gateway, amountCents) => ({
      orderId: "ORD-TEST-1001",
      amountCents,
      currency: "INR",
      description: "Test Show Tickets",
      customer: { name: "Test User", email: "test@example.com", userId: 1 },
      returnUrl: "http://localhost:3000/bookings/success",
      cancelUrl: "http://localhost:3000/checkout",
    });

    // 1. Demo UPI: valid HMAC + VPA succeeds; tampered token or bad VPA fails
    const upi = paymentRegistry.getProvider("demo_upi");
    const upiOrder = await upi.createOrder(baseInput("demo_upi", 53540));
    assert.ok(upiOrder.clientSecret);
    const upiOk = await upi.verifyPayment({
      orderId: "ORD-TEST-1001",
      gatewayPaymentId: upiOrder.gatewayOrderId,
      gatewaySignature: upiOrder.clientSecret,
      amountCents: 53540,
      rawPayload: { upiId: "meet@okaxis", upiApp: "Google Pay" },
    });
    assert.equal(upiOk.success, true);

    const upiBadSig = await upi.verifyPayment({
      orderId: "ORD-TEST-1001",
      gatewayPaymentId: upiOrder.gatewayOrderId,
      gatewaySignature: "forged",
      amountCents: 53540,
      rawPayload: { upiId: "meet@okaxis" },
    });
    assert.equal(upiBadSig.success, false);

    const upiBadVpa = await upi.verifyPayment({
      orderId: "ORD-TEST-1001",
      gatewayPaymentId: upiOrder.gatewayOrderId,
      gatewaySignature: upiOrder.clientSecret,
      amountCents: 53540,
      rawPayload: { upiId: "not-a-upi" },
    });
    assert.equal(upiBadVpa.success, false);

    // 2. Demo Card: valid HMAC + last4 succeeds; missing last4 fails
    const card = paymentRegistry.getProvider("demo_card");
    const cardOrder = await card.createOrder(baseInput("demo_card", 53540));
    const cardOk = await card.verifyPayment({
      orderId: "ORD-TEST-1001",
      gatewayPaymentId: cardOrder.gatewayOrderId,
      gatewaySignature: cardOrder.clientSecret,
      amountCents: 53540,
      rawPayload: { last4: "4242", brand: "Visa (Demo)" },
    });
    assert.equal(cardOk.success, true);

    const cardBad = await card.verifyPayment({
      orderId: "ORD-TEST-1001",
      gatewayPaymentId: cardOrder.gatewayOrderId,
      gatewaySignature: cardOrder.clientSecret,
      amountCents: 53540,
      rawPayload: { last4: "12" },
    });
    assert.equal(cardBad.success, false);

    // 3. Cash on Theatre: valid HMAC succeeds; missing signature stays pending
    const cash = paymentRegistry.getProvider("cash_on_event");
    const cashOrder = await cash.createOrder(baseInput("cash_on_event", 53540));
    const cashPending = await cash.verifyPayment({
      orderId: "ORD-TEST-1001",
      gatewayPaymentId: cashOrder.gatewayOrderId,
      amountCents: 53540,
    });
    assert.equal(cashPending.success, false);
    assert.equal(cashPending.status, "pending");

    const cashOk = await cash.verifyPayment({
      orderId: "ORD-TEST-1001",
      gatewayPaymentId: cashOrder.gatewayOrderId,
      gatewaySignature: cashOrder.clientSecret,
      amountCents: 53540,
    });
    assert.equal(cashOk.success, true);
    assert.equal(cashOk.status, "succeeded");
  `;

  execFileSync(
    process.execPath,
    [path.join(ROOT, "node_modules/tsx/dist/cli.mjs"), "--input-type=module", "-e", inlineScript],
    {
      cwd: ROOT,
      env: { ...process.env, NODE_ENV: "test", JWT_SECRET: "test-jwt-secret-key-at-least-32-chars!" },
      stdio: "pipe",
    }
  );
});
