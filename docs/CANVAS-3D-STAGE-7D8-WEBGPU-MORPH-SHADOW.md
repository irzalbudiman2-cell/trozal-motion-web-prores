# CANVAS 3D Stage 7D.8 — WebGPU Morph Deformation and Shadow Synchronization

## Scope

Stage 7D.8 extends Stage 7D.7's animated glTF morph targets to WebGPU and makes the shadow depth passes use the same morph pose as the visible geometry. It is additive to Stage 7D.7 and does not replace the WebGL2 path.

## WebGL2 shadow depth

- The depth-only vertex shader samples the cached POSITION morph texture using `gl_VertexID`.
- It applies the active node's morph weights before the existing joint skinning transform.
- The shadow pass binds the same primitive morph cache and pose weights as the color pass.
- WebGL1 and Canvas2D remain unchanged fallbacks.

## WebGPU color and shadow paths

- Morph POSITION and NORMAL deltas are packed target-major into a read-only storage buffer. Each vertex/target pair stores two aligned `vec4<f32>` records.
- A 144-byte uniform block carries up to 32 morph weights, vertex count, and target count.
- Both the material vertex shader and depth-only shadow vertex shader index the same storage payload with `@builtin(vertex_index)`.
- Morph deltas are applied before skeletal skinning in both passes, so the visible silhouette and depth silhouette follow the same animated pose.
- Per-primitive storage buffers and per-node weight blocks are cached; regular meshes bind a zeroed dummy resource.
- Storage allocation is checked against `maxStorageBufferBindingSize`; the bind layout stays within WebGPU's portable four bind-group slots.

## Compatibility and scope limits

- Supports up to 32 morph targets per primitive, matching the existing Stage 7D.6/7D.7 limit.
- WebGL2 uses the existing RGBA32F morph texture cache; WebGPU uses read-only storage buffers.
- This stage synchronizes morph deformation for WebGL2 and WebGPU color/depth passes. It does not change the export encoder, frame scheduling, materials, HDRI, camera, or shadow quality controls.
- WebGL1 and Canvas2D do not gain GPU morph-target rendering in this stage and retain their existing fallback behavior.
- ProRes 4444 Alpha, MP4, PNG Sequence, and 4K export paths remain unchanged and must pass the existing repository validation.

## Validation

`tests/canvas-3d-morph-shadow-stage7d8.test.cjs` checks WebGL2 depth morph bindings, WebGPU storage packing/layout, per-node weights, and that color and shadow draws share the same morph resources. Repository CI also runs the existing Browser/Ollama render suites, skeletal regressions, ProRes build, and export-preservation checks.
