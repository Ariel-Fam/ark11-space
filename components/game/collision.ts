type Point = { x: number; y: number; z: number };
type Position = [number, number, number];

export function segmentHitsSphere(start: Point, end: Point, center: Position, radius: number) {
  const dx = end.x-start.x, dy = end.y-start.y, dz = end.z-start.z;
  const length = dx*dx+dy*dy+dz*dz;
  const t = length ? Math.max(0, Math.min(1, ((center[0]-start.x)*dx+(center[1]-start.y)*dy+(center[2]-start.z)*dz)/length)) : 0;
  return (start.x+dx*t-center[0])**2 + (start.y+dy*t-center[1])**2 + (start.z+dz*t-center[2])**2 <= radius*radius;
}

export function segmentHitsBox(start: Point, end: Point, center: Position, size: Position, padding = 0.5) {
  let near = 0, far = 1;
  const origins = [start.x,start.y,start.z];
  const ends = [end.x,end.y,end.z];
  for (let axis=0;axis<3;axis++) {
    const min = center[axis]-size[axis]/2-padding, max = center[axis]+size[axis]/2+padding;
    const direction = ends[axis]-origins[axis];
    if (Math.abs(direction)<1e-8) { if(origins[axis]<min || origins[axis]>max) return false; continue; }
    const a = (min-origins[axis])/direction, b = (max-origins[axis])/direction;
    near = Math.max(near,Math.min(a,b)); far = Math.min(far,Math.max(a,b));
    if(near>far) return false;
  }
  return true;
}
