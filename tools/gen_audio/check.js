// 앱이 읽는 모든 문장(모든 모드 × 모든 항목 × 가능한 번호)이 manifest에 있고 파일도 있는지 확인한다.
// 실행: npm run check
const fs = require("fs");
const path = require("path");
const { AUDIO_DIR, collectClips, readManifest, S } = require("./common");

const manifest = readManifest();
const clips = collectClips();
const missing = clips.filter(c => !manifest[c.key]);
const noFile = Object.entries(manifest).filter(([, v]) => !fs.existsSync(path.join(AUDIO_DIR, v.file)));
const sfxMissing = S.SFX.filter(n => !manifest[`sfx|${n}`]);
const badDur = Object.entries(manifest).filter(([, v]) => !(v.dur > 0));

console.log(`앱이 읽는 문장: ${clips.length}개 (영어 ${clips.filter(c => c.lang === "en").length}, 한국어 ${clips.filter(c => c.lang === "ko").length})`);
console.log(`manifest 항목: ${Object.keys(manifest).length}개`);
console.log(`manifest에 없는 문장: ${missing.length}개`);
missing.slice(0, 20).forEach(c => console.log("   -", c.key));
console.log(`파일이 없는 항목: ${noFile.length}개`);
console.log(`효과음 누락: ${sfxMissing.length ? sfxMissing.join(", ") : "없음"}`);
console.log(`길이 정보 이상: ${badDur.length}개`);
process.exit(missing.length || noFile.length || sfxMissing.length || badDur.length ? 1 : 0);
