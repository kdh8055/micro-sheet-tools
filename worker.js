const ALLOWED_FAMILIES = new Set([
  "Noto Sans KR",
  "Noto Serif KR",
  "Nanum Gothic",
  "Nanum Myeongjo",
  "Noto Sans JP",
  "Noto Serif JP",
  "Noto Sans SC",
  "Noto Serif SC",
  "Noto Sans TC",
  "Noto Serif TC",
  "Noto Sans",
  "Noto Serif",
  "Noto Sans Arabic",
  "Noto Sans Thai",
  "Noto Sans Devanagari",
  "Noto Sans Hebrew"
]);

const USER_AGENTS = [
  "Mozilla/5.0",
  "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1"
];

function isTrueTypeFont(buf) {
  if (!buf || buf.byteLength < 100) return false;
  const b = new Uint8Array(buf, 0, 4);
  const isSfnt = b[0] === 0x00 && b[1] === 0x01 && b[2] === 0x00 && b[3] === 0x00;
  const isTrue = b[0] === 0x74 && b[1] === 0x72 && b[2] === 0x75 && b[3] === 0x65;
  return isSfnt || isTrue;
}

async function tryFetchTtfFromCss(cssUrl, ua) {
  const cssRes = await fetch(cssUrl, {
    headers: { "User-Agent": ua },
    cf: { cacheTtl: 86400 * 14, cacheEverything: true }
  });
  if (!cssRes.ok) return null;

  const css = await cssRes.text();
  const urls = Array.from(css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/gi)).map((m) => m[1]);
  if (urls.length === 0) return null;

  // Prefer explicit .ttf URLs first
  urls.sort((a, b) => (b.endsWith(".ttf") ? 1 : 0) - (a.endsWith(".ttf") ? 1 : 0));

  for (const fontUrl of urls) {
    const fontRes = await fetch(fontUrl, {
      cf: { cacheTtl: 86400 * 30, cacheEverything: true }
    });
    if (!fontRes.ok) continue;
    const buf = await fontRes.arrayBuffer();
    if (isTrueTypeFont(buf)) {
      return buf;
    }
  }
  return null;
}

async function fetchSubsetTtf(family, weight, text) {
  const familiesToTry = [family];
  if (family === "Noto Sans KR") familiesToTry.push("Nanum Gothic");
  if (family === "Noto Serif KR") familiesToTry.push("Nanum Myeongjo");

  const textParam = encodeURIComponent(text);

  for (const fam of familiesToTry) {
    const famParam = encodeURIComponent(fam).replace(/%20/g, "+");
    const weightsToTry = fam.startsWith("Nanum")
      ? (weight === "400" ? ["400"] : ["700", "400"])
      : Array.from(new Set([weight, "700", "400"]));

    const candidateUrls = [];
    for (const w of weightsToTry) {
      candidateUrls.push(`https://fonts.googleapis.com/css2?family=${famParam}:wght@${w}&text=${textParam}`);
      candidateUrls.push(`https://fonts.googleapis.com/css?family=${famParam}:${w}&text=${textParam}`);
    }

    for (const cssUrl of candidateUrls) {
      for (const ua of USER_AGENTS) {
        const buf = await tryFetchTtfFromCss(cssUrl, ua);
        if (buf) return { buf, resolvedFamily: fam };
      }
    }
  }
  return null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/font") {
      if (request.method === "OPTIONS") {
        return new Response(null, {
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, OPTIONS"
          }
        });
      }

      const family = url.searchParams.get("family") || "Noto Sans KR";
      const rawWeight = url.searchParams.get("weight") || "700";
      const weight = ["400", "600", "700"].includes(rawWeight) ? rawWeight : "700";
      const rawText = url.searchParams.get("text") || "";

      if (!ALLOWED_FAMILIES.has(family)) {
        return new Response("Unsupported font family", { status: 400 });
      }

      const uniqueText = Array.from(new Set(Array.from(rawText))).slice(0, 300).join("");
      if (!uniqueText) {
        return new Response("Missing text", { status: 400 });
      }

      try {
        const result = await fetchSubsetTtf(family, weight, uniqueText);
        if (!result) {
          return new Response("TrueType font subset not found", { status: 404 });
        }

        return new Response(result.buf, {
          headers: {
            "Content-Type": "font/ttf",
            "Cache-Control": "public, max-age=2592000, immutable",
            "Access-Control-Allow-Origin": "*",
            "X-Font-Family": result.resolvedFamily
          }
        });
      } catch (err) {
        return new Response("Font proxy error", { status: 502 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
