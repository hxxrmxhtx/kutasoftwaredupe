import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { isAllowed, parseRobots, type RobotsRules } from "./robots";

/**
 * Polite, resumable page fetcher.
 * - Checks robots.txt for every host before the first request (unreachable robots.txt
 *   = stop, not "allow everything"; a 404 means no rules).
 * - Throttles per host: at least `minIntervalMs` (default 1000 ms, i.e. 1 req/s)
 *   or the site's Crawl-delay, whichever is longer.
 * - Caches every body on disk (scripts/.cache/pages) with its URL, status, time and
 *   licence note, so re-parsing never hits the server again.
 * Pages can be rendered with Playwright for JS-built math (see render()).
 */
export const USER_AGENT = "PracticeProblemBot/0.1 (open-source worksheet generator; polite crawler)";

export interface CachedPage {
  url: string;
  status: number;
  fetchedAt: string;
  contentType: string;
  license?: string;
  rendered: boolean;
  bodyFile: string;
}

export interface FetcherOptions {
  cacheDir?: string;
  minIntervalMs?: number;
  /** Injected for tests. */
  fetchImpl?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  log?: (msg: string) => void;
}

export class RobotsDisallowed extends Error {}

export class PoliteFetcher {
  private robots = new Map<string, RobotsRules>();
  private nextSlot = new Map<string, number>();
  private readonly cacheDir: string;
  private readonly minIntervalMs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly log: (msg: string) => void;
  requests = 0;

  constructor(opts: FetcherOptions = {}) {
    this.cacheDir = opts.cacheDir ?? "scripts/.cache/pages";
    this.minIntervalMs = opts.minIntervalMs ?? 1000;
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.now = opts.now ?? Date.now;
    this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.log = opts.log ?? ((m) => console.log(m));
    fs.mkdirSync(this.cacheDir, { recursive: true });
  }

  private key(url: string, rendered: boolean): string {
    return crypto.createHash("sha1").update(`${rendered ? "r:" : ""}${url}`).digest("hex");
  }

  cached(url: string, rendered = false): { meta: CachedPage; body: string } | null {
    const metaFile = path.join(this.cacheDir, `${this.key(url, rendered)}.json`);
    if (!fs.existsSync(metaFile)) return null;
    const meta = JSON.parse(fs.readFileSync(metaFile, "utf8")) as CachedPage;
    return { meta, body: fs.readFileSync(path.join(this.cacheDir, meta.bodyFile), "utf8") };
  }

  private store(url: string, rendered: boolean, status: number, contentType: string, body: string | Buffer, license?: string): CachedPage {
    const k = this.key(url, rendered);
    const ext = /pdf/.test(contentType) ? "pdf" : "html";
    const meta: CachedPage = { url, status, fetchedAt: new Date(this.now()).toISOString(), contentType, license, rendered, bodyFile: `${k}.${ext}` };
    fs.writeFileSync(path.join(this.cacheDir, meta.bodyFile), body);
    fs.writeFileSync(path.join(this.cacheDir, `${k}.json`), JSON.stringify(meta, null, 1));
    return meta;
  }

  /** Wait for this host's next free slot (1 req/s or Crawl-delay). */
  private async throttle(host: string): Promise<void> {
    const rules = this.robots.get(host);
    const interval = Math.max(this.minIntervalMs, (rules?.crawlDelaySeconds ?? 0) * 1000);
    const now = this.now();
    const slot = Math.max(now, this.nextSlot.get(host) ?? 0);
    this.nextSlot.set(host, slot + interval);
    if (slot > now) await this.sleep(slot - now);
  }

  async rules(origin: string): Promise<RobotsRules> {
    const host = new URL(origin).host;
    const known = this.robots.get(host);
    if (known) return known;
    const robotsUrl = new URL("/robots.txt", origin).toString();
    let txt = "";
    const hit = this.cached(robotsUrl);
    if (hit) txt = hit.meta.status === 200 ? hit.body : "";
    else {
      await this.throttle(host);
      this.requests++;
      const res = await this.fetchImpl(robotsUrl, { headers: { "user-agent": USER_AGENT } });
      if (res.status >= 500) throw new RobotsDisallowed(`robots.txt unavailable (${res.status}) for ${host}; not crawling`);
      txt = res.status === 200 ? await res.text() : "";
      this.store(robotsUrl, false, res.status, res.headers.get("content-type") ?? "text/plain", txt);
    }
    const rules = parseRobots(txt, USER_AGENT);
    this.robots.set(host, rules);
    // Space the first page request by the site's Crawl-delay, not only our default.
    if (!hit && rules.crawlDelaySeconds) {
      const extra = rules.crawlDelaySeconds * 1000 - this.minIntervalMs;
      if (extra > 0) this.nextSlot.set(host, (this.nextSlot.get(host) ?? this.now()) + extra);
    }
    return rules;
  }

  async assertAllowed(url: string): Promise<void> {
    const u = new URL(url);
    if (u.protocol === "file:") return;
    const rules = await this.rules(u.origin);
    if (!isAllowed(rules, u.pathname + u.search)) throw new RobotsDisallowed(`robots.txt disallows ${url}`);
  }

  /** Fetch (or read from cache) a page or PDF. */
  async get(url: string, license?: string): Promise<{ meta: CachedPage; body: string; bytes?: Buffer }> {
    const hit = this.cached(url);
    if (hit) return hit;
    await this.assertAllowed(url);
    const u = new URL(url);
    if (u.protocol === "file:") {
      const bytes = fs.readFileSync(u);
      const type = url.endsWith(".pdf") ? "application/pdf" : "text/html";
      const meta = this.store(url, false, 200, type, bytes, license);
      return { meta, body: type === "text/html" ? bytes.toString("utf8") : "", bytes };
    }
    await this.throttle(u.host);
    this.requests++;
    this.log(`GET ${url}`);
    const res = await this.fetchImpl(url, { headers: { "user-agent": USER_AGENT, accept: "text/html,application/pdf;q=0.9,*/*;q=0.5" } });
    const contentType = res.headers.get("content-type") ?? "";
    const bytes = Buffer.from(await res.arrayBuffer());
    const meta = this.store(url, false, res.status, contentType, bytes, license);
    return { meta, body: /pdf/.test(contentType) ? "" : bytes.toString("utf8"), bytes };
  }

  /** Render a JS-heavy page in headless Chrome (playwright-core) and cache the DOM. */
  async render(url: string, license?: string, waitForSelector?: string): Promise<{ meta: CachedPage; body: string }> {
    const hit = this.cached(url, true);
    if (hit) return hit;
    await this.assertAllowed(url);
    const u = new URL(url);
    if (u.protocol !== "file:") await this.throttle(u.host);
    this.requests++;
    this.log(`RENDER ${url}`);
    const { chromium } = await import("playwright-core");
    const executablePath = [process.env.CHROME_PATH, "/opt/pw-browsers/chromium", "/usr/bin/google-chrome"].find((p) => p && fs.existsSync(p) && fs.statSync(p).isFile());
    const browser = await chromium.launch({ headless: true, executablePath, args: ["--no-sandbox"] });
    try {
      const page = await browser.newPage({ userAgent: USER_AGENT });
      const res = await page.goto(url, { waitUntil: "networkidle", timeout: 45_000 });
      if (waitForSelector) await page.waitForSelector(waitForSelector, { timeout: 15_000 }).catch(() => undefined);
      const html = await page.content();
      const meta = this.store(url, true, res?.status() ?? 200, "text/html", html, license);
      return { meta, body: html };
    } finally {
      await browser.close();
    }
  }
}
