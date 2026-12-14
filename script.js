// 앱(app.js)과 음성 생성 도구(tools/gen_audio)가 함께 쓰는 대본 로직.
// 어떤 문장을 어떤 순서로 읽을지는 전부 여기서 정해집니다. 이 파일을 고치면 음성 생성을 다시 돌리세요.
(function (root) {
  "use strict";

  const sentences = t => (t.match(/[^.!?]+[.!?]+["')]*|[^.!?]+$/g) || [t]).map(s => s.trim()).filter(Boolean);
  const enSpeak = t => t.replace(/~ing\b/g, "doing something").replace(/~/g, "something").replace(/\s\/\s/g, ", ");
  const koSpeak = t => t.replace(/~/g, "").replace(/\s\/\s/g, ", ").replace(/[\[\]]/g, "");
  const words = t => t.split(/\s+/).length;

  // 모드별 재생 목록 (섞기 전)
  function expandList(data, fillers, mode, cats) {
    const pick = data.filter(d => !cats.length || cats.includes(d.cat));
    if (mode !== "expr") return pick.slice();
    const list = [];
    pick.forEach(d => d.exp.forEach(([en, ko]) => list.push({ cat: d.cat, en, ko })));
    if (!cats.length) fillers.forEach(([en, ko]) => list.push({ cat: "필러 표현", en, ko }));
    return list;
  }

  // 단계 목록 만들기
  // opts: { koGuide, qTwice, answerSec, shadowRepeat, rate }
  // 단계 종류: say(문장 읽기) / wait(무음 대기) / beep(효과음) / answer(답변 카운트다운)
  function buildSteps(it, n, mode, opts) {
    const st = [];
    const say = (text, lang, ui) => st.push({ t: "say", text, lang, ui });
    const wait = (ms, ui) => st.push({ t: "wait", ms, ui });
    const g = opts.koGuide;
    const rate = opts.rate || 1;
    // 번호가 들어간 안내는 번호 클립과 주제 클립으로 나눔 (섞기·주제 선택으로 번호가 바뀌므로)
    const guide = (numText, rest, ui) => {
      say(numText, "ko", ui);
      say(`${it.cat}.`, "ko", {});
      rest.forEach(r => say(r, "ko", {}));
    };

    if (mode === "mock") {
      if (g) guide(`${n}번 문제.`, [], { phase: "질문", cls: "" });
      sentences(it.q).forEach(s => say(s, "en", { phase: "질문", cls: "", en: s }));
      if (opts.qTwice) {
        wait(1200, { phase: "질문", en: "" });
        if (g) say("다시 한 번.", "ko", { phase: "질문" });
        sentences(it.q).forEach(s => say(s, "en", { phase: "질문 (한 번 더)", en: s }));
      }
      st.push({ t: "beep", kind: "start" });
      st.push({ t: "answer", ms: opts.answerSec * 1000 });
      st.push({ t: "beep", kind: "end" });
      if (g) say("모범 답안입니다.", "ko", { phase: "모범답안", cls: "model", en: "" });
      sentences(it.a).forEach(s => say(s, "en", { phase: "모범답안", cls: "model", en: s }));
      wait(1500, { phase: "다음 문제로", cls: "", en: "" });
    } else if (mode === "shadow") {
      if (g) guide(`${n}번.`, ["한 문장씩 따라 말해 보세요."], { phase: "섀도잉", cls: "" });
      sentences(it.q).forEach(s => say(s, "en", { phase: "질문", cls: "", en: s }));
      wait(800, {});
      sentences(it.a).forEach(s => {
        for (let r = 0; r < opts.shadowRepeat; r++) {
          say(s, "en", { phase: "듣기", cls: "model", en: s });
          wait((words(s) * 0.42 / rate + 1.2) * 1000, { phase: "따라 말하기", cls: "answer", en: s, keep: true });
        }
      });
      wait(1200, { phase: "다음 문제로", cls: "", en: "" });
    } else if (mode === "expr") {
      say(koSpeak(it.ko), "ko", { phase: "한국어 뜻", cls: "", en: "", ko: it.ko });
      wait(3500, { phase: "영어로 말해 보세요", cls: "think", en: "", ko: it.ko });
      say(enSpeak(it.en), "en", { phase: "정답", cls: "model", en: it.en, ko: it.ko });
      wait((words(it.en) * 0.42 / rate + 1.0) * 1000, { phase: "따라 말하기", cls: "answer", en: it.en, ko: it.ko, keep: true });
      say(enSpeak(it.en), "en", { phase: "한 번 더", cls: "model", en: it.en, ko: it.ko });
      wait((words(it.en) * 0.42 / rate + 1.5) * 1000, { phase: "따라 말하기", cls: "answer", en: it.en, ko: it.ko, keep: true });
    } else {
      if (g) guide(`${n}번.`, [], { phase: "듣기", cls: "" });
      sentences(it.q).forEach(s => say(s, "en", { phase: "질문", cls: "", en: s }));
      wait(1000, {});
      sentences(it.a).forEach(s => say(s, "en", { phase: "모범답안", cls: "model", en: s }));
      wait(2000, { phase: "다음 문제로", cls: "", en: "" });
    }
    return st;
  }

  // 음성 파일 키 (manifest.json의 키와 같음)
  const clipKey = (lang, text) => `${lang}|${text}`;
  const SFX = ["start", "end", "tick", "silence"];

  const api = { sentences, enSpeak, koSpeak, words, expandList, buildSteps, clipKey, SFX, MODES: ["mock", "shadow", "expr", "listen"] };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.OpicScript = api;
})(typeof window !== "undefined" ? window : globalThis);
