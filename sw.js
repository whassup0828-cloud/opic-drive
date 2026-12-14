// 오프라인용 캐시. 앱 파일을 고친 뒤에는 VERSION 숫자를 올려야 휴대폰에 새 버전이 반영됩니다.
const VERSION = "opic-drive-v5";
// 음성 mp3 전용 캐시. 파일 이름이 문장 내용의 해시라서 내용이 바뀌면 이름도 바뀌므로 버전과 상관없이 유지합니다.
// (app.js의 AUDIO_CACHE와 같은 이름)
const AUDIO_CACHE = "opic-audio-v1";
const FILES = ["./", "index.html", "style.css", "app.js", "script.js", "data.js", "manifest.webmanifest",
  "icon-180.png", "icon-192.png", "icon-512.png", "audio/manifest.json", "audio/sfx/silence_1s.mp3"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== AUDIO_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin && /\/audio\/.+\.mp3$/.test(url.pathname)) {
    e.respondWith(audioResponse(req, url));
    return;
  }
  // 그 밖의 파일: 인터넷이 되면 최신 파일, 안 되면 저장된 파일
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && res.status === 200) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }))
  );
});

// mp3: 저장된 것이 있으면 바로 쓰고(cache-first), 없으면 받아서 저장.
// iOS 사파리 <audio>는 Range 요청(bytes=0-1 등)을 보내므로, 저장된 전체 파일에서 잘라 206으로 돌려준다.
async function audioResponse(req, url) {
  const key = url.origin + url.pathname;
  const cache = await caches.open(AUDIO_CACHE);
  let full = await cache.match(key);
  if (!full) {
    try {
      const res = await fetch(key, { cache: "no-cache" });   // Range 없이 전체 파일
      if (!res.ok || res.status !== 200) return res;
      await cache.put(key, res.clone());
      full = res;
    } catch (err) {
      return fetch(req);   // 마지막 시도: 원래 요청 그대로 네트워크로
    }
  }
  const range = req.headers.get("range");
  if (!range) return full;
  const buf = await full.arrayBuffer();
  const size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  if (!m) return new Response(buf, { status: 200, headers: { "Content-Type": "audio/mpeg", "Content-Length": String(size), "Accept-Ranges": "bytes" } });
  let start, end;
  if (m[1] === "") { start = Math.max(0, size - Number(m[2])); end = size - 1; }       // bytes=-500
  else { start = Number(m[1]); end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": "audio/mpeg",
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes"
    }
  });
}
