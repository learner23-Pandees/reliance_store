import { defineConfig } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const runId =
  process.env.VALIDATION_RUN_ID ??
  new Date().toISOString().replace(/[:.]/g, "-");
process.env.VALIDATION_RUN_ID = runId;

const baseURL =
  process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173";
const apiBaseURL =
  process.env.PLAYWRIGHT_API_URL ?? "http://localhost:8000";
const frontendPort = new URL(baseURL).port || "5173";
const backendPort = new URL(apiBaseURL).port || "8000";

function isLoopback(value) {
  const { hostname } = new URL(value);
  return ["127.0.0.1", "localhost", "::1", "[::1]"].includes(hostname);
}

for (const [label, value] of [
  ["PLAYWRIGHT_BASE_URL", baseURL],
  ["PLAYWRIGHT_API_URL", apiBaseURL],
]) {
  if (!isLoopback(value) && process.env.STORE_VALIDATION_TARGET !== "isolated") {
    throw new Error(
      `${label} must use a loopback host unless STORE_VALIDATION_TARGET=isolated.`,
    );
  }
}

const artifactDirectory = process.env.VALIDATION_ARTIFACT_DIR
  ? path.resolve(process.env.VALIDATION_ARTIFACT_DIR)
  : path.resolve(process.cwd(), "..", "validation", "runs", runId);
process.env.VALIDATION_ARTIFACT_DIR = artifactDirectory;

let grepInvert;
if (process.env.VALIDATION_RESUME_STATE) {
  const resumeState = JSON.parse(
    fs.readFileSync(process.env.VALIDATION_RESUME_STATE, "utf8"),
  );
  const completedTitles = Object.entries(resumeState.cases ?? {})
    .filter(([, result]) => result.status === "passed")
    .map(([caseId]) => caseId.split(" > ").pop())
    .filter(Boolean);
  if (completedTitles.length) {
    const escapedTitles = completedTitles.map((title) =>
      title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    );
    grepInvert = new RegExp(`(?:${escapedTitles.join("|")})`);
  }
}

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  grepInvert,
  webServer: [
    {
      command: `python -m uvicorn app.main:app --host 127.0.0.1 --port ${backendPort}`,
      cwd: path.resolve(process.cwd(), "..", "backend"),
      url: new URL("/health", apiBaseURL).toString(),
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      env: {
        ...process.env,
        CORS_ALLOWED_ORIGINS: new URL(baseURL).origin,
      },
    },
    {
      command: `npm run dev -- --host 127.0.0.1 --port ${frontendPort} --strictPort`,
      cwd: process.cwd(),
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      env: {
        ...process.env,
        VITE_API_BASE_URL: apiBaseURL,
      },
    },
  ],
  reporter: [["list"], ["./e2e/state-reporter.js"]],
  outputDir: path.join(artifactDirectory, "playwright-output"),
  use: {
    baseURL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: "retain-on-failure",
  },
});
