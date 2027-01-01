/**
 * Deterministic headless Chrome CDP + FFmpeg renderer for saas-promo-motion (OneTake-enhanced).
 * Zero external npm dependencies (uses Node 24 built-in WebSocket + http).
 * Supports real 180-degree open-shutter motion blur when window.__motion(t0, t1) is defined.
 *
 * Usage:
 *   node capture.mjs check  <project_dir>
 *   node capture.mjs stills <project_dir> <t1,t2,...> [out_dir]
 *   node capture.mjs sheet  <project_dir> [out.jpg] [count]
 *   node capture.mjs render <project_dir> [out.mp4] [--draft] [--no-shutter]
 */

import http from "node:http";
import net from "node:net";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PYTHON_CANDIDATES = [
  process.env.SPM_PYTHON || "",
  "C:\\Users\\BeboyPC\\AppData\\Local\\Programs\\Python\\Python314\\python.exe",
  "python",
  "C:\\Users\\BeboyPC\\.faceless-shorts\\venv\\Scripts\\python.exe",
].filter(Boolean);

const CHROME_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
];

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".wav": "audio/wav",
};

function findChrome() {
  for (const c of CHROME_CANDIDATES) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error("Chrome or Edge executable not found.");
}

function findPython() {
  for (const p of PYTHON_CANDIDATES) {
    if (p === "python" || fs.existsSync(p)) return p;
  }
  return null;
}

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      const filePath = path.join(rootDir, rel);
      if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      resolve({ srv, url: `http://127.0.0.1:${addr.port}/index.html` });
    });
  });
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

async function launchChrome(chromePath, width, height) {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), "spm-cdp-"));
  const port = await getFreePort();
  const proc = spawn(
    chromePath,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      `--window-size=${width},${height + 140}`,
      `--user-data-dir=${userDir}`,
      `--remote-debugging-port=${port}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );

  let stderrBuf = "";
  proc.stderr.on("data", (c) => { stderrBuf += c.toString(); });
  proc.stdout.on("data", (c) => { stderrBuf += c.toString(); });

  const versionUrl = `http://127.0.0.1:${port}/json/version`;
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(versionUrl);
      if (r.ok) {
        const info = await r.json();
        return {
          proc,
          debugOrigin: `http://127.0.0.1:${port}`,
          cleanup: () => {
            try { proc.kill("SIGKILL"); } catch {}
            setTimeout(() => {
              try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
            }, 300);
          },
        };
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  try { proc.kill("SIGKILL"); } catch {}
  throw new Error(`Chrome DevTools did not start on port ${port}.\n${stderrBuf}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.errors = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", () => resolve());
      this.ws.addEventListener("error", (err) => reject(err));
    });
    this.ws.addEventListener("message", (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method === "Runtime.exceptionThrown") {
        const txt = msg.params?.exceptionDetails?.text || "Runtime exception";
        const desc = msg.params?.exceptionDetails?.exception?.description || "";
        this.errors.push(`${txt}: ${desc}`);
      } else if (msg.method === "Runtime.consoleAPICalled" && msg.params?.type === "error") {
        this.errors.push(`console.error: ${(msg.params.args || []).map((a) => a.value ?? a.description).join(" ")}`);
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

function startShutterBlender() {
  const py = findPython();
  const script = path.join(__dirname, "blend_shutter.py");
  if (!py || !fs.existsSync(script)) return null;
  const proc = spawn(py, [script], { stdio: ["pipe", "pipe", "inherit"] });
  const rl = readline.createInterface({ input: proc.stdout });
  const waiters = [];
  rl.on("line", (line) => {
    const w = waiters.shift();
    if (w) w(line.trim());
  });
  return {
    async blend(paths, out) {
      return new Promise((resolve, reject) => {
        waiters.push((resp) => {
          if (resp === "OK") resolve();
          else reject(new Error(`blend_shutter error: ${resp}`));
        });
        proc.stdin.write(JSON.stringify({ paths, out }) + "\n");
      });
    },
    close() {
      try {
        proc.stdin.write("QUIT\n");
        proc.stdin.end();
      } catch {}
      try { rl.close(); } catch {}
      try { proc.kill(); } catch {}
    },
  };
}

async function openPage(url, width, height) {
  const chromePath = findChrome();
  const chrome = await launchChrome(chromePath, width, height);
  const targetsRes = await fetch(`${chrome.debugOrigin}/json/list`);
  const targets = await targetsRes.json();
  const pageTarget = targets.find((t) => t.type === "page") || targets[0];
  const client = new CdpClient(pageTarget.webSocketDebuggerUrl);

  await client.send("Page.enable");
  await client.send("Runtime.enable");
  await client.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });

  await client.send("Page.navigate", { url });
  for (let i = 0; i < 160; i++) {
    try {
      const ready = await client.eval("Boolean(window.VIDEO_READY === true)");
      if (ready) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  const ok = await client.eval("Boolean(window.VIDEO_READY === true)");
  if (!ok) {
    const errs = client.errors.join("\n");
    client.close();
    chrome.cleanup();
    throw new Error(`Stage did not signal window.VIDEO_READY = true.\n${errs}`);
  }
  return { client, cleanup: () => { client.close(); chrome.cleanup(); } };
}

async function main() {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((a) => a.startsWith("--")));
  const pos = args.filter((a) => !a.startsWith("--"));
  const mode = pos[0];
  const projectDir = path.resolve(pos[1] || ".");

  const scriptJson = JSON.parse(fs.readFileSync(path.join(projectDir, "script.json"), "utf8"));
  const width = Number(scriptJson.width || 1920);
  const height = Number(scriptJson.height || 1080);
  const fps = Number(scriptJson.fps || 30);

  const { srv, url } = await startStaticServer(projectDir);
  let session;
  let blender = null;
  try {
    session = await openPage(url, width, height);
    const { client } = session;
    const meta = await client.eval("window.VIDEO_META");
    const dur = Number(meta.duration);

    if (mode === "check") {
      console.log(`Video meta: ${width}x${height} @ ${fps}fps | duration ${dur.toFixed(2)}s`);
      let maxMotion = 0;
      for (let t = 0; t <= dur; t += 0.25) {
        await client.eval(`window.RENDER_AT(${t.toFixed(4)})`);
        const m = await client.eval(`window.__motion ? window.__motion(${Math.max(0, t - 0.5 / fps).toFixed(4)}, ${Math.min(dur, t + 0.5 / fps).toFixed(4)}) : 0`);
        if (typeof m === "number" && Number.isFinite(m)) {
          if (m > maxMotion) maxMotion = m;
        } else {
          throw new Error(`window.__motion returned non-finite value at t=${t.toFixed(3)}: ${m}`);
        }
      }
      await client.eval(`window.RENDER_AT(${dur.toFixed(4)})`);
      const cues = await client.eval("window.VIDEO_CUES ? window.VIDEO_CUES() : []");
      fs.mkdirSync(path.join(projectDir, "data"), { recursive: true });
      fs.writeFileSync(
        path.join(projectDir, "data", "cues.json"),
        JSON.stringify({ duration: dur, cues }, null, 2),
        "utf8"
      );
      if (client.errors.length > 0) {
        console.error("CONSOLE/RUNTIME ERRORS:\n" + client.errors.join("\n"));
        process.exitCode = 1;
      } else {
        console.log(`Max shutter travel: ${maxMotion.toFixed(1)} px/frame`);
        console.log(`data/cues.json: ${cues.length} cues written`);
        console.log("CHECK OK");
      }
    } else if (mode === "stills") {
      const times = (pos[2] || "0").split(",").map((s) => Number(s.trim())).filter((n) => Number.isFinite(n));
      const outDir = path.resolve(pos[3] || path.join(projectDir, "review", "stills"));
      fs.mkdirSync(outDir, { recursive: true });
      for (let i = 0; i < times.length; i++) {
        const t = Math.max(0, Math.min(dur, times[i]));
        await client.eval(`window.RENDER_AT(${t.toFixed(5)})`);
        const shot = await client.send("Page.captureScreenshot", { format: "png" });
        const fname = `still_${String(i + 1).padStart(2, "0")}_${t.toFixed(2).replace(".", "s")}.png`;
        fs.writeFileSync(path.join(outDir, fname), Buffer.from(shot.data, "base64"));
        console.log(`Saved ${path.join(outDir, fname)}`);
      }
    } else if (mode === "sheet") {
      const outPath = path.resolve(pos[2] || path.join(projectDir, "review", "contact-sheet.jpg"));
      const count = Number(pos[3] || 36);
      const cols = 6;
      const rows = Math.ceil(count / cols);
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "spm-sheet-"));
      try {
        for (let i = 0; i < count; i++) {
          const t = (i + 0.5) * (dur / count);
          await client.eval(`window.RENDER_AT(${t.toFixed(4)})`);
          const shot = await client.send("Page.captureScreenshot", { format: "jpeg", quality: 84 });
          fs.writeFileSync(path.join(tmp, `f${String(i).padStart(4, "0")}.jpg`), Buffer.from(shot.data, "base64"));
        }
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        const scaleW = 360;
        const scaleH = Math.round((scaleW * height) / width);
        const ff = spawnSync("ffmpeg", [
          "-v", "error", "-y",
          "-framerate", "1",
          "-i", path.join(tmp, "f%04d.jpg"),
          "-vf", `scale=${scaleW}:${scaleH},tile=${cols}x${rows}:padding=6:color=#171D1B`,
          "-frames:v", "1", "-q:v", "2",
          outPath,
        ]);
        if (ff.status !== 0) {
          throw new Error(`ffmpeg tile failed: ${ff.stderr?.toString()}`);
        }
        console.log(`${outPath} (${count} frames, ${cols}x${rows})`);
      } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    } else if (mode === "render") {
      const isDraft = flags.has("--draft");
      const noShutter = flags.has("--no-shutter") || isDraft;
      const outPath = path.resolve(pos[2] || path.join(projectDir, "renders", isDraft ? "draft.mp4" : "promo-16x9.mp4"));
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      const mixPath = path.join(projectDir, "data", "mix.wav");
      const hasMix = fs.existsSync(mixPath);
      const totalFrames = Math.ceil(dur * fps);
      const hasMotionFn = await client.eval("typeof window.__motion === 'function'");
      const useShutter = !noShutter && hasMotionFn;
      const shutterTmp = useShutter ? fs.mkdtempSync(path.join(os.tmpdir(), "spm-shutter-")) : null;
      if (useShutter) {
        blender = startShutterBlender();
      }
      const ff = spawn("ffmpeg", [
        "-v", "error", "-y",
        "-f", "image2pipe", "-vcodec", "png", "-framerate", String(fps), "-i", "-",
        ...(hasMix
          ? ["-i", mixPath]
          : ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]),
        "-map", "0:v:0", "-map", "1:a:0",
        ...(isDraft ? ["-vf", "scale=1280:-2"] : []),
        "-c:v", "libx264",
        "-preset", isDraft ? "ultrafast" : "medium",
        "-crf", isDraft ? "24" : "18",
        "-pix_fmt", "yuv420p",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
        "-c:a", "aac", "-b:a", "192k",
        "-shortest",
        "-movflags", "+faststart",
        outPath,
      ], { stdio: ["pipe", "inherit", "inherit"] });

      const t0 = Date.now();
      let blurredFrames = 0;
      let totalCaptures = 0;
      const halfShutter = 0.25 / fps; // 180-degree open shutter centered on frame time

      try {
        for (let i = 0; i < totalFrames; i++) {
          const t = i / fps;
          let buf;
          let samples = 1;
          if (useShutter && blender) {
            const ta = Math.max(0, t - halfShutter);
            const tb = Math.min(dur, t + halfShutter);
            const m = Number(await client.eval(`window.__motion(${ta.toFixed(5)}, ${tb.toFixed(5)})`));
            if (!Number.isFinite(m)) {
              throw new Error(`__motion returned non-finite value at frame ${i} (t=${t.toFixed(4)}): ${m}`);
            }
            if (m >= 18) {
              samples = Math.min(4, Math.max(3, Math.ceil(m / 24)));
            }
          }

          if (samples > 1 && shutterTmp && blender) {
            blurredFrames++;
            const paths = [];
            for (let s = 0; s < samples; s++) {
              const frac = s / (samples - 1) - 0.5;
              const ts = Math.max(0, Math.min(dur, t + frac * (0.5 / fps)));
              await client.eval(`window.RENDER_AT(${ts.toFixed(5)})`);
              const shot = await client.send("Page.captureScreenshot", { format: "png" });
              const fp = path.join(shutterTmp, `s${s}.png`);
              fs.writeFileSync(fp, Buffer.from(shot.data, "base64"));
              paths.push(fp);
              totalCaptures++;
            }
            const avgPath = path.join(shutterTmp, "avg.png");
            await blender.blend(paths, avgPath);
            buf = fs.readFileSync(avgPath);
          } else {
            await client.eval(`window.RENDER_AT(${t.toFixed(5)})`);
            const shot = await client.send("Page.captureScreenshot", { format: "png" });
            buf = Buffer.from(shot.data, "base64");
            totalCaptures++;
          }

          if (!ff.stdin.write(buf)) {
            await new Promise((r) => ff.stdin.once("drain", r));
          }
          if (i % 60 === 0 || i === totalFrames - 1) {
            const pct = (((i + 1) / totalFrames) * 100).toFixed(1);
            process.stdout.write(`\rRendering ${i + 1}/${totalFrames} frames (${pct}%) | blur=${blurredFrames} | captures=${totalCaptures}`);
          }
        }
      } finally {
        if (shutterTmp) fs.rmSync(shutterTmp, { recursive: true, force: true });
      }

      ff.stdin.end();
      const exitCode = await new Promise((resolve) => ff.on("close", resolve));
      if (exitCode !== 0) {
        throw new Error(`ffmpeg exited with code ${exitCode}`);
      }
      const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
      const mb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
      console.log(`\nDONE: ${outPath} (${mb} MB, ${totalFrames} frames, ${blurredFrames} shutter-blurred, ${totalCaptures} captures, ${elapsed}s, audio=${hasMix ? "mix.wav" : "silent"})`);
    } else {
      console.log("Usage: node capture.mjs <check|stills|sheet|render> <project_dir> [args] [--draft] [--no-shutter]");
      process.exitCode = 1;
    }
  } finally {
    if (blender) blender.close();
    if (session) session.cleanup();
    srv.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
