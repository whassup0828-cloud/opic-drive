// 앱이 읽는 모든 문장을 mp3로 만든다.  실행: npm run gen  (tools/gen_audio 폴더에서)
// 이미 있는 파일은 건너뛰므로 data.js를 고친 뒤 다시 돌리면 바뀐 문장만 생성된다.
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const ffmpeg = require("ffmpeg-static");
const { MsEdgeTTS, OUTPUT_FORMAT } = require("msedge-tts");
const { AUDIO_DIR, MANIFEST, collectClips, fileFor, readManifest } = require("./common");

const VOICES = { en: "en-US-JennyNeural", ko: "ko-KR-SunHiNeural" };
// 모든 mp3를 같은 형식으로 통일 (샘플레이트가 바뀌면 일부 차량에서 끊김·무음)
const ENCODE = ["-ar", "44100", "-ac", "1", "-codec:a", "libmp3lame", "-b:a", "64k"];
const WORKERS = 4;

// ---------- TTS: 다른 엔진으로 바꾸려면 이 함수만 교체 ----------
// (text, lang) => mp3 등 ffmpeg가 읽을 수 있는 오디오 Buffer
const ttsPool = new Map();
async function synthesize(text, lang, worker) {
  const id = `${worker}-${lang}`;
  let tts = ttsPool.get(id);
  if (!tts) {
    tts = new MsEdgeTTS();
    await tts.setMetadata(VOICES[lang], OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
    ttsPool.set(id, tts);
  }
  const { audioStream } = tts.toStream(escapeXml(text));
  const chunks = [];
  await new Promise((res, rej) => {
    audioStream.on("data", c => chunks.push(c));
    audioStream.on("end", res);
    audioStream.on("error", rej);
  });
  const buf = Buffer.concat(chunks);
  if (!buf.length) throw new Error("빈 오디오");
  return buf;
}
const escapeXml = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---------- ffmpeg ----------
// 입력 Buffer(또는 null + 추가 인자)를 표준 형식 mp3로 저장하고 길이(초)를 돌려준다
function runFfmpeg(inputArgs, outFile, input) {
  return new Promise((res, rej) => {
    const p = spawn(ffmpeg, ["-y", "-hide_banner", ...inputArgs, ...ENCODE, outFile]);
    let err = "";
    p.stderr.on("data", d => (err += d));
    p.on("close", code => {
      if (code !== 0) return rej(new Error(err.slice(-500)));
      const all = [...err.matchAll(/time=(\d+):(\d+):([\d.]+)/g)];
      const m = all[all.length - 1];
      res(m ? +(+m[1] * 3600 + +m[2] * 60 + +m[3]).toFixed(3) : null);
    });
    if (input) { p.stdin.on("error", () => {}); p.stdin.end(input); }
  });
}

// 효과음: 기존 앱 beep()의 주파수·길이를 그대로 사용
function toneExpr(tones, vol) {
  // tones: [[주파수, 시작초, 길이초]] — 20ms 페이드인 후 끝까지 줄어드는 감쇠
  return tones.map(([f, t0, d]) =>
    `${vol}*sin(2*PI*${f}*t)*between(t,${t0},${+(t0 + d).toFixed(3)})*min(1,(t-${t0})/0.02)*max(0,1-(t-${t0})/${d})`).join("+");
}
const SFX = {
  start:   { tones: [[660, 0, 0.12], [990, 0.1, 0.2]], vol: 0.35, len: 0.35 },
  end:     { tones: [[660, 0, 0.14], [520, 0.2, 0.2]], vol: 0.35, len: 0.5 },
  tick:    { tones: [[1000, 0, 0.06]], vol: 0.15, len: 0.3 },
  silence: { tones: [], vol: 0, len: 1.0 }
};

async function main() {
  const manifest = readManifest();
  fs.mkdirSync(path.join(AUDIO_DIR, "en"), { recursive: true });
  fs.mkdirSync(path.join(AUDIO_DIR, "ko"), { recursive: true });
  fs.mkdirSync(path.join(AUDIO_DIR, "sfx"), { recursive: true });

  // 효과음·무음
  for (const [name, s] of Object.entries(SFX)) {
    const file = `sfx/${name === "silence" ? "silence_1s" : "beep_" + name}.mp3`;
    const out = path.join(AUDIO_DIR, file);
    if (manifest[`sfx|${name}`] && fs.existsSync(out)) continue;
    const expr = s.tones.length ? toneExpr(s.tones, s.vol) : "0";
    const dur = await runFfmpeg(["-f", "lavfi", "-i", `aevalsrc='${expr}':s=44100:d=${s.len}`], out);
    manifest[`sfx|${name}`] = { file, dur };
  }

  const clips = collectClips();
  const todo = clips.filter(c => !(manifest[c.key] && fs.existsSync(path.join(AUDIO_DIR, manifest[c.key].file))));
  console.log(`문장 ${clips.length}개 중 새로 만들 것 ${todo.length}개`);

  let done = 0, failed = [];
  const saveManifest = () => {
    const sorted = Object.fromEntries(Object.keys(manifest).sort().map(k => [k, manifest[k]]));
    fs.writeFileSync(MANIFEST, JSON.stringify(sorted, null, 0).replace(/},"/g, '},\n"'));
  };
  const queue = todo.slice();
  async function worker(w) {
    while (queue.length) {
      const c = queue.shift();
      const file = fileFor(c.lang, c.text);
      let ok = false;
      for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
        try {
          const raw = await synthesize(c.text, c.lang, w);
          const dur = await runFfmpeg(["-i", "pipe:0"], path.join(AUDIO_DIR, file), raw);
          manifest[c.key] = { file, dur };
          ok = true;
        } catch (e) {
          ttsPool.delete(`${w}-${c.lang}`);
          if (attempt === 3) failed.push({ text: c.text, err: String(e.message || e).slice(0, 200) });
          else await new Promise(r => setTimeout(r, 1500 * attempt));
        }
      }
      if (++done % 25 === 0) { console.log(`  ${done}/${todo.length}`); saveManifest(); }
    }
  }
  await Promise.all(Array.from({ length: WORKERS }, (_, w) => worker(w)));
  saveManifest();
  ttsPool.forEach(t => { try { t.close(); } catch (e) {} });

  // 더 이상 쓰지 않는 파일 정리 (data.js에서 지운 문장)
  const used = new Set([...clips.map(c => c.key), ...Object.keys(SFX).map(n => `sfx|${n}`)]);
  for (const k of Object.keys(manifest)) if (!used.has(k)) {
    const f = path.join(AUDIO_DIR, manifest[k].file);
    if (fs.existsSync(f)) fs.unlinkSync(f);
    delete manifest[k];
  }
  saveManifest();

  console.log(`완료: ${done - failed.length}개 생성, 실패 ${failed.length}개`);
  failed.forEach(f => console.log("  실패:", f.text, "→", f.err));
  process.exit(failed.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
