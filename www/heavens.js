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
const toXZ = (lat, lon) => { const r = (90 - lat) / 180 * R; return [r * Math.sin(lon * D2R), r * Math.cos(lon * D2R)]; };
const onDome = (k, lat, lon, lift = 0) => { const [x, z] = toXZ(lat, lon), rr = Math.min(Math.hypot(x, z) / Rb(k), .995);
  return new THREE.Vector3(x, H(k) * Math.sqrt(1 - rr * rr) + lift, z); };

export function createHeavens(host, onPick) {
  const cv = document.createElement('canvas'); cv.className = 'h3'; host.appendChild(cv);
  const ren = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true});
  ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 400);
  cam.position.set(0, 14, 27);
  const ctl = new OrbitControls(cam, cv); ctl.enableDamping = true; ctl.target.set(0, 4, 0); ctl.minDistance = 6; ctl.maxDistance = 80; ctl.enablePan = false;
  scene.add(new THREE.AmbientLight(0xb8c4dc, 1.1));
  const sunLight = new THREE.PointLight(0xfff0d0, 90, 0, 1.6); scene.add(sunLight);

  // the map (Tevel) — texture is painted from the 2D app's day map + night shade
  const mapCv = document.createElement('canvas'); mapCv.width = mapCv.height = 1024;
  const mapTex = new THREE.CanvasTexture(mapCv); mapTex.colorSpace = THREE.SRGBColorSpace; mapTex.anisotropy = 8;
  const disk = new THREE.Mesh(new THREE.CircleGeometry(R, 128), new THREE.MeshStandardMaterial({map: mapTex, roughness: .9}));
  disk.rotation.x = -Math.PI / 2; scene.add(disk);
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
  const fs = 'uniform vec3 col;uniform float hi;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.4);gl_FragColor=vec4(mix(col,vec3(1.),f*.6),.012+f*(.3+hi*.55)+hi*.07);}';
  const domes = DOMES.map((D, k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.ShaderMaterial({vertexShader: vs, fragmentShader: fs, uniforms: {col: {value: new THREE.Color().setHSL(.6 - k * .012, .7, .7)}, hi: {value: 0}}, transparent: true, depthWrite: false, side: THREE.DoubleSide}));
    m.scale.set(Rb(k), H(k), Rb(k)); m.renderOrder = 2 + k; sky.add(m);
    const l = label(D.n, 1.1, '#dbeaff', ''); l.position.set(0, H(k) + .28, 0); l.userData.dome = k; sky.add(l); return {m, l}; });

  const bodies = {}, zod = new THREE.Group(); sky.add(zod); let zl = [];

  // seven lands below, separated by thin firmaments
  const lands = new THREE.Group(); lands.visible = false; scene.add(lands);
  const tl = label('תבל', 1.05, '#dbffd8', 'הארץ שלנו'); tl.position.set(0, .9, R + .6); tl.userData.land = 0; lands.add(tl);
  LANDS.slice(1).forEach((L, i) => { const y = -3 - i * 2.9, r = R * (.97 - i * .045);
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .985, .55, 96), new THREE.MeshStandardMaterial({color: L.c, roughness: .95})); slab.position.y = y; lands.add(slab);
    const sep = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.04, r * 1.04, .04, 96), new THREE.MeshBasicMaterial({color: 0x8fc8ff, transparent: true, opacity: .18, depthWrite: false})); sep.position.y = y + 1.45; lands.add(sep);
    const l = label(L.n, 1, '#f1dcc3'); l.position.set(0, y, r + .7); l.userData.land = i + 1; lands.add(l); });

  let on = false, mapKey = '', last = null;
  const api = {
    get on() { return on; },
    show(v) { on = v; cv.style.display = v ? 'block' : 'none'; if (v) { size(); ren.setAnimationLoop(() => { ctl.update(); ren.render(scene, cam); }); } else ren.setAnimationLoop(null); },
    setLands(v) { lands.visible = v; ctl.target.set(0, v ? -6 : 4, 0); if (v && cam.position.length() < 34) cam.position.multiplyScalar(1.35); },
    highlight(k) { domes.forEach((d, j) => d.m.material.uniforms.hi.value = j === k ? 1 : 0); },
    // st = {P:[{id,he,c,lat,lon}], zod:[{n,lat,lon}], dayImg, night (canvas|null), nightKey, map:{id:dome}, zodDome, labels}
    update(st) {
      last = st;
      const key = st.nightKey + '|' + !!st.night;
      if (key !== mapKey && st.dayImg.complete) { const g = mapCv.getContext('2d'); g.clearRect(0, 0, 1024, 1024);
        g.save(); g.beginPath(); g.arc(512, 512, 512, 0, 7); g.clip(); g.drawImage(st.dayImg, 0, 0, 1024, 1024); if (st.night) g.drawImage(st.night, 0, 0, 1024, 1024); g.restore();
        mapTex.needsUpdate = true; mapKey = key; }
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
      domes.forEach((d, k) => relabel(d.l, DOMES[k].n, '#dbeaff', (used[k] || []).join(' · ') + (k === st.zodDome ? (used[k] ? ' · ' : '') + 'מזלות' : '')));
      if (zl.length !== st.zod.length) { zod.clear(); zl = st.zod.map(z => { const l = label(z.n, .6, '#d8c58f'); zod.add(l); return l; }); }
      st.zod.forEach((z, j) => { relabel(zl[j], z.n, '#d8c58f'); zl[j].position.copy(onDome(st.zodDome, z.lat, z.lon, .15)); });
      zod.visible = st.zodDome >= 0;
    }};

  // tap a label → info
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2(); let down = null;
  cv.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
  cv.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(pt, cam);
    const objs = []; sky.traverse(o => o.isSprite && (o.userData.dome !== undefined || o.userData.planet) && objs.push(o)); if (lands.visible) lands.children.forEach(o => o.isSprite && objs.push(o));
    const h = ray.intersectObjects(objs)[0]; if (!h) return; const u = h.object.userData;
    if (u.planet) onPick({dome: last ? (last.map[u.planet] ?? 1) : 1}); else onPick(u); });

  function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(() => on && size()).observe(host);
  api.show(false);
  return api;
}
