# CANVAS 3D Stage 7E — Facial Animation Timeline

## Scope
Stage 7E extends the Stage 7D.9 expression presets into a deterministic facial animation track. Expressions can be captured at the current scene playhead, interpolated over time, and serialized with the skeletal asset.

## Workflow
1. Import a rigged GLB/glTF with named facial morph targets.
2. Choose an expression preset and intensity.
3. Move the scene playhead and choose another expression.
4. Press **Add Facial Keyframe at Playhead** to capture each pose.
5. Playback interpolates between expression weights and holds the final pose after the last keyframe.

## Runtime behavior
- Keyframes are sorted and deduplicated by timestamp; a new capture at the same time replaces the old keyframe.
- Expression intensity is clamped to 0–100%; keyframe count is capped at 512 and time at 120 seconds.
- Linear, ease-in, ease-out, ease-in-out, and smoothstep interpolation are supported.
- Facial tracks layer over sampled skeletal morph animation and feed the same WebGL2/WebGPU color and shadow pose pipeline.
- The track is sanitized and preserved in Scene JSON; clearing the track restores the live expression preset behavior.

## Validation
`tests/canvas-3d-facial-timeline-stage7e.test.cjs` covers ordering, interpolation, hold behavior, replacement, clamping, and studio controls.
