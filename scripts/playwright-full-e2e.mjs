import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const WEB_PORT = 4173;
const API_PORT = 3002;
const WEB_URL = `http://localhost:${WEB_PORT}`;
const API_URL = `http://localhost:${API_PORT}`;
const MAILPIT_URL = process.env.MAILPIT_URL || "http://127.0.0.1:8025";
const MINIO_ENDPOINT = process.env.S3_ENDPOINT || "http://127.0.0.1:9000";
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/reposphere";
const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";
const SMTP_URL = process.env.SMTP_URL || "smtp://127.0.0.1:1025";
const S3_BUCKET = process.env.S3_BUCKET || "reposphere-local";

function resolveBackendDir() {
  const configured = process.env.REPOSPHERE_BACKEND_DIR?.trim();
  const candidates = [
    configured ? path.resolve(configured) : null,
    path.resolve(process.cwd(), "backend"),
    path.resolve(process.cwd(), "../VCS-Backend"),
  ].filter(Boolean);

  for (const dir of candidates) {
    if (
      fs.existsSync(path.join(dir, "dist/src/server.js")) &&
      fs.existsSync(path.join(dir, "cli/dist/cli.js"))
    ) {
      return dir;
    }
  }
  throw new Error(
    `Could not locate built VCS-Backend in: ${candidates.join(", ")}. Set REPOSPHERE_BACKEND_DIR.`
  );
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function waitForHttp(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry until server listens
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url} within ${timeoutMs}ms`);
}

async function ensureMinioBucket(backendDir) {
  const sdkEntry = path.join(
    backendDir,
    "node_modules/@aws-sdk/client-s3/dist-cjs/index.js"
  );
  const s3Mod = await import(pathToFileURL(sdkEntry).href);
  const { S3Client, CreateBucketCommand } = s3Mod;
  const client = new S3Client({
    region: "us-east-1",
    endpoint: MINIO_ENDPOINT,
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "minioadmin",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "minioadmin",
    },
  });
  try {
    await client.send(new CreateBucketCommand({ Bucket: S3_BUCKET }));
  } catch (err) {
    const code = err?.Code || err?.name || "";
    if (code !== "BucketAlreadyOwnedByYou" && code !== "BucketAlreadyExists") {
      throw err;
    }
  }
}

async function waitForMailpitToken(email, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const res = await fetch(`${MAILPIT_URL}/api/v1/messages`);
    if (res.ok) {
      const data = await res.json();
      const match = (data.messages || []).find((m) =>
        (m.To || []).some((to) => (to.Address || "").toLowerCase() === email.toLowerCase())
      );
      if (match) {
        const msgRes = await fetch(`${MAILPIT_URL}/api/v1/message/${match.ID}`);
        const msg = await msgRes.json();
        const body = msg.Text || msg.HTML || "";
        const tokenMatch = body.match(/token=([A-Za-z0-9._-]+)/);
        if (tokenMatch?.[1]) {
          return tokenMatch[1];
        }
      }
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Verification email not found in Mailpit for ${email}`);
}

async function main() {
  const backendDir = resolveBackendDir();
  await ensureMinioBucket(backendDir);

  const apiEnv = {
    ...process.env,
    NODE_ENV: "development",
    PORT: String(API_PORT),
    APP_URL: WEB_URL,
    API_URL,
    CORS_ORIGINS: WEB_URL,
    MONGODB_URI,
    JWT_ACCESS_SECRET: "ci-e2e-jwt-access-secret-minimum-32-chars",
    REFRESH_TOKEN_PEPPER: "ci-e2e-refresh-token-pepper-minimum-32-chars",
    S3_BUCKET,
    S3_REGION: "us-east-1",
    S3_ENDPOINT: MINIO_ENDPOINT,
    AWS_ACCESS_KEY_ID: "minioadmin",
    AWS_SECRET_ACCESS_KEY: "minioadmin",
    REDIS_URL,
    SMTP_URL,
    SES_FROM: "no-reply@reposphere.local",
  };

  const apiProc = spawn(process.execPath, ["dist/src/server.js"], {
    cwd: backendDir,
    env: apiEnv,
    stdio: "inherit",
    detached: true,
  });
  apiProc.unref();

  const viteBin = path.resolve(process.cwd(), "node_modules/vite/bin/vite.js");
  const previewProc = spawn(
    process.execPath,
    [viteBin, "preview", "--host", "localhost", "--port", String(WEB_PORT), "--strictPort"],
    {
      cwd: process.cwd(),
      stdio: "ignore",
      detached: true,
    }
  );
  previewProc.unref();

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "reposphere-full-e2e-"));
  const repoDir = path.join(workDir, "cli-repo");
  const configDir = path.join(workDir, "cli-config");
  fs.mkdirSync(path.join(repoDir, "src"), { recursive: true });
  fs.mkdirSync(configDir, { recursive: true });

  let browser;
  try {
    await waitForHttp(`${API_URL}/healthz`);
    await waitForHttp(`${WEB_URL}/login`);

    const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const username = `e2e-${suffix}`;
    const email = `e2e_${suffix}@example.com`;
    const password = "Strong!E2ePassword2026";
    const repoName = `e2e-repo-${suffix}`;
    const commitMessage = `e2e: verify full push and commit view (${suffix})`;

    const consoleErrors = [];
    const pageErrors = [];

    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(String(err)));

    // 1. Register a new account via UI
    await page.goto(`${WEB_URL}/register`, { waitUntil: "networkidle" });
    await page.fill("#register-username", username);
    await page.fill("#register-email", email);
    await page.fill("#register-password", password);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${WEB_URL}/`, { timeout: 15000 });

    // Confirm zero persistent token storage
    const storageCounts = await page.evaluate(() => ({
      local: window.localStorage.length,
      session: window.sessionStorage.length,
    }));
    assert(storageCounts.local === 0, `Expected empty localStorage, got ${storageCounts.local}`);
    assert(
      storageCounts.session === 0,
      `Expected empty sessionStorage, got ${storageCounts.session}`
    );

    // 2. Verify email via Mailpit token and confirm URL token stripping
    const verifyToken = await waitForMailpitToken(email);
    await page.goto(`${WEB_URL}/verify-email?token=${encodeURIComponent(verifyToken)}`, {
      waitUntil: "networkidle",
    });
    await page.getByText(/Your email address is verified/i).waitFor({ timeout: 15000 });
    const strippedSearch = await page.evaluate(() => window.location.search);
    assert(strippedSearch === "", `Expected empty query string after verification, got '${strippedSearch}'`);

    // 3. Create a personal access token with repo:write scope
    await page.goto(`${WEB_URL}/settings/tokens`, { waitUntil: "networkidle" });
    await page.getByLabel("Token note").fill(`e2e-cli-token-${suffix}`);
    await page.getByLabel(/repo:write/i).check();
    await page.click('button:has-text("Generate token")');
    await page.waitForSelector('[data-testid="pat-reveal-value"] span', { timeout: 15000 });
    const rawPat = (await page.textContent('[data-testid="pat-reveal-value"] span'))?.trim() || "";
    assert(rawPat.startsWith("rsp_"), `Expected PAT starting with rsp_, got '${rawPat.slice(0, 8)}'`);
    await page.click('button:has-text("Done")');

    // 4. Create a repository at /new
    await page.goto(`${WEB_URL}/new`, { waitUntil: "networkidle" });
    await page.fill("#repo-name", repoName);
    await page.fill("#repo-description", "Full-flow Playwright E2E repository");
    await page.click('button[type="submit"]');
    await page.waitForURL(`${WEB_URL}/${username}/${repoName}`, { timeout: 15000 });
    await page.getByText("Empty repository").waitFor({ timeout: 10000 });

    // 5. Push a real commit via the bundled RepoSphere CLI
    fs.writeFileSync(path.join(repoDir, "README.md"), `# ${repoName}\n\nVerified in CI.\n`);
    fs.writeFileSync(
      path.join(repoDir, "src/index.ts"),
      `export const verifiedByE2e = true;\nexport const runId = "${suffix}";\n`
    );

    const cliEntry = path.join(backendDir, "cli/dist/cli.js");
    const cliEnv = {
      ...process.env,
      REPOSPHERE_CONFIG_DIR: configDir,
    };

    execFileSync(process.execPath, [cliEntry, "login", "--api", API_URL, "--token-stdin"], {
      cwd: repoDir,
      env: cliEnv,
      input: `${rawPat}\n`,
      stdio: ["pipe", "inherit", "inherit"],
    });
    execFileSync(
      process.execPath,
      [cliEntry, "init", "--remote", `${API_URL}/${username}/${repoName}`, "--branch", "main"],
      { cwd: repoDir, env: cliEnv, stdio: "inherit" }
    );
    execFileSync(process.execPath, [cliEntry, "add", "."], {
      cwd: repoDir,
      env: cliEnv,
      stdio: "inherit",
    });
    execFileSync(process.execPath, [cliEntry, "commit", "-m", commitMessage], {
      cwd: repoDir,
      env: cliEnv,
      stdio: "inherit",
    });
    execFileSync(process.execPath, [cliEntry, "push", "main"], {
      cwd: repoDir,
      env: cliEnv,
      stdio: "inherit",
    });

    // 6. Reload repository page in Playwright and inspect the pushed commit
    await page.goto(`${WEB_URL}/${username}/${repoName}`, { waitUntil: "networkidle" });
    await page.getByText("README.md").first().waitFor({ timeout: 15000 });
    await page.click('button[role="tab"]:has-text("Commits")');
    await page.getByText(commitMessage).first().waitFor({ timeout: 15000 });
    await page.click('button:has-text("Inspect")');
    await page.getByText("src/index.ts").first().waitFor({ timeout: 15000 });

    await context.close();

    assert(consoleErrors.length === 0, `Console errors observed: ${consoleErrors.join("; ")}`);
    assert(pageErrors.length === 0, `Page errors observed: ${pageErrors.join("; ")}`);

    console.log(
      `Playwright full-flow E2E passed (${username}/${repoName}, commit '${commitMessage}').`
    );
  } finally {
    if (browser) await browser.close();
    fs.rmSync(workDir, { recursive: true, force: true });
    for (const proc of [previewProc, apiProc]) {
      if (proc?.pid) {
        try {
          process.kill(-proc.pid, "SIGKILL");
        } catch {
          try {
            proc.kill("SIGKILL");
          } catch {
            // already exited
          }
        }
      }
    }
  }
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
