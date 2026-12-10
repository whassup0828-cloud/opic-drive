(() => {
"use strict";
const $ = s => document.querySelector(s);
const DATA = window.OPIC_DATA || [];
const FILLERS = window.OPIC_FILLERS || [];

const MODES = {
  mock:   { name: "실전 모의고사", e: "🎯", short: "질문→답변→모범답안", desc: "질문을 듣고 → 삐 소리 후 직접 영어로 답변 → 모범답안을 듣습니다." },
  shadow: { name: "섀도잉", e: "🗣️", short: "한 문장씩 따라 말하기", desc: "모범답안을 한 문장씩 듣고, 이어지는 빈 시간에 소리 내어 따라 말합니다." },
  expr:   { name: "표현 암기", e: "🧠", short: "한국어→영어 떠올리기", desc: "한국어 뜻을 듣고 → 영어로 먼저 말해 본 뒤 → 정답 표현을 두 번 듣습니다." },
  listen: { name: "듣기만", e: "📻", short: "라디오처럼 듣기", desc: "질문과 모범답안을 라디오처럼 이어서 듣습니다." }
};
const GLYPH = { idle: "🎧", question: "👂", answer: "🎤", model: "✨", think: "💭" };
const KIND = { "": "question", model: "model", answer: "answer", think: "think" };

const DEFAULTS = {
  mode: "mock", answerSec: 60, rate: 0.95, voiceURI: "", koGuide: true, qTwice: true,
  shuffle: false, showText: true, wake: true, motion: true, shadowRepeat: 1, cats: [], pos: {},
  stats: { days: {}, total: 0 }
};
let S = Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem("opic-drive") || "{}"));
if (!S.stats) S.stats = { days: {}, total: 0 };
const save = () => localStorage.setItem("opic-drive", JSON.stringify(S));
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const motionOn = () => S.motion && !reduced;

// ---------- 학습 기록 ----------
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function streakDays() {
  let n = 0; const d = new Date();
  if (!S.stats.days[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (S.stats.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function recordDone() {
  const k = dayKey();
  S.stats.days[k] = (S.stats.days[k] || 0) + 1;
  S.stats.total++;
  save(); renderStreak(true);
}
function renderStreak(bump) {
  $("#streakTxt").textContent = `${streakDays()}일`;
  $("#streak").title = `연속 ${streakDays()}일 · 오늘 ${S.stats.days[dayKey()] || 0}문제`;
  if (bump) { const el = $("#streak"); el.classList.remove("pop"); void el.offsetWidth; el.style.animation = "pop .5s var(--spring)"; setTimeout(() => el.style.animation = "", 600); }
}
function countUp(el, to) {
  const t0 = performance.now(), dur = 900;
  const f = now => { const p = Math.min(1, (now - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

// ---------- 재생 목록 ----------
let list = [];
function buildList() {
  const pick = DATA.filter(d => !S.cats.length || S.cats.includes(d.cat));
  if (S.mode === "expr") {
    list = [];
    pick.forEach(d => d.exp.forEach(([en, ko]) => list.push({ cat: d.cat, en, ko })));
    if (!S.cats.length) FILLERS.forEach(([en, ko]) => list.push({ cat: "필러 표현", en, ko }));
  } else {
    list = pick.slice();
  }
  if (S.shuffle) {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  }
  if ((S.pos[S.mode] || 0) >= list.length) S.pos[S.mode] = 0;
}
const idx = () => S.pos[S.mode] || 0;
const setIdx = i => { S.pos[S.mode] = (i + list.length) % list.length; save(); };

// ---------- 문장 처리 ----------
const sentences = t => (t.match(/[^.!?]+[.!?]+["')]*|[^.!?]+$/g) || [t]).map(s => s.trim()).filter(Boolean);
const enSpeak = t => t.replace(/~ing\b/g, "doing something").replace(/~/g, "something").replace(/\s\/\s/g, ", ");
const koSpeak = t => t.replace(/~/g, "").replace(/\s\/\s/g, ", ").replace(/[\[\]]/g, "");
const words = t => t.split(/\s+/).length;

// ---------- 음성 ----------
const synth = window.speechSynthesis;
let voices = [], enVoice = null, koVoice = null;
function loadVoices() {
  voices = synth ? synth.getVoices() : [];
  const en = voices.filter(v => /^en[-_]/i.test(v.lang));
  const score = v => (/premium/i.test(v.name) ? 40 : 0) + (/enhanced|neural|natural/i.test(v.name) ? 30 : 0)
    + (/en[-_]US/i.test(v.lang) ? 10 : 0) + (/samantha|ava|zoe|allison|aria|jenny/i.test(v.name) ? 5 : 0) - (v.localService === false ? 3 : 0);
  en.sort((a, b) => score(b) - score(a));
  enVoice = en.find(v => v.voiceURI === S.voiceURI) || en[0] || null;
  koVoice = voices.find(v => /^ko/i.test(v.lang) && /premium|enhanced/i.test(v.name)) || voices.find(v => /^ko/i.test(v.lang)) || null;
  const sel = $("#voiceSel");
  sel.innerHTML = en.length ? "" : "<option>영어 음성을 찾지 못했습니다</option>";
  en.forEach(v => { const o = document.createElement("option"); o.value = v.voiceURI; o.textContent = `${v.name} (${v.lang})`; sel.appendChild(o); });
  if (enVoice) sel.value = enVoice.voiceURI;
}
if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }

function speak(text, lang, token) {
  return new Promise(resolve => {
    if (!synth || token !== run.token) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    const isEn = lang === "en";
    u.lang = isEn ? "en-US" : "ko-KR";
    const v = isEn ? enVoice : koVoice;
    if (v) u.voice = v;
    u.rate = isEn ? S.rate : 1.0;
    let done = false;
    const finish = () => {
      if (done) return; done = true; clearTimeout(guard);
      document.body.classList.remove("speaking"); viz.speak = 0;
      if (isEn) karaokeAll();
      resolve();
    };
    const guard = setTimeout(finish, (words(text) * 0.6 / u.rate + 4) * 1000 * 2);
    u.onstart = () => { document.body.classList.add("speaking"); viz.speak = 1; };
    u.onboundary = e => { if (isEn && e.name !== "sentence") karaokeAt(e.charIndex); viz.kick = 1; };
    u.onend = finish; u.onerror = finish;
    run.cancelSpeak = finish;
    // onstart가 늦게 오는 환경 대비
    document.body.classList.add("speaking"); viz.speak = 1;
    synth.speak(u);
  });
}

function sleep(ms, token, onTick) {
  return new Promise(resolve => {
    const end = Date.now() + ms;
    const tick = () => {
      if (token !== run.token) return resolve();
      const left = end - Date.now();
      if (onTick) onTick(left);
      if (left <= 0) return resolve();
      run.timer = setTimeout(tick, Math.min(200, left));
    };
    tick();
  });
}

// ---------- 효과음 ----------
let actx = null;
function beep(kind) {
  if (!actx) return;
  const seq = kind === "start" ? [[660, 0, .12], [990, .1, .2]] : kind === "end" ? [[660, 0, .14], [520, .2, .2]] : [[1000, 0, .06]];
  const now = actx.currentTime;
  seq.forEach(([f, t, d]) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = f; o.type = "sine";
    g.gain.setValueAtTime(0.0001, now + t);
    g.gain.exponentialRampToValueAtTime(kind === "tick" ? 0.15 : 0.35, now + t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + t + d);
    o.connect(g).connect(actx.destination);
    o.start(now + t); o.stop(now + t + d + 0.05);
  });
  if (kind === "start") { orbPop(); burstFromOrb(26); }
  return new Promise(r => setTimeout(r, kind === "end" ? 500 : 350));
}

// ---------- 무음 오디오 (무음 스위치·차량 버튼 대응) ----------
let silent = null;
function makeSilentWav() {
  const rate = 8000, n = rate * 2, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, "data"); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}
function unlockAudio() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
  } catch (e) {}
  if (!silent) { silent = new Audio(makeSilentWav()); silent.loop = true; silent.setAttribute("playsinline", ""); }
  silent.play().catch(() => {});
  if (synth && !unlockAudio.done) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); unlockAudio.done = true; }
}
function setupMediaSession() {
  if (!("mediaSession" in navigator)) return;
  const h = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) {} };
  h("play", () => play()); h("pause", () => pause()); h("stop", () => pause());
  h("nexttrack", () => next()); h("previoustrack", () => prev());
  h("seekforward", () => next()); h("seekbackward", () => prev());
}
function updateMeta() {
  if (!("mediaSession" in navigator) || !list.length) return;
  const it = list[idx()];
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: it.ko || it.cat, artist: `${MODES[S.mode].name} · ${it.cat}`, album: "OPIc 드라이브",
      artwork: [{ src: "icon-512.png", sizes: "512x512", type: "image/png" }]
    });
  } catch (e) {}
}

// ---------- 화면 켜두기 ----------
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && S.wake && "wakeLock" in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) {}
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && run.playing) keepAwake(true); });

// ---------- 단계 만들기 ----------
function buildSteps(it, n) {
  const st = [];
  const say = (text, lang, ui) => st.push({ t: "say", text, lang, ui });
  const wait = (ms, ui) => st.push({ t: "wait", ms, ui });
  const g = S.koGuide;

  if (S.mode === "mock") {
    if (g) say(`${n}번 문제. ${it.cat}.`, "ko", { phase: "질문", cls: "" });
    sentences(it.q).forEach(s => say(s, "en", { phase: "질문", en: s }));
    if (S.qTwice) {
      wait(1200, { phase: "질문", en: "" });
      if (g) say("다시 한 번.", "ko", { phase: "질문" });
      sentences(it.q).forEach(s => say(s, "en", { phase: "질문 (한 번 더)", en: s }));
    }
    st.push({ t: "beep", kind: "start" });
    st.push({ t: "answer", ms: S.answerSec * 1000 });
    st.push({ t: "beep", kind: "end" });
    if (g) say("모범 답안입니다.", "ko", { phase: "모범답안", cls: "model", en: "" });
    sentences(it.a).forEach(s => say(s, "en", { phase: "모범답안", cls: "model", en: s }));
    wait(1500, { phase: "다음 문제로", cls: "", en: "" });
  } else if (S.mode === "shadow") {
    if (g) say(`${n}번. ${it.cat}. 한 문장씩 따라 말해 보세요.`, "ko", { phase: "섀도잉" });
    sentences(it.q).forEach(s => say(s, "en", { phase: "질문", en: s }));
    wait(800, {});
    sentences(it.a).forEach(s => {
      for (let r = 0; r < S.shadowRepeat; r++) {
        say(s, "en", { phase: "듣기", cls: "model", en: s });
        wait((words(s) * 0.42 / S.rate + 1.2) * 1000, { phase: "따라 말하기", cls: "answer", en: s, keep: true });
      }
    });
    wait(1200, { phase: "다음 문제로", cls: "", en: "" });
  } else if (S.mode === "expr") {
    say(koSpeak(it.ko), "ko", { phase: "한국어 뜻", cls: "", en: "", ko: it.ko });
    wait(3500, { phase: "영어로 말해 보세요", cls: "think", en: "", ko: it.ko });
    say(enSpeak(it.en), "en", { phase: "정답", cls: "model", en: it.en, ko: it.ko });
    wait((words(it.en) * 0.42 / S.rate + 1.0) * 1000, { phase: "따라 말하기", cls: "answer", en: it.en, ko: it.ko, keep: true });
    say(enSpeak(it.en), "en", { phase: "한 번 더", cls: "model", en: it.en, ko: it.ko });
    wait((words(it.en) * 0.42 / S.rate + 1.5) * 1000, { phase: "따라 말하기", cls: "answer", en: it.en, ko: it.ko, keep: true });
  } else {
    if (g) say(`${n}번. ${it.cat}.`, "ko", { phase: "듣기" });
    sentences(it.q).forEach(s => say(s, "en", { phase: "질문", en: s }));
    wait(1000, {});
    sentences(it.a).forEach(s => say(s, "en", { phase: "모범답안", cls: "model", en: s }));
    wait(2000, { phase: "다음 문제로", cls: "", en: "" });
  }
  return st;
}

// ---------- 재생 엔진 ----------
const run = { token: 0, playing: false, steps: null, si: 0, timer: null, cancelSpeak: null };

function stopCurrent() {
  run.token++;
  clearTimeout(run.timer);
  if (synth) synth.cancel();
  if (run.cancelSpeak) run.cancelSpeak();
  document.body.classList.remove("speaking", "low");
}

async function exec(step, token) {
  if (step.ui) ui(step.ui);
  if (step.t === "say") return speak(step.text, step.lang, token);
  if (step.t === "wait") return sleep(step.ms, token);
  if (step.t === "beep") return beep(step.kind);
  if (step.t === "answer") {
    ui({ phase: "답변하세요", cls: "answer", en: "" });
    let lastSec = null;
    await sleep(step.ms, token, left => {
      const sec = Math.ceil(left / 1000);
      setRing(left / step.ms);
      if (sec !== lastSec) {
        lastSec = sec;
        showCount(sec);
        document.body.classList.toggle("low", sec <= 10);
        if (sec === 10 && step.ms > 15000) beep("tick");
      }
    });
    document.body.classList.remove("low");
    setGlyph();
  }
}

async function play() {
  if (run.playing || !list.length) return;
  run.playing = true;
  const token = ++run.token;
  unlockAudio();
  keepAwake(true);
  setPlayBtn();
  if (silent) silent.play().catch(() => {});
  if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing";
  while (run.playing && token === run.token) {
    if (!run.steps) { run.steps = buildSteps(list[idx()], idx() + 1); run.si = 0; showItem(); }
    if (run.si >= run.steps.length) {
      recordDone(); celebrate();
      setIdx(idx() + 1); run.steps = null; continue;
    }
    const step = run.steps[run.si];
    if (step.t !== "answer") setRing(run.si / run.steps.length, true);
    await exec(step, token);
    if (token !== run.token) return;
    run.si++;
    setProgress();
  }
}

function pause() {
  if (!run.playing) return;
  run.playing = false;
  stopCurrent();
  keepAwake(false);
  setPlayBtn();
  if (silent) silent.pause();
  if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
  ui({ phase: "일시정지", cls: "idle" });
}
const toggle = () => (run.playing ? pause() : play());

function jump(delta) {
  const was = run.playing;
  if (was) { run.playing = false; stopCurrent(); }
  setIdx(idx() + delta);
  run.steps = null;
  showItem();
  if (was) play(); else ui({ phase: "준비", cls: "idle", en: "" });
}
function next() { jump(1); cue("R"); }
function prev() {
  cue("L");
  if (run.steps && run.si > 3) { const was = run.playing; if (was) { run.playing = false; stopCurrent(); } run.steps = null; if (was) play(); return; }
  jump(-1);
}

// ---------- 화면 갱신 ----------
let curK = "idle", curPhase = "";
function ui(o) {
  if (o.cls !== undefined) {
    curK = o.cls === "idle" ? "idle" : KIND[o.cls] || "question";
    document.body.dataset.k = curK;
    if (o.cls !== "answer" || o.phase !== "답변하세요") setGlyph();
  }
  if (o.phase !== undefined && o.phase !== curPhase) {
    curPhase = o.phase;
    const p = $("#phase"); p.textContent = o.phase;
    p.classList.remove("swap"); void p.offsetWidth; p.classList.add("swap");
  }
  if (o.en !== undefined && !o.keep) setEn(o.en);
  if (o.ko !== undefined) setKo(o.ko);
  viz.color = null; // 색 다시 읽기
}
function setGlyph() { $("#orb").innerHTML = `<span class="glyph">${GLYPH[curK] || "🎧"}</span>`; }
function showCount(sec) { $("#orb").innerHTML = `<span class="count">${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}</span>`; }
function orbPop() { const o = $("#orb"); o.classList.remove("pop"); void o.offsetWidth; o.classList.add("pop"); }
function setRing(frac, isStep) {
  const bar = $("#ringBar");
  bar.style.transition = isStep ? "stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)" : "stroke-dashoffset .2s linear";
  bar.style.strokeDashoffset = 100 - Math.max(0, Math.min(1, frac)) * 100;
}
function setProgress() {
  const inItem = run.steps ? run.si / run.steps.length : 0;
  $("#prog").style.width = `${((idx() + inItem) / Math.max(1, list.length)) * 100}%`;
}

// 가라오케: 단어별로 나타나고, 읽는 단어가 빛남
let enWords = [];
function setEn(text) {
  const box = $("#enText");
  if (!S.showText) { box.textContent = ""; enWords = []; return; }
  if (box.dataset.t === text) return;
  box.dataset.t = text; box.innerHTML = ""; enWords = [];
  let pos = 0;
  text.split(/\s+/).filter(Boolean).forEach((w, i) => {
    const at = text.indexOf(w, pos); pos = at + w.length;
    const sp = document.createElement("span");
    sp.className = "w"; sp.textContent = w; sp.style.setProperty("--i", i);
    box.appendChild(sp); enWords.push({ el: sp, at });
  });
}
function karaokeAt(ci) {
  enWords.forEach((w, i) => {
    const nextAt = enWords[i + 1] ? enWords[i + 1].at : Infinity;
    w.el.classList.toggle("on", w.at <= ci);
    w.el.classList.toggle("now", w.at <= ci && ci < nextAt);
  });
}
function karaokeAll() { enWords.forEach(w => { w.el.classList.add("on"); w.el.classList.remove("now"); }); }
function setKo(t) {
  const k = $("#koText");
  if (k.textContent === t) return;
  k.textContent = t; k.classList.remove("swap"); void k.offsetWidth; k.classList.add("swap");
}
function showItem() {
  if (!list.length) { $("#meta").textContent = "선택한 주제에 문제가 없습니다"; return; }
  const it = list[idx()];
  $("#meta").innerHTML = `${MODES[S.mode].e} <b>${it.cat}</b> · ${idx() + 1} / ${list.length}`;
  setKo(S.mode === "expr" ? "" : (it.ko || ""));
  setEn("");
  setRing(0, true);
  setProgress();
  document.body.classList.remove("low");
  setGlyph();
  updateMeta();
}
function setPlayBtn() {
  const b = $("#btnPlay");
  b.innerHTML = `<span class="ic">${run.playing ? "❚❚" : "▶"}</span>`;
  b.setAttribute("aria-label", run.playing ? "일시정지" : "재생");
  document.body.classList.toggle("playing", run.playing);
}
function cue(side) { const c = $("#cue" + side); c.classList.remove("go"); void c.offsetWidth; c.classList.add("go"); }

// ---------- 원형 음성 파형 (캔버스) ----------
const viz = { speak: 0, level: 0, kick: 0, color: null, t: 0 };
const vc = $("#viz"), vctx = vc.getContext("2d");
function sizeCanvas(c) {
  const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  c.width = Math.max(1, r.width * d); c.height = Math.max(1, r.height * d);
}
function readColors() {
  const cs = getComputedStyle(document.body);
  viz.color = [cs.getPropertyValue("--c1").trim() || "#7c5cff", cs.getPropertyValue("--c2").trim() || "#22d3ee"];
}
function drawViz(now) {
  requestAnimationFrame(drawViz);
  if (document.hidden) return;
  if (!viz.color || now - (viz.read || 0) > 150) { readColors(); viz.read = now; }
  const W = vc.width, H = vc.height, cx = W / 2, cy = H / 2, R = W * 0.3;
  const target = viz.speak ? 1 : curK === "answer" ? 0.45 : run.playing ? 0.18 : 0.08;
  viz.level += (target - viz.level) * 0.08;
  viz.kick *= 0.9;
  viz.t += motionOn() ? 0.016 : 0.004;
  vctx.clearRect(0, 0, W, H);
  const N = 72, t = viz.t;
  const grad = vctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, viz.color[0]); grad.addColorStop(1, viz.color[1]);
  vctx.strokeStyle = grad; vctx.lineCap = "round"; vctx.lineWidth = W * 0.008;
  vctx.shadowColor = viz.color[1]; vctx.shadowBlur = W * 0.03;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const n = Math.abs(Math.sin(t * 3.1 + i * 0.55) * 0.5 + Math.sin(t * 5.7 + i * 1.3) * 0.3 + Math.sin(t * 1.3 + i * 0.21) * 0.2);
    const len = W * (0.015 + (0.11 * n + 0.05 * viz.kick) * viz.level);
    const r1 = R + W * 0.17;
    vctx.globalAlpha = 0.35 + 0.65 * viz.level;
    vctx.beginPath();
    vctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    vctx.lineTo(cx + Math.cos(a) * (r1 + len), cy + Math.sin(a) * (r1 + len));
    vctx.stroke();
  }
  vctx.globalAlpha = 1;
}

// ---------- 파티클 ----------
const fx = $("#fx"), fctx = fx.getContext("2d");
let parts = [], fxRunning = false;
function burst(x, y, n, spread = 1) {
  if (!motionOn()) return;
  if (!viz.color) readColors();
  const d = Math.min(devicePixelRatio || 1, 2);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = (2 + Math.random() * 6) * spread * d;
    parts.push({ x: x * d, y: y * d, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2 * d, life: 1, r: (2 + Math.random() * 3.5) * d,
      c: Math.random() < .5 ? viz.color[0] : viz.color[1], star: Math.random() < .25 });
  }
  if (!fxRunning) { fxRunning = true; requestAnimationFrame(stepFx); }
}
function burstFromOrb(n) { const r = $("#orb").getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, n); }
function celebrate() { burstFromOrb(60); orbPop(); }
function stepFx() {
  fctx.clearRect(0, 0, fx.width, fx.height);
  const d = Math.min(devicePixelRatio || 1, 2);
  parts = parts.filter(p => p.life > 0);
  parts.forEach(p => {
    p.x += p.vx; p.y += p.vy; p.vy += 0.12 * d; p.vx *= 0.985; p.life -= 0.016;
    fctx.globalAlpha = Math.max(0, p.life);
    fctx.fillStyle = p.c; fctx.shadowColor = p.c; fctx.shadowBlur = 10;
    fctx.beginPath();
    if (p.star) { fctx.fillRect(p.x - p.r, p.y - p.r / 4, p.r * 2, p.r / 2); fctx.fillRect(p.x - p.r / 4, p.y - p.r, p.r / 2, p.r * 2); }
    else { fctx.arc(p.x, p.y, Math.max(0.1, p.r * p.life), 0, Math.PI * 2); fctx.fill(); }
  });
  fctx.globalAlpha = 1;
  if (parts.length) requestAnimationFrame(stepFx); else { fxRunning = false; fctx.clearRect(0, 0, fx.width, fx.height); }
}
function resizeAll() { sizeCanvas(vc); sizeCanvas(fx); }
addEventListener("resize", resizeAll);

// ---------- 터치: 탭·스와이프·물결 ----------
const stage = $("#stage");
let sx = 0, sy = 0, st0 = 0, dragging = false;
stage.addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; st0 = Date.now(); dragging = true; stage.classList.add("drag"); });
stage.addEventListener("pointermove", e => {
  if (!dragging) return;
  const dx = e.clientX - sx;
  $("#orbWrap").style.transform = `translateX(${dx * 0.35}px) rotate(${dx * 0.03}deg)`;
});
const endDrag = e => {
  if (!dragging) return; dragging = false; stage.classList.remove("drag");
  $("#orbWrap").style.transform = "";
  const dx = e.clientX - sx, dy = e.clientY - sy;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? next() : prev(); return; }
  if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && Date.now() - st0 < 500) {
    const r = stage.getBoundingClientRect();
    const rp = document.createElement("span"); rp.className = "ripple";
    rp.style.left = `${e.clientX - r.left}px`; rp.style.top = `${e.clientY - r.top}px`;
    stage.appendChild(rp); setTimeout(() => rp.remove(), 750);
    burst(e.clientX, e.clientY, 10, 0.5);
    toggle();
  }
};
stage.addEventListener("pointerup", endDrag);
stage.addEventListener("pointercancel", () => { dragging = false; stage.classList.remove("drag"); $("#orbWrap").style.transform = ""; });

// ---------- 설정 화면 ----------
function seg(el, options, cur, onPick) {
  el.innerHTML = "";
  options.forEach(([val, label]) => {
    const b = document.createElement("button");
    b.textContent = label; b.className = val === cur ? "on" : "";
    b.onclick = () => onPick(val);
    el.appendChild(b);
  });
}
function renderSettings() {
  const mc = $("#modeSeg"); mc.innerHTML = "";
  Object.entries(MODES).forEach(([k, m]) => {
    const b = document.createElement("button");
    b.className = k === S.mode ? "on" : "";
    b.innerHTML = `<span class="e">${m.e}</span><b>${m.name}</b><small>${m.short}</small>`;
    b.onclick = () => { setMode(k); renderSettings(); };
    mc.appendChild(b);
  });
  const cats = [...new Set(DATA.map(d => d.cat))];
  const cc = $("#catChips"); cc.innerHTML = "";
  cats.forEach(c => {
    const b = document.createElement("button");
    b.textContent = c; b.className = S.cats.includes(c) ? "on" : "";
    b.onclick = () => { S.cats = S.cats.includes(c) ? S.cats.filter(x => x !== c) : [...S.cats, c]; S.pos = {}; save(); resetList(); renderSettings(); };
    cc.appendChild(b);
  });
  seg($("#ansSeg"), [[30, "30초"], [45, "45초"], [60, "1분"], [90, "1분 30초"], [120, "2분"]], S.answerSec, v => { S.answerSec = v; save(); renderSettings(); });
  seg($("#repSeg"), [[1, "1번"], [2, "2번"], [3, "3번"]], S.shadowRepeat, v => { S.shadowRepeat = v; save(); renderSettings(); });
  $("#rate").value = S.rate; $("#rateVal").textContent = `×${(+S.rate).toFixed(2)}`;
  ["koGuide", "qTwice", "shuffle", "showText", "wake", "motion"].forEach(k => { $("#" + k).checked = !!S[k]; });
}
function setMode(m) { S.mode = m; save(); $("#modeName").textContent = MODES[m].name; resetList(); }
function resetList() {
  const was = run.playing;
  if (was) { run.playing = false; stopCurrent(); }
  buildList(); run.steps = null; showItem();
  if (was) play(); else ui({ phase: "준비", cls: "idle", en: "" });
}
function applyMotion() { document.body.classList.toggle("calm", !motionOn()); }

$("#rate").oninput = e => { S.rate = +e.target.value; $("#rateVal").textContent = `×${S.rate.toFixed(2)}`; save(); };
["koGuide", "qTwice", "showText", "wake"].forEach(k => { $("#" + k).onchange = e => { S[k] = e.target.checked; save(); }; });
$("#motion").onchange = e => { S.motion = e.target.checked; save(); applyMotion(); };
$("#shuffle").onchange = e => { S.shuffle = e.target.checked; S.pos[S.mode] = 0; save(); resetList(); };
$("#voiceSel").onchange = e => { S.voiceURI = e.target.value; save(); loadVoices(); };
$("#btnVoiceTest").onclick = () => {
  unlockAudio(); stopCurrent(); run.playing = false; setPlayBtn();
  speak("Hi, I'm your OPIc practice partner. Let's get started.", "en", run.token);
};

// ---------- 목록 화면 ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function renderList() {
  const box = $("#listBox"); box.innerHTML = "";
  list.forEach((it, i) => {
    const d = document.createElement("div");
    d.className = "item" + (i === idx() ? " cur" : "");
    d.style.setProperty("--i", Math.min(i, 20));
    const title = S.mode === "expr" ? esc(it.en) : esc(it.ko);
    d.innerHTML = `<button><span class="num">${i + 1}</span><span><div class="cat">${esc(it.cat)}</div><div class="t">${title}</div></span><span class="chev">›</span></button>
      <div class="detail-wrap"><div class="detail">${S.mode === "expr"
        ? `<p>${esc(it.ko)}</p>`
        : `<div class="lbl">질문</div><p>${esc(it.q)}</p><div class="lbl">모범답안</div><p>${esc(it.a)}</p>
           <div class="lbl">핵심 표현</div><ul>${it.exp.map(([e, k]) => `<li>${esc(e)} <small>${esc(k)}</small></li>`).join("")}</ul>`}</div></div>`;
    const go = document.createElement("button");
    go.className = "from-here"; go.textContent = "▶ 여기부터 재생";
    go.onclick = () => { closeSheets(); if (run.playing) { run.playing = false; stopCurrent(); } setIdx(i); run.steps = null; showItem(); play(); };
    d.querySelector(".detail").appendChild(go);
    d.firstChild.onclick = () => d.classList.toggle("open");
    box.appendChild(d);
  });
  const cur = box.querySelector(".cur");
  if (cur) setTimeout(() => cur.scrollIntoView({ block: "center", behavior: "smooth" }), 250);
}

// ---------- 시트 ----------
function openSheet(id) { $(id).classList.remove("hidden"); }
function closeSheets() { document.querySelectorAll(".sheet").forEach(s => s.classList.add("hidden")); }
document.querySelectorAll("[data-close]").forEach(b => b.onclick = closeSheets);
document.querySelectorAll(".sheet").forEach(s => s.addEventListener("click", e => { if (e.target === s) closeSheets(); }));
$("#btnSettings").onclick = () => { renderSettings(); openSheet("#settingsSheet"); };
$("#btnMode").onclick = () => { renderSettings(); openSheet("#settingsSheet"); };
$("#btnList").onclick = () => { renderList(); openSheet("#listSheet"); };

// ---------- 조작 ----------
$("#btnPlay").onclick = e => { const r = e.currentTarget.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 16, 0.7); toggle(); };
$("#btnNext").onclick = next;
$("#btnPrev").onclick = prev;
$("#btnStart").onclick = e => {
  const r = e.currentTarget.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, 50);
  $("#startOverlay").classList.add("hidden");
  play();
};

// ---------- 홈 화면 추가 안내 ----------
// 아이폰에서 홈 화면 아이콘이 아닌 브라우저로 열었을 때만 보여 줌
(() => {
  const ua = navigator.userAgent;
  const isiOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const force = /[?&]install/.test(location.search); // 테스트용
  if ((!isiOS || standalone) && !force) return;
  const inApp = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(ua) || /CriOS|FxiOS|EdgiOS/.test(ua);
  $("#notSafari").hidden = !inApp;
  $("#installGuide").classList.remove("hidden");
  $("#btnInstallLater").onclick = () => $("#installGuide").classList.add("hidden");
})();

// ---------- 시작 ----------
$("#modeName").textContent = MODES[S.mode].name;
applyMotion();
resizeAll();
buildList();
showItem();
renderStreak();
countUp($("#stToday"), S.stats.days[dayKey()] || 0);
countUp($("#stStreak"), streakDays());
countUp($("#stTotal"), S.stats.total);
setupMediaSession();
requestAnimationFrame(drawViz);
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
