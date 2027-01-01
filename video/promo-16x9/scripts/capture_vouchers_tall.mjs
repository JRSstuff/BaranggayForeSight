import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const APP_ROOT = "c:\\Users\\BeboyPC\\Downloads\\innovatehack\\barangay-foresight";
const OUT_APP = path.join(APP_ROOT, "video", "promo-16x9", "assets", "app");
const TARGETS_PATH = path.join(APP_ROOT, "video", "promo-16x9", "data", "targets.json");
const PORT = 3097;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getFreePort() {
  return new Promise((res) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => res(p)); }); });
}
async function waitSrv(url) {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(url); if (r.ok) return; } catch {}
    await sleep(300);
  }
  throw new Error("server timeout");
}
class Cdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl); this.id = 1; this.p = new Map();
    this.ready = new Promise((res) => this.ws.addEventListener("open", res));
    this.ws.addEventListener("message", (e) => {
      const m = JSON.parse(String(e.data));
      if (m.id && this.p.has(m.id)) { const fn = this.p.get(m.id); this.p.delete(m.id); fn(m.result); }
    });
  }
  async send(method, params = {}) {
    await this.ready; const id = this.id++;
    return new Promise((res) => { this.p.set(id, res); this.ws.send(JSON.stringify({ id, method, params })); });
  }
  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    return r?.result?.value;
  }
}

async function main() {
  const srv = spawn("cmd.exe", ["/c", "node", "node_modules\\next\\dist\\bin\\next", "start", "-H", "127.0.0.1", "-p", String(PORT)], { cwd: APP_ROOT, stdio: "ignore" });
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), "bf-tall-"));
  let chromeProc;
  try {
    await waitSrv(BASE_URL);
    await fetch(`${BASE_URL}/api/demo/reset`, { method: "POST" });
    await sleep(400);

    const dport = await getFreePort();
    chromeProc = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-sandbox", "--window-size=1280,1400", `--user-data-dir=${userDir}`, `--remote-debugging-port=${dport}`, "about:blank"], { stdio: "ignore" });
    await sleep(1000);
    const list = await (await fetch(`http://127.0.0.1:${dport}/json/list`)).json();
    const c = new Cdp((list.find((t) => t.type === "page") || list[0]).webSocketDebuggerUrl);
    await c.send("Page.enable");
    await c.send("Runtime.enable");
    await c.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 1240, deviceScaleFactor: 2, mobile: false });

    // 1. Tall /vouchers BEFORE amend (both Edit laptop budget AND DV-2026-014 in one sheet!)
    await c.send("Page.navigate", { url: `${BASE_URL}/vouchers` });
    await sleep(2200);
    await c.eval(`document.querySelectorAll('[data-splash], .bf-splash').forEach(el => el.remove())`);
    await sleep(300);
    const vRects = await c.eval(`(() => {
      const rectOf = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left*10)/10, y: Math.round(r.top*10)/10, w: Math.round(r.width*10)/10, h: Math.round(r.height*10)/10 }; };
      const editBtn = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').toLowerCase().includes('edit laptop'));
      const dv014 = [...document.querySelectorAll('tr')].find((r) => (r.textContent || '').includes('DV-2026-014'));
      const dv014Cells = dv014 ? [...dv014.querySelectorAll('td')].map(rectOf) : [];
      return { editLaptopBtn: rectOf(editBtn), dv014Row: rectOf(dv014), dv014Cells, dv014Text: dv014 ? dv014.innerText : null };
    })()`);
    const s1 = await c.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(OUT_APP, "02-vouchers-full.png"), Buffer.from(s1.data, "base64"));
    console.log("Captured 02-vouchers-full.png", JSON.stringify(vRects));

    // 2. Measure exact /ledger banner & Q2 row at 1280x800
    await c.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 2, mobile: false });
    await c.send("Page.navigate", { url: `${BASE_URL}/ledger` });
    await sleep(1800);
    await c.eval(`document.querySelectorAll('[data-splash], .bf-splash').forEach(el => el.remove())`);
    await sleep(200);
    const lRects = await c.eval(`(() => {
      const rectOf = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left*10)/10, y: Math.round(r.top*10)/10, w: Math.round(r.width*10)/10, h: Math.round(r.height*10)/10 }; };
      const banner = [...document.querySelectorAll('main div')].find((d) => (d.textContent || '').includes('All records intact') && String(d.className || '').includes('rounded-2xl') && d.getBoundingClientRect().height < 140 && d.getBoundingClientRect().height > 55);
      const q2 = [...document.querySelectorAll('tr')].find((r) => (r.textContent || '').includes('BFR-A7-2026-Q2'));
      const q2Badge = q2 ? [...q2.querySelectorAll('span')].find((s) => (s.textContent || '').includes('Intact')) : null;
      return { ledgerBanner: rectOf(banner), ledgerQ2Row: rectOf(q2), ledgerQ2Badge: rectOf(q2Badge) };
    })()`);
    console.log("Measured /ledger:", JSON.stringify(lRects));

    // 3. Measure exact /assistant language bar buttons at 1280x800
    await c.send("Page.navigate", { url: `${BASE_URL}/assistant` });
    await sleep(1800);
    await c.eval(`document.querySelectorAll('[data-splash], .bf-splash').forEach(el => el.remove())`);
    await sleep(200);
    const aRects = await c.eval(`(() => {
      const rectOf = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left*10)/10, y: Math.round(r.top*10)/10, w: Math.round(r.width*10)/10, h: Math.round(r.height*10)/10 }; };
      const byExact = (txt) => [...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === txt);
      const en = byExact('English');
      const ceb = byExact('Bisaya');
      const tl = byExact('Tagalog');
      const wrap = en ? en.parentElement : null;
      return { langWrap: rectOf(wrap), en: rectOf(en), ceb: rectOf(ceb), tl: rectOf(tl) };
    })()`);
    console.log("Measured /assistant langs:", JSON.stringify(aRects));

    // Merge into targets.json
    const targets = JSON.parse(fs.readFileSync(TARGETS_PATH, "utf8"));
    targets.vouchersFull = vRects;
    targets.ledgerLive = lRects;
    targets.assistantLangs = aRects;
    fs.writeFileSync(TARGETS_PATH, JSON.stringify(targets, null, 2), "utf8");
    console.log("Updated targets.json");
  } finally {
    try { chromeProc?.kill("SIGKILL"); } catch {}
    spawn("taskkill", ["/PID", String(srv.pid), "/T", "/F"], { stdio: "ignore" });
    try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
    process.exit(0);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
