/** Optimized derivatives only; never load the high-detail source folder at runtime. */
export const COLLISION_MODEL_NAMES = [
  'computePod', 'insustrialCrate', 'rocket', 'rover', 'shipBasin', 'shipBasin2',
  'helipad', 'hqBase', 'hqBase2', 'astronautGroup', 'roverStan', 'ufo', 'rocketStall',
] as const;
export const COLLISION_MODEL_URLS = COLLISION_MODEL_NAMES.map(name => `/models/web/collision/${name}.glb`);
