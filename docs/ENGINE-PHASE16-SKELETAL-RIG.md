# Engine Phase 16 — Skeletal Rig Core

A standalone, renderer-agnostic skeletal foundation for Canvas 3D.

## Scope
- Validated bone IDs, parent references, acyclic hierarchy and finite local transforms.
- Deterministic local/world pose matrices.
- Bind-pose inverse matrices and per-bone skinning matrices.
- Two-bone IK with pole-vector plane selection and unreachable-target clamping.
- CommonJS and browser global: \`TROZAL_ENGINE_PHASE16\`.

## Data model
\`\`\`js
const rig = TROZAL_ENGINE_PHASE16.createRig([
  { id: 'root' },
  { id: 'upperArm', parentId: 'root', translation: [0, 1, 0] },
  { id: 'forearm', parentId: 'upperArm', translation: [0, 1, 0] }
]);
const pose = TROZAL_ENGINE_PHASE16.buildPose(rig);
const skinMatrices = TROZAL_ENGINE_PHASE16.skinningMatrices(rig, pose);
const elbow = TROZAL_ENGINE_PHASE16.solveTwoBoneIK(
  [0, 0, 0], [1, 1, 0], 1, 1, [0, 0, 1]
);
\`\`\`

This phase supplies rig math and validation only. It does not claim that mesh vertex weights, GPU shader deformation, automatic character binding, or a visible rig editor are integrated yet. Those are subsequent integration tasks.
