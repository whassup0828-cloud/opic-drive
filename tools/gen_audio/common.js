// gen.js와 check.js가 함께 쓰는 부분: 앱의 data.js·script.js를 그대로 읽어 읽을 문장 목록을 만든다.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..", "..");
const AUDIO_DIR = path.join(ROOT, "audio");
const MANIFEST = path.join(AUDIO_DIR, "manifest.json");

// 브라우저와 같은 방식으로 data.js를 실행해 window.OPIC_DATA를 꺼낸다
function loadData() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "data.js"), "utf8"), ctx, { filename: "data.js" });
  return { data: ctx.window.OPIC_DATA, fillers: ctx.window.OPIC_FILLERS };
}
const S = require(path.join(ROOT, "script.js"));

// 앱의 모든 모드 × 모든 항목 × 가능한 번호에서 say 단계를 모은다
function collectClips() {
  const { data, fillers } = loadData();
  const opts = { koGuide: true, qTwice: true, answerSec: 60, shadowRepeat: 1, rate: 1 };
  const map = new Map();
  for (const mode of S.MODES) {
    const list = S.expandList(data, fillers, mode, []);
    list.forEach((it, i) => {
      // 섞기·주제 선택을 하면 어떤 항목이든 1번~목록 길이 번호를 받을 수 있다
      const ns = mode === "expr" ? [i + 1] : list.map((_, k) => k + 1);
      ns.forEach(n => S.buildSteps(it, n, mode, opts).forEach(st => {
        if (st.t === "say") map.set(S.clipKey(st.lang, st.text), { lang: st.lang, text: st.text });
      }));
    });
  }
  return [...map.entries()].map(([key, v]) => ({ key, ...v }));
}

const fileFor = (lang, text) => `${lang}/${crypto.createHash("sha1").update(lang + text).digest("hex").slice(0, 12)}.mp3`;
const readManifest = () => (fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : {});

module.exports = { ROOT, AUDIO_DIR, MANIFEST, S, loadData, collectClips, fileFor, readManifest };
