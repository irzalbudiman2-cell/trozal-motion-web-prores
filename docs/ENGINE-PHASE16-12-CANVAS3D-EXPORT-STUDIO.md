# Engine Phase 16.12 — Canvas 3D Export Studio

Adds a Canvas 3D-native export panel connected to the live renderer and animation timeline.

- MP4/H.264 through the repository's locally hosted FFmpeg WASM core.
- ProRes 4444 MOV through prores_ks, with alpha pixel format when transparent export is enabled.
- PNG Sequence ZIP with ordered, gap-free frames and a TC3D export manifest.
- 720p, 1080p, 1440p, 4K UHD and custom dimensions up to 8192 px.
- 24/30/60 FPS, inclusive start/end frame selection, progress, pause/resume and cancellation.
- Render captures pause the live preview and restore the viewport dimensions after each frame.

# TC3D Stage 17 — Export Manifest 1.7.0

Defines a portable render contract containing coordinate system, scene snapshot, output format, dimensions, frame range, FPS, codec, pixel format and alpha intent.
