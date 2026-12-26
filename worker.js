const ALLOWED_FAMILIES = new Set([
  "Noto Sans KR",
  "Noto Serif KR",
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

const TTF_USER_AGENT =
  "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1";

async function fetchSubsetTtf(family, weight, text) {
  const familyParam = encodeURIComponent(family).replace(/%20/g, "+");
  const textParam = encodeURIComponent(text);
  const candidates = [
    `https://fonts.googleapis.com/css2?family=${familyParam}:wght@${weight}&text=${textParam}`,
    `https://fonts.googleapis.com/css2?family=${familyParam}:wght@400&text=${textParam}`,
    `https://fonts.googleapis.com/css2?family=${familyParam}&text=${textParam}`
  ];

  for (const cssUrl of candidates) {
    const cssRes = await fetch(cssUrl, {
      headers: { "User-Agent": TTF_USER_AGENT },
      cf: { cacheTtl: 86400 * 30, cacheEverything: true }
    });
    if (!cssRes.ok) continue;

    const css = await cssRes.text();
    const match =
      css.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.(?:ttf|otf))\)/i) ||
      css.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/i);
    if (!match || !match[1]) continue;

    const fontRes = await fetch(match[1], {
      cf: { cacheTtl: 86400 * 30, cacheEverything: true }
    });
    if (fontRes.ok) {
      return await fontRes.arrayBuffer();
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
        const fontBytes = await fetchSubsetTtf(family, weight, uniqueText);
        if (!fontBytes) {
          return new Response("Font subset not found", { status: 404 });
        }

        return new Response(fontBytes, {
          headers: {
            "Content-Type": "font/ttf",
            "Cache-Control": "public, max-age=2592000, immutable",
            "Access-Control-Allow-Origin": "*"
          }
        });
      } catch (err) {
        return new Response("Font proxy error", { status: 502 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
