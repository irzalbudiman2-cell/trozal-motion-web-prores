# Canvas 3D Stage 7T — Skeletal Animation Bake & Contact Priorities

## Goal
Connect Stage 7S multi-chain FABRIK results to editable skeletal animation channels, with deterministic contact constraints that can be sampled per frame.

## API
- `applyContactPriorities(chains, contacts, time)`: applies active end-effector constraints. Highest priority wins for each chain; equal-priority constraints are blended by bounded weights.
- `coordinateAtTime(IK, input)`: applies contact priorities, then calls the Stage 7S `coordinateChains` solver.
- `bakeSkeletalTracks({ samples, bindings, name? })`: converts sampled solved chain directions into quaternion rotation tracks. Optional root translation tracks can be emitted with `includeRootTranslation`.
- `fromToQuaternion(from, to)`: robust direction-to-direction quaternion, including antiparallel vectors.

## Binding format
A binding contains `chainName`, `jointNodes` (one node per joint), optional `restDirections`, optional `restQuaternions`, and optional `includeRootTranslation` / `rootOffset`. Each adjacent joint pair emits a rotation track on the first joint node. The output is a neutral, editable clip data structure; a format-specific GLTF/Three.js writer must serialize it to the target animation format.

## Guardrails and limits
- 1–240 samples and at most 512 generated tracks.
- Sample times must be finite, unique and strictly increasing.
- Missing chains, mismatched joint counts, malformed vectors and non-finite values fail explicitly.
- Contacts are time-windowed; only the highest active priority is applied to a chain. Equal-priority targets are weight blended.
- This stage does not auto-rig arbitrary meshes, edit skin weights, solve collisions, or write GLTF binary files. It produces normalized skeletal track data for the next exporter/integration step.

## Validation
Run `node --check canvas-3d-stage7t-skeletal-bake.js` and `node tests/canvas-3d-stage7t-skeletal-bake.test.cjs`.
