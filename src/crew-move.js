// How a man's body follows what he does: which way he really moves, how hard he starts and stops, the trip of the left hand to a new magazine.
const Z = { sd: 0, af: 0, as: 0, hx: 0, hy: 0 }, st = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const STILL = Z;
export function stride(ch, dt, s) {
  const m = ch.mv ??= { sd: 0, af: 0, as: 0, hx: 0, hy: 0, vf: 0, vs: 0, x: ch.root.position.x, z: ch.root.position.z }, p = ch.root.position, y = ch.root.rotation.y, sn = Math.sin(y), cs = Math.cos(y), dx = p.x - m.x, dz = p.z - m.z; m.x = p.x; m.z = p.z; if (dt <= 0) return m;
  const sp = s.speed || 0, f = Math.max(-1, Math.min(1, sp > .3 ? (s.fwd || 0) / sp : 0)), right = dx * cs - dz * sn, k = 1 - Math.exp(-dt * 9), jump = Math.abs(dx) + Math.abs(dz) > 1;
  const side = sp > .3 && !jump && Math.abs(right) > 1e-5 ? Math.sign(right) * Math.sqrt(1 - f * f) : 0; m.sd += (side - m.sd) * k;
  const vf = sp * f, vs = sp * side, q = 1 - Math.exp(-dt * 5); m.vf += (vf - m.vf) * q; m.vs += (vs - m.vs) * q; m.af = Math.max(-1, Math.min(1, (vf - m.vf) / 4)); m.as = Math.max(-1, Math.min(1, (vs - m.vs) / 4)); // still catching up = speeding up or braking
  m.hx = ch.hitK * (ch.hf ?? 1); m.hy = ch.hitK * (ch.hs ?? .5);
  m.rt = s.reload ? (m.rt || 0) + dt : 0; m.belt = m.rt ? st(.55, .85, m.rt) * (1 - st(1, 1.35, m.rt)) : 0; return m;
}
