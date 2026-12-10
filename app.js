(() => {
"use strict";
const $ = s => document.querySelector(s);
const DATA = window.OPIC_DATA || [];
const FILLERS = window.OPIC_FILLERS || [];

const MODES = {
  mock:   { name: "실전 모의고사", desc: "질문을 듣고 → 삐 소리 후 직접 영어로 답변 → 모범답안을 듣습니다. 시험과 가장 비슷한 연습." },
  shadow: { name: "섀도잉", desc: "모범답안을 한 문장씩 듣고, 이어지는 빈 시간에 소리 내어 따라 말합니다." },
  expr:   { name: "표현 암기", desc: "한국어 뜻을 듣고 → 영어로 먼저 말해 본 뒤 → 정답 영어 표현을 두 번 듣습니다." },
  listen: { name: "듣기만", desc: "질문과 모범답안을 라디오처럼 이어서 듣습니다. 피곤한 날용." }
};

const DEFAULTS = {
  mode: "mock", answerSec: 60, rate: 0.95, voiceURI: "", koGuide: true, qTwice: true,
  shuffle: false, showText: true, wake: true, shadowRepeat: 1, cats: [], pos: {}
};
let S = Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem("opic-drive") || "{}"));
const save = () => localStorage.setItem("opic-drive", JSON.stringify(S));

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
    const finish = () => { if (!done) { done = true; clearTimeout(guard); resolve(); } };
    // 일부 환경에서 onend가 안 오는 경우를 대비한 안전장치
    const guard = setTimeout(finish, (words(text) * 0.6 / u.rate + 4) * 1000 * 2);
    u.onend = finish; u.onerror = finish;
    run.cancelSpeak = finish;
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
      run.timer = setTimeout(tick, Math.min(250, left));
    };
    tick();
  });
}

// ---------- 효과음 (WebAudio) ----------
let actx = null;
function beep(kind) {
  if (!actx) return;
  const seq = kind === "start" ? [[880, 0, .18]] : kind === "end" ? [[660, 0, .14], [520, .2, .2]] : [[1000, 0, .06]];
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
  return new Promise(r => setTimeout(r, kind === "end" ? 500 : 300));
}

// ---------- 무음 오디오: 무음 스위치 상태에서도 소리가 나게 하고, 차량/잠금화면 버튼을 받기 위함 ----------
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
  // iOS: 사용자 터치 안에서 한 번 말해 두어야 이후 음성이 나옴
  if (synth && !unlockAudio.done) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); unlockAudio.done = true; }
}

function setupMediaSession() {
  if (!("mediaSession" in navigator)) return;
  const ms = navigator.mediaSession;
  const h = (a, f) => { try { ms.setActionHandler(a, f); } catch (e) {} };
  h("play", () => play());
  h("pause", () => pause());
  h("stop", () => pause());
  h("nexttrack", () => next());
  h("previoustrack", () => prev());
  h("seekforward", () => next());
  h("seekbackward", () => prev());
}
function updateMeta() {
  if (!("mediaSession" in navigator) || !list.length) return;
  const it = list[idx()];
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: S.mode === "expr" ? it.ko : (it.ko || it.cat),
      artist: `${MODES[S.mode].name} · ${it.cat}`,
      album: "OPIc 드라이브",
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
function buildSteps(it, n, total) {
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
    if (g) say("모범 답안입니다.", "ko", { phase: "모범답안", cls: "model" });
    sentences(it.a).forEach(s => say(s, "en", { phase: "모범답안", cls: "model", en: s }));
    wait(1500, { phase: "다음 문제로", cls: "", en: "" });
  } else if (S.mode === "shadow") {
    if (g) say(`${n}번. ${it.cat}. 한 문장씩 따라 말해 보세요.`, "ko", { phase: "섀도잉" });
    sentences(it.q).forEach(s => say(s, "en", { phase: "질문", en: s }));
    wait(800, {});
    sentences(it.a).forEach(s => {
      for (let r = 0; r < S.shadowRepeat; r++) {
        say(s, "en", { phase: "듣기", cls: "model", en: s });
        wait((words(s) * 0.42 / S.rate + 1.2) * 1000, { phase: "따라 말하기", cls: "answer", en: s });
      }
    });
    wait(1200, { phase: "다음 문제로", cls: "", en: "" });
  } else if (S.mode === "expr") {
    say(koSpeak(it.ko), "ko", { phase: "한국어 뜻", cls: "", en: "", ko: it.ko });
    wait(3500, { phase: "영어로 말해 보세요", cls: "think", en: "", ko: it.ko });
    say(enSpeak(it.en), "en", { phase: "정답", cls: "model", en: it.en, ko: it.ko });
    wait((words(it.en) * 0.42 / S.rate + 1.0) * 1000, { phase: "따라 말하기", cls: "answer", en: it.en, ko: it.ko });
    say(enSpeak(it.en), "en", { phase: "한 번 더", cls: "model", en: it.en, ko: it.ko });
    wait((words(it.en) * 0.42 / S.rate + 1.5) * 1000, { phase: "따라 말하기", cls: "answer", en: it.en, ko: it.ko });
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
}

async function exec(step, token) {
  if (step.ui) ui(step.ui);
  if (step.t === "say") return speak(step.text, step.lang, token);
  if (step.t === "wait") return sleep(step.ms, token);
  if (step.t === "beep") return beep(step.kind);
  if (step.t === "answer") {
    ui({ phase: "답변하세요", cls: "answer", en: "", timer: true });
    let lastSec = null;
    await sleep(step.ms, token, left => {
      const sec = Math.ceil(left / 1000);
      if (sec !== lastSec) {
        lastSec = sec;
        showTimer(sec);
        if (sec === 10 && step.ms > 15000) beep("tick");
      }
    });
    $("#timer").classList.add("hidden");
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
    if (!run.steps) { run.steps = buildSteps(list[idx()], idx() + 1, list.length); run.si = 0; showItem(); }
    if (run.si >= run.steps.length) { setIdx(idx() + 1); run.steps = null; continue; }
    await exec(run.steps[run.si], token);
    if (token !== run.token) return;
    run.si++;
  }
}

function pause() {
  if (!run.playing) return;
  run.playing = false;
  stopCurrent();
  // 지금 하던 단계부터 다시 시작 (문장 중간이면 그 문장 처음부터)
  keepAwake(false);
  setPlayBtn();
  if (silent) silent.pause();
  if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
  ui({ phase: "일시정지", cls: "", timer: false });
}
const toggle = () => (run.playing ? pause() : play());

function jump(delta) {
  const was = run.playing;
  if (was) { run.playing = false; stopCurrent(); }
  setIdx(idx() + delta);
  run.steps = null;
  showItem();
  if (was) play(); else ui({ phase: "준비", cls: "", en: "", ko: "" });
}
function next() { jump(1); }
function prev() {
  // 문제 앞부분이 아니면 현재 문제를 처음부터
  if (run.steps && run.si > 3) { const was = run.playing; if (was) { run.playing = false; stopCurrent(); } run.steps = null; if (was) play(); return; }
  jump(-1);
}

// ---------- 화면 ----------
function ui(o) {
  if (o.phase !== undefined) { const p = $("#phase"); p.textContent = o.phase; p.className = "phase " + (o.cls || ""); }
  if (o.en !== undefined) $("#enText").textContent = S.showText ? o.en : "";
  if (o.ko !== undefined) $("#koText").textContent = o.ko;
  if (o.timer === false) $("#timer").classList.add("hidden");
}
function showTimer(sec) {
  const t = $("#timer");
  t.classList.remove("hidden");
  t.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  t.classList.toggle("low", sec <= 10);
}
function showItem() {
  if (!list.length) { $("#meta").textContent = "선택한 주제에 문제가 없습니다"; return; }
  const it = list[idx()];
  $("#meta").textContent = `${it.cat} · ${idx() + 1} / ${list.length}`;
  $("#koText").textContent = S.mode === "expr" ? "" : (it.ko || "");
  $("#enText").textContent = "";
  $("#timer").classList.add("hidden");
  updateMeta();
}
function setPlayBtn() {
  const b = $("#btnPlay");
  b.textContent = run.playing ? "❚❚" : "▶";
  b.setAttribute("aria-label", run.playing ? "일시정지" : "재생");
}

// ---------- 설정 화면 ----------
function seg(el, options, cur, onPick) {
  el.innerHTML = "";
  options.forEach(([val, label]) => {
    const b = document.createElement("button");
    b.textContent = label; b.className = val === cur ? "on" : "";
    b.onclick = () => { onPick(val); };
    el.appendChild(b);
  });
}
function renderSettings() {
  seg($("#modeSeg"), Object.entries(MODES).map(([k, m]) => [k, m.name]), S.mode, v => { setMode(v); renderSettings(); });
  $("#modeDesc").textContent = MODES[S.mode].desc;
  const cats = [...new Set(DATA.map(d => d.cat))];
  const cc = $("#catChips"); cc.innerHTML = "";
  cats.forEach(c => {
    const b = document.createElement("button");
    b.textContent = c; b.className = S.cats.includes(c) ? "on" : "";
    b.onclick = () => {
      S.cats = S.cats.includes(c) ? S.cats.filter(x => x !== c) : [...S.cats, c];
      S.pos = {}; save(); resetList(); renderSettings();
    };
    cc.appendChild(b);
  });
  seg($("#ansSeg"), [[30, "30초"], [45, "45초"], [60, "1분"], [90, "1분 30초"], [120, "2분"]], S.answerSec, v => { S.answerSec = v; save(); renderSettings(); });
  seg($("#repSeg"), [[1, "1번"], [2, "2번"], [3, "3번"]], S.shadowRepeat, v => { S.shadowRepeat = v; save(); renderSettings(); });
  $("#rate").value = S.rate; $("#rateVal").textContent = `×${(+S.rate).toFixed(2)}`;
  ["koGuide", "qTwice", "shuffle", "showText", "wake"].forEach(k => { $("#" + k).checked = !!S[k]; });
}
function setMode(m) {
  S.mode = m; save();
  $("#btnMode").textContent = MODES[m].name;
  resetList();
}
function resetList() {
  const was = run.playing;
  if (was) { run.playing = false; stopCurrent(); }
  buildList(); run.steps = null; showItem();
  if (was) play(); else ui({ phase: "준비", cls: "", en: "" });
}

$("#rate").oninput = e => { S.rate = +e.target.value; $("#rateVal").textContent = `×${S.rate.toFixed(2)}`; save(); };
["koGuide", "qTwice", "showText", "wake"].forEach(k => { $("#" + k).onchange = e => { S[k] = e.target.checked; save(); }; });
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
    const title = S.mode === "expr" ? `${esc(it.en)}` : esc(it.ko);
    d.innerHTML = `<button><div class="cat">${i + 1}. ${esc(it.cat)}</div><div class="t">${title}</div></button>`;
    const det = document.createElement("div");
    det.className = "detail hidden";
    det.innerHTML = S.mode === "expr"
      ? `<p>${esc(it.ko)}</p>`
      : `<div class="lbl">질문</div><p>${esc(it.q)}</p><div class="lbl">모범답안</div><p>${esc(it.a)}</p>
         <div class="lbl">핵심 표현</div><ul>${it.exp.map(([e, k]) => `<li>${esc(e)} <small>${esc(k)}</small></li>`).join("")}</ul>`;
    const go = document.createElement("button");
    go.className = "from-here"; go.textContent = "여기부터 재생";
    go.onclick = () => { closeSheets(); if (run.playing) { run.playing = false; stopCurrent(); } setIdx(i); run.steps = null; showItem(); play(); };
    det.appendChild(go);
    d.appendChild(det);
    d.firstChild.onclick = () => det.classList.toggle("hidden");
    box.appendChild(d);
  });
}

// ---------- 시트 열고 닫기 ----------
function openSheet(id) { $(id).classList.remove("hidden"); }
function closeSheets() { document.querySelectorAll(".sheet").forEach(s => s.classList.add("hidden")); }
document.querySelectorAll("[data-close]").forEach(b => b.onclick = closeSheets);
document.querySelectorAll(".sheet").forEach(s => s.addEventListener("click", e => { if (e.target === s) closeSheets(); }));
$("#btnSettings").onclick = () => { renderSettings(); openSheet("#settingsSheet"); };
$("#btnMode").onclick = () => { renderSettings(); openSheet("#settingsSheet"); };
$("#btnList").onclick = () => { renderList(); openSheet("#listSheet"); };

// ---------- 조작 ----------
$("#btnPlay").onclick = toggle;
$("#btnNext").onclick = next;
$("#btnPrev").onclick = prev;
$("#stage").onclick = toggle;
$("#btnStart").onclick = () => { $("#startOverlay").classList.add("hidden"); play(); };

// ---------- 시작 ----------
$("#btnMode").textContent = MODES[S.mode].name;
buildList();
showItem();
setupMediaSession();
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
