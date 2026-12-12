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
