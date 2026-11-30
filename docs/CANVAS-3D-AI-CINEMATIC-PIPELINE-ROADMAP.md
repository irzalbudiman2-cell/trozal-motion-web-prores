# TROZAL MOTION — AI Cinematic 3D Creation Pipeline Roadmap

**Specification locked:** input = all (text prompt, image, video, 3D asset, mixed references); quality = cinematic; targets = Browser AI and Ollama with parity; hardware profile = adaptive for 16 GB RAM / GTX 1660 Super class systems.

## Product outcome

Create an editable 3D scene from one or more inputs, not a flattened video or a collection of unrelated primitives. The output must preserve editable geometry, material assignments, object/part hierarchy, skeleton/skin data where supported, animation tracks, camera, lighting, and scene metadata in Canvas 3D Scene JSON.

## Input modes

1. **Text-to-3D:** parse prompt into a structured character/scene specification, then generate or import geometry through a dedicated geometry backend.
2. **Image-to-3D:** accept one or multiple views; estimate shape, segmentation, materials, and confidence. A single image must be labelled as inferred reconstruction, not guaranteed hidden-side accuracy.
3. **Video-to-motion:** extract motion/reference timing and retarget supported motion to a compatible rig. Non-human anatomy (wings, tails, multi-legged creatures) requires custom procedural motion controls.
4. **3D model-to-animation:** import GLB/glTF first; validate nodes, skins, joints, clips, morph targets, and materials; offer rigging assistance when no rig exists.
5. **Mixed reference:** combine prompt, images, video, and imported models with explicit source priority and conflict resolution.
6. **Procedural modular builder:** build editable organic characters from semantic parts and parameters; generated geometry must not be limited to primitive placeholders.

## Architecture

- **Input & understanding layer:** prompt parser, image/video feature extraction adapters, semantic part map, asset validation, provenance and confidence.
- **Generation orchestration:** provider-neutral job schema; Browser and Ollama adapters; cancellable jobs; progress and resource budgets.
- **Geometry layer:** procedural mesh and optional external/local model adapters; topology, normals, UVs, LODs, bounds, part IDs.
- **Character layer:** skeleton hierarchy, joint constraints, skin weights, retarget profiles, morph/blendshape tracks.
- **Motion layer:** clip sequencing, procedural motion graphs, root motion, retargeting, crossfades, secondary motion.
- **Simulation layer:** deterministic spring/constraint systems first; optional heavier physics behind capability checks.
- **Look-dev layer:** PBR materials, environment/HDRI, shadows, tone mapping, volumetrics with scalable quality tiers.
- **Canvas integration:** editable object hierarchy, Scene JSON persistence, undo/redo, timeline, preview and render.
- **Export:** preserve existing MP4, ProRes 4444 Alpha, and PNG sequence paths; validate alpha and frame determinism.

## Staged roadmap

### Gate 7F — Multi-Clip Animation Sequencer
Complete existing PRs #231 (Browser) and #157 (Ollama). Required: Validate, Browser Smoke where configured, ProRes build, regression tests, matching tested head SHA, no conflicts. Do not start merge until all required checks are green.

### Stage 7G — Advanced Character Rigging & Articulation
- Inspect imported skeletons and report missing/invalid joints, skin weights, bind matrices, and hierarchy.
- Add semantic rig profiles for biped, quadruped, winged creature, serpentine body, and mechanical rig.
- Add editable bone controls, joint limits, mirror tools, weight diagnostics, and safe auto-rig suggestions.
- Persist rig metadata in Scene JSON without breaking legacy scenes.
- Acceptance: fixtures for each rig profile; deterministic serialization; malformed rigs fail safely; no regressions in GLTF skinning, facial blendshapes, or sequencer.

### Stage 7H — Organic Creature & Procedural Dragon Builder
- Semantic parts: skull, jaw, horns, neck segments, torso, limbs, claws, wing membranes/fingers, tail segments.
- Generate connected organic surfaces with controllable silhouette, topology, UVs, normals, and part IDs; no primitive-only placeholder accepted as final output.
- Provide preview/quality modes and bounded mesh budgets.
- Acceptance: generated creature has connected/intentional topology, editable parts, valid normals/bounds, stable Scene JSON round-trip, and a rig-ready hierarchy.

### Stage 7I — Prompt-to-3D & Image-to-3D Orchestration
- Convert prompts and image references into a structured generation brief and semantic part constraints.
- Support single-image inferred reconstruction and multi-view reconstruction with confidence labels.
- Define pluggable geometry providers; local/free path preferred, external provider optional and never silently required.
- Acceptance: test fixtures for prompt parsing, image metadata, missing provider, cancellation, invalid outputs, and provenance; no claim of image-to-3D if only a 2D preview is produced.

### Stage 7J — Video-to-Motion & AI Motion Graph
- Extract timed motion cues from video; retarget only to compatible rigs.
- Provide creature-specific procedural wing, tail, neck, gait, flight, landing, and jaw motion layers.
- Blend motion layers with Stage 7F sequence and facial/morph tracks.
- Acceptance: deterministic time sampling, loop and crossfade tests, retarget compatibility warnings, and motion preview fixtures.

### Stage 7K — Physics & Secondary Motion
- Add stable lightweight spring/constraint motion for tails, wings, antennae, cloth-like membranes, and follow-through.
- Heavy physics must be optional and capability-gated.
- Acceptance: bounded CPU/GPU cost, deterministic fallback, pause/resume and export frame consistency.

### Stage 7L — Cinematic Look Development & Scene Direction
- PBR materials, metallic scales, HDRI/environment controls, shadow quality, tone mapping, camera rigs, depth of field and optional volumetrics.
- Add adaptive quality presets: Draft, Balanced, High, Cinematic; preview and final render budgets are separate.
- Acceptance: WebGL2/WebGPU fallback tests, lighting parity checks, no black-scene regressions, render/export regression suite.

### Stage 7M — End-to-End Creation Wizard & Production Validation
- One guided flow for prompt/image/video/model/mixed input.
- Show each stage, editable intermediate results, progress, warnings, cancel/retry, and reproducible project package.
- Acceptance: end-to-end dragon benchmark from input through editable scene, rig, animation, lighting, and export on Browser and Ollama.

## Quality and safety gates

- Develop only on feature branches; never push feature work directly to main.
- Keep Browser and Ollama behavior/schema aligned; adapter-specific implementation is acceptable.
- PRs remain draft until unit, regression, validation, smoke, build, and relevant export tests pass.
- Merge only when PR is open, mergeable, conflict-free, required checks are green, and the current PR head SHA exactly matches the tested SHA.
- Preserve existing Scene JSON compatibility and ProRes/MP4/PNG export behavior.
- Never label a stage complete based only on documentation or UI presence; require an executable test and a representative Canvas 3D scene.
- Performance: detect available GPU/backend and use bounded mesh/texture/animation budgets; degrade preview quality before compromising final project data.

## Current implementation boundary

Stage 7E facial blendshapes is merged. Stage 7F sequencer PRs are currently under validation. Stages 7G–7M above are planned and must not be represented as implemented until code and tests land.
