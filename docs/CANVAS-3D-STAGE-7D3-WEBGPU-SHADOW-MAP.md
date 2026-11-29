# CANVAS 3D Stage 7D.3 — WebGPU depth shadow map

## Scope
Implement a real depth-only shadow pass for the WebGPU renderer, matching the existing WebGL2 Stage 7D.1/7D.2 behavior for static scene meshes.

## Implemented
- Reusable `depth32float` shadow texture with render-attachment and texture-binding usage.
- Dedicated depth-only WebGPU pipeline and render pass.
- Light-space view-projection matrix based on the primary Key light.
- 3×3 PCF using a comparison sampler and configurable bias, resolution, and softness.
- Shadow visibility attenuates direct Key/Fill/Rim lighting while ambient and HDRI contribution remain independent.
- Shadow texture is recreated only when the resolution changes; it is not allocated per frame.
- Existing Stage 7C contact shadows remain available as a separate fallback/layer.
- WebGPU resolution uses the device's `maxTextureDimension2D` limit.

## Explicit limitation
This iteration does not yet render skeletal/rigged meshes into the WebGPU shadow depth pass. The existing renderer selection continues to route skinned scenes to WebGL2, and the WebGPU depth pass skips any skeletal object defensively. Skeletal shadow casting is reserved for the next isolated sub-stage so that skinning matrices and shadow depth deformation can be validated independently.

## Validation
- Static contract test checks the depth-only pipeline, comparison sampler, PCF, settings wiring, resource reuse, and Stage 7C preservation.
- Existing WebGL2 Stage 7D.1 and 7D.2 tests remain in the validation workflow.
- Browser CI does not guarantee a physical WebGPU device. Hardware visual verification is still required for shadow bias, PCF appearance, and GPU-driver differences.
