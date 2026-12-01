# TROZAL MOTION Engine — Stage 7U–7Z Roadmap

This roadmap is the **engine-development track**. It is separate from TC3D's file-format and interchange adapter roadmap (HTML/JS/JSON/SVG/Three.js/glTF/GLB).

## Scope and stage boundaries

### Stage 7U — Universal Procedural Anatomy
Build parameterized procedural creature anatomy, starting with a dragon:
- torso, neck, chest, pelvis, head and muzzle
- jaw pivot and mouth interior
- horns, brows, eyes and facial landmarks
- layered scale regions and plates
- wing membranes, fingers, spars and attachment points
- forelegs, hind legs, feet and claws
- segmented tail with tip/spines

**Deliverables:** deterministic anatomy descriptor; reusable mesh generators; named semantic parts; per-part material slots; dimension/quality presets; validation for watertightness where applicable, normals, triangle budgets, and part connectivity. Geometry must be actual editable meshes, not placeholder primitives.

**Acceptance:** generate a complete dragon scene from a seed + parameter set; all required parts are present and named; topology/normal checks pass; low/medium/high quality presets stay within declared budgets; repeated seed gives reproducible output.

### Stage 7V — Advanced Dragon Rigging
- skeleton hierarchy and bone naming conventions
- weighted skinning and inverse bind matrices
- wing finger/membrane deformation rig
- facial rig: jaw, brows, eyes, muzzle
- segmented tail rig
- rig/anatomy compatibility and weight validation

**Acceptance:** every deforming mesh has valid joint/weight data; no invalid bone references; pose tests cover wing fold/extend, jaw open/close, locomotion, and tail curves.

### Stage 7W — Complex Motion System
- flight and glide cycles
- wing flap with secondary membrane motion
- takeoff and landing
- quadrupedal walking/running
- attack, bite, claw strike and recoil
- fire-breath choreography

**Acceptance:** motion clips use the Stage 7V rig, have defined start/end states, blend safely, and pass foot/wing contact and root-motion checks.

### Stage 7X — Cinematic Effects
- fire plume and embers
- smoke and heat distortion
- lighting, shadows and volumetrics
- particles and impact effects
- simulation controls and deterministic preview modes

**Acceptance:** effect systems expose quality/performance controls, deterministic seeds, bounded particle counts, and graceful fallback on weaker hardware.

### Stage 7Y — Universal JavaScript-to-3D
This is an **engine-side code interpretation stage**, distinct from TC3D's format adapters:
- static analysis and safe AST interpretation for supported JS scene-building patterns
- adapters for Three.js and other selected frameworks
- map supported geometry/material/light/camera/transform/animation constructs into native editable Canvas 3D entities
- unsupported/dynamic constructs produce explicit diagnostics; do not execute untrusted source code

**Acceptance:** fixture suite for each supported construct; conversion report identifies converted, approximated and unsupported features; no silent placeholder success.

### Stage 7Z — Quality and Fidelity Validation
- source-to-result structural and visual comparison
- topology, normals, rig weights and animation validation
- motion continuity and contact tests
- performance and memory budgets
- export validation for MP4 4K and ProRes 4444 Alpha, including alpha checks

**Acceptance:** repeatable test scenes, measurable thresholds, export decode/metadata checks, and documented known limitations.

## Dependency order

7U -> 7V -> 7W; 7X can develop alongside 7W once scene/material contracts exist; 7Y can proceed in parallel but must target the stable editable Canvas 3D entity API; 7Z validates every stage and gates release.

## Repository policy

Implement each stage on isolated feature branches and PRs in both Browser AI and Ollama repositories. Never modify main directly. Merge only after the latest PR head has passing required checks and stage acceptance tests. Keep TC3D adapter PRs and engine-stage PRs separate.

## Shared contracts to define before broad implementation

- semantic part IDs and coordinate conventions
- mesh/material/texture schema
- skeleton, skin weights and animation clip schema
- deterministic seed and quality preset contract
- diagnostics taxonomy: converted / approximated / unsupported / rejected
- renderer and exporter capability matrix

## Explicit non-goals

- claiming arbitrary JavaScript can always be converted
- executing user-provided scripts to discover their output
- representing complex anatomy using disconnected placeholder primitives
- marking a stage complete without reproducible tests and acceptance evidence
