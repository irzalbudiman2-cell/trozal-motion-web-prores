# CANVAS 3D Stage 7D.6 — glTF morph-target foundation

## Objective
Extend the existing rigged GLTF/GLB import foundation so facial, creature, and other blend-shape animation data is retained and evaluated deterministically. This stage is deliberately a data/runtime foundation; it must not claim that morphs are visibly rendered until the follow-up GPU deformation stage is complete.

## Current gap
- The skeletal parser currently skips animation channels whose target path is `weights`.
- Morph-only animation clips are dropped, and the importer emits a warning that morph-weight channels were skipped.
- Primitive parsing expands indexed triangles into a non-indexed stream, so morph deltas must be expanded using the exact same source vertex indices.
- The current pose API returns node transforms and skin matrices only; it has no per-node morph-weight output.

## Implementation sequence
1. Trace mesh-level default weights, node-level weight overrides, primitive target accessors, and animation sampler output packing from glTF 2.0.
2. Preserve POSITION and NORMAL morph deltas per expanded vertex. Missing target attributes must resolve to zero deltas; reject mismatched accessor counts, invalid values, or unsafe target counts.
3. Resolve initial morph weights using node weights first, then mesh weights, then zero defaults. Validate the weight count against the mesh target count.
4. Retain animation channels targeting `weights`, including clips containing only morph animation. Validate SCALAR accessor packing for LINEAR, STEP, and CUBICSPLINE interpolation.
5. Extend computePose, computeBlendedPose, and computeTransitionPose with deterministic `morphWeightsByNode` output. Blend weights using the same clip/transition factor as node TRS.
6. Keep the existing skeletal skinning and shadow code paths unchanged in this foundation stage. Do not allocate GPU resources or silently alter rendered geometry.
7. Add fixtures covering default weights, node overrides, multiple targets, duplicated triangle vertices, morph-only clips, mixed TRS+morph clips, interpolation, blend, transition, malformed accessors, and static/skinned regressions.
8. Document the follow-up stage for applying morph deltas consistently in WebGPU material and depth passes, then WebGL2 parity.

## Validation gates
- Parser unit tests prove target accessors are expanded in the exact triangle vertex order and are finite/size-bounded.
- Pose tests prove deterministic morph weights at endpoints and between keyframes, during clip blending and transitions.
- Existing skeletal foundation, mixer, WebGPU skeletal, Validate, Browser Smoke, and ProRes build tests remain green in both repositories.
- No visual morph-rendering claim until GPU material and shadow deformation are implemented and checked on a physical WebGPU device.

## Rollout
- Work only on `feature/canvas3d-stage7d6-gltf-morph-foundation-20261130` in both repositories.
- Keep `main` unchanged until all gates pass and both PRs are explicitly merged at the exact validated heads.
- Preserve WebGL2/WebGPU skinning, static meshes, shadow controls, HDRI/ambient lighting, and existing fallbacks.
