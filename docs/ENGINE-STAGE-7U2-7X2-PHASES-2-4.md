# TROZAL MOTION Engine — Fase 2–4 (Stage 7U–7X Enhancement)

This track is the renderer/authoring engine. It is deliberately independent from TC3D interchange.

## Phase 2 — Stage 7U2: Universal procedural archetypes
Deliver real editable triangle meshes and semantic part graphs for:
- humanoid (torso, pelvis, head, face, upper/lower limbs, hands/feet);
- quadruped (torso, shoulder/hip, articulated legs, paws/hooves, neck/head, tail);
- fantasy creature (dragon remains one preset, plus serpentine, avian and multi-limbed);
- robot/mechanical (rigid panels, joints, actuators, wheels/tracks);
- vehicle/machine (chassis, wheels/tracks, steering, suspension, moving assemblies).

Acceptance: each archetype has stable semantic IDs, parent graph, material slots, rig roles, bounded geometry, deterministic seed, Scene v2 round-trip, and browser tests. No single generic primitive may stand in for a missing body region. The UI must select archetype and expose proportions/quality/seed.

## Phase 3 — Stage 7V2 + 7W2: Deformation and motion runtime
7V2:
- bind-pose and inverse-bind matrices in a documented coordinate convention;
- continuous vertex weights from semantic-region proximity, normalized to four influences;
- CPU reference skinning and GPU shader path with parity fixtures;
- morph target blending and normal re-normalization;
- rig inspection/editor controls for hierarchy, weights, and pose.

7W2:
- deterministic motion graph with clip transitions, locomotion phase, root motion;
- collision queries and bounded rigid-body/ground-contact primitives;
- animation layers, additive pose, retargeting by semantic role;
- bake sampled motion to editable keyframes without destroying source clips.

Acceptance: CPU/GPU output parity within documented tolerance, normalized weights, no NaN geometry, repeatable playback at 30/60 FPS, and save/reload tests.

## Phase 4 — Stage 7X2: Cinematic simulation
- GPU particle backend with CPU fallback and deterministic seeded fixtures;
- emitter forces, collision/deflection, substeps and budget governor;
- volumetric-ready density fields for smoke/fire/fog (bounded grid, not an unbounded fluid solver);
- water surface/splash and debris/dust presets;
- render-quality tiers and performance telemetry.

Acceptance: stable frame budget under configured caps, deterministic low-tier tests, pause/resume, timeline scrubbing, and export sampling parity.

## Integration and safety
- Browser AI and Ollama receive equivalent source/runtime contracts and tests.
- Keep all new modules isolated; do not change existing render/export contracts until parity tests pass.
- Imported user JavaScript is never executed by the converter.
- Existing 7U dragon generator remains a preset; it is not the universal anatomy implementation.
- A stage is not complete until implementation, UI, tests, docs, and both-repo validation are green.


## Phase 4 implementation note — Stage 7X2 particle backend

The current implementation adds a bounded WebGPU compute backend for particle position/velocity integration and exposes it through the Stage 7X runtime. The Stage 7X runtime selects WebGPU when a device and Engine Phase 4 API are available, and otherwise retains the deterministic analytic CPU sampler. Delayed particle start times, lifetime, gravity and bounded ground collision are represented in the GPU compute path.

This is an implementation foundation, not a declaration that all Phase 4 acceptance is complete. Deterministic GPU/CPU frame parity, timeline scrubbing, pause/resume, quality-tier budgets, 4K MP4 and ProRes 4444 Alpha export parity still require device-backed browser validation.
