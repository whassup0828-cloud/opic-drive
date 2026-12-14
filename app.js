(() => {
"use strict";
const $ = s => document.querySelector(s);
const DATA = window.OPIC_DATA || [];
const FILLERS = window.OPIC_FILLERS || [];
const OS = window.OpicScript;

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
  list = OS.expandList(DATA, FILLERS, S.mode, S.cats);
  if (S.shuffle) {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  }
  if ((S.pos[S.mode] || 0) >= list.length) S.pos[S.mode] = 0;
}
const idx = () => S.pos[S.mode] || 0;
const setIdx = i => { S.pos[S.mode] = (i + list.length) % list.length; save(); };

// ---------- 문장 처리 (script.js 공용) ----------
const words = OS.words;

// ---------- 내장 음성 (음성 파일이 없는 문장에만 쓰는 예비 수단) ----------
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

function speakSynth(text, lang, token) {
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
      run.synthActive = false;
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
    run.synthActive = true;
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

// ---------- 오디오 플레이어: 모든 소리를 <audio> 하나로 이어서 재생 ----------
// 음악 앱처럼 하나의 미디어 요소로 재생해야 블루투스(A2DP)로 나가고, 화면이 잠겨도 이어지며, 핸들 버튼도 동작한다.
const player = $("#player");
player.preservesPitch = true; player.webkitPreservesPitch = true;
const AUDIO_CACHE = "opic-audio-v1";            // sw.js와 같은 이름
const SILENCE_URL = "audio/sfx/silence_1s.mp3";
let MANIFEST = null;
const manifestReady = fetch("audio/manifest.json", { cache: "no-cache" })
  .then(r => (r.ok ? r.json() : {})).catch(() => ({})).then(m => (MANIFEST = m));
const clipUrl = key => (MANIFEST && MANIFEST[key] ? "audio/" + MANIFEST[key].file : null);
const absUrl = u => new URL(u, location.href).href;

let lastSrcAt = 0;    // 엔진이 src를 바꾼 시각 (외부 일시정지 판별용)
let pending = null;   // 지금 기다리는 재생을 끝내는 함수

// url을 재생하고 끝나면 resolve. opts: { loop, rate, token, onTime() → true면 끝 }
function playUrl(url, opts) {
  return new Promise(resolve => {
    if (opts.token !== run.token) return resolve("cancel");
    let done = false, iv = null;
    const finish = why => {
      if (done) return; done = true;
      player.removeEventListener("ended", onEnd);
      player.removeEventListener("error", onErr);
      player.removeEventListener("timeupdate", onTU);
      clearInterval(iv);
      if (pending === finish) pending = null;
      resolve(why);
    };
    const onEnd = () => finish("ended");
    const onErr = () => finish("error");
    const onTU = () => { if (opts.onTime && opts.onTime()) finish("ended"); };
    player.addEventListener("ended", onEnd);
    player.addEventListener("error", onErr);
    player.addEventListener("timeupdate", onTU);
    // 화면이 켜져 있을 때 카운트다운을 부드럽게 갱신 (화면이 잠기면 timeupdate가 대신 끝을 판정)
    if (opts.onTime) iv = setInterval(onTU, 200);
    pending = finish;

    const rate = opts.rate || 1;
    player.loop = !!opts.loop;
    player.defaultPlaybackRate = rate;
    lastSrcAt = Date.now();
    if (player.src === absUrl(url)) player.currentTime = 0; else player.src = url;
    player.playbackRate = rate;
    const p = player.play();
    if (p) p.catch(e => { if (!done && e.name !== "AbortError") finish("error"); });
  });
}

// 무음을 반복 재생하며 deadline(시각)까지 대기. 실패하면 타이머로 대신 대기.
async function waitUntil(deadline, token, onTick) {
  const onTime = () => {
    const left = deadline - Date.now();
    if (onTick) onTick(left);
    return left <= 0;
  };
  if (onTime()) return;
  const r = await playUrl(clipUrl("sfx|silence") || SILENCE_URL, { loop: true, token, onTime });
  if (r === "error" && token === run.token) await sleep(deadline - Date.now(), token, onTick);
}

// 문장 클립 재생. 음성 파일이 없거나 재생에 실패하면 내장 음성으로 대신 읽는다.
async function speak(text, lang, token) {
  if (token !== run.token) return;
  await manifestReady;
  const url = clipUrl(OS.clipKey(lang, text));
  if (!url) return speakSynth(text, lang, token);
  document.body.classList.add("speaking"); viz.speak = 1;
  if (lang === "en") karaokeAll();   // mp3에는 단어 위치 정보가 없어 문장 단위로 강조
  const r = await playUrl(url, { token, rate: lang === "en" ? S.rate : 1 });
  document.body.classList.remove("speaking"); viz.speak = 0;
  if (r === "error" && token === run.token) return speakSynth(text, lang, token);
}

// 효과음 (mp3)
async function beep(kind, token) {
  if (kind === "start") { orbPop(); burstFromOrb(26); }
  await manifestReady;
  const url = clipUrl(`sfx|${kind}`);
  if (url) await playUrl(url, { token });
}

// 재생 버튼을 누른 순간(사용자 동작 안)에 플레이어를 깨워 둔다. iOS는 이 요소에서만 연속 재생을 허용.
function unlockAudio() {
  if (player.paused) {
    lastSrcAt = Date.now();
    player.loop = true;
    if (!player.src) player.src = SILENCE_URL;
    const p = player.play(); if (p) p.catch(() => {});
  }
  if (synth && !unlockAudio.done) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); unlockAudio.done = true; }
}

// 전화·블루투스 끊김·잠금화면 등 바깥에서 멈췄을 때 앱도 일시정지 상태로 맞춘다
player.addEventListener("pause", () => {
  if (!run.playing || player.ended) return;
  setTimeout(() => {
    if (run.playing && player.paused && !player.ended && !run.synthActive && Date.now() - lastSrcAt > 400) pause();
  }, 300);
});
player.addEventListener("playing", () => {
  if ("mediaSession" in navigator && run.playing) navigator.mediaSession.playbackState = "playing";
});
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

// ---------- 단계 만들기 (script.js 공용) ----------
const buildSteps = (it, n) => OS.buildSteps(it, n, S.mode, {
  koGuide: S.koGuide, qTwice: S.qTwice, answerSec: S.answerSec, shadowRepeat: S.shadowRepeat, rate: S.rate
});

// ---------- 재생 엔진 ----------
const run = { token: 0, playing: false, steps: null, si: 0, timer: null, cancelSpeak: null, synthActive: false };

function stopCurrent() {
  run.token++;
  clearTimeout(run.timer);
  if (pending) pending("cancel");
  if (synth) synth.cancel();
  if (run.cancelSpeak) run.cancelSpeak();
  document.body.classList.remove("speaking", "low");
}

async function exec(step, token) {
  if (step.ui) ui(step.ui);
  if (step.t === "say") return speak(step.text, step.lang, token);
  if (step.t === "wait") return waitUntil(Date.now() + step.ms, token);
  if (step.t === "beep") return beep(step.kind, token);
  if (step.t === "answer") {
    ui({ phase: "답변하세요", cls: "answer", en: "" });
    const end = Date.now() + step.ms;
    let lastSec = null;
    // 화면 표시는 항상 답변 전체의 끝(end) 기준 (중간에 알림음 구간이 끼어도 이어지게)
    const onTick = () => {
      const left = end - Date.now();
      const sec = Math.max(0, Math.ceil(left / 1000));
      setRing(left / step.ms);
      if (sec !== lastSec) { lastSec = sec; showCount(sec); document.body.classList.toggle("low", sec <= 10); }
    };
    // 10초 남았을 때 알림음: 같은 플레이어로 무음 → 알림음 → 무음 순서로 재생
    if (step.ms > 15000) {
      await waitUntil(end - 10000, token, onTick);
      if (token !== run.token) return;
      await beep("tick", token);
      if (token !== run.token) return;
    }
    await waitUntil(end, token, onTick);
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
  if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing";
  await manifestReady;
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
  lastSrcAt = Date.now();
  player.pause();
  keepAwake(false);
  setPlayBtn();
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
  if (run.playing) pause();
  stopCurrent();
  speakSynth("Hi, I'm your OPIc practice partner. Let's get started.", "en", run.token);
};

// ---------- 음성 전체 오프라인 저장 ----------
async function audioFiles() {
  await manifestReady;
  return [...new Set(Object.values(MANIFEST || {}).map(v => absUrl("audio/" + v.file)))];
}
async function refreshOfflineInfo() {
  if (!("caches" in window)) return;
  const files = await audioFiles();
  if (!files.length) return;
  const cache = await caches.open(AUDIO_CACHE);
  const keys = new Set((await cache.keys()).map(r => r.url));
  const have = files.filter(f => keys.has(f)).length;
  $("#btnOffline").textContent = have >= files.length ? "✓ 음성 전체 저장됨" : `음성 전체 오프라인 저장 (${have}/${files.length})`;
}
$("#btnOffline").onclick = async () => {
  const btn = $("#btnOffline");
  if (btn.disabled || !("caches" in window)) return;
  btn.disabled = true;
  try {
    const files = await audioFiles();
    const cache = await caches.open(AUDIO_CACHE);
    const keys = new Set((await cache.keys()).map(r => r.url));
    const todo = files.filter(f => !keys.has(f));
    let done = files.length - todo.length, failed = 0;
    const show = () => (btn.textContent = `저장 중… ${done}/${files.length}`);
    show();
    const workers = Array.from({ length: 6 }, async () => {
      while (todo.length) {
        const url = todo.shift();
        try { const r = await fetch(url, { cache: "no-cache" }); if (r.ok && r.status === 200) await cache.put(url, r); else failed++; }
        catch (e) { failed++; }
        done++; show();
      }
    });
    await Promise.all(workers);
    if (failed) btn.textContent = `일부 실패 (${failed}개) — 다시 눌러 주세요`;
    else await refreshOfflineInfo();
  } finally { btn.disabled = false; }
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
$("#btnSettings").onclick = () => { renderSettings(); openSheet("#settingsSheet"); refreshOfflineInfo(); };
$("#btnMode").onclick = () => { renderSettings(); openSheet("#settingsSheet"); refreshOfflineInfo(); };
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
