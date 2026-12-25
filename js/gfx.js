// Small toolkit: everything static is merged into a few vertex-coloured meshes, so phones stay cool.
import * as T from './three.js';
export { T };
const _v = new T.Vector3(), _n = new T.Vector3(), _nm = new T.Matrix3(), _m = new T.Matrix4();
const cols = new Map(), prims = new Map();
export const rgb = h => { let c = cols.get(h); if (!c) { const k = new T.Color(h); cols.set(h, c = [k.r, k.g, k.b]); } return c; };
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
export const prim = (key, make) => { let g = prims.get(key); if (!g) prims.set(key, g = make()); return g; };
const unitBox = () => prim('b', () => new T.BoxGeometry(1, 1, 1));
const unitBall = s => prim('s' + s, () => new T.SphereGeometry(1, s, Math.max(4, Math.round(s * 0.7))));
const unitCyl = (k, s) => prim('c' + k.toFixed(3) + '_' + s, () => new T.CylinderGeometry(k, 1, 1, s));

export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.k = []; this.pid = 0; this.base = null; }
  get mark() { return this.p.length / 3; }
  // col: hex, [bottomHex, topHex], or fn(x,y,z in local space) -> [r,g,b]
  add(g, m, col) {
    const P = g.attributes.position, N = g.attributes.normal, o = this.mark, full = this.base ? _m.multiplyMatrices(this.base, m) : m;
    _nm.getNormalMatrix(full);
    let lo = 0, hi = 1, a, b;
    if (Array.isArray(col)) { if (!g.boundingBox) g.computeBoundingBox(); lo = g.boundingBox.min.y; hi = g.boundingBox.max.y; a = rgb(col[0]); b = rgb(col[1]); }
    else if (typeof col !== 'function') a = rgb(col);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      _v.set(x, y, z).applyMatrix4(full); _n.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(_nm).normalize();
      this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z);
      const c = typeof col === 'function' ? col(x, y, z) : b ? mix(a, b, (y - lo) / (hi - lo || 1)) : a;
      this.c.push(c[0], c[1], c[2]); this.k.push(this.pid);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(o + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(o + i);
    return this;
  }
  // y is the BASE of boxes and cylinders, the CENTRE of balls and rings
  box(x, y, z, w, h, d, col, ry = 0, rx = 0, rz = 0) { return this.add(unitBox(), M(x, y + h / 2, z, rx, ry, rz, w, h, d), col); }
  cyl(x, y, z, r0, r1, h, col, seg = 12, rx = 0, ry = 0, rz = 0) { r0 = Math.max(r0, 1e-4); return this.add(unitCyl(r1 / r0, seg), M(x, y + h / 2, z, rx, ry, rz, r0, h, r0), col); }
  cone(x, y, z, r, h, col, seg = 10, rx = 0, ry = 0, rz = 0) { return this.cyl(x, y, z, r, r * 0.001, h, col, seg, rx, ry, rz); }
  ball(x, y, z, r, col, seg = 10, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { return this.add(unitBall(seg), M(x, y, z, rx, ry, rz, r * sx, r * sy, r * sz), col); }
  ring(x, y, z, R, r, col, rx = Math.PI / 2, ry = 0, rz = 0, seg = 32, arc = Math.PI * 2) { return this.add(prim('t' + (r / R).toFixed(3) + '_' + seg + '_' + arc.toFixed(2), () => new T.TorusGeometry(1, r / R, 6, seg, arc)), M(x, y, z, rx, ry, rz, R), col); }
  quad(x, y, z, w, h, col, ry = 0, rx = 0) { return this.add(prim('q', () => new T.PlaneGeometry(1, 1)), M(x, y, z, rx, ry, 0, w, h, 1), col); }
  tri(a, b, c, col) { // flat triangle, colours per corner allowed
    if (this.base) [a, b, c] = [a, b, c].map(q => new T.Vector3(...q).applyMatrix4(this.base).toArray());
    const o = this.mark; _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _n.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); _v.cross(_n).normalize();
    const nx = _v.x, ny = _v.y, nz = _v.z, cc = Array.isArray(col[0]) ? col : [col, col, col];
    [a, b, c].forEach((q, k) => { this.p.push(...q); this.n.push(nx, ny, nz); this.c.push(...cc[k]); this.k.push(this.pid); }); this.i.push(o, o + 1, o + 2); return this;
  }
  prism(x, y, z, w, h, d, col, ry = 0) { // gabled roof, base at y
    return this.add(prim('pr', () => { const g = new T.CylinderGeometry(1, 1, 1, 3, 1).toNonIndexed(); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, 0); g.scale(1 / (b.max.x - b.min.x), 1 / (b.max.y - b.min.y), 1); const P = g.attributes.position; let up = 0; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0.5 && Math.abs(P.getX(i)) < 0.1) up++; if (!up) { g.rotateZ(Math.PI); g.translate(0, 1, 0); } g.computeVertexNormals(); g.boundingBox = null; return g; }), M(x, y, z, 0, ry, 0, w, h, d), col);
  }
  at(x, y, z, ry, s, fn) { const old = this.base, m = M(x, y, z, 0, ry, 0, s); this.base = old ? old.clone().multiply(m) : m; fn(this); this.base = old; return this; }
  // wrap flat-built geometry (x sideways, z outwards) around the tree
  bend(from, r, th, y) {
    for (let i = from; i < this.mark; i++) {
      const a = th + this.p[i * 3] / r, R = r + this.p[i * 3 + 2], s = Math.sin(a), c = Math.cos(a), nx = this.n[i * 3], nz = this.n[i * 3 + 2];
      this.p[i * 3] = s * R; this.p[i * 3 + 1] += y; this.p[i * 3 + 2] = c * R; this.n[i * 3] = c * nx + s * nz; this.n[i * 3 + 2] = -s * nx + c * nz;
    }
  }
  build(pid) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    if (pid) g.setAttribute('pid', new T.Float32BufferAttribute(this.k, 1));
    g.setIndex(this.mark > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); return g;
  }
}

// see-through: a hole through the tree, from the camera to Emmy, made of tiny dots (no blending, so it costs next to nothing)
export const see = { value: new T.Vector4(0, 0, -1, -1), inside: 0 };
// which way is up from the camera, and how far down her feet are: whatever she stands on stays solid
export const feetAt = { value: new T.Vector4(0, 1, 0, 99) };
// how close to her a thing may be and stay solid: the branch under her feet does, in mid-air nothing should
export const edge = { value: 0.32 }, leafEdge = { value: 0.02 };
const SEE = full => `
  if (uSee.w > -0.5) { float sz = vViewPosition.z, se = -uSee.z; if (sz < se - uEdge) {
    float sd = length(vViewPosition.xy / -max(sz, 0.01) - uSee.xy / se) * se, sa = max(1.0 - smoothstep(0.74, 1.4, sd), max(1.0 - smoothstep(0.7, 1.7, sz), ${full?'uSee.w':'0.0'})) * smoothstep(uEdge, uEdge + 0.26, se - sz)${full?'':' * smoothstep(0.1, 0.35, uFeet.w - dot(vViewPosition, uFeet.xyz))'};
    if (sa > 0.02 && sa * 1.04 > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard; } }
`;
// the needles right behind her sit in a soft shadow, so a grey cat does not get lost in a green tree
const SHADE = `
  if (uSee.w > -0.5) { float hz = vViewPosition.z, he = -uSee.z; diffuseColor.rgb *= 1.0 - 0.5 * smoothstep(1.9, 0.45, length(vViewPosition.xy / -max(hz, 0.01) - uSee.xy / he) * he) * smoothstep(he - 0.1, he + 0.7, hz); }
`;
// and a rim of light runs round her edges
export const rimLight = { value: new T.Color(0, 0, 0) };
export const rim = m => { const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uRim = rimLight; s.fragmentShader = 'uniform vec3 uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += uRim * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.4);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'rim' + key; return m; };
export const thin = (s, full=true, leaf=false) => { s.uniforms.uSee = see; s.uniforms.uEdge = leaf ? leafEdge : edge; if (!full) s.uniforms.uFeet = feetAt; s.fragmentShader = 'uniform vec4 uSee; uniform float uEdge;\n' + (full ? '' : 'uniform vec4 uFeet;\n') + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + SEE(full)); if (full) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + SHADE); };
export const thinned = m => { const c = m.clone(); c.onBeforeCompile = thin; c.customProgramCacheKey = () => 'thin'; return c; };

export const lit = new T.MeshLambertMaterial({ vertexColors: true });
export const lit2 = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
export const glow = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
export const mesh = (g, mat = lit) => new T.Mesh(g instanceof Geo ? g.build() : g, mat);

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function sign(text, w, h, { bg = '#8e1220', fg = '#fff6ea', font = '700 64px "Mountains of Christmas", Georgia, serif', edge, dim = 1 } = {}) {
  const px = 128, W = Math.min(1024, Math.round(w / h * px)), lines = text.split('\n');
  const tex = canvasTex(W, px, g => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, px); } if (edge) { g.strokeStyle = edge; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, px - 8); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 90 / lines.length + (lines.length > 1 ? 8 : 0); const f = z => font.replace(/\d+px/, z + 'px');
    do { g.font = f(s); s -= 3; } while (s > 12 && lines.some(l => g.measureText(l).width > W - 24)); lines.forEach((l, i) => g.fillText(l, W / 2, px * (i + 0.5) / lines.length + 3));
  });
  const m = new T.Mesh(prim('q', () => new T.PlaneGeometry(1, 1)), new T.MeshBasicMaterial({ map: tex, transparent: !bg, color: new T.Color(dim, dim, dim) })); m.scale.set(w, h, 1); return m;
}

// Shiny things without real lights: a painted sphere picture, plus a hot highlight on top of any tint
export function matcap(kind) {
  return canvasTex(256, 256, g => {
    const r = (x, y, R, stops) => { const q = g.createRadialGradient(x, y, 0, x, y, R); stops.forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(0, 0, 256, 256); };
    if (kind === 'gloss') {
      r(104, 92, 190, [[0, '#e6e6e6'], [0.35, '#b4b4b4'], [0.75, '#5a5a5a'], [1, '#2c2c2c']]);
      for (let i=0;i<8;i++) {
        const a=i*.68+.45;
        r(128+Math.cos(a)*96,128+Math.sin(a)*78,11,[[0,i%2?'#fff0b8':'#add9ff'],[1,'rgba(255,255,255,0)']]);
      }
      r(150, 226, 90, [[0, 'rgba(255,220,170,.5)'], [1, 'rgba(255,220,170,0)']]); r(88, 74, 34, [[0, '#fff'], [0.45, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']]); r(176, 70, 16, [[0, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]);
    } else { r(100, 84, 200, [[0, '#f0f0f0'], [0.5, '#c4c4c4'], [1, '#6e6e6e']]); r(140, 236, 80, [[0, 'rgba(255,230,190,.3)'], [1, 'rgba(255,230,190,0)']]); }
  });
}
export const clock = { value: 0 };
// One static reflection probe per location, shared by every hanging bauble.
export const roomMap = { value:null };
export function shiny(kind, sway) {
  const m = new T.MeshMatcapMaterial({ matcap: matcap(kind), vertexColors: true, side: kind === 'gloss' ? T.FrontSide : T.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uT = clock; if (sway) thin(s);
    if (kind === 'gloss') s.fragmentShader = s.fragmentShader.replace('vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;', 'vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb * 1.25 + vec3(pow(matcapColor.r, 7.0)) * 0.9;');
    else s.fragmentShader = s.fragmentShader.replace('vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;', 'vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb * 1.2;');
    if (sway && kind === 'gloss' && roomMap.value) {
      s.uniforms.uRoom=roomMap;
      s.fragmentShader='uniform samplerCube uRoom;\n'+s.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 reflected = reflect(-viewDir, normal) * mat3(viewMatrix);
        float rim = pow(1.0 - max(0.0, dot(viewDir, normal)), 3.0);
        outgoingLight += textureCube(uRoom, reflected).rgb * (0.2 + 0.55 * rim);
        #include <opaque_fragment>`);
    }
    if (sway) s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n float sw = sin(uT * 1.7 + instanceMatrix[3].x * 2.1 + instanceMatrix[3].y) * 0.09; transformed.x += sw * (0.5 - transformed.y); transformed.z += sw * 0.5 * (0.5 - transformed.y);\n#endif');
  };
  m.customProgramCacheKey = () => kind + !!sway; return m;
}

// Glowing dots: fairy lights, windows sparkle, halos
export const px = { value: 600 };
export function dots(list, { twinkle = 0.5, blend = T.AdditiveBlending } = {}) { // [x,y,z, hex, size, phase]
  const g = new T.BufferGeometry(), p = [], c = [], s = [];
  for (const d of list) { p.push(d[0], d[1], d[2]); c.push(...(Array.isArray(d[3]) ? d[3] : rgb(d[3]))); s.push(d[4] || 0.4, d[5] ?? Math.random() * 6.3); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('sz', new T.Float32BufferAttribute(s, 2));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, uniforms: { uT: clock, uP: px, uA: { value: 1 }, uK: { value: twinkle }, uSee: see },
    vertexShader: 'attribute vec3 color; attribute vec2 sz; varying vec3 vC; varying float vA; uniform float uT, uP, uK; uniform vec4 uSee; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.0); float k = 1.0 - uK + uK * (0.5 + 0.5 * sin(uT * 2.6 + sz.y * 7.0)); vC = color; vA = k; if (uSee.w > -0.5) { float sz = max(-m.z, 0.01), se = -uSee.z, sd = length(m.xy / sz - uSee.xy / se) * se; vA *= sz < se + 0.2 ? smoothstep(0.7, 1.5, sd) * smoothstep(0.5, 1.8, sz) : mix(0.45, 1.0, smoothstep(0.5, 1.5, sd)); } gl_PointSize = clamp(sz.x * uP * (0.7 + 0.3 * k) / -m.z, 1.0, 90.0); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying vec3 vC; varying float vA; uniform float uA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float core = smoothstep(0.34, 0.12, d), halo = pow(1.0 - d, 2.4); gl_FragColor = vec4(mix(vC, vec3(1.0), core * 0.75), (core + halo * 0.84) * vA * uA); }' });
  const o = new T.Points(g, m); o.frustumCulled = false; return o;
}
export function dispose(o) { o.traverse(k => { if (k.geometry && ![...prims.values()].includes(k.geometry)) k.geometry.dispose(); if (k.material && k.material.map) { k.material.map.dispose(); k.material.dispose(); } if (k.isInstancedMesh) k.dispose(); }); }
