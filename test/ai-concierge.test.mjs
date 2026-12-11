import test from "node:test";
import path from "path";
import { execFileSync } from "child_process";

const ROOT = process.cwd();

test("AI Concierge: NLU intent, budget/city/timeframe parsing, and multi-turn context", () => {
  const inlineScript = `
    import assert from "node:assert/strict";
    import { AIService } from "./src/lib/ai-service";

    // 1. Emoji + quick prompts
    const q1 = AIService.parseConciergeQuery("🎸 Find live music shows");
    assert.equal(q1.intent, "event_search");
    assert.equal(q1.category, "Music");
    assert.deepEqual(q1.tokens, []);

    const q2 = AIService.parseConciergeQuery("😂 Stand-up comedy nearby");
    assert.equal(q2.intent, "event_search");
    assert.equal(q2.category, "Comedy");
    assert.deepEqual(q2.tokens, []);

    // 2. City + budget + category
    const q3 = AIService.parseConciergeQuery("Movies in Surat under 500");
    assert.equal(q3.intent, "event_search");
    assert.equal(q3.category, "Movies");
    assert.equal(q3.city, "Surat");
    assert.equal(q3.maxPriceCents, 50000);

    // 3. Free + weekend
    const q4 = AIService.parseConciergeQuery("Free events this weekend");
    assert.equal(q4.intent, "event_search");
    assert.equal(q4.maxPriceCents, 0);
    assert.equal(q4.timeframe, "weekend");

    // 4. Multi-turn refinement inherits previous category
    const q5 = AIService.parseConciergeQuery("in surat under 1000", [
      { role: "user", text: "Find live music shows" },
      { role: "assistant", text: "Found 3 great options." },
    ]);
    assert.equal(q5.intent, "event_search");
    assert.equal(q5.category, "Music");
    assert.equal(q5.city, "Surat");
    assert.equal(q5.maxPriceCents, 100000);
    assert.equal(q5.inheritedFromHistory, true);

    // 5. Hinglish budget query
    const q6 = AIService.parseConciergeQuery("sasta comedy show surat me");
    assert.equal(q6.category, "Comedy");
    assert.equal(q6.city, "Surat");
    assert.equal(q6.sortBy, "price_asc");

    // 6. Policy & booking intents vs event search
    assert.equal(AIService.parseConciergeQuery("🔄 How do ticket refunds work?").intent, "policy_refund");
    const seatsParse = AIService.parseConciergeQuery("💺 How to book specific seats?");
    assert.equal(seatsParse.intent, "policy_seats");
    assert.match(AIService.buildPolicyReply("policy_seats").reply, /10-minute/);
    assert.equal(AIService.parseConciergeQuery("🎟️ Show my bookings").intent, "my_bookings");
    assert.equal(AIService.parseConciergeQuery("find movie tickets").intent, "event_search");
    assert.equal(AIService.parseConciergeQuery("find movie tickets").category, "Movies");
  `;

  execFileSync(
    process.execPath,
    [path.join(ROOT, "node_modules/tsx/dist/cli.mjs"), "--input-type=module", "-e", inlineScript],
    {
      cwd: ROOT,
      env: { ...process.env, NODE_ENV: "test" },
      stdio: "pipe",
    }
  );
});

test("Proxy CSRF: Allows same-origin mobile/LAN host while blocking cross-site mutations", () => {
  const inlineScript = `
    import assert from "node:assert/strict";
    import { NextRequest } from "next/server";
    import { proxy } from "./src/proxy";

    // 1. Mobile / LAN IP same-origin POST must succeed (not 403)
    const sameOriginLan = new NextRequest("http://192.168.1.25:3000/api/ai/chatbot", {
      method: "POST",
      headers: {
        origin: "http://192.168.1.25:3000",
        host: "192.168.1.25:3000",
        "sec-fetch-site": "same-origin",
        "content-type": "application/json",
      },
    });
    const res1 = proxy(sameOriginLan);
    assert.notEqual(res1.status, 403);

    // 2. Same-origin HTTPS preview domain without NEXT_PUBLIC_APP_URL match must succeed
    const sameOriginHttps = new NextRequest("https://gatherly-preview.vercel.app/api/ai/chatbot", {
      method: "POST",
      headers: {
        origin: "https://gatherly-preview.vercel.app",
        host: "gatherly-preview.vercel.app",
        "sec-fetch-site": "same-origin",
      },
    });
    const res2 = proxy(sameOriginHttps);
    assert.notEqual(res2.status, 403);

    // 3. Cross-site CSRF attempt MUST remain blocked with 403
    const crossSite = new NextRequest("http://192.168.1.25:3000/api/ai/chatbot", {
      method: "POST",
      headers: {
        origin: "https://evil.example",
        host: "192.168.1.25:3000",
        "sec-fetch-site": "cross-site",
      },
    });
    const res3 = proxy(crossSite);
    assert.equal(res3.status, 403);

    // 4. Cross-origin without Sec-Fetch-Site MUST remain blocked with 403
    const crossOriginNoFetchSite = new NextRequest("http://192.168.1.25:3000/api/ai/chatbot", {
      method: "POST",
      headers: {
        origin: "https://evil.example",
        host: "192.168.1.25:3000",
      },
    });
    const res4 = proxy(crossOriginNoFetchSite);
    assert.equal(res4.status, 403);
  `;

  execFileSync(
    process.execPath,
    [path.join(ROOT, "node_modules/tsx/dist/cli.mjs"), "--input-type=module", "-e", inlineScript],
    {
      cwd: ROOT,
      env: { ...process.env, NODE_ENV: "production", NEXT_PUBLIC_APP_URL: "http://localhost:3000" },
      stdio: "pipe",
    }
  );
});
