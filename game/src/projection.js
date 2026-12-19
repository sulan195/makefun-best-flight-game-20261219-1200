// Chase/cockpit camera + perspective projection shared by renderer,
// minimap bearing and the autopilot's target readout.
export function makeCamera(a, view, w, h, shake = 0, t = 0) {
  const fx = Math.sin(a.heading) * Math.cos(a.pitch);
  const fy = Math.sin(a.pitch);
  const fz = -Math.cos(a.heading) * Math.cos(a.pitch);
  const back = view === 'cockpit' ? -6 : 150;
  const up = view === 'cockpit' ? 9 : 52;
  const shX = shake ? Math.sin(t * 47) * shake * 7 : 0;
  const shY = shake ? Math.cos(t * 53) * shake * 6 : 0;
  const cam = {
    x: a.x - fx * back, y: a.y - fy * back + up, z: a.z - fz * back,
    fx, fy, fz, w, h, focal: h * 1.05, horizon: h * 0.46 + a.pitch * h * 0.55 + shY,
    roll: a.roll * 0.55, shX,
  };
  // Right vector = forward x world-up, normalised in the horizontal plane.
  cam.rx = -fz; cam.rz = fx;
  const rl = Math.hypot(cam.rx, cam.rz) || 1;
  cam.rx /= rl; cam.rz /= rl;
  return cam;
}
export function project(cam, x, y, z) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const depth = dx * cam.fx + dy * cam.fy + dz * cam.fz;
  if (depth < 8) return null;
  const right = dx * cam.rx + dz * cam.rz;
  const upv = dy - depth * cam.fy;
  let sx = cam.w / 2 + (right / depth) * cam.focal + cam.shX;
  let sy = cam.horizon - (upv / depth) * cam.focal;
  // Roll the whole frame around screen centre.
  const cx = cam.w / 2, cy = cam.h / 2;
  const cos = Math.cos(cam.roll), sin = Math.sin(cam.roll);
  const ox = sx - cx, oy = sy - cy;
  sx = cx + ox * cos - oy * sin;
  sy = cy + ox * sin + oy * cos;
  return { x: sx, y: sy, depth, scale: cam.focal / depth };
}
export function bearingTo(a, x, z) {
  const target = Math.atan2(x - a.x, -(z - a.z));
  let diff = target - a.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}
