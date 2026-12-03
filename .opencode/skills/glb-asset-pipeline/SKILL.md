---
name: GLB Asset Pipeline
description: Blender scripting conventions, glTF optimisation, budget enforcement, KTX2 compression.
---
# GLB Asset Pipeline

## Blender scripting (bpy)

- Run headless: `blender -b -P script.py`
- Output: glTF 2.0 / GLB format
- Conventions: Y-up, metre scale, applied transforms
- Materials: PBR metallic-roughness, baked where possible
- UV: single UV set per mesh, no overlapping for baked lighting

## Optimisation pipeline

1. Export GLB from Blender
2. `npx gltf-transform dedup` — merge duplicate accessors
3. `npx gltf-transform draco` — compress geometry
4. `npx gltf-transform resize` — resize textures to budget
5. `npx gltf-transform ktx2` — compress textures to KTX2/Basis
6. Validate: `npx gltf-transform validate`
7. Measure: file size, triangle count, texture memory
8. Record in `assets/manifest.json`

## Budget enforcement

Each asset entry in manifest.json:

```json
{
  "id": "hub-platform",
  "file": "public/models/hub-platform.glb",
  "triangles": 12000,
  "triangleBudget": 20000,
  "fileSizeKB": 180,
  "fileBudgetKB": 500,
  "textures": [
    { "name": "hub-base.ktx2", "sizeKB": 256, "budgetKB": 512 }
  ]
}
```

The asset-budget.mjs script reads this and fails if any value exceeds its budget.

## KTX2 notes

- KTX2 transcoding requires a renderer (detectSupport must be called with the Three.js renderer).
- Transcoding happens after the world renderer is created, not during preload.
- Basis Universal format for maximum GPU compatibility.
