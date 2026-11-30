# CANVAS 3D Stage 7D.7 — WebGL2 GPU Morph Deformation

## Scope

Stage 7D.7 connects the Stage 7D.6 glTF morph-target data and animated node weights to the WebGL2 vertex pipeline. It is isolated to the WebGL2 render path; WebGL1 and Canvas2D retain their existing safe fallback behavior.

## GPU data path

- Each primitive's expanded POSITION and NORMAL morph deltas are packed into target-major RGBA32F 2D textures.
- Texture width equals the expanded primitive vertex count; each row represents one morph target.
- Textures are cached by skeletal asset and primitive, avoiding per-frame re-upload.
- The current pose's per-node morph weights are uploaded to the supported 32-target uniform array.
- The vertex shader fetches deltas with gl_VertexID, applies weighted position and normal deltas, then performs the existing skeletal skinning transform.
- Target count and texture width are checked against implementation limits before allocation.

## Compatibility and limits

- Supports up to 32 morph targets per primitive, matching the parser's Stage 7D.6 safety bound.
- Requires WebGL2 float texture support (RGBA32F); a GPU allocation failure must follow the existing renderer recovery path rather than silently corrupt geometry.
- This stage updates the primary WebGL2 color pass. Morph-aware shadow-map deformation and the WebGPU vertex path remain follow-up work and must be validated separately before claiming full renderer parity.
- ProRes/MP4 export continues through the existing renderer/export pipeline; this change does not alter encoding settings.

## Validation

tests/canvas-3d-morph-gpu-stage7d7.test.cjs verifies shader fetch wiring, texture packing/caching, per-node animated weights, and GPU allocation guards. Repository CI additionally runs the existing browser render, skeletal, ProRes build, and smoke suites.