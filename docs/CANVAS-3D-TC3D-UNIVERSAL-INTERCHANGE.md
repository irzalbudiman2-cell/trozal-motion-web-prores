# TROZAL CANVAS 3D Universal Interchange Format (TC3D) v1.0.0

TC3D is a JSON scene interchange contract shared by Browser AI and Ollama. Both adapters validate a document and convert it to the existing runtime Scene JSON v2 only after validation.

## Supported
- Primitive objects: cube, sphere, torus, cylinder, cone and plane.
- Static triangle meshes with positions, normals and UV arrays.
- Position, Euler rotation in degrees, scale and parent hierarchy.
- Base color, metallic, roughness, emission and supported material presets.
- Built-in motion: none, spin, orbit, bounce and pulse; up to 500 transform keyframes per object.
- Duration 1–120 seconds, FPS 1–120, loop, environment, ambient intensity, camera and up to three lights.
- Maximum 100 objects and 90,000 triangle vertices per mesh.

## Coordinate contract
Right-handed, Y-up, meter units. Rotations are Euler degrees in X/Y/Z order. Animation time is seconds. Scale components are positive and range from 0.1 to 100.

## Document structure
A TC3D JSON document has format=TC3D, version=1.0.0, coordinateSystem={handedness:right,upAxis:Y,units:meter}, and scene={settings,camera,lights,objects}. Each object contains id, name, type, transform={position:[x,y,z],rotation:[rx,ry,rz],scale:[sx,sy,sz]}, optional material and motion blocks. Mesh objects additionally require geometry={positions,normals,uvs}. Keyframes use time plus optional position, rotation, scale and easing.

## Import and export
Open CANVAS 3D and use Import TC3D or Export TC3D in the header. Files use UTF-8 JSON and the .tc3d extension; .json is also accepted on import. Import validates before applying the scene. The browser API window.TROZAL_CANVAS3D_TC3D exposes validate, parse, toProject, fromProject and stringify.

## v1.0 limits
TC3D v1.0 does not encode GLTF skeletal assets, skin weights, morph targets, HDRI image payloads, image textures, custom shader code, physics state, or renderer-specific WebGPU/WebGL data. Export refuses unsupported embedded content rather than silently dropping it. Use GLB/glTF for skinned character interchange until a later TC3D extension defines those payloads. TC3D is a data format, not executable JavaScript; do not place HTML, JS, JSX, shader source, CDN URLs or arbitrary code in a TC3D file.
