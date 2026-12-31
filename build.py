"""Build an offline, self-contained copy; no network requests."""
import base64
from pathlib import Path
root = Path(__file__).resolve().parent
html = (root / "index.html").read_text(encoding="utf-8")
css = (root / "styles.css").read_text(encoding="utf-8")
for font in ("NotoSansMyanmar-Regular.ttf", "NotoSansMyanmar-Bold.ttf"):
    data = base64.b64encode((root/"assets"/font).read_bytes()).decode("ascii")
    css = css.replace(f"assets/{font}", f"data:font/ttf;base64,{data}")
html = html.replace('<link rel="stylesheet" href="styles.css">', '<style>' + css + '</style>')
for name in ("core.js", "app.js"):
    src = (root/name).read_text(encoding="utf-8")
    html = html.replace(f'<script src="{name}"></script>', '<script>' + src.replace("</script", "<\\/script") + '</script>')
licenses = "\nMIT LICENSE:\n" + (root/"LICENSE").read_text() + "\nFONT LICENSE:\n" + (root/"assets"/"OFL.txt").read_text()
html = html.replace("</head>", "<!--" + licenses.replace("--", "—") + "-->\n</head>")
(root / "burmese-subtitle-studio.html").write_text(html, encoding="utf-8")
