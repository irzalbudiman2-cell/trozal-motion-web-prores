# TC3D Stage 15 — Skeleton Interchange

Adds an optional \`extensions.trozalSkeleton\` payload to TC3D 1.4.0 without changing the base envelope version.

- Skeletons: unique bone IDs, parent links, acyclic hierarchy, finite local transforms.
- Skins: mesh/skeleton references and per-vertex bone influences.
- Influence constraints: 1–8 unique bone references per vertex, normalized weights (tolerance 1e-4).
- Optional inverse bind matrices: one finite 4×4 matrix per bone.
- The extension remains optional so existing TC3D documents continue to round-trip.

This stage defines and validates interchange data. It does not claim GPU vertex deformation or automatic mesh binding is already integrated.
