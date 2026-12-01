# Stage 7U — Universal Procedural Anatomy

## Scope

Stage 7U adds a deterministic dragon anatomy generator as editable, independently selectable triangle meshes. It is separate from TC3D file-format adapters.

## Included anatomy

- torso, chest armor, pelvis and two neck sections
- skull, muzzle, hinged lower jaw, mouth interior, tongue, eyes, brows, nostrils, horns and fangs
- left/right wing shoulders, membranes and articulated spars
- four independently represented limbs, feet and three claws per foot
- five segmented tail meshes, tail tip and dorsal spines
- seeded flank scales and separate belly scutes

## Runtime contract

- Module: \`canvas-3d-dragon-anatomy-stage7u.js\`
- UI: \`canvas-3d-dragon-anatomy-ui-stage7u.js\`
- API: \`TROZAL_CANVAS3D_DRAGON_ANATOMY_STAGE7U.generateDragon(options)\`
- Output: TROZAL MOTION Scene v2-compatible objects with \`meshData.positions\`, \`normals\`, and \`uvs\`
- Semantic fields: \`semanticPartId\`, \`semanticParentId\`, \`rigRole\`, \`anatomyRegion\`, and \`materialSlot\`
- Quality presets: low, medium, high
- Deterministic seed controls repeatable scale placement
- Coordinate convention: Y up, +Z forward, -X left

## Safety and budgets

No network access, dynamic code evaluation, or third-party runtime is used. Geometry is checked for finite attributes, aligned position/normal/UV arrays, unique IDs, unique semantic parts, and declared part/vertex/triangle budgets. Tube and membrane surfaces are intentionally open; watertightness is not claimed for those surfaces.

## Acceptance

- at least 65 and no more than 80 editable meshes
- all required semantic groups present
- repeated seed produces identical geometry
- low/medium/high presets produce increasing mesh density
- invalid quality and malformed mesh data are rejected
- Scene v2 UI integration refuses to exceed the 100-object scene limit
