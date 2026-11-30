# CANVAS 3D Stage 7D.9 — Facial Blendshapes and Character Expressions

## Scope
Stage 7D.9 adds a facial-expression layer on top of the existing glTF 2.0 morph-target and skeletal animation pipeline. It is additive: imported clips continue to animate normally, and facial presets layer onto the sampled per-node morph weights.

## Supported expression presets
- Neutral, Smile, Laugh, Sad, Angry, Surprised
- Blink, Blink Left, Blink Right, Jaw Open
- Viseme A, E, O, U, M for dialogue/lip-sync blocking

## glTF target naming
The importer preserves names from `mesh.extras.targetNames`, primitive extras, or a target-level name fallback. Expression matching is case-insensitive and ignores punctuation/separators. Unrecognized targets are left unchanged. The UI reports detected named facial morph targets and disables expression controls when no names are available.

## Runtime and persistence
- Facial preset and intensity are sanitized with the skeletal asset and persist through Scene JSON.
- Preset weights are layered over sampled animation weights and clamped to a safe range.
- Existing WebGL2 and WebGPU morph color/shadow paths consume the same pose weights; no separate renderer path is introduced.
- Up to 32 morph targets remain supported per primitive.
- Neutral mode leaves animation weights unchanged.

## Validation
`tests/canvas-3d-facial-expressions-stage7d9.test.cjs` checks target-name persistence, expression mapping, left/right blink aliases, neutral behavior, intensity clamping, asset serialization, and UI wiring.
