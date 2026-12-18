/* Чорний кіт BLACK STORE: живий 3D-персонаж (three.js). */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, BufferAttribute, Float32BufferAttribute,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, SphereGeometry, TorusGeometry, CylinderGeometry, PlaneGeometry,
  TubeGeometry, CatmullRomCurve3, Vector3, Color, CanvasTexture, DirectionalLight, HemisphereLight, PMREMGenerator,
  ACESFilmicToneMapping, SRGBColorSpace, DoubleSide, MathUtils, Shape, ExtrudeGeometry, ShaderMaterial, ConeGeometry, LatheGeometry, Vector2, Quaternion, BoxGeometry, InstancedMesh, Object3D, PointLight, RepeatWrapping
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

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
  const thIris = 66 * Math.PI / 180, sI = Math.sin(thIris);
  const ph = 0.8 * sI, pw = (0.14 + 0.5 * dilate) * ph;
  for (let y = 0; y < H; y++) {
    const th = (y + .5) / H * Math.PI, st = Math.sin(th);
    for (let x = 0; x < W; x++) {
      const phi = (x + .5) / W * Math.PI * 2;
      const X = -st * Math.cos(phi), Y = -st * Math.sin(phi);
      let r, g, b;
      if (th < thIris) {
        const rr = st / sI, k = Math.min(1, rr);
        const fib = 0.5 + 0.5 * Math.sin(phi * 46 + Math.sin(phi * 13) * 2.4);
        /* світле золото біля зіниці → глибока мідь на краю */
        r = 250 - 40 * k; g = 205 - 95 * k; b = 70 - 52 * k;
        if (rr < 0.45) { const e = 1 - rr / 0.45; r = r * (1 - 0.15 * e) + 190 * 0.15 * e; g = g * (1 - 0.1 * e) + 200 * 0.1 * e; }
        r *= 0.9 + 0.1 * fib; g *= 0.88 + 0.12 * fib; b *= 0.85 + 0.15 * fib;
        if (Y < -0.2 * sI) { const e = Math.min(1, (-Y - 0.2 * sI) / (0.65 * sI)); r *= 1 - 0.55 * e; g *= 1 - 0.62 * e; b *= 1 - 0.62 * e; }
        if (rr > 0.86) { const e = (rr - 0.86) / 0.14; r *= 1 - 0.75 * e; g *= 1 - 0.8 * e; b *= 1 - 0.8 * e; }
        const px = X / pw, py = Y / ph, pu = px * px + py * py;
        if (pu < 1) { r = 6; g = 5; b = 8; }
        else if (pu < 1.25) { const e = (pu - 1) / 0.25; r = 6 + (r - 6) * e; g = 5 + (g - 5) * e; b = 8 + (b - 8) * e; }
      } else { r = 30; g = 18; b = 6; }
      const i = (y * W + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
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
    this.base = [new Vector3(0, 0.05, -0.17), new Vector3(0.11, 0.032, -0.175), new Vector3(0.175, 0.026, -0.06),
      new Vector3(0.16, 0.026, 0.07), new Vector3(0.1, 0.028, 0.155), new Vector3(0.02, 0.03, 0.19), new Vector3(-0.05, 0.034, 0.185)];
    this.update(0, 0);
  }
  update(t, lift) {
    const pts = this.base.map((p, i) => {
      const k = i / (this.base.length - 1), w = k * k;
      return new Vector3(p.x + Math.sin(t * 1.7 + i * .6) * 0.008 * w, p.y + (lift * 0.14 + Math.max(0, Math.sin(t * 0.9)) * 0.03) * w * w, p.z + Math.sin(t * 1.3 + i) * 0.008 * w);
    });
    const curve = new CatmullRomCurve3(pts, false, 'centripetal');
    const fr = curve.computeFrenetFrames(this.N, false);
    const P = this.pos; let o = 0;
    for (let i = 0; i <= this.N; i++) {
      const u = i / this.N, c = curve.getPointAt(u);
      const rad = 0.03 * (1 - u * 0.45) * (u > 0.93 ? Math.sqrt(Math.max(0, 1 - ((u - 0.93) / 0.07) ** 2)) * 0.9 + 0.1 : 1);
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
    uniforms: { uK: { value: i / FUR_N }, uLen: { value: FUR_LEN }, uScale: { value: 1 }, uRim: { value: new Color(0xfff1d8) }, uKey: { value: new Vector3(1.6, 2.4, 3).normalize() }, uBack: { value: new Vector3(-2.6, 1.9, -2.4).normalize() }, uBack2: { value: new Vector3(2.6, 1.2, -2.2).normalize() }, uLight: { value: 0 }, uDim: { value: 1 } },
    vertexShader: `uniform float uK; uniform float uLen; varying vec3 vN; varying vec3 vW; varying vec3 vP;
      uniform float uScale;
      void main(){ vec3 p = position + normal * uLen * uScale * uK; p.y -= uLen * 0.45 * uK * uK; vP = position;
        vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uK; uniform vec3 uRim; uniform vec3 uKey; uniform vec3 uBack; uniform vec3 uBack2; uniform float uLight; uniform float uDim;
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
        gl_FragColor = vec4(pow(col * uDim, vec3(1.0 / 2.2)), 1.0);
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
  /* матова чорна шерсть з м'яким відблиском по контуру */
  const fur = new MeshPhysicalMaterial({ color: 0x0a0a0c, roughness: 0.84, metalness: 0, sheen: 1, sheenRoughness: 0.4, sheenColor: new Color(0x6d665c), envMapIntensity: 0.22 });

  const world = new Group(); world.scale.setScalar(1.4); scene.add(world);
  const root = new Group(); world.add(root);     // переміщення при стрибку
  const pose = new Group(); root.add(pose);      // присідання/витягування
  const body = new Mesh(parts.body, fur); pose.add(body); addFur(pose, parts.body, body, 0.65);

  const shadowMat = new MeshBasicMaterial({ map: contactShadow(), transparent: true, depthWrite: false, opacity: 0.6 });
  const shadow = new Mesh(new PlaneGeometry(0.7, 0.55), shadowMat);
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(0.02, 0.001, 0.0); root.add(shadow);

  const tail = new Tail(fur); pose.add(tail.mesh); addFur(pose, tail.geo, tail.mesh, 0.65);

  /* нашийник у кольорі бренду з білим жетоном BLACK STORE */
  const collarMat = new MeshPhysicalMaterial({ color: YELLOW, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const NECK_A = 0.34;
  const collar = new Mesh(new TorusGeometry(0.073, 0.0105, 12, 64), collarMat);
  collar.position.set(0, 0.408, 0.052); collar.rotation.x = Math.PI / 2 - NECK_A; collar.scale.set(1, 1.04, 1); pose.add(collar);
  const tagPivot = new Group(); tagPivot.position.set(0, 0.408 - 0.073 * Math.sin(NECK_A) - 0.004, 0.052 + 0.073 * Math.cos(NECK_A) + 0.006); pose.add(tagPivot);
  const ring = new Mesh(new TorusGeometry(0.006, 0.0014, 8, 20), new MeshStandardMaterial({ color: 0xcfcfcf, metalness: 1, roughness: 0.3 }));
  ring.position.set(0, -0.002, 0.003); tagPivot.add(ring);
  const tagTex = new CanvasTexture(tagCanvas()); tagTex.colorSpace = SRGBColorSpace; tagTex.anisotropy = 4;
  const tagShape = new Shape(); const tw = 0.028, th = 0.035, tr = 0.004;
  tagShape.moveTo(-tw / 2 + tr, -th); tagShape.lineTo(tw / 2 - tr, -th); tagShape.quadraticCurveTo(tw / 2, -th, tw / 2, -th + tr);
  tagShape.lineTo(tw / 2, -tr); tagShape.quadraticCurveTo(tw / 2, 0, tw / 2 - tr, 0); tagShape.lineTo(-tw / 2 + tr, 0);
  tagShape.quadraticCurveTo(-tw / 2, 0, -tw / 2, -tr); tagShape.lineTo(-tw / 2, -th + tr); tagShape.quadraticCurveTo(-tw / 2, -th, -tw / 2 + tr, -th);
  const tagGeo = new ExtrudeGeometry(tagShape, { depth: 0.0014, bevelEnabled: false });
  const uv = tagGeo.attributes.uv, pp = tagGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pp.getX(i) + tw / 2) / tw, (pp.getY(i) + th) / th);
  const tag = new Mesh(tagGeo, new MeshStandardMaterial({ map: tagTex, roughness: 0.5 }));
  tag.position.set(0, -0.006, 0.003); tag.rotation.x = -0.3; tagPivot.add(tag);

  /* голова */
  const PIV = new Vector3(0, 0.47, 0.065);
  const head = new Group(); head.position.copy(PIV); head.scale.setScalar(1.1); pose.add(head);
  const H = (x, y, z) => new Vector3(x - PIV.x, y - PIV.y, z - PIV.z);
  const headMesh = new Mesh(parts.head, fur); headMesh.position.set(-PIV.x, -PIV.y, -PIV.z); head.add(headMesh); addFur(head, parts.head, headMesh, 0.45);
  const ears = [];
  for (const sx of [-1, 1]) {
    const ear = new Group(); ear.position.copy(H(sx * 0.068, 0.632, 0.045));
    ear.rotation.set(-0.12, sx * 0.24, -sx * 0.27);
    const m = new Mesh(parts.ear, fur); ear.add(m); addFur(ear, parts.ear, m, 0.4); head.add(ear);
    /* внутрішній бік вуха — темний, ледь теплий */
    const inner = new Mesh(new ConeGeometry(0.031, 0.088, 24, 1, true), new MeshPhysicalMaterial({ color: 0x2a1c1e, roughness: 0.75, sheen: 0.6, sheenColor: new Color(0x6a5052), side: DoubleSide }));
    inner.scale.set(1, 1, 0.3); inner.position.set(0, 0.05, 0.012); ear.add(inner);
    ears.push({ g: ear, base: ear.rotation.z, sx, flick: 0 });
  }
  /* очі: мигдалеподібні, золоті, вертикальна зіниця; верхня повіка робить погляд спокійним і впевненим */
  const irisC = irisCanvas(); const irisTex = new CanvasTexture(irisC); irisTex.colorSpace = SRGBColorSpace; irisTex.anisotropy = 4;
  let dilate = opts.theme === 'light' ? 0.45 : 0.78, dilateTo = dilate; drawIris(irisC, dilate); irisTex.needsUpdate = true;
  const eyeMat = new MeshPhysicalMaterial({ map: irisTex, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02, emissive: new Color(0xffb000), emissiveMap: irisTex, emissiveIntensity: 0.16 });
  const eyeGeo = new SphereGeometry(0.03, 48, 32); eyeGeo.rotateX(Math.PI / 2);
  const glintMat = new MeshBasicMaterial({ color: 0xffffff });
  const eyes = [];
  for (const [x, y, z] of [[-0.05, 0.562, 0.146], [0.05, 0.562, 0.146]]) {
    const sxe = Math.sign(x);
    const g = new Group(); g.position.copy(H(x, y, z)); g.rotation.z = sxe * 0.1; g.scale.set(1.16, 0.9, 1);
    const e = new Mesh(eyeGeo, eyeMat); e.rotation.set(0.02, sxe * 0.16, 0); g.add(e); head.add(g);
    const g1 = new Mesh(new SphereGeometry(0.0058, 12, 10), glintMat); g1.position.set(-0.009 + sxe * 0.002, 0.008, 0.028); g1.scale.set(0.86, 1.1, 0.4); g1.scale.set(1, 1, 0.4); g.add(g1);
    eyes.push({ g, e, baseY: sxe * 0.16 });
  }
  /* ніс — темний, сатиновий */
  const noseShape = new Shape(); noseShape.moveTo(-0.012, 0.004); noseShape.quadraticCurveTo(0, 0.009, 0.012, 0.004); noseShape.quadraticCurveTo(0.007, -0.007, 0, -0.01); noseShape.quadraticCurveTo(-0.007, -0.007, -0.012, 0.004);
  const noseGeo = new ExtrudeGeometry(noseShape, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 4, curveSegments: 12 });
  const nose = new Mesh(noseGeo, new MeshPhysicalMaterial({ color: 0x2e2528, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }));
  nose.position.copy(H(0, 0.528, 0.182)); nose.rotation.x = -0.35; head.add(nose);
  /* вуса — тонкі, світлі, напівпрозорі */
  const whMat = new MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.5, transparent: true, opacity: 0.7 });
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    const s0 = H(sx * 0.034, 0.508 - i * 0.007, 0.168 - i * 0.004);
    const dir = new Vector3(sx, 0.08 - i * 0.12, 0.2 - i * 0.07).normalize();
    const L = 0.15 + (i === 1 ? 0.02 : 0);
    const pts = [0, 0.33, 0.66, 1].map(k => s0.clone().addScaledVector(dir, L * k).add(new Vector3(0, -k * k * 0.018, 0)));
    head.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 8, 0.0008, 4), whMat));
  }

  /* ---------- поведінка ---------- */
  const S = {
    t: 0, yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, eyeX: 0, eyeY: 0, blink: 0, blinkT: 2 + Math.random() * 3, slow: 0,
    sleep: 0, sleepTo: 0, jump: null, purr: 0, active: true, last: 0, theme: opts.theme || 'dark', lookOverride: null, idleLook: 0, tilt: 0, tiltDir: 1, happy: 0, night: 0
  };

  /* ніч у магазині: світло майже згасло, видно тільки очі; k від 0 (день) до 1 (ніч) */
  const LBASE = [[hemi, hemi.intensity], [key, key.intensity], [rimL, rimL.intensity], [rimR, rimR.intensity]];
  function setNight(k) {
    k = Math.max(0, Math.min(1, k)); S.night = k;
    LBASE.forEach(([l, b]) => { l.intensity = b * (1 - 0.985 * k); });
    scene.environmentIntensity = 1 - 0.985 * k;
    furMats.forEach(m => { m.uniforms.uDim.value = 1 - 0.96 * k; });
    eyeMat.emissiveIntensity = 0.16 + 1.5 * k; eyeMat.emissive.setHex(k > 0.5 ? 0xffe9a8 : 0xffb000);
    shadow.material.opacity = (S.theme === 'light' ? 0.42 : 0.62) * (1 - k);
    if (!S.active || opts.manual) renderer.render(scene, cam);
  }
  function setSize(w, h) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  setSize(canvas.clientWidth || 200, canvas.clientHeight || 200);

  function lookAt(dx, dy) { // пікселі від центру кота; null — повернутись до спокою
    if (dx == null) { S.lookOverride = null; return; }
    const D = 520;
    S.lookOverride = { yaw: MathUtils.clamp(Math.atan2(dx, D), -0.5, 0.5), pitch: MathUtils.clamp(Math.atan2(-dy, D * 1.2), -0.1, 0.28) };
  }
  function curious() { if (S.tilt < 0.3) { S.tilt = 1; S.tiltDir = Math.random() < 0.5 ? -1 : 1; } ears.forEach(e => { e.flick = Math.max(e.flick, 0.6); }); }
  function setHat() { }
  function setShadow(on) { shadow.visible = !!on; }
  /* привітання: стрибок, хвіст трубою, повільне «котяче» кліпання і нахил голови */
  function greet() {
    S.sleepTo = 0; S.happy = 3.2; jump(620, 1);
    setTimeout(() => { S.slow = 1; }, 760);
    setTimeout(() => { curious(); }, 1500);
  }
  function blink(slow) { if (slow) S.slow = 1; else S.blink = 1; }
  function setTheme(th) { S.theme = th; furMats.forEach(m => m.uniforms.uLight.value = th === 'light' ? 1 : 0); dilateTo = th === 'light' ? 0.45 : 0.78; if (opts.manual) { dilate = dilateTo; drawIris(irisC, dilate); irisTex.needsUpdate = true; renderOnce(); } }
  function setSleep(on) { S.sleepTo = on ? 1 : 0; }
  function tap() { S.purr = 1.2; blink(true); dilate = Math.max(dilate, 0.75); drawIris(irisC, dilate); irisTex.needsUpdate = true; S.sleepTo = 0; }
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
    pose.scale.set(sx, sy * (1 + br), sx); pose.rotation.x = tilt;
    shadow.material.opacity = (S.theme === 'light' ? 0.42 : 0.62) * (S.jump && lift ? 0.5 : 1) * (1 - S.night);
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
    const ex = Math.max(-0.12, Math.min(0.12, S.eyeX * 0.4)), ey = Math.max(-0.08, Math.min(0.1, S.eyeY * 0.4));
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
    tagPivot.rotation.x = Math.sin(t * 2.1) * 0.05 + tilt * 0.6;
  }

  let raf = 0;
  function loop(now) {
    cancelAnimationFrame(raf);
    if (!S.active) return;
    raf = requestAnimationFrame(loop);
    now = now || performance.now();
    /* у спокої — 30 кадрів на секунду, у русі — 60: економимо батарею телефона */
    if (!S.jump && S.purr <= 0 && S.tilt <= 0 && S.happy <= 0 && S.lastR && now - S.lastR < 30) return;
    const dt = S.last ? Math.min(0.05, (now - S.last) / 1000) : 0.016; S.last = now; S.lastR = now;
    step(dt); renderer.render(scene, cam);
  }
  function renderOnce(t) { if (t != null) S.t = t; step(0.016); renderer.render(scene, cam); }
  if (!opts.manual) loop();
  return { setSize, lookAt, curious, greet, setHat, setScarf: setHat, setShadow, setNight, blink, setTheme, setSleep, tap, jump, setProp, groundPoint, setActive, renderOnce, renderer, state: S };
}

window.BSCat = { createCat };
