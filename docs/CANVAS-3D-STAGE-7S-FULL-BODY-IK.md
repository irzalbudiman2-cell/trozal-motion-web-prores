# Canvas 3D Stage 7S — Universal Full-Body IK & Multi-Limb Coordination

## Purpose
Stage 7S adds a deterministic, dependency-free FABRIK solver foundation for coordinating multiple articulated chains in one solve pass. It is universal: legs, arms, wings, neck/spine, tails, tentacles and other appendages can be supplied as joint-position chains. Name classification is advisory and never required for explicit chain input.

## Runtime API
- `solveChain({ points, target, pole?, iterations?, tolerance? })` solves one chain while preserving segment lengths, with a bounded iteration count and an explicit reachable/unreachable result.
- `coordinateChains({ chains, bodyShiftWeight?, maxBodyShift?, iterations?, tolerance? })` solves up to 16 chains and optionally computes a bounded shared body compensation vector from weighted end-effector targets.
- `classifyChain(name)` provides broad role/side hints (leg, arm, wing, spine, tail, appendage, antenna, other).

## Safety and limits
- 2–32 joints per chain; at most 16 chains per coordination call.
- Maximum 48 FABRIK iterations; maximum shared body shift 0.35 scene units.
- Rejects malformed/non-finite coordinates and zero-length segments.
- Reports unreachable targets and segment-length errors rather than silently claiming a successful reach.
- Does not mutate source arrays or animation clips.

## Scope boundary
This is the solver and coordination foundation, not yet a complete GLTF skeletal-animation bake, automatic anatomical chain discovery for every rig, skin-weight editing, collision/physics simulation, or live full-body constraints. Stage 7T will connect these solve results to editable skeletal tracks and add contact/priority constraints. The existing Stage 7R foot-lock clip workflow remains separate and unchanged.
