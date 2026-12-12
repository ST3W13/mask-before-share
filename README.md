# Mask Before Share

Cover a name, face or address with an opaque rectangle. Export a completely new PNG for sharing. No account, upload, analytics, dependencies or browser storage.

## Use it

1. Open a JPEG or PNG or select **Try a sample**.
2. Drag a rectangle over every sensitive detail. For keyboard access, enter its left, top, width and height in pixels and select **Add block**.
3. Export the redacted PNG. Open the exported copy and review it before sharing.

**Undo last block** affects the working preview only. **Close image** discards your work. The original file is never edited.

## Limits and privacy

The app re-renders decoded pixels and solid black, fully opaque blocks to a fresh canvas. The resulting PNG does not copy original EXIF, GPS, text chunks, or attachment metadata. The browser may add its own output metadata, such as a resolution field. Transparency is flattened onto white. JPEG orientation is handled by browser decoding; verify the preview and the export. Only static JPEG or PNG files up to 20 MiB, 8,192 pixels per side, 16 million pixels total, and 100 blocks are supported. Images and edits are lost on reload. Do not rely on this tool to detect information; check the background, reflections, visible text, and image content as well as the blocks. Do not share the original.

## Run locally

Requires a modern browser with Canvas and createImageBitmap support.

```sh
python3 -m http.server 8000
# Open http://localhost:8000
node --test tests/*.test.mjs
```

All runtime files are static. Host this directory as-is. The app works with relative paths, including a GitHub Pages project subdirectory.

## Contribute

Useful first contributions: keyboard workflow feedback, cross-browser test reports, or a more instructive synthetic sample. Never attach real sensitive photos.

MIT license.
