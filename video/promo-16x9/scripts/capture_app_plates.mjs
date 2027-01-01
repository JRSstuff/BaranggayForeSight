/**
 * Capture 2x Retina REAL BarangayForesight website plates (desktop + mobile)
 * and measure exact DOM bounding rects for dead-center cursor clicks.
 *
 * Outputs:
 *   video/promo-16x9/assets/app/*.png
 *   video/promo-16x9/data/targets.json
 */

import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const APP_ROOT = "c:\\Users\\BeboyPC\\Downloads\\innovatehack\\barangay-foresight";
const PROJECT_DIR = path.join(APP_ROOT, "video", "promo-16x9");
const OUT_APP = path.join(PROJECT_DIR, "assets", "app");
const OUT_TARGETS = path.join(PROJECT_DIR, "data", "targets.json");
const PORT = 3099;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const CHROME_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
];

function findChrome() {
  for (const c of CHROME_CANDIDATES) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error("Chrome or Edge not found.");
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, "127.0.0.1", () => {
      const port = s.address().port;
      s.close(() => resolve(port));
    });
    s.on("error", reject);
  });
}

async function waitForServer(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await sleep(300);
  }
  throw new Error(`Timed out waiting for server at ${url}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve);
      this.ws.addEventListener("error", reject);
    });
    this.ws.addEventListener("message", (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text + " " + (res.exceptionDetails.exception?.description || ""));
    }
    return res.result?.value;
  }

  close() {
    try { this.ws.close(); } catch {}
  }
}

async function launchChrome(width, height) {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), "bf-plates-"));
  const port = await getFreePort();
  const proc = spawn(
    findChrome(),
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--no-first-run",
      "--no-default-browser-check",
      `--window-size=${width},${height + 140}`,
      `--user-data-dir=${userDir}`,
      `--remote-debugging-port=${port}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );
  const versionUrl = `http://127.0.0.1:${port}/json/version`;
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(versionUrl);
      if (r.ok) {
        const targetsRes = await fetch(`http://127.0.0.1:${port}/json/list`);
        const targets = await targetsRes.json();
        const page = targets.find((t) => t.type === "page") || targets[0];
        const client = new CdpClient(page.webSocketDebuggerUrl);
        return {
          client,
          cleanup: () => {
            client.close();
            try { proc.kill("SIGKILL"); } catch {}
            setTimeout(() => { try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {} }, 300);
          },
        };
      }
    } catch {}
    await sleep(150);
  }
  try { proc.kill("SIGKILL"); } catch {}
  throw new Error("Chrome CDP failed to launch.");
}

async function dismissSplash(client) {
  await client.eval(`(() => {
    // Wait out or hide initial splash overlay if present
    document.querySelectorAll('[data-splash], .bf-splash').forEach(el => el.remove());
  })()`);
}

async function gotoAndSettle(client, url, settleMs = 1500) {
  await client.send("Page.navigate", { url });
  await sleep(600);
  // Wait for document ready and fonts
  await client.eval(`(async () => {
    while (document.readyState !== 'complete') await new Promise(r => setTimeout(r, 50));
    await document.fonts.ready;
  })()`);
  await sleep(settleMs);
  await dismissSplash(client);
  await sleep(300);
}

async function screenshot(client, filename) {
  const shot = await client.send("Page.captureScreenshot", { format: "png" });
  const fp = path.join(OUT_APP, filename);
  fs.writeFileSync(fp, Buffer.from(shot.data, "base64"));
  console.log(`Captured ${filename} (${Math.round(Buffer.from(shot.data, "base64").length / 1024)} KB)`);
}

async function measureByScript(client, jsBody) {
  return client.eval(`(() => {
    const rectOf = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.left * 10) / 10, y: Math.round(r.top * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
    };
    const byText = (sel, text) => {
      const els = [...document.querySelectorAll(sel)];
      return els.find((e) => (e.textContent || '').trim().toLowerCase().includes(text.toLowerCase())) || null;
    };
    const byExact = (sel, text) => {
      const els = [...document.querySelectorAll(sel)];
      return els.find((e) => (e.textContent || '').trim().toLowerCase() === text.toLowerCase()) || null;
    };
    ${jsBody}
  })()`);
}

async function postJson(url, body = {}) {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const txt = await r.text();
    console.warn(`POST ${url} -> ${r.status}: ${txt.slice(0, 200)}`);
  }
  return r;
}

async function main() {
  fs.mkdirSync(OUT_APP, { recursive: true });
  fs.mkdirSync(path.dirname(OUT_TARGETS), { recursive: true });

  console.log("Starting local Next.js server on port", PORT);
  const srv = spawn(
    process.platform === "win32" ? "cmd.exe" : "npx",
    process.platform === "win32"
      ? ["/c", "node", "node_modules\\next\\dist\\bin\\next", "start", "-H", "127.0.0.1", "-p", String(PORT)]
      : ["next", "start", "-H", "127.0.0.1", "-p", String(PORT)],
    { cwd: APP_ROOT, stdio: ["ignore", "pipe", "pipe"] }
  );
  srv.stderr.on("data", (d) => {
    const s = d.toString().trim();
    if (s) console.log("[next]", s);
  });

  let chrome;
  try {
    await waitForServer(BASE_URL, 30000);
    console.log("Server ready. Resetting baseline demo data...");
    await postJson(`${BASE_URL}/api/demo/reset`);
    await sleep(400);

    chrome = await launchChrome(1280, 800);
    const { client } = chrome;
    await client.send("Page.enable");
    await client.send("Runtime.enable");
    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 800,
      deviceScaleFactor: 2,
      mobile: false,
    });

    const targets = {};

    // 1. HOME (/)
    await gotoAndSettle(client, `${BASE_URL}/`, 1800);
    targets.home = await measureByScript(client, `
      return {
        navHome: rectOf(byExact('a', 'Home')),
        navBudget: rectOf(byExact('a', 'Budget')),
        navIntake: rectOf(byExact('a', 'Add paper')),
        navRecords: rectOf(byExact('a', 'Records')),
        navAssistant: rectOf(byExact('a', 'Assistant')),
        navBrief: rectOf(byExact('a', 'Brief')),
        kpiBudget: rectOf(byText('div', 'Annual budget')?.closest('div')?.parentElement?.parentElement || byText('div', '5,118,897')),
        kpiAttention: rectOf(byText('div', 'Needs attention')?.closest('div')?.parentElement?.parentElement),
        kpiRecords: rectOf(byText('div', 'All intact')?.closest('div')?.parentElement?.parentElement),
        urgentCard: rectOf(byText('div', 'DV-2026-018 exceeds budget')?.closest('div.rounded-2xl, div.rounded-xl, article, li') || byText('h3, h4, p, div', 'DV-2026-018')),
      };
    `);
    // Refine KPI card rects accurately by scanning visible card elements
    targets.homeCards = await measureByScript(client, `
      const cards = [...document.querySelectorAll('main a, main div')].filter((el) => {
        const cls = String(el.className || '');
        const r = el.getBoundingClientRect();
        return cls.includes('rounded-') && cls.includes('border') && r.width > 180 && r.height > 80 && r.top > 120;
      });
      const findCard = (kw) => rectOf(cards.find((c) => (c.textContent || '').includes(kw)));
      return {
        budgetCard: findCard('Annual budget'),
        attentionCard: findCard('Needs attention'),
        recordsCard: findCard('All intact'),
        disclosureCard: findCard('Full disclosure'),
        urgentCard: findCard('DV-2026-018 exceeds budget'),
        fundLimitsCard: findCard('Personal Services (PS) Cap'),
      };
    `);
    await screenshot(client, "01-home.png");

    // 2. BUDGET & VOUCHERS BEFORE AMEND (/vouchers)
    await gotoAndSettle(client, `${BASE_URL}/vouchers`, 1600);
    // Scroll so laptop budget line or pending vouchers table is framed clearly
    targets.vouchersBefore = await measureByScript(client, `
      // Locate the Edit button for the laptop line (BL-CO-01)
      const editBtn = [...document.querySelectorAll('button')].find((b) => {
        const t = (b.textContent || '').toLowerCase();
        const row = b.closest('tr, div.rounded-xl, div.rounded-2xl, div.border');
        return (t.includes('edit') || t.includes('amend')) && (row?.textContent || '').toLowerCase().includes('laptop');
      }) || byText('button', 'Edit');
      const dv014 = [...document.querySelectorAll('tr')].find((r) => (r.textContent || '').includes('DV-2026-014'));
      const laptopRow = [...document.querySelectorAll('tr, div.border-b')].find((r) => (r.textContent || '').includes('BL-CO-01') || (r.textContent || '').toLowerCase().includes('1 laptop'));
      return {
        scrollY: window.scrollY,
        editBtnText: editBtn ? (editBtn.textContent || '').trim() : null,
        editLaptopBtn: rectOf(editBtn),
        laptopRow: rectOf(laptopRow),
        dv014Row: rectOf(dv014),
        dv014InView: dv014 ? dv014.getBoundingClientRect().top : null,
      };
    `);
    await screenshot(client, "02-vouchers-before.png");

    // 3. AMEND LAPTOP BUDGET 80,000 -> 65,000 AND CAPTURE /vouchers AFTER
    await postJson(`${BASE_URL}/api/budgets/BL-CO-01/amend`, {
      newAllocatedAmount: 65000,
      ordinanceRef: "Supp. Ord. No. 02 S. 2026",
      reason: "Moved part of the laptop budget to emergency health and disaster supplies",
      updatedByRole: "Sangguniang Barangay",
    });
    await gotoAndSettle(client, `${BASE_URL}/vouchers`, 1600);
    // Scroll down to frame Pending vouchers table including DV-2026-014 clearly
    await client.eval(`(() => {
      const h = [...document.querySelectorAll('h2, h3, div')].find(e => (e.textContent || '').trim() === 'Pending vouchers');
      if (h) h.scrollIntoView({ block: 'start' });
      window.scrollBy(0, -16);
    })()`);
    await sleep(300);
    targets.vouchersAfter = await measureByScript(client, `
      const dv014 = [...document.querySelectorAll('tr')].find((r) => (r.textContent || '').includes('DV-2026-014'));
      const dv014Status = dv014 ? [...dv014.querySelectorAll('span')].find((s) => (s.textContent || '').toLowerCase().includes('outdated')) : null;
      return {
        dv014Row: rectOf(dv014),
        dv014Status: rectOf(dv014Status),
        navIntake: rectOf(byExact('a', 'Add paper')),
      };
    `);
    await screenshot(client, "03-vouchers-after.png");

    // 4. ADD PAPER EMPTY (/intake)
    await gotoAndSettle(client, `${BASE_URL}/intake`, 1400);
    targets.intakeEmpty = await measureByScript(client, `
      const courtBtn = byText('button', 'Court notice') || byText('a', 'Court notice');
      const browseBtn = byExact('button', 'Browse');
      const dropZone = [...document.querySelectorAll('div')].find((d) => (d.textContent || '').includes('Drop a photo, PDF, or file') && String(d.className || '').includes('border-dashed'));
      return {
        courtNoticeBtn: rectOf(courtBtn),
        browseBtn: rectOf(browseBtn),
        dropZone: rectOf(dropZone),
      };
    `);
    await screenshot(client, "04-intake-empty.png");

    // 5. CLICK COURT NOTICE SAMPLE & CAPTURE PRIVACY CHECK (/intake)
    await client.eval(`(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').toLowerCase().includes('court notice'));
      if (btn) btn.click();
    })()`);
    await sleep(1400);
    // Scroll to show Privacy check clearly with Original & Personal info hidden side by side
    await client.eval(`(() => {
      const sec = [...document.querySelectorAll('h2, h3, div')].find(e => (e.textContent || '').trim() === 'Privacy check');
      if (sec) sec.scrollIntoView({ block: 'start' });
      window.scrollBy(0, -32);
    })()`);
    await sleep(300);
    // Dismiss toast if covering text
    await client.eval(`(() => {
      document.querySelectorAll('[role="status"], .fixed').forEach((el) => {
        if ((el.textContent || '').includes('Personal details were hidden')) el.remove();
      });
    })()`);
    await sleep(150);
    targets.intakeRedacted = await measureByScript(client, `
      const orig = [...document.querySelectorAll('div')].find((d) => (d.textContent || '').startsWith('Original') && d.getBoundingClientRect().height > 100 && d.getBoundingClientRect().width > 200);
      const hid = [...document.querySelectorAll('div')].find((d) => (d.textContent || '').startsWith('Personal info hidden') && d.getBoundingClientRect().height > 100 && d.getBoundingClientRect().width > 200);
      const priv = [...document.querySelectorAll('section, div.rounded-2xl, div.border')].find((d) => (d.textContent || '').includes('Privacy check') && (d.textContent || '').includes('Personal info hidden') && d.getBoundingClientRect().width > 600);
      return {
        privacyCard: rectOf(priv),
        originalBox: rectOf(orig),
        redactedBox: rectOf(hid),
        navRecords: rectOf(byExact('a', 'Records')),
      };
    `);
    await screenshot(client, "05-intake-redacted.png");

    // 6. RECORDS INTACT (/ledger)
    await gotoAndSettle(client, `${BASE_URL}/ledger`, 1500);
    targets.ledgerIntact = await measureByScript(client, `
      const tamperBtn = byText('button', 'Test tamper') || byText('button', 'Simulate');
      const checkAllBtn = byText('button', 'Check all');
      const banner = [...document.querySelectorAll('div')].find((d) => (d.textContent || '').includes('All records intact') && String(d.className || '').includes('rounded-'));
      return {
        testTamperBtn: rectOf(tamperBtn),
        tamperBtnText: tamperBtn ? (tamperBtn.textContent || '').trim() : null,
        checkAllBtn: rectOf(checkAllBtn),
        statusBanner: rectOf(banner),
      };
    `);
    await screenshot(client, "06-ledger-intact.png");

    // 7. TAMPER DEMO (/ledger tampered)
    await postJson(`${BASE_URL}/api/ledger/tamper-demo`, { action: "tamper" });
    await gotoAndSettle(client, `${BASE_URL}/ledger`, 1500);
    targets.ledgerTampered = await measureByScript(client, `
      const banner = [...document.querySelectorAll('div')].find((d) => (d.textContent || '').includes('File change detected') && String(d.className || '').includes('border') && d.getBoundingClientRect().height > 50);
      const restoreBtn = byText('button', 'Restore');
      const changedRow = [...document.querySelectorAll('tr')].find((r) => (r.textContent || '').includes('Changed'));
      return {
        tamperBanner: rectOf(banner),
        restoreBtn: rectOf(restoreBtn),
        changedRow: rectOf(changedRow),
        navAssistant: rectOf(byExact('a', 'Assistant')),
      };
    `);
    await screenshot(client, "07-ledger-tampered.png");
    await postJson(`${BASE_URL}/api/ledger/tamper-demo`, { action: "restore" });
    await sleep(300);

    // 8. ASSISTANT (/assistant) - trigger real voucher query
    await gotoAndSettle(client, `${BASE_URL}/assistant`, 1500);
    await client.eval(`(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').includes('Are any vouchers over budget or outdated?'));
      if (btn) btn.click();
    })()`);
    // Wait up to 18s for live/cached AI response + highlight card
    for (let i = 0; i < 36; i++) {
      const hasReply = await client.eval(`(() => (document.body.innerText || '').includes('DV-2026-018') && ((document.body.innerText || '').includes('Checked vouchers') || (document.body.innerText || '').includes('Over budget')))()`);
      if (hasReply) break;
      await sleep(500);
    }
    await sleep(700);
    targets.assistant = await measureByScript(client, `
      const userBubble = [...document.querySelectorAll('div')].find((d) => (d.textContent || '').trim() === 'Are any vouchers over budget or outdated?' && String(d.className || '').includes('rounded'));
      const checkedPill = byText('span, div', 'Checked vouchers');
      const highlightCard = [...document.querySelectorAll('div, a')].find((d) => (d.textContent || '').includes('DV-2026-018') && (d.textContent || '').includes('Over budget') && String(d.className || '').includes('border') && d.getBoundingClientRect().height > 50 && d.getBoundingClientRect().height < 200);
      return {
        userBubble: rectOf(userBubble),
        checkedPill: rectOf(checkedPill),
        highlightCard: rectOf(highlightCard),
        writeMemoTab: rectOf(byText('button', 'Write memo')),
        langBisaya: rectOf(byExact('button', 'Bisaya')),
        navBrief: rectOf(byExact('a', 'Brief')),
      };
    `);
    await screenshot(client, "08-assistant-ask.png");

    // 9. BRIEF FULL 1-PAGE A4 ENGLISH (/brief at tall viewport 1280x1320 @ 2x)
    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 1320,
      deviceScaleFactor: 2,
      mobile: false,
    });
    await gotoAndSettle(client, `${BASE_URL}/brief`, 2200);
    // Ensure English is selected
    await client.eval(`(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === 'English');
      if (btn) btn.click();
    })()`);
    await sleep(1600);
    targets.briefEn = await measureByScript(client, `
      const sheet = document.querySelector('article, section.brief-sheet, main section, main article') || [...document.querySelectorAll('main div')].find((d) => String(d.className || '').includes('border') && d.getBoundingClientRect().height > 650);
      const findH = (txt) => {
        const el = [...document.querySelectorAll('h2, h3, h4, div, p')].find((e) => (e.textContent || '').toLowerCase().includes(txt.toLowerCase()) && e.getBoundingClientRect().height < 60 && e.getBoundingClientRect().left > 240);
        return rectOf(el);
      };
      return {
        langEnBtn: rectOf(byExact('button', 'English')),
        langBisayaBtn: rectOf(byExact('button', 'Bisaya')),
        langTagalogBtn: rectOf(byExact('button', 'Tagalog')),
        savePdfBtn: rectOf(byText('button', 'Save PDF')),
        printBtn: rectOf(byText('button', 'Print')),
        briefSheet: rectOf(sheet),
        q1: findH('What is happening'),
        q2: findH('What might happen next'),
        q3: findH('What should we do now'),
      };
    `);
    await screenshot(client, "09-brief-english-full.png");

    // 10. BRIEF FULL 1-PAGE A4 BISAYA (/brief Bisaya at 1280x1320 @ 2x)
    await client.eval(`(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === 'Bisaya');
      if (btn) btn.click();
    })()`);
    for (let i = 0; i < 30; i++) {
      const ok = await client.eval(`(() => {
        const t = document.body.innerText || '';
        return t.includes('Naa tay') || t.includes('Aduna') || t.includes('mga') || t.includes('kini');
      })()`);
      if (ok) break;
      await sleep(500);
    }
    await sleep(900);
    await screenshot(client, "10-brief-bisaya-full.png");

    // 11. MOBILE BRIEF (390x844 @ 2x)
    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await gotoAndSettle(client, `${BASE_URL}/brief`, 1800);
    await screenshot(client, "11-mobile-brief.png");

    // 12. RESET DEMO & CAPTURE MOBILE HOME (390x844 @ 2x)
    await postJson(`${BASE_URL}/api/demo/reset`);
    await gotoAndSettle(client, `${BASE_URL}/`, 1600);
    await screenshot(client, "12-mobile-home.png");

    fs.writeFileSync(OUT_TARGETS, JSON.stringify(targets, null, 2), "utf8");
    console.log("Saved targets.json successfully.");
    console.log(JSON.stringify(targets, null, 2));
  } finally {
    if (chrome) chrome.cleanup();
    try { srv.kill("SIGKILL"); } catch {}
    // Also make sure child node next process on 3099 is stopped cleanly on Windows
    if (process.platform === "win32") {
      spawn("taskkill", ["/PID", String(srv.pid), "/T", "/F"], { stdio: "ignore" });
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
