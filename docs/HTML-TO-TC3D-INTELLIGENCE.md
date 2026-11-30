# HTML-to-TC3D Intelligence Converter

The converter analyzes HTML and inline CSS without executing source JavaScript. It produces a TC3D 1.0 scene for the existing CANVAS 3D importer.

## Supported in this first implementation
- Basic HTML visual nodes and common semantic/text/media elements.
- Inline styles and simple tag, class and ID selectors in inline style blocks.
- CSS colors, dimensions, translate/rotate/scale transforms.
- Inline \`@keyframes\` transform tracks and animation duration.
- Parent-child hierarchy where both nodes map to scene objects.
- Paste-in HTML or local .html/.htm file input, with a conversion report and explicit import confirmation.

## Conversion behavior and limits
- CSS pixels are mapped to meters at 100 px = 1 m; CSS Y is inverted to the scene's Y-up coordinate system.
- HTML rectangles map to primitive cube/plane placeholders. Text, images, canvas and video map to planes.
- External stylesheets, external assets, JS-driven DOM/canvas/WebGL animation, SVG path geometry, complex CSS filters, blend modes, clip paths, custom shaders and physics are not reconstructed.
- Source scripts are never evaluated. This avoids running untrusted HTML inside the TROZAL application.
- Media nodes are placeholders; their pixel data is not embedded.
- Up to 100 objects are emitted. Inspect and adjust geometry, camera, scale, materials and motion after import.

The converter reports unsupported features instead of claiming a pixel-perfect conversion. Three.js and other WebGL scenes require dedicated adapters or GLB/glTF export for high-fidelity geometry and skeletal animation.


## v1.1 improvements
- Extracts visible text from common semantic elements into stable scene object labels, including nested inline emphasis.
- Uses CSS typography size as a fallback for text-plane height and maps absolute `left` / `top` offsets when no transform is specified.
- Preserves supported CSS animation timing functions (linear and standard ease variants) in generated keyframe interpolation.
- Continues to avoid script execution and reports unsupported browser-dependent behavior. This is a deterministic static approximation, not a pixel-identical browser layout engine.
