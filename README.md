
  # Create spaceship experience

  This is a code bundle for Create spaceship experience. The original project is available at https://www.figma.com/design/gcZUhVudFFszEA7CJYlpN0/Create-spaceship-experience.

  ## Running the code

  Run `npm i` to install the dependencies.

  Run `npm run dev` to start the development server.

## Space revamp

- Standard PlayStation / Xbox gamepads: left stick moves relative to heading,
  right stick turns/aims, **X / A rises**, **Circle / B descends**, **R2 / RT fires**,
  **L2 / LT boosts**, and **Options / Menu starts, pauses, or resumes**.
  Keyboard controls remain available. Click Launch once if the browser requires a
  pointer gesture to unlock audio. Use HTTPS or localhost for gamepad access.
- Flight follows the movement conventions and 0.18 stick deadzone of
  [parkour-mall](https://github.com/Ariel-Fam/parkour-mall), with the requested
  trigger remapping. Speeds are tuned for Ark11's larger space environment.
- `public/models/space-kit.glb` contains four cratered asteroids, a relay satellite,
  a propellant tank, an engine wreck, and a caged fuel cell. The generated asteroid
  variants and fuel cell remain in use. Floating collision objects instead use all
  13 optimized assets in `public/models/web/collision`. The original collision
  model files have been removed from the repository. Their original proportions and textures are
  preserved; collision bounds follow their scaled dimensions and vertical drift.
  Geometry and textures are shared across repeated instances.
- Runtime models live in `public/models/web/`; non-collision source GLBs are preserved.
  The four runtime GLBs total approximately 7.3 MB. The new kit is 540 KB.
- `public/space.hdr` is a 2048 × 1024 web export of the supplied `scace.hdr`.
  Original HDR is preserved. Colored stars follow the camera and use a single draw call.
- HUD writes are capped at roughly 11 Hz, projectile meshes are pooled/instanced,
  projectile collisions sweep the traveled segment, per-pickup point lights are
  removed, and fresh runs reset animation, flight, checkpoints, and projectile state.

### Validation

Browser-ready GLBs in `public/models/web/` and `public/models/space-kit.glb`
are stored directly in Git so deployments do not depend on Git LFS downloads.
Large source models remain in LFS. `npm run build` validates runtime GLB headers
and sizes before compiling, and fails if an LFS pointer is present.

`npm test` checks analog deadzones, controller mappings/disconnection, and swept
projectile collisions. `npm run build` checks TypeScript and the production build.
For hardware testing: launch with Options, test both sticks and X/Circle, fire with
R2, boost with L2, then unplug the pad and verify the game pauses.

### Rebuild assets

With Blender's MCP extension listening locally on port 9876:

```sh
python3 scripts/blender_bridge.py scripts/build_space_assets.py
```

This creates a separate **ARK11 Space Kit** scene and restores the previously
active scene. The script replaces only its previously generated asset scene.
To rebuild optimized copies of the original models with Blender in the background:

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/optimize_models.py
```

The player ship uses `spaceship-flight.glb`: a continuous hull with about 55,000
triangles, baked 2048 px color and tangent-space normal textures, and an opaque
metal material. Rebuild it separately to preserve its UV detail:

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/rebuild_ship.py
```

The simplification targets are approximate: disconnected geometry can prevent
Blender from reaching the requested triangle count. No runtime mesh decoder or
external asset CDN is needed.

To regenerate the floating collision models, supply the original 13 GLBs from an
external directory; only optimized collision assets are retained in this repo:

```sh
ARK11_COLLISION_SOURCE_DIR=/path/to/originals /Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/optimize_collision_models.py
```

This welds redundant vertices, simplifies geometry, and resizes textures to 512 px.
A second pass consolidates fragmented surfaces on models still above the polygon
budget, using a maximum weld distance of 0.05% of the model size. The highly
fragmented rocket-stall mesh gets a rebuilt surface with a baked 1024 px color
texture.
`public/models/web/collision/manifest.json` records actual output sizes and triangle
counts. AppleDouble `._` metadata files are not treated as models.
