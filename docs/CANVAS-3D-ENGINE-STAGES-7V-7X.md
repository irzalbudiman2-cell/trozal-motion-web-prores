# Engine Stages 7V–7X

Three coordinated Engine milestones, kept separate from TC3D adapters.

## 7V — Universal Rigging Core
Creates semantic joint hierarchies from editable Scene v2 meshes, detects cycles, builds inverse-bind translation matrices and bounded four-slot vertex influences. Current weighting is rigid semantic binding with a parent blend for deform roles; continuous heat-weight skinning and runtime GPU deformation remain follow-up work.

## 7W — Universal Motion Runtime
Deterministic role-based clips for idle, walk, run, fly, flap, attack, landing, machine cycles and vehicle drive. Includes sampling, blending and Scene v2 keyframe baking. These are procedural transform clips, not full physical simulation.

## 7X — Cinematic Effects Simulation
Deterministic analytic particle emitters for fire, smoke, water, explosion, dust and magic. Renderer-neutral samples are capped at 1,000 particles, 20 seconds and 60 FPS. Volumetric fluids and GPU particle rendering remain future work.

Each module is isolated and covered by Node tests. No existing renderer, export pipeline, main branch or TC3D adapter is modified.