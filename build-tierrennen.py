from pathlib import Path
import re
root=Path(__file__).parent
index=(root/'tierrennen.html').read_text()
offline=index.replace('<html lang="de">','<html lang="de" data-offline="true">')
offline=re.sub(r'<script src="[^"]+" data-online-only></script>', '', offline)
offline=re.sub(r'<link rel="stylesheet" href="(4m3-ui.css)">',lambda m:'<style>\n'+(root/m[1]).read_text()+'\n</style>',offline)
offline=re.sub(r'<script src="((?:tier-[a-z]+|race-sound)\.js)(?:\?[^"]*)?"></script>',lambda m:'<script>\n'+(root/m[1]).read_text()+'\n</script>',offline)
(root/'download'/'tierrennen.html').write_text(offline)
