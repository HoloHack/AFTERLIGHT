from pathlib import Path
import re
import base64
import hashlib
import sys

page = Path(sys.argv[1])
source = page.read_text()
source = source.replace('aria-label="Afterlight home"', 'aria-label="Afterlight 02 home"')
# Decode original embedded WebP media into content-addressed assets. CSS,
# scripts and markup all remain in the same directory, so relative URLs work.
def extract_image(match):
    payload = base64.b64decode(match.group(1), validate=True)
    name = "lab-image-" + hashlib.sha256(payload).hexdigest()[:20] + ".webp"
    (page.parent / name).write_bytes(payload)
    return name
source = re.sub(r'data:image/webp;base64,([A-Za-z0-9+/=]{256,})', extract_image, source)
for tag, suffix in [('style', 'css'), ('script', 'js')]:
    count = [0]
    def extract(match):
        attrs, content = match.groups()
        if attrs.strip() or not content.strip():
            return match.group(0)
        count[0] += 1
        name = f'lab-{suffix}-{count[0]:02}.{suffix}'
        (page.parent / name).write_text(content)
        return f'<link rel="stylesheet" href="{name}">' if tag == 'style' else f'<script src="{name}"></script>'
    source = re.sub(rf'<{tag}\b([^>]*)>(.*?)</{tag}>', extract, source, flags=re.I|re.S)
page.write_text(source)
