from pathlib import Path

root = Path(__file__).parent
html = (root / "hamsterrennen.html").read_text(encoding="utf-8")
html = html.replace('<html lang="de">', '<html lang="de" data-offline="true">')
html = html.replace('href="./"', 'href="https://4m3projects.github.io/rennen-und-springen/"')
for filename in ("4m3-ui.css", "race.css"):
    html = html.replace(f'<link rel="stylesheet" href="{filename}">', "<style>\n" + (root / filename).read_text(encoding="utf-8") + "\n</style>")
js = (root / "race.js").read_text(encoding="utf-8")
html = html.replace('<script src="race.js"></script>', "<script>\n" + js.replace("</script", r"<\/script") + "\n</script>")
out = root / "download" / "hamsterrennen.html"
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding="utf-8")
