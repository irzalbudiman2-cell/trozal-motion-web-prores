# CANVAS 3D Stage 7F — Multi-Clip Animation Sequencer

Adds a timeline-based skeletal animation sequencer on imported glTF clips. Choose a clip, set segment duration, crossfade-in, easing, and optional loop, then add it at the current playhead. Add more segments at later times; overlapping adjacent segments crossfade. Clear the sequence to restore the existing single-clip/blend/transition workflow.

Segments are capped at 128 and persisted in Scene JSON. Segment time maps to source clip duration; looped segments wrap deterministically. WebGL render and shadow paths share the same computed sequence pose.

Regression: `tests/canvas-3d-animation-sequencer-stage7f.test.cjs`.
