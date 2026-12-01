# TC3D — Stages 8D–8F Advanced Interchange

This is the TC3D format/parser/interchange track. It does not own Engine rigging, renderer execution, or editor UI.

## Stage 8D — Skinning and morph interchange
- Parse and validate skin joint indices, inverse-bind matrices, vertex joint indices/weights.
- Normalize and validate influence sets with explicit diagnostics; preserve original values in source metadata where safe.
- Decode morph target deltas for POSITION/NORMAL/TANGENT and validate target counts/weights.
- Map animation channels targeting joints and morph weights into canonical TC3D tracks.
- Reject out-of-range joints, non-finite matrices, invalid component types and over-budget data.

## Stage 8E — Coordinate systems and materials
- Canonical axis/up/handedness and unit metadata with explicit conversion matrices.
- PBR material normalization: base color, metallic-roughness, emissive, alpha mode/cutoff, double-sided.
- Preserve unsupported extensions as warnings/source metadata; never silently reinterpret them.
- Round-trip tests for axis conversion, units, material factors and texture URI references.

## Stage 8F — Asset package and integrity
- Deterministic manifest ordering, content hashes, MIME/size metadata and dependency graph.
- Safe relative URI resolution; caller-supplied resolver only, no implicit network fetch.
- Optional packed binary payload container with offset/length/alignment checks and strict total-size caps.
- Duplicate path/hash detection, missing dependency diagnostics and package validation report.

## Acceptance and boundary
- Parser never executes source code or automatically fetches remote assets.
- Binary offsets, lengths, alignment, hash and aggregate-size budgets are validated before allocation.
- TC3D remains a portable interchange format; renderer-specific GPU buffers and runtime policy stay in Engine adapters.
- Browser AI and Ollama must share fixture files and equivalent parser test outcomes.
