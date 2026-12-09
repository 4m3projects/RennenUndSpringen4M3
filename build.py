from pathlib import Path
import re

root = Path(__file__).parent
html = (root / "hamsterrennen.html").read_text(encoding="utf-8")
html = re.sub(r"<!-- GAME4M3-ONLINE:START -->.*?<!-- GAME4M3-ONLINE:END -->", "", html, flags=re.S)
html = html.replace('<html lang="de">', '<html lang="de" data-offline="true">')
html = html.replace('href="./"', 'href="https://4m3projects.github.io/rennen-und-springen/"')
for filename in ("4m3-ui.css", "race.css"):
    pattern = rf'<link rel="stylesheet" href="{re.escape(filename)}(?:\?[^"]*)?">'
    css = (root / filename).read_text(encoding="utf-8")
    html, count = re.subn(pattern, lambda _: f"<style>\n{css}\n</style>", html)
    assert count == 1, filename
for filename in ("race-course-order.js", "race-guide.js", "race-care.js", "race-flax-art.js", "race-falter-art.js", "race-owl-art.js", "race-sand-effect.js", "race-art.js", "race-depth.js", "race-render.js", "race-ghost.js", "race-sound.js", "race-demo.js", "race.js", "dock-start.js"):
    js = (root / filename).read_text(encoding="utf-8")
    pattern = rf'<script src="{re.escape(filename)}(?:\?[^"]*)?"></script>'
    html, count = re.subn(pattern, lambda _: "<script>\n" + js.replace("</script", r"<\/script") + "\n</script>", html)
    assert count == 1, filename
out = root / "download" / "hamsterrennen.html"
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding="utf-8")
