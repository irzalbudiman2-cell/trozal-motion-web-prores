# Stage 7Q — IK & Ground Contact Foundation

## Goal
Add a universal, deterministic inverse-kinematics and contact-solving foundation for Browser AI and Ollama, without changing existing Scene v2 assets unless the user explicitly applies a solve.

## Scope
- Two-bone IK solver with stable pole-vector handling and reach clamping.
- End-effector targets for feet, paws, hands, wheels, and mechanical tool tips.
- Ground-plane contact detection and optional foot/paw pinning over a selected clip interval.
- Bake solved joint rotations into editable animation channels compatible with the Stage 7F sequencer and Stage 7P retargeted clips.
- Adaptive iteration and sample caps for low, balanced, and high quality; deterministic CPU implementation first.
- Preview report for unreachable targets, missing joints, and contact slips.

## Safety and compatibility
- Never overwrite source clips; create a new clip on explicit apply.
- Preserve Scene v2 IDs, rig references, existing keyframes, and animation metadata.
- Bound solver iterations, samples, duration, and generated channels.
- Keep Browser AI and Ollama schemas, UI behavior, and tests aligned.

## Required validation
- Unit tests for reachable/unreachable two-bone chains, pole-vector degeneracy, mirrored limbs, and deterministic output.
- Contact tests for planted foot intervals, release transitions, and uneven source timing.
- Integration tests proving appended clips remain editable in the existing sequencer.
- Browser Validate + Build ProRes 4444; Ollama Validate + Browser Smoke + Build ProRes 4444.
- Merge only when every required gate passes on the exact current PR head SHA.

## Explicit non-goals
This stage is not full-body neural mocap, a physics collision engine, automatic rigging/weight painting, or a guarantee of anatomically correct motion for arbitrary rigs.
