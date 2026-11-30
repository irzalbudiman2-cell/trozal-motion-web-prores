# TROZAL MOTION — Universal 3D Animation & AI Cinematic Creation Roadmap

**Product direction:** UNIVERSAL 3D ANIMATION. Complex dragon creation is a flagship stress-test and a specialized module, not the definition or limit of the product.

**Locked scope:** inputs = text prompt, images, video, imported 3D assets, and mixed references; quality target = cinematic with adaptive resource budgets; targets = Browser AI and Ollama with aligned capabilities and scene schema. Hardware baseline includes 16 GB RAM / GTX 1660 Super-class systems.

## 1. Product outcome — one universal creation system

TROZAL MOTION must create and animate editable 3D scenes across multiple domains:

- **Characters and creatures:** humans, humanoids, animals, monsters, dragons, winged and serpentine creatures.
- **Mechanical objects:** robots, vehicles, aircraft, machinery, articulated devices and industrial assemblies.
- **Products and props:** consumer products, furniture, tools, accessories and detailed hard-surface objects.
- **Architecture and environments:** buildings, interiors, landscapes, city scenes and set dressing.
- **Motion and effects:** object animation, cameras, particles, procedural effects, environmental motion and cinematic scene direction.

The output is an editable scene, not a flattened video or a collection of unrelated primitives. Preserve geometry, materials, UVs/normals, object and part hierarchy, rig/skin data where applicable, animation tracks, camera, lighting, metadata and provenance in Canvas 3D Scene JSON.

## 2. Two complementary layers

### A. Universal 3D Animation Core

This is the foundation used by every asset category:

1. Universal scene graph and semantic object/part hierarchy.
2. Procedural and imported geometry pipeline with topology, normals, UVs, bounds, LOD and editable part IDs.
3. Universal transform animation, skeletal animation, morphs, constraints, clip sequencing, motion graphs and camera animation.
4. Shared materials, lighting, environment/HDRI, rendering and export.
5. Provider-neutral AI orchestration, validation, cancellation, progress reporting and adaptive resource management.
6. Scene JSON persistence, undo/redo, timeline, preview and deterministic frame evaluation.

### B. Specialized domain modules

Modules extend the core without narrowing or replacing it:

- **Organic Creature System:** anatomy-aware characters and creatures, including the advanced dragon builder.
- **Mechanical Rigging System:** pivots, joints, hierarchies, constraints and motion profiles for robots, vehicles and machinery.
- **Product / Hard-Surface Builder:** dimensioned components, assembly hierarchy and material assignment.
- **Architecture / Environment Builder:** modular structures, spatial layout, terrain and environment assembly.
- **VFX System:** particles, trails, procedural effects and secondary environmental motion.

The dragon is a flagship benchmark for the Organic Creature System and for the Universal Core's ability to handle complex geometry, rigging, animation, lighting and export. It must not cause non-dragon categories to be treated as secondary or unsupported.

## 3. Input modes

1. **Text-to-3D:** parse a prompt into a structured scene brief, asset category, semantic parts, geometry constraints, materials, motion and camera intent.
2. **Image-to-3D:** accept one or multiple views; estimate shape, segmentation and materials with confidence labels. A single image is an inferred reconstruction, not guaranteed hidden-side accuracy.
3. **Video-to-motion:** extract motion/reference timing and retarget to compatible rigs or object hierarchies. Non-human anatomy and mechanical systems require domain-specific motion controls.
4. **3D model-to-animation:** import GLB/glTF first; validate nodes, meshes, materials, skins, joints, clips and morph targets; offer suitable rigging assistance when absent.
5. **Mixed references:** combine prompt, images, video and imported models with explicit source priority, provenance and conflict resolution.
6. **Procedural generation:** generate editable geometry and semantic parts; primitive placeholders may be used for blockout only, never presented as final high-quality assets.

## 4. Shared technical architecture

- **Input & understanding:** prompt parser, image/video feature adapters, asset classification, semantic part map, validation, provenance and confidence.
- **AI orchestration:** provider-neutral job schema; Browser AI and Ollama adapters; cancellable jobs, progress, retry and resource budgets. Local/free paths must work without silently requiring a paid API.
- **Universal geometry:** procedural mesh and optional local/external geometry providers; topology, normals, UVs, LODs, bounds, part IDs and mesh validation.
- **Rigging:** shared skeleton/skin foundation plus domain profiles for biped, quadruped, winged, serpentine and mechanical articulation.
- **Motion:** transforms, clip sequencing, crossfades, root motion, retargeting, motion graphs, constraints and secondary motion.
- **Simulation:** deterministic lightweight spring/constraint systems first; heavier physics optional and capability-gated.
- **Look development:** PBR, HDRI/environment, shadows, tone mapping, camera rigs, depth of field and scalable optional volumetrics.
- **Canvas integration:** editable hierarchy, Scene JSON persistence, undo/redo, timeline, preview and render.
- **Export:** preserve MP4, ProRes 4444 Alpha and PNG sequence; validate alpha, deterministic frame sampling and export parity.

## 5. Staged roadmap

### Gate 7F — Multi-Clip Animation Sequencer (merged foundation)
The sequencer foundation is merged in Browser AI and Ollama. Preserve its compatibility while extending it to universal object, character and domain-specific motion.

### Stage 7G — Universal Rigging & Articulation Foundation
- Extend rig inspection and semantic profiles beyond character-only terminology.
- Support biped, quadruped, winged creature, serpentine, generic skeletal and mechanical articulation profiles.
- Diagnose joints, hierarchy, skin weights, bind matrices, root structure and invalid references.
- Build toward editable bone/pivot controls, joint limits, mirror tools, weight diagnostics and safe auto-rig suggestions.
- Persist rig metadata in Scene JSON without breaking legacy scenes.
- **Acceptance:** fixtures for organic and mechanical profiles; deterministic serialization; malformed rigs fail safely; no regressions in GLTF skinning, facial blendshapes or sequencer.

### Stage 7H — Universal Procedural Asset & Object Builder
- Generate editable semantic parts for characters, creatures, props, products, robots, vehicles, machinery and environment assets.
- Support both organic surface construction and hard-surface/component assembly.
- Provide object dimensions, part relationships, material slots, topology/UV/normal validation and controllable detail.
- Preview/blockout and final-quality modes must be clearly distinguished.
- **Acceptance:** representative fixtures across multiple asset domains; editable hierarchy; valid geometry and bounds; stable Scene JSON round-trip; bounded mesh and memory budgets.

### Stage 7I — Specialized Organic Creature System & Advanced Dragon Builder
- Anatomy-aware parts: skull, jaw, horns, segmented neck, torso, limbs, claws, wing membranes/fingers and segmented tail.
- Generate connected organic surfaces with controllable silhouette, topology, UVs, normals and semantic part IDs.
- Support creature-specific rigging and motion: breathing, blinking, jaw, gait, wing articulation, flight, landing, tail balance and expressions.
- Provide preview/quality modes and bounded mesh budgets.
- **Acceptance:** a complex dragon has editable connected/intentional topology, valid normals/bounds, rig-ready hierarchy, stable Scene JSON round-trip and working animation. This is a benchmark module, not a restriction on the universal product.

### Stage 7J — Prompt-to-3D & Image-to-3D Orchestration (all asset categories)
- Convert prompts and image references into structured generation briefs for any supported asset category.
- Use category-aware semantic decomposition, geometry constraints and material intent.
- Support single-image inferred reconstruction and multi-view reconstruction with confidence labels.
- Define pluggable geometry providers; local/free path preferred, external provider optional and never silently required.
- **Acceptance:** fixtures for multiple categories, prompt parsing, image metadata, missing provider, cancellation, invalid outputs and provenance. Never claim 3D generation if only a 2D preview is produced.

### Stage 7K — Video-to-Motion & Universal Motion Graph
- Extract timed motion cues from video and retarget only to compatible rigs or object structures.
- Support character/creature movement, mechanical articulation, vehicle motion, camera movement and environmental motion.
- Add domain-specific procedural layers such as wing/tail motion and mechanical joint cycles.
- Blend layers with the sequencer and facial/morph tracks.
- **Acceptance:** deterministic time sampling, loop/crossfade tests, compatibility warnings and representative motion fixtures across domains.

### Stage 7L — Physics, Constraints & Secondary Motion
- Add stable lightweight spring/constraint motion for tails, wings, antennae, suspension, articulated mechanisms, cloth-like surfaces and follow-through.
- Heavy physics remains optional and capability-gated.
- **Acceptance:** bounded CPU/GPU cost, deterministic fallback, pause/resume and export-frame consistency.

### Stage 7M — Cinematic Look Development & Scene Direction
- Shared PBR materials, environment/HDRI, shadow quality, tone mapping, camera rigs, depth of field and optional volumetrics.
- Provide adaptive quality presets: Draft, Balanced, High and Cinematic; preview and final-render budgets are separate.
- Ensure domain-neutral lighting/material controls, with optional category-aware presets (e.g. metallic machinery, organic skin/scales, product studio).
- **Acceptance:** WebGL2/WebGPU fallback tests, lighting parity checks, no black-scene regressions and render/export regression suite.

### Stage 7N — End-to-End Universal Creation Wizard & Production Validation
- One guided flow for prompt/image/video/model/mixed input and all supported asset categories.
- Show editable intermediate results, stage progress, warnings, cancel/retry and reproducible project packages.
- Validate at least these end-to-end benchmarks: complex dragon, articulated robot or vehicle, detailed product/prop, and an architectural/environment scene.
- **Acceptance:** Browser AI and Ollama produce editable scenes with valid hierarchy, geometry, motion, lighting and export; report unsupported capabilities honestly.

## 6. Quality, compatibility and merge gates

- Develop only on isolated feature branches; never push feature work directly to main.
- Keep Browser AI and Ollama behavior/schema aligned; adapter-specific implementation is acceptable.
- Keep PRs draft until unit, regression, validation, smoke, build and relevant export tests pass.
- Merge only when the PR is open, mergeable, conflict-free, all required checks are green, and the current PR head SHA exactly matches the tested SHA.
- Preserve legacy Scene JSON compatibility and MP4/ProRes 4444 Alpha/PNG export behavior.
- Never label a stage complete based only on documentation or UI presence; require executable tests and representative Canvas 3D scenes.
- Detect available GPU/backend and use bounded mesh, texture and animation budgets. Degrade preview quality before compromising final project data.
- Report provider, GPU and feature limitations explicitly; do not silently substitute a 2D result for a requested 3D asset.

## 7. Implementation status boundary

- Stage 7E facial blendshapes: merged.
- Stage 7F multi-clip sequencer: merged in Browser AI and Ollama.
- Stage 7G universal rigging foundation: implementation PRs are separate and must pass current validation before merge.
- Stages 7H–7N: roadmap/planned until code, tests and representative scene validation are completed.

**Important:** this document defines product scope and acceptance criteria. It does not claim that planned generation, auto-rigging, physics or AI reconstruction capabilities already exist in the application.
