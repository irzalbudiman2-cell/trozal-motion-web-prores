# TROZAL MOTION Engine Phase 6 — Stage 7AA: Universal Skeletal Skinning Runtime

## Purpose
Add a deterministic CPU reference implementation that applies Stage 7V four-influence rig bindings to editable Scene-v2 mesh data. This is the deformation foundation needed for complex organic characters, creatures, and articulated mechanical assets.

## Contract
- Accept only validated `trozal-rig-7v-v1` rigs with bounded joint and vertex counts.
- Build hierarchical joint matrices from the bind transforms plus an optional pose override.
- Apply inverse-bind matrices and up to four normalized vertex influences.
- Deform positions and correctly transform/normalize normals.
- Return new mesh/scene data without mutating the source project.
- Report per-object vertex counts and deformed bounds.
- No untrusted source execution, network access, renderer side effects, or hidden fallback.

## Explicit limits
This PR supplies a CPU reference backend and a public browser API. It does not yet claim GPU skinning, a new rig editor, production dragon motion, or complete renderer integration. GPU acceleration and interactive timeline binding remain follow-on stages.

## Acceptance
- Bind pose preserves source vertices.
- Single-joint translation and pivot rotation deform weighted vertices correctly.
- Mixed parent/child weights blend correctly.
- Normals remain finite and normalized after deformation.
- Invalid joint references, weights, mesh bounds, and mismatched vertex counts fail safely.
- Scene input is immutable.
- Both Browser AI and Ollama run the same contract tests and package the runtime into Pages output.
- Existing animation, renderer, Build ProRes, MP4, ProRes 4444 Alpha, and PNG contracts remain unchanged.
