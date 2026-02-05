#!/usr/bin/env ts-node
/**
 * Demo traffic generator for SCRUM-18 (no axios)
 *
 * Usage:
 *   npm run demo:traffic
 *   npm run demo:traffic -- --requests=50 --schools=5 --delay=50
 */

import "dotenv/config";

const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:3001";
const API_KEY = process.env.API_KEY || "dev-key-123"; // Use your actual dev API key

type TrafficConfig = {
  requests: number;
  schools: number;
  delay: number; // ms between requests
};

const ENDPOINTS = [
  "/courses",
  "/users?role=teacher",
  "/assignments",
  "/grades",
  "/submissions",
  "/connections",
];

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function getDevToken(schoolId: string): Promise<string> {
  const url = new URL("/auth/dev/token", API_BASE_URL);
  url.searchParams.set("sub", "demo_user");
  url.searchParams.set("role", "admin");
  url.searchParams.set("level", "school");
  url.searchParams.set("orgId", "org_1");
  url.searchParams.set("schoolId", schoolId);

  const res = await fetch(url, { method: "GET" });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Failed to get dev token (${res.status}): ${txt}`);
  }
  const data = (await res.json()) as any;
  if (!data?.token) {
    throw new Error("Token missing in /auth/dev/token response");
  }
  return data.token as string;
}

async function makeRequest(endpoint: string, token: string): Promise<void> {
  const url = new URL(endpoint, API_BASE_URL).toString();

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Api-Key": API_KEY,
      },
    });

    // We only care about generating traffic; ignore most errors
    if (!res.ok && res.status !== 401 && res.status !== 404) {
      const msg = await res.text().catch(() => "");
      // eslint-disable-next-line no-console
      console.error(`Error calling ${endpoint}: ${res.status} ${msg}`);
    }
  } catch (err: any) {
    // Network/other error; ignore but log briefly
    if (process.env.DEBUG_TRAFFIC === "1") {
      // eslint-disable-next-line no-console
      console.error(`Request failed for ${endpoint}:`, err?.message || err);
    }
  }
}

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function generateTraffic(config: TrafficConfig): Promise<void> {
  console.log("🚀 Starting demo traffic generator...");
  console.log(`   Requests: ${config.requests}`);
  console.log(`   Schools:  ${config.schools}`);
  console.log(`   Delay:    ${config.delay}ms\n`);

  // Generate school IDs
  const schools = Array.from({ length: config.schools }, (_, i) => `school_${i + 1}`);

  // Obtain tokens (one per school)
  console.log("🔑 Obtaining auth tokens...");
  const tokens: Record<string, string> = {};
  for (const schoolId of schools) {
    tokens[schoolId] = await getDevToken(schoolId);
    console.log(`   ✓ Token for ${schoolId}`);
  }

  console.log("\n📊 Generating traffic...\n");

  for (let i = 0; i < config.requests; i++) {
    const school = randomElement(schools);
    const endpoint = randomElement(ENDPOINTS);
    const token = tokens[school];

    await makeRequest(endpoint, token);

    process.stdout.write(`\r   [${i + 1}/${config.requests}] ${school} → ${endpoint}`);

    if (config.delay > 0) {
      await sleep(config.delay);
    }
  }

  console.log("\n\n✅ Demo traffic generation complete!");
  console.log("   Check your usage graph - data should appear within 1 minute.");
}

function parseArgs(): TrafficConfig {
  const args = process.argv.slice(2);
  const cfg: TrafficConfig = {
    requests: 100,
    schools: 3,
    delay: 100,
  };

  for (const arg of args) {
    const [k, v] = arg.replace(/^--/, "").split("=");
    if (k === "requests" && v) cfg.requests = parseInt(v, 10);
    if (k === "schools" && v) cfg.schools = parseInt(v, 10);
    if (k === "delay" && v) cfg.delay = parseInt(v, 10);
  }

  return cfg;
}

// Run
const config = parseArgs();
generateTraffic(config).catch((error) => {
  console.error("\n❌ Error generating traffic:", error);
  process.exit(1);
});
