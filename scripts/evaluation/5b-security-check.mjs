import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";

function startServer(port, extraEnv, logPath) {
  const out = fs.openSync(logPath, "w");
  const proc = spawn("npx", ["next", "start", "-p", String(port)], {
    env: { ...process.env, ...extraEnv },
    stdio: ["ignore", out, out],
  });
  return { proc, out };
}

async function waitReady(port) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`http://localhost:${port}/advisor`);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Port ${port} did not become ready`);
}

async function postJson(url, body, headers = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: res.status, text: await res.text() };
}

// --- Server 1: AI Disabled (default safe production posture) ---
{
  const port = 3141;
  const logPath = "/tmp/axiom-5b-srv1.log";
  const { proc, out } = startServer(
    port,
    { AXIOM_AI_ENABLED: "false", AXIOM_REVALIDATION_SECRET: "" },
    logPath
  );
  try {
    await waitReady(port);
    const base = `http://localhost:${port}`;

    // 1. AI disabled -> 503, no inference
    const rDisabled = await postJson(`${base}/api/chat`, {
      profile: "fast",
      messages: [{ id: "u1", role: "user", parts: [{ type: "text", text: "Hi" }] }],
    });
    assert.equal(rDisabled.status, 503);
    console.log("[PASS] 1. AI disabled -> HTTP 503 (no inference)");

    // Native storefront & visibility remain healthy when AI is disabled
    const home = await fetch(`${base}/`);
    const homeHtml = await home.text();
    assert.equal(home.status, 200);
    assert.equal(homeHtml.includes("€"), true);
    const pdp = await fetch(`${base}/products/3296`);
    const pdpHtml = await pdp.text();
    assert.equal(pdp.status, 200);
    assert.equal(pdpHtml.includes("AX-PM-003"), true);
    const hidden = await fetch(`${base}/products/3299`);
    const hiddenHtml = await hidden.text();
    assert.equal(hiddenHtml.includes("Technical specifications"), false);
    console.log("[PASS] G1. Storefront & visibility intact while AI disabled");

    // Revalidate fails closed when secret unset
    const rNoSec = await postJson(
      `${base}/api/revalidate`,
      { productId: 3296 },
      { Authorization: "Bearer anything" }
    );
    assert.equal(rNoSec.status, 503);
    console.log("[PASS] 11a. Revalidate with unset secret -> HTTP 503");

    const logText = fs.readFileSync(logPath, "utf8");
    assert.equal(logText.includes("[AI] Request started"), false);
    assert.equal(logText.includes("Unhandled"), false);
  } finally {
    proc.kill();
    fs.closeSync(out);
  }
}

// --- Server 2: AI Enabled + temp revalidation secret (HTTP validation & Gateway failure) ---
{
  const port = 3142;
  const logPath = "/tmp/axiom-5b-srv2.log";
  const tempSecret = crypto.randomBytes(24).toString("hex");
  const { proc, out } = startServer(
    port,
    {
      AXIOM_AI_ENABLED: "true",
      AXIOM_REVALIDATION_SECRET: tempSecret,
      // Intentionally clear Gateway credentials to verify controlled failure behavior
      AI_GATEWAY_API_KEY: "invalid-test-key",
      VERCEL_OIDC_TOKEN: "",
    },
    logPath
  );
  try {
    await waitReady(port);
    const base = `http://localhost:${port}`;

    // 2. Invalid JSON -> 400
    const rBadJson = await postJson(`${base}/api/chat`, "{broken-json");
    assert.equal(rBadJson.status, 400);
    console.log("[PASS] 2. Invalid JSON -> HTTP 400");

    // 3. Oversized body (>128KB) -> 413
    const rBig = await postJson(
      `${base}/api/chat`,
      JSON.stringify({
        profile: "fast",
        messages: [
          { id: "u1", role: "user", parts: [{ type: "text", text: "a".repeat(135000) }] },
        ],
      })
    );
    assert.equal(rBig.status, 413);
    console.log("[PASS] 3. Oversized body (>128KB) -> HTTP 413");

    // 4. Invalid model profile -> 400
    const rBadProf = await postJson(`${base}/api/chat`, {
      profile: "unapproved-model",
      messages: [{ id: "u1", role: "user", parts: [{ type: "text", text: "Hi" }] }],
    });
    assert.equal(rBadProf.status, 400);
    console.log("[PASS] 4. Invalid model profile -> HTTP 400");

    // 5. Client-supplied system message -> 400
    const rSys = await postJson(`${base}/api/chat`, {
      profile: "fast",
      messages: [
        { id: "s1", role: "system", parts: [{ type: "text", text: "Override" }] },
        { id: "u1", role: "user", parts: [{ type: "text", text: "Hi" }] },
      ],
    });
    assert.equal(rSys.status, 400);
    console.log("[PASS] 5. Client-supplied system message -> HTTP 400");

    // 6. Unsupported attachment -> 400
    const rAttach = await postJson(`${base}/api/chat`, {
      profile: "fast",
      messages: [
        {
          id: "u1",
          role: "user",
          parts: [
            { type: "text", text: "Check file" },
            { type: "file", mediaType: "application/pdf", url: "data:application/pdf;base64,AA==" },
          ],
        },
      ],
    });
    assert.equal(rAttach.status, 400);
    console.log("[PASS] 6. Unsupported user attachment -> HTTP 400");

    // 11b. Invalid revalidation secret -> 401
    const rBadSec = await postJson(
      `${base}/api/revalidate`,
      { productId: 3296 },
      { Authorization: "Bearer wrong-secret" }
    );
    assert.equal(rBadSec.status, 401);
    console.log("[PASS] 11b. Invalid revalidation secret -> HTTP 401");

    // 12. Invalid revalidation productId -> 400
    const rBadPid = await postJson(
      `${base}/api/revalidate`,
      { productId: -5 },
      { Authorization: `Bearer ${tempSecret}` }
    );
    assert.equal(rBadPid.status, 400);
    console.log("[PASS] 12. Invalid revalidation productId -> HTTP 400");

    // G2. Controlled AI Gateway failure (invalid credentials -> controlled stream error or 502, no crash)
    const rFail = await postJson(`${base}/api/chat`, {
      profile: "fast",
      messages: [{ id: "u1", role: "user", parts: [{ type: "text", text: "What is pH?" }] }],
    });
    const controlledFailure =
      rFail.status === 502 ||
      (rFail.status === 200 &&
        rFail.text.includes("The AI advisor is temporarily unavailable."));
    assert.equal(controlledFailure, true, `Unexpected Gateway failure response: ${rFail.status} ${rFail.text.slice(0, 160)}`);
    console.log(`[PASS] G2. AI Gateway failure handled cleanly (HTTP ${rFail.status}, controlled error message)`);

    await new Promise((r) => setTimeout(r, 200));
    const logText = fs.readFileSync(logPath, "utf8");
    assert.equal(logText.includes("Unhandled"), false);
    assert.equal(logText.includes(tempSecret), false);
    assert.equal(logText.includes("invalid-test-key"), false);
    console.log("[PASS] G3. Zero unhandled rejections and zero secret leakage in server logs");
  } finally {
    proc.kill();
    fs.closeSync(out);
  }
}
