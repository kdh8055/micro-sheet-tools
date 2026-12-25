import os
from datetime import datetime

BASE_URL = "https://micro-sheet-tools.kdh8055.workers.dev"
TODAY = datetime.utcnow().strftime("%Y-%m-%d")

PAGES = [
    ("blank-sheet-music-a4", "Free Printable Blank Sheet Music A4 (SVG & PDF)", "Generate exact-pt A4 blank staff paper with treble, bass, or alto clefs, barlines, and page numbers."),
    ("blank-sheet-music-letter", "Free Blank Sheet Music US Letter (SVG & PDF)", "Printable US Letter 8.5x11 blank manuscript paper ready for home printing and Adobe Illustrator."),
    ("guitar-tab-paper-generator", "Free 6-String Guitar TAB Paper Generator", "Create printable blank 6-string guitar tablature and Notes+TAB lead sheets with chord boxes."),
    ("bass-tab-paper-4-string", "Free 4-String Bass TAB Paper Generator", "Print clean 4-string bass guitar tablature sheets with optional standard notation staves."),
    ("piano-grand-staff-paper", "Free Piano Grand Staff Paper Generator", "Generate printable piano grand staff manuscript paper with braces, big notes, and barlines."),
    ("satb-choir-sheet-music", "Free SATB Choir Score Paper Generator", "Create printable SATB, SSATB, and choir + piano blank score sheets with brackets and braces."),
    ("2-up-half-fold-sheet-music", "Free 2-Up Half-Fold Blank Sheet Music Generator", "Split A4 or Letter landscape paper into two side-by-side half-fold music sheets with gutter."),
    ("drum-percussion-staff-paper", "Free Drum & Percussion Staff Paper Generator", "Generate blank percussion clef staff paper with custom bars per system and margins."),
    ("chord-box-lead-sheet", "Free Lead Sheet & Chord Box Paper Generator", "Printable blank lead sheets with upper chord diagram strips and dotted lyrics guide lines."),
    ("a3-orchestra-score-paper", "Free A3 Blank Orchestra & Ensemble Score Paper", "Create large-format A3 blank score paper for brass trios, quartets, quintets, and jazz ensembles."),
]

os.makedirs("pages", exist_ok=True)
sitemap_urls = [f"{BASE_URL}/"]

for slug, title, desc in PAGES:
    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  <meta name="description" content="{desc}" />
  <link rel="canonical" href="{BASE_URL}/pages/{slug}.html" />
  <style>
    body {{ margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0d1016; color: #eef2f7; display: flex; min-height: 100vh; align-items: center; justify-content: center; padding: 24px; }}
    .card {{ max-width: 640px; background: #151922; border: 1px solid #2a3140; border-radius: 14px; padding: 32px; text-align: center; }}
    h1 {{ font-size: 26px; margin: 0 0 12px; line-height: 1.3; }}
    p {{ color: #93a0b4; font-size: 15px; line-height: 1.6; margin: 0 0 24px; }}
    .btn {{ display: inline-block; padding: 13px 24px; border-radius: 8px; background: #38bdf8; color: #05131c; font-weight: 700; text-decoration: none; font-size: 15px; }}
    .btn:hover {{ opacity: 0.92; }}
  </style>
</head>
<body>
  <div class="card">
    <h1>{title}</h1>
    <p>{desc}</p>
    <a class="btn" href="{BASE_URL}/">Open Free Music Paper Generator &rarr;</a>
  </div>
</body>
</html>
"""
    with open(f"pages/{slug}.html", "w", encoding="utf-8") as f:
        f.write(html)
    sitemap_urls.append(f"{BASE_URL}/pages/{slug}.html")

sitemap_items = "\n".join(
    f"  <url>\n    <loc>{u}</loc>\n    <lastmod>{TODAY}</lastmod>\n    <changefreq>monthly</changefreq>\n  </url>"
    for u in sitemap_urls
)
sitemap_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
{sitemap_items}
</urlset>
"""
with open("sitemap.xml", "w", encoding="utf-8") as f:
    f.write(sitemap_xml)

robots_txt = f"""User-agent: *
Allow: /
Sitemap: {BASE_URL}/sitemap.xml
"""
with open("robots.txt", "w", encoding="utf-8") as f:
    f.write(robots_txt)

print(f"Generated {len(PAGES)} SEO pages, sitemap.xml, and robots.txt")
