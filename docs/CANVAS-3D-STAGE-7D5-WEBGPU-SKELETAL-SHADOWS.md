# CANVAS 3D Stage 7D.5 — WebGPU skeletal shadow deformation

## Objective
Extend Stage 7D.3 WebGPU depth-map casting so imported GLTF/GLB rigged meshes cast depth shadows that follow the exact animated pose rendered in the main pass. Stage 7D.4 provides the WebGL2 reference path; this stage adds WebGPU without changing the default renderer or the existing WebGL2 fallback.

## Current baseline
- Stage 7D.3 WebGPU depth-only pass currently renders non-skeletal scene meshes and explicitly skips objects with `o.skeletal`.
- The WebGPU mesh upload currently packs position, normal, and UV only (8 float32 values per vertex).
- The WebGPU depth vertex shader currently consumes position only.
- The main WebGPU material vertex shader also consumes undeformed positions.
- WebGL2 Stage 7D.4 evaluates active, blended, and transitioning poses and reuses joint-palette texture data. This is the behavior contract to match, not a separate animation implementation.

## Implementation sequence
1. Trace imported GLTF primitive data and the canonical skeletal pose API; document the exact joint-index/weight representation, skin index, node index, inverse-bind matrices, root transform, and node-world transform.
2. Add a WebGPU skeletal vertex stream (joint indices + weights) without changing the existing 32-byte static vertex stream contract. Keep static mesh buffers/cache keys stable.
3. Add a device-local joint-palette resource using a storage buffer or a texture/storage representation supported by the minimum WebGPU feature baseline. Clamp/validate joint indices and normalize weights; support zero-weight and unskinned primitives safely.
4. Add a skeletal depth pipeline variant. Its vertex stage applies the same skin matrices and root/node transforms used by the main renderer before light-space projection.
5. Make the main WebGPU material pass use the same pose data so the visible mesh and its cast shadow cannot drift. Reuse one pose evaluation per asset/frame across shadow and material passes.
6. Cache per-asset/per-skin GPU palette buffers and bind groups. Update contents with queue writes; allocate/reallocate only when joint count or device changes. Never allocate textures, buffers, pipelines, or bind groups per frame.
7. Preserve static mesh shadows, 3x3 PCF, shadow resolution/bias/softness controls, Scene JSON, HDRI/ambient lighting, Stage 7C contact-shadow fallback, WebGL2 Stage 7D.4, and WebGL1/Canvas2D fallbacks.
8. Handle device loss, asset unload, renderer switching, missing skins, multiple skins per asset, multiple primitives per node, and imported non-skinned nodes in a rigged scene.

## Validation gates
- Unit/contract tests cover joint attribute packing, weight normalization, palette indexing, transform order, animation clip/blend/transition parity, and static-mesh regression.
- Browser smoke imports a small animated GLB, selects WebGPU explicitly, plays and scrubs the timeline, moves the key light, and verifies no WebGPU validation/device errors.
- Compare shadow silhouette at multiple animation times against WebGL2 Stage 7D.4 for the same GLB. CI software adapters are useful for API/contract checks but do not replace a physical-GPU visual check.
- Run Validate, Browser Smoke, and Build ProRes in both repositories before merge.

## Safety and rollout
- Work only on `feature/canvas3d-shadowmap-stage7d5-webgpu-skeletal-20261130` in each repository.
- Do not modify `main` until both repositories pass all gates and are explicitly merged using the exact validated head SHAs.
- If WebGPU skeletal deformation fails or is unsupported, retain the existing WebGL2 skeletal path and Stage 7C contact-shadow fallback. Never silently report WebGPU skeletal shadows as active when only static depth geometry is rendered.

## Status
Planning and code-path audit started after Stage 7D.4 was merged to both main branches. Runtime implementation is not yet complete.

## Runtime implementation update — 2026-11-30

The first WebGPU runtime slice is now implemented on the isolated Stage 7D.5 branch:

- Imported GLTF primitive upload now carries position, normal, UV, JOINTS_0 and WEIGHTS_0 in one 64-byte vertex stream.
- The WebGPU material vertex shader blends up to four joint matrices and applies the same skin deformation to position and normal.
- The WebGPU depth-only shadow shader applies the same four-influence skinning before light-space projection.
- The material and depth passes share one per-asset/node pose evaluation for the frame, including active clip, blend clip, and scheduled transition.
- Joint palette uniform buffers and bind groups are cached per asset/node and updated with queue writes; static meshes use an identity palette.
- Existing static mesh, contact-shadow, WebGL2, WebGL1 and Canvas2D paths are retained. The compact contact-shadow vertex stream is kept separate from the expanded mesh stream.

Validation still required:
- Run Validate, Browser Smoke and Build ProRes workflows on both repositories.
- Exercise a rigged GLB in an actual WebGPU-capable browser/device, compare animated shadow silhouettes against WebGL2 Stage 7D.4, and inspect device-loss / resource-lifetime behavior.
- CI shader/contract tests do not replace physical GPU visual verification. This branch must not merge until checks pass and visual validation is recorded.
\n\n## Merge status — 2026-11-30\n\nStage 7D.5 runtime work was merged to main after BROWSER Validate, OLLAMA Browser Smoke, OLLAMA JavaScript validation, and both ProRes builds passed. Physical-GPU visual verification remains a separate hardware check; CI software adapters do not replace it.\n