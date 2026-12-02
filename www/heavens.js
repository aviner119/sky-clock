// שכבת "ספר ויקרא": שבעה רקיעים ושבע ארצות בתלת־ממד
// מקורות: זוהר ויקרא ט ע"ב–י ע"א; חגיגה יב ע"ב; מדרש כונן; זוהר הקדמה (פירוש הסולם קנג); פרדס רימונים ו, ג
import * as THREE from './lib/three.module.min.js';
import {OrbitControls} from './lib/OrbitControls.js';

const R = 10, D2R = Math.PI / 180;
export const DOMES = [
  {n:'וילון', q:'אינו משמש כלום, אלא נכנס שחרית ויוצא ערבית ומחדש בכל יום מעשה בראשית'},
  {n:'רקיע', q:'שבו חמה ולבנה, כוכבים ומזלות קבועין'},
  {n:'שחקים', q:'שבו רחיים עומדות וטוחנות מן לצדיקים'},
  {n:'זבול', q:'שבו ירושלים ובית המקדש ומזבח בנוי, ומיכאל השר הגדול עומד ומקריב עליו קרבן'},
  {n:'מעון', q:'שבו כיתות של מלאכי השרת שאומרות שירה בלילה וחשות ביום'},
  {n:'מכון', q:'שבו אוצרות שלג ואוצרות ברד'},
  {n:'ערבות', q:'שבו צדק, משפט וצדקה, גנזי חיים וגנזי שלום וגנזי ברכה, ונשמתן של צדיקים'}];
export const LANDS = [
  {n:'תבל', t:'הארץ העליונה מכל שבע הארצות, ובה נמצא האדם. "והתבל הזו אחוזה ברקיע שלמעלה".', s:'זוהר ויקרא ט ע"ב – י ע"א'},
  {n:'ארקא', t:'שם צאצאי קין; "ארץ מכופלת", כפולה מחושך ואור.', s:'זוהר, הקדמה (פירוש הסולם קנג)', c:0x6b4a2e},
  {n:'ציה', c:0x7a4f2a}, {n:'נשיה', c:0x6e4126}, {n:'גיא', c:0x633a22}, {n:'אדמה', c:0x5a321e}, {n:'ארץ תחתונה', c:0x4a2817}];
export const PRESETS = {
  chaldean: {n:'שצ"ם חנכ"ל — כל כוכב ברקיע שלו', map:{Moon:0, Mercury:1, Venus:2, Sun:3, Mars:4, Jupiter:5, Saturn:6}, zod:1,
    d:'לבנה בווילון ועד שבתאי בערבות, לפי סדר הכוכבים המקובל. יש מפרשים שכתבו שאם הרקיעים הם גלגלי הכוכבים — זבול הוא גלגל חמה וערבות גלגל שבתאי.'},
  gemara: {n:'לפי הגמרא — כולם ברקיע', map:{Moon:1, Mercury:1, Venus:1, Sun:1, Mars:1, Jupiter:1, Saturn:1}, zod:1,
    d:'"רקיע — שבו חמה ולבנה, כוכבים ומזלות קבועין" (חגיגה יב ע"ב). הרמ"ק (פרדס רימונים ו, ג) כותב שהרקיעים אינם גלגלי הכוכבים.'},
  custom: {n:'סידור שלי', d:'בחר לכל כוכב באיזה רקיע הוא יושב.'}};

const H = k => 4.2 + k * 1.75, Rb = k => R * (1.005 + k * .012);
const NSE = 3, prof = rr => Math.pow(Math.max(0, 1 - Math.pow(rr, NSE)), 1 / NSE); // dome profile
const toXZ = (lat, lon) => { const r = (90 - lat) / 180 * R; return [r * Math.sin(lon * D2R), r * Math.cos(lon * D2R)]; };
const onDome = (k, lat, lon, lift = 0) => { const [x, z] = toXZ(lat, lon), rr = Math.min(Math.hypot(x, z) / Rb(k), .995);
  return new THREE.Vector3(x, H(k) * prof(rr) + lift, z); };

const wipe = g => { g.traverse(o => { if (o === g) return; o.geometry && o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map && x.map.dispose(); x.dispose(); }); }); g.clear(); };
const xzOnDome = (k, x, z, lift = 0) => { const rr = Math.min(Math.hypot(x, z) / Rb(k), .995); return new THREE.Vector3(x, H(k) * prof(rr) + lift, z); };
// epicycle in the top-view plane: center C on the line toward the deferent point, circle through the planet
const EPR = {Mercury: 10, Venus: 11, Mars: 11, Jupiter: 9, Saturn: 8}; // small circle radius (deg), ~half of the retrograde loop
function epicycle(p) { const [px, pz] = toXZ(p.lat, p.lon), r = EPR[p.id] / 180 * R, ph = p.epi.phi * D2R; let cx = px, cz = pz;
  for (let i = 0; i < 3; i++) { const a = Math.atan2(cx, cz) + ph; cx = px - r * Math.sin(a); cz = pz - r * Math.cos(a); }
  return {cx, cz, px, pz, r}; }

export function createHeavens(host, onPick, hooks = {}) {
  const cv = document.createElement('canvas'); cv.className = 'h3'; host.appendChild(cv);
  const ren = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true});
  ren.setPixelRatio(Math.min(devicePixelRatio, 1.5)); ren.outputColorSpace = THREE.SRGBColorSpace;
  // orthographic camera from straight above = exactly the flat clock; tilting reveals the heavens
  let half = 12.5;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-half, half, half, -half, -200, 400);
  const TOP = () => { cam.position.set(0, 60, .001); cam.zoom = 1; cam.updateProjectionMatrix(); ctl.target.set(0, 0, 0); };
  // touch area = the clock circle only; the corners stay free for scrolling the page
  const hit = document.createElement('div'); hit.className = 'h3hit'; host.appendChild(hit);
  const ctl = new OrbitControls(cam, hit); ctl.enableDamping = true; ctl.enablePan = false; ctl.minZoom = .4; ctl.maxZoom = 6; ctl.maxPolarAngle = 82 * Math.PI / 180; TOP();
  // "the waters above the firmament": a calm, dim sea-blue instead of black
  // the water itself is drawn by the page behind this transparent canvas (same in flat and 3D views)
  scene.add(new THREE.AmbientLight(0xb8c4dc, 1.1));
  const sunLight = new THREE.PointLight(0xfff0d0, 90, 0, 1.6); scene.add(sunLight);

  // the floor IS the flat clock: the 2D app's own canvas (map, ring, hands, planets) drawn unchanged
  const mapCv = document.createElement('canvas'); mapCv.width = mapCv.height = 1400;
  const mapTex = new THREE.CanvasTexture(mapCv); mapTex.colorSpace = THREE.SRGBColorSpace; mapTex.anisotropy = 8;
  const disk = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({map: mapTex, transparent: true, toneMapped: false}));
  disk.rotation.x = -Math.PI / 2; disk.renderOrder = 1; scene.add(disk);
  // wind layers: each height on its own transparent disc, at its true height (Vilon = 100 km)
  const KM = H(0) / 100, windMeshes = [];
  function windSync() { const W = window.WIND; if (!W) return;
    W.layers.forEach((L, i) => { let m = windMeshes[i];
      if (!m) { const t = new THREE.CanvasTexture(L.cv); t.colorSpace = THREE.SRGBColorSpace;
        m = windMeshes[i] = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide}));
        m.rotation.x = -Math.PI / 2; m.position.y = Math.max(.025, L.km * KM); m.renderOrder = 1.5 + i * .01; scene.add(m);
        m.userData.lab = label(L.n, .5, '#bfe6ff'); scene.add(m.userData.lab); }
      const on = !!window.WIND_ON && L.on && L.cv.width > 1; m.visible = m.userData.lab.visible = on; if (!on) return;
      if (m.material.map.image.width !== m.userData.w) { m.material.map.dispose(); m.material.map = new THREE.CanvasTexture(L.cv); m.material.map.colorSpace = THREE.SRGBColorSpace; m.userData.w = L.cv.width; m.material.needsUpdate = true; }
      m.scale.copy(disk.scale); if (m.userData.tick !== W.tick) { m.userData.tick = W.tick; m.material.map.needsUpdate = true; }
      m.userData.lab.position.set(-R * 1.12, m.position.y + .02 + i * .28, R * .2); }); }
  // ice wall + icicles
  const ic = document.createElement('canvas'); ic.width = 1024; ic.height = 128; { const g = ic.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#f4fbff'); gr.addColorStop(.5, '#bfe3f5'); gr.addColorStop(1, '#6fa9cc'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 128);
    for (let i = 0; i < 500; i++) { g.strokeStyle = `rgba(255,255,255,${Math.random() * .35})`; g.beginPath(); const x = Math.random() * 1024; g.moveTo(x, 0); g.lineTo(x + Math.random() * 6 - 3, 40 + Math.random() * 88); g.stroke(); } }
  const iceT = new THREE.CanvasTexture(ic); iceT.wrapS = THREE.RepeatWrapping; iceT.repeat.x = 6; iceT.colorSpace = THREE.SRGBColorSpace;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R * .985, .7, 160, 1, true), new THREE.MeshStandardMaterial({map: iceT, roughness: .35, side: THREE.DoubleSide}));
  wall.position.y = -.35; scene.add(wall);
  const under = new THREE.Mesh(new THREE.CircleGeometry(R * .985, 96), new THREE.MeshStandardMaterial({color: 0x3e2a1c})); under.rotation.x = Math.PI / 2; under.position.y = -.7; scene.add(under);
  const icM = new THREE.InstancedMesh(new THREE.ConeGeometry(.07, 1, 6), new THREE.MeshStandardMaterial({color: 0xd8f0ff, roughness: .2, transparent: true, opacity: .92}), 600), m4 = new THREE.Matrix4();
  for (let i = 0; i < 600; i++) { const a = i / 600 * Math.PI * 2, h = .25 + Math.random() ** 2 * 1.5, rr = R * .984;
    m4.compose(new THREE.Vector3(rr * Math.sin(a), -.7 - h / 2, rr * Math.cos(a)), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)), new THREE.Vector3(1 + Math.random(), h, 1 + Math.random())); icM.setMatrixAt(i, m4); }
  scene.add(icM);

  function label(txt, size, col, sub) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 512; c.height = sub ? 170 : 120;
    g.font = '700 76px Rubik,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 14; g.fillStyle = col; g.fillText(txt, 256, 58);
    if (sub) { g.font = '500 40px Rubik,sans-serif'; g.fillStyle = '#ffcc33'; g.fillText(sub, 256, 135); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, depthTest: false, transparent: true}));
    s.scale.set(size * 3.2, size * 3.2 * c.height / 512, 1); s.renderOrder = 10; s.userData.txt = [txt, sub]; return s; }
  function relabel(s, txt, col, sub) { if (s.userData.txt[0] === txt && s.userData.txt[1] === sub) return; const n = label(txt, s.scale.x / 3.2, col, sub);
    s.material.map.dispose(); s.material.map = n.material.map; s.scale.copy(n.scale); s.userData.txt = [txt, sub]; }
  function glow(col, core) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, '#fff'); gr.addColorStop(core, col); gr.addColorStop(.45, col + '55'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true})); }

  // seven domes, nested like onion skins
  const sky = new THREE.Group(); scene.add(sky);
  const vs = 'varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}';
  const fs = 'uniform vec3 col;uniform float hi;uniform float fade;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.4);gl_FragColor=vec4(mix(col,vec3(1.),f*.6),(.012+f*(.3+hi*.55)+hi*.07)*fade);}';
  const domeGeo = (() => { const g = new THREE.SphereGeometry(1, 96, 64, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rr = Math.min(1, Math.hypot(x, z)); p.setY(i, prof(rr)); } g.computeVertexNormals(); return g; })();
  const domes = DOMES.map((D, k) => { const m = new THREE.Mesh(domeGeo,
      new THREE.ShaderMaterial({vertexShader: vs, fragmentShader: fs, uniforms: {col: {value: new THREE.Color().setHSL(.6 - k * .012, .7, .7)}, hi: {value: 0}, fade: {value: 1}}, transparent: true, depthWrite: false, side: THREE.DoubleSide}));
    m.scale.set(Rb(k), H(k), Rb(k)); m.renderOrder = 2 + k; sky.add(m);
    const l = label(D.n, 1.1, '#dbeaff', ''); l.position.set(0, H(k) + .55, 0); l.userData.dome = k; sky.add(l); return {m, l}; });

  const bodies = {}, zod = new THREE.Group(); sky.add(zod); let zl = [];
  const hands = new THREE.Group(), zSlices = new THREE.Group(); sky.add(hands, zSlices);
  // zodiac constellations (stars + lines) on the first heaven, Vilon
  const starTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#fff6dc'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  // only the small star dots (no stick-figure lines, no names)
  const consStars = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({map: starTex, size: 1.8, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
  consStars.renderOrder = 9; sky.add(consStars);
  const consLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: 0xffe9a8, transparent: true, opacity: .13, depthWrite: false})); sky.add(consLines);
  const CONS_DOME = 0;
  function drawCons(C) {
    consStars.visible = consLines.visible = !!C; if (!C) return;
    const st = [], seen = new Set(), seg = [];
    for (const pl of C.lines) for (let i = 1; i < pl.length; i++) seg.push(...onDome(CONS_DOME, ...pl[i - 1], .02).toArray(), ...onDome(CONS_DOME, ...pl[i], .02).toArray());
    consLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)); consLines.geometry.computeBoundingSphere();
    for (const pl of C.lines) for (const [la, lo] of pl) { const key = la.toFixed(2) + ',' + lo.toFixed(2); if (seen.has(key)) continue; seen.add(key); st.push(...onDome(CONS_DOME, la, lo, .02).toArray()); }
    consStars.geometry.setAttribute('position', new THREE.Float32BufferAttribute(st, 3)); consStars.geometry.computeBoundingSphere();
  }
  // orbit paths: each planet's daily circle drawn on its own heaven (not on the floor)
  const orbits = new THREE.Group(); sky.add(orbits);
  function drawOrbits(st) { wipe(orbits); if (!st.paths) return;
    for (const p of st.P) { const k = st.map[p.id] ?? 1, pts = []; for (let i = 0; i <= 180; i++) pts.push(onDome(k, p.lat, i * 2, .01));
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({color: p.c, dashSize: .35, gapSize: .25, transparent: true, opacity: .85}));
      l.computeLineDistances(); orbits.add(l);
      if (!p.epi) continue; const E = epicycle(p), cp = [];
      for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2; cp.push(xzOnDome(k, E.cx + E.r * Math.sin(a), E.cz + E.r * Math.cos(a), .02)); }
      const c = new THREE.Line(new THREE.BufferGeometry().setFromPoints(cp), new THREE.LineDashedMaterial({color: p.rx ? 0xffffff : p.c, dashSize: .18, gapSize: .12, transparent: true, opacity: p.rx ? .95 : .6}));
      c.computeLineDistances(); orbits.add(c);
      const sp = []; for (let i = 0; i <= 10; i++) { const t = i / 10; sp.push(xzOnDome(k, E.cx + (E.px - E.cx) * t, E.cz + (E.pz - E.cz) * t, .02)); }
      orbits.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(sp), new THREE.LineBasicMaterial({color: p.c, transparent: true, opacity: .8})));
      const dot = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({color: p.c})); dot.position.copy(xzOnDome(k, E.cx, E.cz, .02)); orbits.add(dot); } }
  // flat zodiac ring around the ice wall — top view looks like the clock
  const RI = R * 1.03, RO = R * 1.24, ringCv = document.createElement('canvas'); ringCv.width = ringCv.height = 1024;
  const ringTex = new THREE.CanvasTexture(ringCv); ringTex.colorSpace = THREE.SRGBColorSpace; ringTex.anisotropy = 8;
  const ring = new THREE.Mesh(new THREE.RingGeometry(RI, RO, 180, 1), new THREE.MeshBasicMaterial({map: ringTex, transparent: true, side: THREE.DoubleSide}));
  ring.visible = false;
  { const uv = ring.geometry.attributes.uv, pos = ring.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + pos.getX(i) / (2 * RO), .5 + pos.getY(i) / (2 * RO)); }
  function drawRing(Z) { const g = ringCv.getContext('2d'), c = 512, k = 512 / RO, ri = RI * k, ro = RO * k; g.clearRect(0, 0, 1024, 1024);
    const ang = lon => Math.PI / 2 - lon * D2R; // same orientation as the map (texture y is flipped by the plane rotation)
    Z.forEach((z, i) => { const a0 = ang(z.l0), a1 = ang(z.l1); g.beginPath(); g.arc(c, c, ro, a0, a1, true); g.arc(c, c, ri, a1, a0, false); g.closePath(); g.fillStyle = i % 2 ? '#0c0f16e6' : '#151a26e6'; g.fill();
      g.beginPath(); g.moveTo(c + ri * Math.cos(a0), c + ri * Math.sin(a0)); g.lineTo(c + ro * Math.cos(a0), c + ro * Math.sin(a0)); g.strokeStyle = '#59627a'; g.lineWidth = 2; g.stroke();
      const am = ang(z.lm), rm = (ri + ro) / 2; g.save(); g.translate(c + rm * Math.cos(am), c + rm * Math.sin(am)); g.rotate(am - Math.PI / 2);
      g.fillStyle = '#d8c58f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '38px "Segoe UI Symbol","Noto Sans Symbols 2","Noto Sans Symbols",sans-serif'; g.fillText(z.g + '\uFE0E', 0, -16);
      g.fillStyle = '#aab2c4'; g.font = '500 26px Rubik,sans-serif'; g.fillText(z.n, 0, 20); g.restore(); });
    g.strokeStyle = '#4a5266'; g.lineWidth = 2; for (const r of [ri, ro]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
    ringTex.needsUpdate = true; }

  // seven lands below, separated by thin firmaments
  const lands = new THREE.Group(); lands.visible = false; scene.add(lands);
  const tl = label('תבל', 1.05, '#dbffd8', 'הארץ שלנו'); tl.position.set(0, .9, R + .6); tl.userData.land = 0; lands.add(tl);
  LANDS.slice(1).forEach((L, i) => { const y = -3 - i * 2.9, r = R * (.97 - i * .045);
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .985, .55, 96), new THREE.MeshStandardMaterial({color: L.c, roughness: .95})); slab.position.y = y; lands.add(slab);
    const sep = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.04, r * 1.04, .04, 96), new THREE.MeshBasicMaterial({color: 0x8fc8ff, transparent: true, opacity: .18, depthWrite: false})); sep.position.y = y + 1.45; lands.add(sep);
    const l = label(L.n, 1, '#f1dcc3'); l.position.set(0, y, r + .7); l.userData.land = i + 1; lands.add(l); });

  let on = false, mapKey = '', last = null, fadeF = -1, fadeL = [];
  const api = {
    get on() { return on; },
    show(v) { on = v; cv.style.display = hit.style.display = v ? 'block' : 'none';
      if (v) { if (!lands.visible) TOP(); size(); const t0 = performance.now();
        ren.setAnimationLoop(now => { ctl.update(); const g = Math.min(1, (now - t0) / 900); sky.scale.y = Math.max(.001, 1 - (1 - g) ** 3); fade(); windSync();  ren.render(scene, cam); }); }
      else ren.setAnimationLoop(null); },
    top: TOP,
    setLands(v) { if (lands.visible === v) return; lands.visible = v; if (v) { cam.position.set(0, 6, 40); cam.zoom = .5; cam.updateProjectionMatrix(); ctl.target.set(0, -6, 0); } else TOP(); },
    top() { cam.position.set(0, 34, .01); ctl.target.set(0, 0, 0); },
    highlight(k) { domes.forEach((d, j) => d.m.material.uniforms.hi.value = j === k ? 1 : 0); },
    // st = {P:[{id,he,c,lat,lon}], zod:[{n,lat,lon}], dayImg, night (canvas|null), nightKey, map:{id:dome}, zodDome, labels}
    update(st) {
      last = st;
      { const g = mapCv.getContext('2d'), m = st.mapSrc, W = mapCv.width; g.clearRect(0, 0, W, W);
        g.save(); g.beginPath(); g.arc(W / 2, W / 2, W / 2 * m.ro, 0, 7); g.clip(); g.drawImage(m.cv, 0, 0, m.cv.width, m.cv.height, 0, 0, W, W); g.restore(); mapTex.needsUpdate = true;
        const h = R * m.k; if (Math.abs(h - half) > 1e-3) { half = h; size(); } disk.scale.set(half, half, 1); }
      const used = {};
      for (const p of st.P) {
        let b = bodies[p.id];
        if (!b) { b = bodies[p.id] = new THREE.Group(); const big = p.id === 'Sun' ? 3 : p.id === 'Moon' ? 2 : 1.35, s = glow(p.c, p.id === 'Sun' ? .25 : .12); s.scale.setScalar(big); b.add(s);
          if (p.id === 'Sun') { const h = glow('#ff9a3c', .05); h.scale.setScalar(8); h.material.opacity = .5; b.add(h); }
          b.userData.lab = label(p.he, .8, p.c); b.userData.lab.position.y = big * .42 + .35; b.userData.lab.userData.planet = p.id; b.add(b.userData.lab); sky.add(b); }
        const k = st.map[p.id] ?? 1; (used[k] = used[k] || []).push(p.he);
        b.position.copy(onDome(k, p.lat, p.lon)); b.userData.lab.visible = st.labels;
      }
      sunLight.position.copy(bodies.Sun.position);
      // clock hands: from the top of each heaven (above the north pole) along the dome down to the planet
      wipe(hands); const hubs = new Set();
      if (st.hands) for (const p of st.P) { const k = st.map[p.id] ?? 1, pts = [], E = st.paths && p.epi ? epicycle(p) : null;
        if (E) { for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(xzOnDome(k, E.cx * t, E.cz * t)); } }
        else for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(onDome(k, 90 - t * (90 - p.lat), p.lon)); }
        const w = p.id === 'Sun' || p.id === 'Moon' ? .07 : .045;
        hands.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, w, 6), new THREE.MeshBasicMaterial({color: p.c, transparent: true, opacity: .9})));
        if (!hubs.has(k)) { hubs.add(k); const hb = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 12), new THREE.MeshBasicMaterial({color: 0xe8e2c8})); hb.position.set(0, H(k), 0); hands.add(hb); } }
      // zodiac: flat ring around the earth (like the clock face) + 12 slices on the chosen heaven
      drawCons(st.cons); drawOrbits(st);
      wipe(zSlices);
      if (st.zodDome >= 0) for (const z of st.zod) { const pts = []; for (let i = 0; i <= 30; i++) pts.push(onDome(st.zodDome, 90 - i / 30 * 179, z.l0));
        zSlices.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color: 0xd8c58f, transparent: true, opacity: .45}))); }
      domes.forEach((d, k) => relabel(d.l, DOMES[k].n, '#dbeaff', (used[k] || []).join(' · ') + (k === st.zodDome ? (used[k] ? ' · ' : '') + 'מזלות' : '')));
      if (zl.length !== st.zod.length) { wipe(zod); zl = st.zod.map(z => { const l = label(z.n, .6, '#d8c58f'); zod.add(l); return l; }); }
      st.zod.forEach((z, j) => { relabel(zl[j], z.n, '#d8c58f'); zl[j].position.copy(onDome(Math.max(0, st.zodDome), -40, z.lm, .2)); });
      zod.visible = st.zodDome >= 0; fadeF = -1;
    }};

  // tap a label → info
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2(); let down = null;
  // the zodiac ring around the earth turns TIME, everywhere else turns the 3D view
  const floorP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), fh = new THREE.Vector3();
  const floorAng = e => { const r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(pt, cam);
    if (!ray.ray.intersectPlane(floorP, fh)) return null; return {a: Math.atan2(fh.z, fh.x), r: Math.hypot(fh.x, fh.z) / R}; };
  let spinA = null;
  hit.addEventListener('pointerdown', e => { if (!last || !hooks.spin || lands.visible) return; const f = floorAng(e), zr = last.mapSrc.zr; if (!f || f.r < zr[0] * .98 || f.r > zr[1] * 1.04) return;
    e.stopImmediatePropagation(); hit.setPointerCapture(e.pointerId); spinA = f.a; hooks.spin.start(); }, {capture: true});
  hit.addEventListener('pointermove', e => { if (spinA === null) return; e.stopImmediatePropagation(); const f = floorAng(e); if (!f) return; hooks.spin.move(f.a - spinA); spinA = f.a; }, {capture: true});
  const spinUp = e => { if (spinA === null) return; e.stopImmediatePropagation(); spinA = null; down = null; hooks.spin.end(); };
  hit.addEventListener('pointerup', spinUp, {capture: true}); hit.addEventListener('pointercancel', spinUp, {capture: true});
  // keep the floor's text upright as the view turns
  let lastAz = 0; ctl.addEventListener('change', () => { const a = ctl.getAzimuthalAngle(); if (Math.abs(a - lastAz) > .035) { lastAz = a; window.HV_AZ = a; hooks.az && hooks.az(); } });
  hit.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
  hit.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(pt, cam);
    const objs = []; sky.traverse(o => o.isSprite && (o.userData.dome !== undefined || o.userData.planet) && objs.push(o)); if (lands.visible) lands.children.forEach(o => o.isSprite && objs.push(o));
    const h = ray.intersectObjects(objs)[0]; if (!h) return; const u = h.object.userData;
    if (u.planet) onPick({dome: last ? (last.map[u.planet] ?? 1) : 1}); else onPick(u); });

  function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; ren.setSize(w, h, false); const a = w / h;
    const ky = a < 1 ? 1 / a : 1, kx = a < 1 ? 1 : a; cam.left = -half * kx; cam.right = half * kx; cam.top = half * ky; cam.bottom = -half * ky; cam.updateProjectionMatrix();
    const d = Math.min(w, h) * (last ? last.mapSrc.ro : .99); Object.assign(hit.style, {width: d + 'px', height: d + 'px', left: (w - d) / 2 + 'px', top: (h - d) / 2 + 'px'}); }
  // things that only make sense in 3D fade in as you tilt away from the top view, so from above it is exactly the clock
  const fadeMats = () => { const out = []; for (const o of [...domes.map(d => d.l), ...Object.values(bodies), zSlices, zod]) o.traverse(x => x.material && out.push(x.material)); return out; };
  function fade() { const pa = ctl.getPolarAngle() * 180 / Math.PI, f = Math.min(1, Math.max(0, (pa - 6) / 18));
    if (Math.abs(f - fadeF) < 1e-3) return; fadeF = f; fadeL = fadeMats();
    for (const m of fadeL) { if (m.userData.o === undefined) m.userData.o = m.opacity; m.transparent = true; m.depthWrite = false; m.opacity = m.userData.o * f; m.visible = f > .01; }
    domes.forEach(d => d.m.material.uniforms.fade.value = .1 + .9 * f);
    if (!lands.visible) { const ty = 6 * f, dy = ty - ctl.target.y; ctl.target.y = ty; cam.position.y += dy; } }
  new ResizeObserver(() => on && size()).observe(host);
  api.show(false);
  return api;
}
