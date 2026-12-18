/* Чорний кіт BLACK STORE: живий 3D-персонаж (three.js). */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, BufferAttribute, Float32BufferAttribute,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, SphereGeometry, TorusGeometry, CylinderGeometry, PlaneGeometry,
  TubeGeometry, CatmullRomCurve3, Vector3, Color, CanvasTexture, DirectionalLight, HemisphereLight, PMREMGenerator,
  ACESFilmicToneMapping, SRGBColorSpace, DoubleSide, MathUtils, Shape, ExtrudeGeometry, ShaderMaterial, ConeGeometry, LatheGeometry, Vector2, Quaternion, BoxGeometry, InstancedMesh, Object3D, PointLight, RepeatWrapping
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const YELLOW = 0xFFCC00;

function decode(buf, meta) {
  const parts = {};
  for (const [name, m] of Object.entries(meta)) {
    const q = new Int16Array(buf, m.off, m.nv * 3);
    const pos = new Float32Array(m.nv * 3);
    for (let i = 0; i < m.nv; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = (q[i * 3 + k] + 32767) * m.sc[k] + m.lo[k];
    let ioff = m.off + m.nv * 6; if (ioff % 2) ioff++;
    const idx = m.nv < 65536 ? new Uint16Array(buf, ioff, m.ni) : new Uint32Array(buf, ioff, m.ni);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setIndex(new BufferAttribute(idx, 1));
    g.computeVertexNormals();
    parts[name] = g;
  }
  return parts;
}

/* Райдужка кота: бурштиново-жовта, зіниця-щілинка, яка розширюється в темряві */
function irisCanvas() {
  const W = 256, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  return c;
}
function drawIris(c, dilate) {
  const W = c.width, H = c.height, ctx = c.getContext('2d'), img = ctx.createImageData(W, H), d = img.data;
  const thIris = 74 * Math.PI / 180, sI = Math.sin(thIris);
  const ph = 0.7 * sI, pw = (0.42 + 0.5 * dilate) * ph;
  for (let y = 0; y < H; y++) {
    const th = (y + .5) / H * Math.PI, st = Math.sin(th);
    for (let x = 0; x < W; x++) {
      const phi = (x + .5) / W * Math.PI * 2;
      const X = -st * Math.cos(phi), Y = -st * Math.sin(phi);
      let r, g, b;
      if (th < thIris) {
        const rr = st / sI, k = Math.min(1, rr);
        const fib = 0.5 + 0.5 * Math.sin(phi * 38 + Math.sin(phi * 11) * 2);
        /* від світлого лимонного в центрі до глибокого бурштину на краю */
        r = 255 - 22 * k; g = 226 - 86 * k * k; b = 96 - 80 * k;
        r *= 0.93 + 0.07 * fib; g *= 0.9 + 0.1 * fib;
        if (Y < 0) { const e = Math.min(1, -Y / sI); r *= 1 - 0.18 * e; g *= 1 - 0.22 * e; }      // верх у тіні від повіки
        if (rr > 0.84) { const e = (rr - 0.84) / 0.16; r *= 1 - 0.8 * e; g *= 1 - 0.85 * e; b *= 1 - 0.85 * e; }
        const pu = (X / pw) ** 2 + (Y / ph) ** 2;
        if (pu < 1) { r = 8; g = 7; b = 12; }
        else if (pu < 1.18) { const e = (pu - 1) / 0.18; r = 8 + (r - 8) * e; g = 7 + (g - 7) * e; b = 12 + (b - 12) * e; }
      } else { r = 58; g = 34; b = 8; }
      const i = (y * W + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

/* в'язана текстура шарфа: жовті петлі «косичкою», чорні смужки */
function knitTex() {
  const mk = (w, h, stripes) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const b = document.createElement('canvas'); b.width = w; b.height = h; const y = b.getContext('2d');
    x.fillStyle = '#F6C400'; x.fillRect(0, 0, w, h); y.fillStyle = '#808080'; y.fillRect(0, 0, w, h);
    stripes.forEach(([a, bb]) => { x.fillStyle = '#121212'; x.fillRect(0, a * h, w, (bb - a) * h); });
    const cw = 16, ch = 12;
    for (let j = 0; j < h / ch; j++) for (let i = 0; i < w / cw; i++) {
      const cx = i * cw + cw / 2, cy = j * ch + ch / 2;
      for (const sgn of [-1, 1]) {
        const gx = y.createLinearGradient(cx, cy - ch / 2, cx, cy + ch / 2); gx.addColorStop(0, '#3a3a3a'); gx.addColorStop(.5, '#e8e8e8'); gx.addColorStop(1, '#3a3a3a');
        y.fillStyle = gx; y.beginPath(); y.ellipse(cx + sgn * cw * 0.22, cy, cw * 0.24, ch * 0.62, sgn * 0.5, 0, Math.PI * 2); y.fill();
        x.fillStyle = 'rgba(0,0,0,.10)'; x.beginPath(); x.ellipse(cx + sgn * cw * 0.22, cy + ch * 0.3, cw * 0.2, ch * 0.2, sgn * 0.5, 0, Math.PI * 2); x.fill();
      }
    }
    const t1 = new CanvasTexture(c); t1.colorSpace = SRGBColorSpace; const t2 = new CanvasTexture(b);
    [t1, t2].forEach(t => { t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4; });
    return [t1, t2];
  };
  const [map, bump] = mk(256, 96, []); map.repeat.set(5, 1); bump.repeat.set(5, 1);
  const [mapEnd, bumpEnd] = mk(64, 192, [[0.72, 0.78], [0.84, 0.9]]);
  return { map, bump, mapEnd, bumpEnd };
}

/* логотип на коробці: тонка рамка, BLACK STORE, рисочка і SERVICE */
function logoCanvas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 320; const x = c.getContext('2d');
  x.strokeStyle = '#F4F4F1'; x.lineWidth = 6; x.strokeRect(70, 40, 884, 170);
  x.fillStyle = '#F4F4F1'; x.font = '500 84px Montserrat, "Montserrat Variable", Arial, sans-serif'; x.textBaseline = 'middle';
  const word = 'BLACK STORE', sp = 26; let w = 0; for (const ch of word) w += x.measureText(ch).width + sp; w -= sp;
  let px = 512 - w / 2; for (const ch of word) { x.fillText(ch, px, 128); px += x.measureText(ch).width + sp; }
  x.font = '500 34px Montserrat, "Montserrat Variable", Arial, sans-serif'; x.fillStyle = '#A3A29B';
  const s2 = 'SERVICE', sp2 = 12; let w2 = 0; for (const ch of s2) w2 += x.measureText(ch).width + sp2; w2 -= sp2;
  let p2 = 954 - w2; const y2 = 262; for (const ch of s2) { x.fillText(ch, p2, y2); p2 += x.measureText(ch).width + sp2; }
  x.fillRect(954 - w2 - 90, y2 - 2, 64, 4);
  return c;
}

function tagCanvas() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 160);
  x.strokeStyle = '#0a0a0a'; x.lineWidth = 5; x.strokeRect(22, 52, 84, 44);
  x.fillStyle = '#0a0a0a'; x.font = '700 26px Montserrat, Arial, sans-serif'; x.textAlign = 'center'; x.fillText('BS', 64, 84);
  x.fillStyle = '#0057B7'; x.fillRect(46, 118, 36, 9); x.fillStyle = '#FFD700'; x.fillRect(46, 127, 36, 9);
  x.beginPath(); x.arc(64, 22, 9, 0, Math.PI * 2); x.fillStyle = '#d8d8d8'; x.fill();
  return c;
}

function contactShadow() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.45, 'rgba(0,0,0,0.38)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

/* Хвіст: трубка, що звужується; кінчик живе своїм життям */
class Tail {
  constructor(mat) {
    this.N = 44; this.R = 10;
    this.geo = new BufferGeometry();
    const nv = (this.N + 1) * this.R + 1;
    this.pos = new Float32Array(nv * 3);
    this.geo.setAttribute('position', new BufferAttribute(this.pos, 3));
    const idx = [];
    for (let i = 0; i < this.N; i++) for (let j = 0; j < this.R; j++) {
      const a = i * this.R + j, b = i * this.R + (j + 1) % this.R, c2 = (i + 1) * this.R + j, d = (i + 1) * this.R + (j + 1) % this.R;
      idx.push(a, c2, b, b, c2, d);
    }
    const tip = (this.N + 1) * this.R, last = this.N * this.R;
    for (let j = 0; j < this.R; j++) idx.push(last + j, tip, last + (j + 1) % this.R);
    this.geo.setIndex(idx);
    this.mesh = new Mesh(this.geo, mat);
    this.mesh.frustumCulled = false;
    this.base = [new Vector3(0, 0.07, -0.14), new Vector3(0.1, 0.045, -0.175), new Vector3(0.2, 0.06, -0.12),
      new Vector3(0.245, 0.15, -0.06), new Vector3(0.235, 0.26, -0.04), new Vector3(0.185, 0.31, -0.03), new Vector3(0.15, 0.285, -0.02)];
    this.update(0, 0);
  }
  update(t, lift) {
    const pts = this.base.map((p, i) => {
      const k = i / (this.base.length - 1), w = k * k;
      return new Vector3(p.x + Math.sin(t * 1.7 + i * .6) * 0.03 * w, p.y + (lift * 0.08 + Math.max(0, Math.sin(t * 0.9)) * 0.02) * w * w, p.z + Math.sin(t * 1.3 + i) * 0.03 * w);
    });
    const curve = new CatmullRomCurve3(pts, false, 'centripetal');
    const fr = curve.computeFrenetFrames(this.N, false);
    const P = this.pos; let o = 0;
    for (let i = 0; i <= this.N; i++) {
      const u = i / this.N, c = curve.getPointAt(u);
      const rad = 0.044 * (1 - u * 0.3) * (u > 0.93 ? Math.sqrt(Math.max(0, 1 - ((u - 0.93) / 0.07) ** 2)) * 0.9 + 0.1 : 1);
      const n = fr.normals[i], b = fr.binormals[i];
      for (let j = 0; j < this.R; j++) {
        const a = j / this.R * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
        P[o++] = c.x + rad * (cs * n.x + sn * b.x); P[o++] = c.y + rad * (cs * n.y + sn * b.y); P[o++] = c.z + rad * (cs * n.z + sn * b.z);
      }
    }
    const end = curve.getPointAt(1), tg = curve.getTangentAt(1);
    P[o++] = end.x + tg.x * 0.012; P[o++] = end.y + tg.y * 0.012; P[o++] = end.z + tg.z * 0.012;
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}

/* Хутро: кілька напівпрозорих оболонок над тілом — волосинки ловлять світло на краях */
const FUR_N = 10, FUR_LEN = 0.012;
const furMats = [];
for (let i = 1; i <= FUR_N; i++) {
  furMats.push(new ShaderMaterial({
    uniforms: { uK: { value: i / FUR_N }, uLen: { value: FUR_LEN }, uScale: { value: 1 }, uRim: { value: new Color(0xfff1d8) }, uKey: { value: new Vector3(1.6, 2.4, 3).normalize() }, uBack: { value: new Vector3(-2.6, 1.9, -2.4).normalize() }, uBack2: { value: new Vector3(2.6, 1.2, -2.2).normalize() }, uLight: { value: 0 } },
    vertexShader: `uniform float uK; uniform float uLen; varying vec3 vN; varying vec3 vW; varying vec3 vP;
      uniform float uScale;
      void main(){ vec3 p = position + normal * uLen * uScale * uK; p.y -= uLen * 0.45 * uK * uK; vP = position;
        vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uK; uniform vec3 uRim; uniform vec3 uKey; uniform vec3 uBack; uniform vec3 uBack2; uniform float uLight;
      varying vec3 vN; varying vec3 vW; varying vec3 vP;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){
        float n = h(floor(vP * 290.0)) * 0.62 + h(floor(vP * 95.0)) * 0.38;
        float len = 0.55 + 0.45 * h(floor(vP * 290.0) + 7.0);
        if (n < uK * 0.98 + 0.06 || uK > len) discard;
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
        float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4);
        float dif = max(dot(N, uKey), 0.0);
        float back = max(dot(N, uBack), 0.0) + 0.7 * max(dot(N, uBack2), 0.0);
        vec3 col = vec3(0.006) + vec3(0.016) * dif + uRim * (0.05 * rim + 0.20 * back * rim) + vec3(0.02) * uLight * dif;
        col *= mix(0.35, 1.15, uK);
        col += vec3(0.018, 0.010, 0.004) * uK * uK * (0.4 + rim);
        gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
      }`
  }));
}
function addFur(parent, geo, mesh, scale) {
  furMats.forEach((m0, i) => { const m = scale ? m0.clone() : m0; if (scale) { m.uniforms = Object.assign({}, m0.uniforms, { uScale: { value: scale } }); } const sh = new Mesh(geo, m); sh.position.copy(mesh.position); sh.rotation.copy(mesh.rotation); sh.scale.copy(mesh.scale); sh.renderOrder = 1 + i; sh.frustumCulled = false; parent.add(sh); });
}

export function createCat(canvas, buf, meta, opts = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: !!opts.preserve });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr || 2));
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new PerspectiveCamera(20, 1, 0.1, 30);
  cam.position.set(0, 0.6, 3.45); cam.lookAt(0, 0.47, 0);

  const hemi = new HemisphereLight(0xffffff, 0x222222, 0.26); scene.add(hemi);
  const key = new DirectionalLight(0xfff2e2, 2.1); key.position.set(1.6, 2.4, 3); scene.add(key);
  const rimL = new DirectionalLight(0xffffff, 3.2); rimL.position.set(-2.6, 1.9, -2.4); scene.add(rimL);
  const rimR = new DirectionalLight(0xffe2a0, 2.2); rimR.position.set(2.6, 1.2, -2.2); scene.add(rimR);

  const parts = decode(buf, meta);
  /* матовий оксамит, як у колекційної фігурки: м'який відблиск по краях */
  const fur = new MeshPhysicalMaterial({ color: 0x0a0a0c, roughness: 0.86, metalness: 0, sheen: 1, sheenRoughness: 0.42, sheenColor: new Color(0x6d665c), envMapIntensity: 0.2 });

  const world = new Group(); world.scale.setScalar(1.16); scene.add(world);
  const root = new Group(); world.add(root);     // переміщення при стрибку
  const pose = new Group(); root.add(pose);      // присідання/витягування
  const body = new Mesh(parts.body, fur); pose.add(body); addFur(pose, parts.body, body, 0.7);

  const shadowMat = new MeshBasicMaterial({ map: contactShadow(), transparent: true, depthWrite: false, opacity: 0.6 });
  const shadow = new Mesh(new PlaneGeometry(0.9, 0.7), shadowMat);
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(0.02, 0.001, 0.0); root.add(shadow);

  const tail = new Tail(fur); pose.add(tail.mesh); addFur(pose, tail.geo, tail.mesh, 0.7);

  /* нашийник у кольорі бренду з білим жетоном (поза сезоном) */
  const collarG = new Group(); pose.add(collarG);
  const collarMat = new MeshPhysicalMaterial({ color: YELLOW, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const collar = new Mesh(new TorusGeometry(0.122, 0.015, 12, 64), collarMat);
  collar.position.set(0, 0.3, 0.032); collar.rotation.x = Math.PI / 2 - 0.3; collar.scale.set(1, 1, 0.82); collarG.add(collar);
  const tagPivot = new Group(); tagPivot.position.set(0, 0.272, 0.142); collarG.add(tagPivot);
  const ring = new Mesh(new TorusGeometry(0.008, 0.0018, 8, 20), new MeshStandardMaterial({ color: 0xcfcfcf, metalness: 1, roughness: 0.3 }));
  ring.position.set(0, -0.002, 0.004); tagPivot.add(ring);
  const tagTex = new CanvasTexture(tagCanvas()); tagTex.colorSpace = SRGBColorSpace; tagTex.anisotropy = 4;
  const tagShape = new Shape(); const tw = 0.036, th = 0.045, tr = 0.005;
  tagShape.moveTo(-tw / 2 + tr, -th); tagShape.lineTo(tw / 2 - tr, -th); tagShape.quadraticCurveTo(tw / 2, -th, tw / 2, -th + tr);
  tagShape.lineTo(tw / 2, -tr); tagShape.quadraticCurveTo(tw / 2, 0, tw / 2 - tr, 0); tagShape.lineTo(-tw / 2 + tr, 0);
  tagShape.quadraticCurveTo(-tw / 2, 0, -tw / 2, -tr); tagShape.lineTo(-tw / 2, -th + tr); tagShape.quadraticCurveTo(-tw / 2, -th, -tw / 2 + tr, -th);
  const tagGeo = new ExtrudeGeometry(tagShape, { depth: 0.0016, bevelEnabled: false });
  const uv = tagGeo.attributes.uv, pp = tagGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pp.getX(i) + tw / 2) / tw, (pp.getY(i) + th) / th);
  const tag = new Mesh(tagGeo, new MeshStandardMaterial({ map: tagTex, roughness: 0.55 }));
  tag.position.set(0, -0.008, 0.004); tag.rotation.x = -0.25; tagPivot.add(tag);

  /* зимою — в'язаний шарф у жовтому кольорі бренду з чорними смужками */
  const scarf = new Group(); pose.add(scarf);
  const knit = knitTex();
  const scarfMat = new MeshPhysicalMaterial({ color: 0xffeeaa, map: knit.map, bumpMap: knit.bump, bumpScale: 2.4, roughness: 0.94, sheen: 0.3, sheenColor: new Color(0xffd23a), sheenRoughness: 0.7 });
  const wrap = new Mesh(new TorusGeometry(0.126, 0.046, 24, 72), scarfMat);
  wrap.position.set(0, 0.315, 0.03); wrap.rotation.x = Math.PI / 2 - 0.32; wrap.scale.set(1.02, 1, 0.72); scarf.add(wrap);
  const knot = new Mesh(new SphereGeometry(0.042, 24, 16), scarfMat); knot.position.set(0.075, 0.292, 0.152); knot.scale.set(1, 0.85, 0.8); scarf.add(knot);
  const endPivot = new Group(); endPivot.position.set(0.082, 0.272, 0.172); endPivot.rotation.set(-0.2, 0.2, 0.14); scarf.add(endPivot);
  const endMat = scarfMat.clone(); endMat.map = knit.mapEnd; endMat.bumpMap = knit.bumpEnd;
  const endGeo = new BoxGeometry(0.074, 0.17, 0.024, 2, 8, 1); endGeo.translate(0, -0.085, 0);
  const scarfEnd = new Mesh(endGeo, endMat); endPivot.add(scarfEnd);
  const fringeMat = new MeshStandardMaterial({ color: 0xF3C200, roughness: 0.95 });
  for (let i = 0; i < 6; i++) { const f = new Mesh(new CylinderGeometry(0.0035, 0.003, 0.03, 6), fringeMat); f.position.set(-0.03 + i * 0.012, -0.185, 0); f.rotation.z = (i - 2.5) * 0.04; endPivot.add(f); }
  scarf.visible = !!(opts.scarf || opts.hat); collarG.visible = !scarf.visible;

  /* голова */
  const PIV = new Vector3(0, 0.33, 0.02);
  const head = new Group(); head.position.copy(PIV); pose.add(head);
  const H = (x, y, z) => new Vector3(x - PIV.x, y - PIV.y, z - PIV.z);
  const headMesh = new Mesh(parts.head, fur); headMesh.position.set(-PIV.x, -PIV.y, -PIV.z); head.add(headMesh); addFur(head, parts.head, headMesh, 0.5);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ear = new Group(); ear.position.copy(H(sx * 0.126, 0.6, -0.012));
    ear.rotation.set(-0.16, sx * 0.14, -sx * 0.36);
    const m = new Mesh(parts.ear, fur); ear.add(m); addFur(ear, parts.ear, m, 0.45); head.add(ear);
    /* внутрішній бік вуха — пильно-рожевий */
    const inner = new Mesh(new ConeGeometry(0.05, 0.12, 28, 1, true), new MeshPhysicalMaterial({ color: 0x5a3038, roughness: 0.7, sheen: 0.7, sheenColor: new Color(0x9a6a70), side: DoubleSide }));
    inner.scale.set(1, 1, 0.3); inner.position.set(0, 0.066, 0.018); ear.add(inner);
    ears.push({ g: ear, base: ear.rotation.z, sx, flick: 0 });
  }
  const irisC = irisCanvas(); const irisTex = new CanvasTexture(irisC); irisTex.colorSpace = SRGBColorSpace; irisTex.anisotropy = 4;
  let dilate = opts.theme === 'light' ? 0.6 : 1, dilateTo = dilate; drawIris(irisC, dilate); irisTex.needsUpdate = true;
  const eyeMat = new MeshPhysicalMaterial({ map: irisTex, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02, emissive: new Color(0xffc400), emissiveMap: irisTex, emissiveIntensity: 0.12 });
  const eyeGeo = new SphereGeometry(0.06, 48, 32); eyeGeo.rotateX(Math.PI / 2);
  const glintMat = new MeshBasicMaterial({ color: 0xffffff });
  const eyes = [];
  for (const [x, y, z] of [[-0.083, 0.497, 0.152], [0.083, 0.497, 0.152]]) {
    const sxe = Math.sign(x);
    const g = new Group(); g.position.copy(H(x, y, z));
    const e = new Mesh(eyeGeo, eyeMat); e.rotation.set(0.02, sxe * 0.12, 0); g.add(e); head.add(g);
    const liner = new Mesh(new TorusGeometry(0.0605, 0.0055, 10, 48), new MeshPhysicalMaterial({ color: 0x050505, roughness: 0.4 }));
    liner.rotation.set(0, sxe * 0.12, 0); liner.position.z = 0.012; liner.scale.set(1.0, 0.98, 1); g.add(liner);
    /* відблиски не крутяться разом з оком — як справжнє світло на склі */
    const g1 = new Mesh(new SphereGeometry(0.016, 16, 12), glintMat); g1.position.set(-0.02 + sxe * 0.004, 0.024, 0.052); g1.scale.set(1, 1.1, 0.4); g.add(g1);
    const g2 = new Mesh(new SphereGeometry(0.008, 12, 10), glintMat); g2.position.set(0.019 + sxe * 0.003, -0.019, 0.055); g2.scale.set(1, 1, 0.4); g.add(g2);
    eyes.push({ g, e, baseY: sxe * 0.12 });
  }
  /* носик пильно-рожевий, ротик «ω» */
  const noseShape = new Shape(); noseShape.moveTo(-0.019, 0.006); noseShape.quadraticCurveTo(0, 0.014, 0.019, 0.006); noseShape.quadraticCurveTo(0.012, -0.012, 0, -0.016); noseShape.quadraticCurveTo(-0.012, -0.012, -0.019, 0.006);
  const noseGeo = new ExtrudeGeometry(noseShape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 4, curveSegments: 12 });
  const nose = new Mesh(noseGeo, new MeshPhysicalMaterial({ color: 0x7a4450, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }));
  nose.position.copy(H(0, 0.442, 0.2)); nose.rotation.x = -0.3; head.add(nose);
  const mouthMat = new MeshStandardMaterial({ color: 0xc98a95, roughness: 0.5 });
  for (const sx of [-1, 1]) {
    const pts = [0, 0.5, 1].map(k => H(sx * 0.03 * k, 0.418 - Math.sin(k * Math.PI) * 0.012 + k * 0.01, 0.216 - k * 0.008));
    head.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 10, 0.0032, 6), mouthMat));
    const blush = new Mesh(new SphereGeometry(0.03, 16, 12), new MeshBasicMaterial({ color: 0xe0708a, transparent: true, opacity: 0.45, depthWrite: false }));
    blush.scale.set(1.2, 0.6, 0.3); blush.position.copy(H(sx * 0.128, 0.435, 0.172)); blush.rotation.y = sx * 0.6; head.add(blush);
  }
  head.add(new Mesh(new TubeGeometry(new CatmullRomCurve3([H(0, 0.43, 0.216), H(0, 0.418, 0.216)]), 2, 0.0022, 6), mouthMat));
  /* вуса */
  const whMat = new MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.5, transparent: true, opacity: 0.85 });
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    const s0 = H(sx * 0.07, 0.425 - i * 0.012, 0.19 - i * 0.006);
    const dir = new Vector3(sx, 0.1 - i * 0.13, 0.22 - i * 0.07).normalize();
    const L = 0.2 + (i === 1 ? 0.03 : 0);
    const pts = [0, 0.33, 0.66, 1].map(k => s0.clone().addScaledVector(dir, L * k).add(new Vector3(0, -k * k * 0.025, 0)));
    head.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 8, 0.0011, 4), whMat));
  }

  /* ---------- вхід: чорна коробка BLACK STORE, взимку — з жовтою стрічкою й бантом ---------- */
  const G = { on: false, t0: -1, done: null, tease: 2.2, teaseT: -1, landed: false, wrapped: !!(opts.scarf || opts.hat) };
  const gift = new Group(); gift.visible = false; world.add(gift);
  const boxMat = new MeshPhysicalMaterial({ color: 0x030304, roughness: 0.6, clearcoat: 0.55, clearcoatRoughness: 0.26, sheen: 0.1, sheenColor: new Color(0x55504a), envMapIntensity: 0.4 });
  const BW = 0.62, BH = 0.44, BD = 0.56;
  const boxBody = new Mesh(new RoundedBoxGeometry(BW, BH, BD, 4, 0.022), boxMat); boxBody.position.y = BH / 2; gift.add(boxBody);
  const logoTex = new CanvasTexture(logoCanvas()); logoTex.colorSpace = SRGBColorSpace; logoTex.anisotropy = 8;
  const logo = new Mesh(new PlaneGeometry(0.47, 0.147), new MeshBasicMaterial({ map: logoTex, transparent: true, toneMapped: false }));
  logo.position.set(0, 0.2, BD / 2 + 0.0015); gift.add(logo);
  const lid = new Group(); lid.position.y = BH; gift.add(lid);
  const lidBody = new Mesh(new RoundedBoxGeometry(BW + 0.026, 0.11, BD + 0.026, 4, 0.024), boxMat); lidBody.position.y = 0.025; lid.add(lidBody);
  const satin = new MeshPhysicalMaterial({ color: 0xffb400, roughness: 0.3, metalness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.18, sheen: 0.7, sheenColor: new Color(0xffd84a), sheenRoughness: 0.3, envMapIntensity: 0.7 });
  const ribbons = new Group(); gift.add(ribbons);
  const rb1 = new Mesh(new BoxGeometry(BW + 0.008, BH - 0.01, 0.07), satin); rb1.position.y = BH / 2; ribbons.add(rb1);           // через боки
  const lidRib = new Group(); lid.add(lidRib);
  lidRib.add(new Mesh(new BoxGeometry(BW + 0.034, 0.114, 0.07), satin)).position.y = 0.025;
  lidRib.add(new Mesh(new BoxGeometry(0.07, 0.114, BD + 0.034), satin)).position.y = 0.025;
  const bow = new Group(); bow.position.y = 0.085; lidRib.add(bow);
  for (const sx of [-1, 1]) {
    for (const [rz, ry, sc] of [[0.42, 0.25, 1], [0.15, -0.5, 0.82]]) {
      const loop = new Mesh(new TorusGeometry(0.075, 0.02, 14, 44), satin);
      loop.scale.set(1.15 * sc, 0.66 * sc, 0.55); loop.rotation.set(0, sx * ry, sx * rz); loop.position.set(sx * 0.078 * sc, 0.04 * sc, 0); bow.add(loop);
    }
    const tailG = new BoxGeometry(0.036, 0.13, 0.006); tailG.translate(0, -0.065, 0);
    const tl = new Mesh(tailG, satin); tl.position.set(sx * 0.014, 0.0, 0.02); tl.rotation.set(-1.15, sx * 0.25, sx * 0.55); bow.add(tl);
  }
  bow.add(new Mesh(new SphereGeometry(0.024, 18, 14), satin)).scale.set(1, 0.85, 0.8);
  ribbons.visible = G.wrapped; lidRib.visible = G.wrapped;
  /* очі, що зблискують у щілині, коли кришка підстрибує */
  const peek = new Group(); peek.position.set(0, BH - 0.035, BD / 2 - 0.08); gift.add(peek);
  const peekMat = new MeshBasicMaterial({ color: 0xffd23a, toneMapped: false });
  for (const sx of [-1, 1]) { const pe = new Mesh(new SphereGeometry(0.016, 12, 10), peekMat); pe.scale.set(1, 0.75, 0.4); pe.position.x = sx * 0.05; peek.add(pe); }
  peek.visible = false;
  const glow = new PointLight(0xffd690, 0, 2.4, 1.6); glow.position.set(0, BH + 0.05, 0.1); gift.add(glow);
  /* конфеті: золото, жовтий, білий, трохи чорного глянцю */
  const CN = 170, conf = new InstancedMesh(new PlaneGeometry(0.016, 0.026), new MeshStandardMaterial({ side: DoubleSide, metalness: 0.55, roughness: 0.32 }), CN);
  conf.frustumCulled = false; conf.visible = false; world.add(conf);
  const cP = new Float32Array(CN * 3), cV = new Float32Array(CN * 3), cR = new Float32Array(CN * 3), cW = new Float32Array(CN * 3);
  const palette = [0xffcc00, 0xffcc00, 0xffe27a, 0xffffff, 0xd9b45a, 0x1a1a1c].map(c => new Color(c));
  for (let i = 0; i < CN; i++) conf.setColorAt(i, palette[i % palette.length]);
  const dummy = new Object3D();
  function burst() {
    for (let i = 0; i < CN; i++) {
      const a = Math.random() * Math.PI * 2, sp = 0.5 + Math.random() * 1.3;
      cP[i * 3] = (Math.random() - .5) * 0.3; cP[i * 3 + 1] = BH + 0.05; cP[i * 3 + 2] = (Math.random() - .5) * 0.25;
      cV[i * 3] = Math.cos(a) * sp * 0.7; cV[i * 3 + 1] = 1.6 + Math.random() * 1.6; cV[i * 3 + 2] = Math.sin(a) * sp * 0.5 + 0.35;
      for (let k = 0; k < 3; k++) { cR[i * 3 + k] = Math.random() * 6; cW[i * 3 + k] = (Math.random() - .5) * 18; }
    }
    conf.visible = true;
  }
  function stepConfetti(dt) {
    if (!conf.visible) return;
    let alive = 0;
    for (let i = 0; i < CN; i++) {
      const j = i * 3;
      cV[j + 1] -= 3.2 * dt; cV[j] *= (1 - 1.6 * dt); cV[j + 2] *= (1 - 1.6 * dt); cV[j + 1] *= (1 - 0.9 * dt);
      if (cV[j + 1] < -0.55) cV[j + 1] = -0.55;                         // папірці планують
      cP[j] += cV[j] * dt + Math.sin(S.t * 6 + i) * 0.002; cP[j + 1] += cV[j + 1] * dt; cP[j + 2] += cV[j + 2] * dt;
      for (let k = 0; k < 3; k++) cR[j + k] += cW[j + k] * dt;
      if (cP[j + 1] > -0.4) alive++;
      dummy.position.set(cP[j], cP[j + 1], cP[j + 2]); dummy.rotation.set(cR[j], cR[j + 1], cR[j + 2]); dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix);
    }
    conf.instanceMatrix.needsUpdate = true;
    if (!alive) conf.visible = false;
  }
  const easeOut = x => 1 - Math.pow(1 - x, 3), easeIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  function giftShow(on) {
    G.on = !!on; G.t0 = -1; G.landed = false; gift.visible = G.on; root.visible = !G.on;
    gift.scale.setScalar(1); gift.position.set(0, 0, 0); lid.position.set(0, BH, 0); lid.rotation.set(0, 0, 0); bow.scale.setScalar(1); bow.rotation.set(0, 0, 0); ribbons.scale.setScalar(1);
    S.lookOverride = { yaw: 0, pitch: 0.05 }; world.scale.setScalar(G.on ? 0.9 : 1.16); G.grow = 0;
  }
  function giftOpen(done) { if (!G.on || G.t0 >= 0) return; G.t0 = S.t; G.done = done; }
  function stepGift(dt, t) {
    if (G.grow > 0 && G.grow < 1) { G.grow = Math.min(1, G.grow + dt / 0.45); const k = G.grow; world.scale.setScalar(0.9 + 0.26 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.03); }
    if (!G.on) return;
    const ribbonOn = G.wrapped;
    if (G.t0 < 0) {
      /* чекає на дотик: коробка дихає, час від часу підстрибує, а з щілини зблискують очі */
      G.tease -= dt;
      if (G.tease <= 0) { G.teaseT = t; G.tease = 2.6 + Math.random() * 1.6; }
      const k = G.teaseT >= 0 ? (t - G.teaseT) / 0.9 : 2;
      let hop = 0, lift = 0, wob = 0;
      if (k < 1) { hop = Math.max(0, Math.sin(k * Math.PI * 2)) * 0.03 * (1 - k); lift = Math.sin(Math.min(1, k * 1.4) * Math.PI) * 0.035; wob = Math.sin(k * Math.PI * 4) * 0.05 * (1 - k); }
      gift.position.y = hop; gift.rotation.z = wob; lid.position.y = BH + lift; peek.visible = lift > 0.012;
      gift.scale.set(1 + Math.sin(t * 2.2) * 0.006, 1 - Math.sin(t * 2.2) * 0.006, 1);
      bow.rotation.y = Math.sin(t * 1.3) * 0.06;
      return;
    }
    const e = t - G.t0;
    peek.visible = false;
    /* 1. бант розв'язується і злітає, стрічка спадає */
    if (ribbonOn) {
      const b = Math.min(1, e / 0.16);
      bow.scale.setScalar(Math.max(0.001, 1 + Math.sin(b * Math.PI) * 0.25 - b)); bow.rotation.y = b * 4; bow.position.y = 0.085 + b * 0.08;
      ribbons.scale.set(1, Math.max(0.001, 1 - Math.min(1, e / 0.16)), 1);
      lidRib.scale.set(Math.max(0.001, 1 - Math.min(1, e / 0.14)), 1, 1);
    }
    const o0 = 0.0;
    /* 2. кришка повільно піднімається, як у коробці з-під iPhone, і злітає */
    if (e > o0) {
      const k = e - o0;
      if (k < 0.09) { lid.position.y = BH + easeOut(k / 0.09) * 0.04; glow.intensity = k / 0.09 * 1.5; }
      else {
        const f = k - 0.09;
        lid.position.set(f * 2.2, BH + 0.04 + f * 3.4 - f * f * 5, f * 0.8); lid.rotation.set(-f * 4, f * 2, -f * 5.5);
        if (!G.burst) { G.burst = true; burst(); glow.intensity = 6; }
        glow.intensity = Math.max(0, glow.intensity - dt * 9);
      }
    }
    /* 3. кіт вистрибує з коробки, коробка тим часом зникає, і кіт сідає на її місце */
    const c0 = 0.1;
    if (e > c0) {
      root.visible = true;
      const k = Math.min(1, (e - c0) / 0.44);
      const y = Math.sin(k * Math.PI) * 0.24 + (1 - k) * 0.06 * (1 - k);
      root.position.set(0, y, k * 0.04);
      const st = k < 0.5 ? 1 + Math.sin(k * 2 * Math.PI) * 0.12 : 1;
      pose.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
      pose.rotation.x = -Math.sin(k * Math.PI) * 0.16;
      const bk = Math.min(1, (e - c0) / 0.26);
      gift.scale.setScalar(Math.max(0.001, 1 - easeIO(bk))); gift.position.y = -easeIO(bk) * 0.1;
      if (k >= 1 && !G.landed) {
        G.landed = true; gift.visible = false; root.position.set(0, 0, 0);
        S.jump = { t0: S.t - 0.82 * 0.5, dur: 0.5, dir: 1 };                        // м'яке приземлення з присіданням
        S.happy = 2.4; S.lookOverride = { yaw: 0, pitch: 0.08 }; ears.forEach(er => { er.flick = 1; }); G.grow = 0.001;
        if (G.done) { const d = G.done; G.done = null; setTimeout(d, 0); }
      }
    }
  }
  function giftEnd() { G.on = false; gift.visible = false; root.visible = true; root.position.set(0, 0, 0); S.lookOverride = null; if (!(G.grow > 0 && G.grow < 1)) world.scale.setScalar(1.16); }

  /* реквізит: жовта викрутка для ремонту */
  const props = {};
  const sd = new Group();
  const handle = new Mesh(new CylinderGeometry(0.013, 0.012, 0.085, 20), new MeshPhysicalMaterial({ color: YELLOW, roughness: 0.35, clearcoat: 0.6 }));
  handle.rotation.z = Math.PI / 2; sd.add(handle);
  const cap = new Mesh(new CylinderGeometry(0.0125, 0.0125, 0.012, 20), new MeshStandardMaterial({ color: 0x111111, roughness: 0.5 }));
  cap.rotation.z = Math.PI / 2; cap.position.x = -0.048; sd.add(cap);
  const shaft = new Mesh(new CylinderGeometry(0.003, 0.003, 0.075, 10), new MeshStandardMaterial({ color: 0xd9d9d9, metalness: 1, roughness: 0.25 }));
  shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.08; sd.add(shaft);
  sd.position.set(-0.05, 0.013, 0.3); sd.rotation.y = 0.5; sd.visible = false; root.add(sd); props.screwdriver = sd;

  /* ---------- поведінка ---------- */
  const S = {
    t: 0, yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, eyeX: 0, eyeY: 0, blink: 0, blinkT: 2 + Math.random() * 3, slow: 0,
    sleep: 0, sleepTo: 0, jump: null, purr: 0, active: true, last: 0, theme: opts.theme || 'dark', lookOverride: null, idleLook: 0, tilt: 0, tiltDir: 1, happy: 0
  };

  function setSize(w, h) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  setSize(canvas.clientWidth || 200, canvas.clientHeight || 200);

  function lookAt(dx, dy) { // пікселі від центру кота; null — повернутись до спокою
    if (dx == null) { S.lookOverride = null; return; }
    const D = 520;
    S.lookOverride = { yaw: MathUtils.clamp(Math.atan2(dx, D), -0.5, 0.5), pitch: MathUtils.clamp(Math.atan2(-dy, D * 1.2), -0.1, 0.28) };
  }
  function curious() { if (S.tilt < 0.3) { S.tilt = 1; S.tiltDir = Math.random() < 0.5 ? -1 : 1; } ears.forEach(e => { e.flick = Math.max(e.flick, 0.6); }); }
  function setHat(on) { scarf.visible = !!on; collarG.visible = !on; }
  /* привітання: стрибок, хвіст трубою, повільне «котяче» кліпання і нахил голови */
  function greet() {
    S.sleepTo = 0; S.happy = 3.2; jump(620, 1);
    setTimeout(() => { S.slow = 1; }, 760);
    setTimeout(() => { curious(); }, 1500);
  }
  function blink(slow) { if (slow) S.slow = 1; else S.blink = 1; }
  function setTheme(th) { S.theme = th; furMats.forEach(m => m.uniforms.uLight.value = th === 'light' ? 1 : 0); dilateTo = th === 'light' ? 0.6 : 1; if (opts.manual) { dilate = dilateTo; drawIris(irisC, dilate); irisTex.needsUpdate = true; renderOnce(); } }
  function setSleep(on) { S.sleepTo = on ? 1 : 0; }
  function tap() { S.purr = 1.2; blink(true); dilate = Math.max(dilate, 0.9); drawIris(irisC, dilate); irisTex.needsUpdate = true; S.sleepTo = 0; }
  function jump(dur, dir) { S.jump = { t0: S.t, dur: dur / 1000, dir: dir || 1 }; }
  function setProp(name) { for (const k in props) props[k].visible = k === name; }
  function groundPoint() { // де на канвасі стоять лапи (у частках від ширини/висоти)
    cam.updateMatrixWorld();
    const v = new Vector3(0, 0, 0.04).project(cam); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
  }
  function setActive(on) { if (S.active === on) return; S.active = on; S.last = 0; if (on) loop(); }

  const ease = (a, b, k) => a + (b - a) * k;
  function step(dt) {
    S.t += dt; const t = S.t;
    /* дихання */
    const br = Math.sin(t * (S.sleep > .5 ? 1.4 : 2.0)) * (0.006 + S.sleep * 0.006);
    /* стрибок */
    let sy = 1, sx = 1, lift = 0, tilt = 0;
    if (S.jump) {
      const k = (t - S.jump.t0) / S.jump.dur;
      if (k >= 1) S.jump = null;
      else if (k < 0.18) { const e = Math.sin(k / 0.18 * Math.PI / 2); sy = 1 - 0.12 * e; sx = 1 + 0.06 * e; }
      else if (k < 0.82) { const e = (k - 0.18) / 0.64; sy = 1.07 - 0.07 * Math.abs(e - .5) * 2 * 0; sx = 0.97; tilt = Math.sin(e * Math.PI) * 0.22 * S.jump.dir; lift = 1; }
      else { const e = (k - 0.82) / 0.18; sy = 0.9 + 0.1 * (1 - Math.cos(e * Math.PI)) / 2 + Math.sin(e * Math.PI) * 0.04; sx = 1 + 0.05 * (1 - e); }
    }
    if (!(G.on && G.t0 >= 0 && !G.landed)) { pose.scale.set(sx, sy * (1 + br), sx); pose.rotation.x = tilt; }
    shadow.material.opacity = (S.theme === 'light' ? 0.42 : 0.62) * (S.jump && lift ? 0.5 : 1);
    /* сон */
    S.sleep = ease(S.sleep, S.sleepTo, Math.min(1, dt * 1.5));
    /* погляд */
    let ty = 0, tp = 0;
    if (S.lookOverride) { ty = S.lookOverride.yaw; tp = S.lookOverride.pitch; }
    else { S.idleLook -= dt; if (S.idleLook <= 0) { S.idleLook = 2.5 + Math.random() * 3.5; S.tyaw = (Math.random() - .5) * 0.7; S.tpitch = (Math.random() - .4) * 0.25; } ty = S.tyaw; tp = S.tpitch; }
    tp = ease(tp, -0.32, S.sleep); ty = ease(ty, 0.12, S.sleep);
    S.yaw = ease(S.yaw, ty, Math.min(1, dt * 4)); S.pitch = ease(S.pitch, tp, Math.min(1, dt * 4));
    const purr = S.purr > 0 ? Math.sin(t * 90) * 0.006 * Math.min(1, S.purr) : 0; S.purr = Math.max(0, S.purr - dt);
    const tl = S.tilt > 0 ? Math.sin(Math.min(1, (1 - S.tilt) * 3.2) * Math.PI * 0.5) * Math.min(1, S.tilt * 2.2) : 0; S.tilt = Math.max(0, S.tilt - dt / 1.6);
    head.rotation.set(-S.pitch + purr - tl * 0.05, S.yaw * 0.8, Math.sin(t * 0.7) * 0.03 + S.yaw * -0.08 + S.sleep * 0.1 + tl * 0.26 * S.tiltDir);
    S.eyeX = ease(S.eyeX, (ty - S.yaw) * 0.9 + S.yaw * 0.2, Math.min(1, dt * 10)); S.eyeY = ease(S.eyeY, (tp - S.pitch) * 0.8, Math.min(1, dt * 10));
    /* кліпання */
    S.blinkT -= dt;
    if (S.blinkT <= 0 && !S.blink && !S.slow) { S.blink = 1; S.blinkT = 2.2 + Math.random() * 4.5; if (Math.random() < 0.15) S.blinkT = 0.35; }
    let lid = 0;
    if (S.slow > 0) { S.slow = Math.max(0, S.slow - dt / 1.6); const k = 1 - S.slow; lid = k < .35 ? k / .35 : k < .6 ? 1 : 1 - (k - .6) / .4; lid = Math.min(1, lid) * 0.92; }
    else if (S.blink > 0) { S.blink = Math.max(0, S.blink - dt / 0.16); lid = Math.sin((1 - S.blink) * Math.PI); }
    lid = Math.max(lid, S.sleep * 0.96);
    const ex = Math.max(-0.22, Math.min(0.22, S.eyeX * 0.55)), ey = Math.max(-0.12, Math.min(0.16, S.eyeY * 0.5));
    for (const e of eyes) { e.g.scale.y = Math.max(0.04, 1 - lid); e.e.rotation.y = e.baseY + ex; e.e.rotation.x = 0.02 - ey; }
    /* вуха */
    for (const ear of ears) {
      if (!ear.flick && Math.random() < dt * 0.12) ear.flick = 1;
      if (ear.flick) { ear.flick = Math.max(0, ear.flick - dt / 0.28); }
      ear.g.rotation.z = ear.base - ear.sx * Math.sin(ear.flick * Math.PI) * 0.28 - ear.sx * S.sleep * 0.18;
    }
    /* зіниці */
    if (Math.abs(dilate - dilateTo) > 0.01) { dilate = ease(dilate, dilateTo, Math.min(1, dt * 2.5)); drawIris(irisC, dilate); irisTex.needsUpdate = true; }
    S.happy = Math.max(0, S.happy - dt);
    tail.update(t * (S.sleep > .5 ? 0.4 : 1), Math.max(lift, Math.min(1, S.happy) * 0.9));
    if (scarf.visible) { endPivot.rotation.z = 0.12 + Math.sin(t * 1.4) * 0.05 - pose.rotation.x * 0.4 + (S.jump && lift ? Math.sin(t * 18) * 0.12 : 0); endPivot.rotation.x = -0.2 - Math.max(0, tilt) * 0.6 - (lift ? 0.45 : 0); }
    tagPivot.rotation.x = Math.sin(t * 2.1) * 0.05 + tilt * 0.6;
    stepGift(dt, t); stepConfetti(dt);
  }

  let raf = 0;
  function loop(now) {
    cancelAnimationFrame(raf);
    if (!S.active) return;
    raf = requestAnimationFrame(loop);
    now = now || performance.now();
    /* у спокої — 30 кадрів на секунду, у русі — 60: економимо батарею телефона */
    if (!G.on && !conf.visible && !(G.grow > 0 && G.grow < 1) && !S.jump && S.purr <= 0 && S.tilt <= 0 && S.happy <= 0 && S.lastR && now - S.lastR < 30) return;
    const dt = S.last ? Math.min(0.05, (now - S.last) / 1000) : 0.016; S.last = now; S.lastR = now;
    step(dt); renderer.render(scene, cam);
  }
  function renderOnce(t) { if (t != null) S.t = t; step(0.016); renderer.render(scene, cam); }
  if (!opts.manual) loop();
  return { setSize, lookAt, curious, greet, setHat, setScarf: setHat, giftShow, giftOpen, giftEnd, blink, setTheme, setSleep, tap, jump, setProp, groundPoint, setActive, renderOnce, renderer, state: S };
}

window.BSCat = { createCat };
