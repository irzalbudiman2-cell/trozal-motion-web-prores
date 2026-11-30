# Canvas 3D Stage 7R — Motion-Aware IK & Foot Locking

## Goal
Bake world-space stance contacts against a selected source skeletal animation. Stage 7Q supplied the deterministic two-bone solver; Stage 7R samples the actual source clip at bounded intervals, detects or accepts foot-contact windows, and solves the leg chains at each sample.

## Runtime
- Select a rigged asset and source clip in Skeletal Animation.
- Auto mode detects stance windows from foot height and horizontal speed; manual mode pins feet over a chosen clip interval.
- Each detected/manual stance window anchors the foot's world-space X/Z and projects it to the selected ground Y.
- The two-bone solver corrects thigh/shin rotations at every sample.
- The generated clip contains the sampled source animation tracks plus corrected IK rotations, so root/body movement is retained.
- Original clips remain unchanged; the baked result is appended as a new editable clip and can enter the existing sequencer.

## Bounds and safety
- Up to four leg chains, 240 samples and 128 output channels per bake.
- Low/balanced/high sampling profiles target 8/15/24 samples per second.
- Requires conventional left/right thigh → shin → foot/paw joint naming and direct parent-child chains.
- IK chain ancestors must use editable TRS transforms. Matrix-only chain hierarchies are rejected with a clear error.
- Reach-limited samples are reported rather than silently claiming perfect contact.

## Known limitations
This is a deterministic CPU two-bone foot-contact bake, not a full-body solver, live physics, collision engine, automatic rigging/weight painting, or neural motion capture. Automatic stance detection depends on ground height and motion thresholds; manual intervals are available for unusual rigs. Non-uniformly scaled or unusually oriented rigs may need manual tuning. Contact correction is baked to editable animation channels, not evaluated as a live runtime constraint.

## Validation
The test file tests/canvas-3d-motion-aware-foot-lock-stage7r.test.cjs covers source clip preservation, root-motion track retention, stance interval baking, planted foot world-space stability, contact detection and invalid source/rig handling. ProRes build workflow checks syntax, copies the runtime module to the Pages site and executes the tests.
