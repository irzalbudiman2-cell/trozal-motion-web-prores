# CANVAS 3D Stage 7D — Real-time shadow mapping plan

## Goal
Move beyond Stage 7C's directional contact-shadow approximation toward geometry-cast real-time shadows, while preserving the current contact-shadow fallback and renderer selection behavior.

## Implementation sequence
1. Build a light-space view-projection matrix from the primary directional/key light and scene bounds.
2. WebGPU: allocate a depth-only shadow texture and depth render pipeline; render eligible opaque scene geometry from the light camera.
3. WebGPU: expose the shadow depth texture and comparison sampler to the material pass; add a bounded 3x3 PCF visibility test with configurable depth bias.
4. WebGL2: add a depth-texture framebuffer path with capability checks and matching PCF sampling. Keep the current contact-shadow path when depth textures/framebuffer setup are unavailable.
5. Add controls for shadow-map resolution, bias, softness/kernel size, and enable/disable. Clamp settings to device-safe ranges.
6. Validate static and animated objects, skeletal meshes, imported meshes, camera movement, light movement, resize/context loss, and renderer fallback.

## Compatibility and safety
- Do not remove Stage 7C contact shadows; use them as a fallback and optional subtle contact layer.
- Do not make shadow-map allocation mandatory for opening the studio.
- Avoid per-frame GPU resource allocation. Reuse depth textures, framebuffers, pipelines, and bind groups; recreate only on resolution/device changes.
- Keep OLLAMA and BROWSER behavior aligned, with renderer-specific resource code isolated.
- Preserve existing lighting, HDRI, image textures, GLB/GLTF import, skeletal animation, timeline, and export paths.

## Acceptance criteria
- A cast shadow visibly changes shape and position when the key light or object moves.
- Occlusion is depth-tested against actual scene geometry, not only a projected ellipse.
- PCF reduces hard aliasing without excessive blur or frame-time spikes.
- WebGPU and WebGL2 both have tested paths; unsupported devices retain the Stage 7C fallback.
- Existing validation, smoke tests, build, and export tests pass before merge.

## Current status
Planning and isolated implementation branch only. This document does not claim that shadow-map rendering or PCF is implemented yet.
