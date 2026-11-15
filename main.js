// ЗЕРНО — тысяча с лишним зёрен одним инстанс-мешем. По скроллу они перестраиваются: вихрь, три сорта, барабан, струя.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 900px)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const $ = (id) => document.getElementById(id);
const rub = (n) => Math.round(n).toLocaleString('ru-RU').replace(/ | /g, ' ') + ' ₽';

/* ---------- данные (заглушки) ---------- */
const ORIGINS = [
  { id: 'eth', name: 'Эфиопия', farm: 'Иргачефф', text: 'Светлый и цветочный. Тот самый кофе, после которого спрашивают: «А это точно без сиропа?»', process: 'Мытая', alt: '1 950 м', notes: 'жасмин, бергамот', price: 890 },
  { id: 'col', name: 'Колумбия', farm: 'Уила', text: 'Сладкий и сбалансированный. Одинаково хорош в фильтре, в турке и с молоком.', process: 'Мытая', alt: '1 700 м', notes: 'карамель, яблоко', price: 760 },
  { id: 'bra', name: 'Бразилия', farm: 'Серрадо', text: 'Плотный и ореховый. Классика для эспрессо и для тех, кто не любит кислинку.', process: 'Натуральная', alt: '1 100 м', notes: 'орех, шоколад', price: 640 },
];
const hover = { origin: -1 };
$('originList').innerHTML = ORIGINS.map((o, i) => `
  <li><article class="origin" tabindex="0" data-i="${i}">
    <p class="cap">${o.farm}</p><h3>${o.name}</h3><p>${o.text}</p>
    <dl><dt>Обработка</dt><dd>${o.process}</dd><dt>Высота</dt><dd>${o.alt}</dd><dt>Во вкусе</dt><dd>${o.notes}</dd><dt>250 г</dt><dd>${rub(o.price)}</dd></dl>
  </article></li>`).join('');
const ol = $('originList');
const setHover = (e) => { const c = e.target.closest('.origin'); hover.origin = c ? +c.dataset.i : -1; };
ol.addEventListener('pointerover', setHover); ol.addEventListener('focusin', setHover);
ol.addEventListener('pointerleave', () => { hover.origin = -1; }); ol.addEventListener('focusout', () => { hover.origin = -1; });

// обжарка
const roast = { v: 0.48, dirty: true };
const ROASTS = [
  [0.14, 'Зелёное зерно', 'трава, горох — пить это не стоит', 'Так кофе приезжает к нам с фермы.'],
  [0.42, 'Светлая', 'цитрус, жасмин, чёрный чай', 'Для фильтра, воронки и аэропресса.'],
  [0.72, 'Средняя', 'карамель, орех, красное яблоко', 'Универсальная: фильтр, турка, гейзер.'],
  [1.01, 'Тёмная', 'какао, специи, тёмный шоколад', 'Для эспрессо и напитков с молоком.'],
];
function drawRoast() {
  const v = roast.v, r = ROASTS.find((x) => v < x[0]);
  $('rName').textContent = r[1]; $('rNotes').textContent = r[2]; $('rFor').textContent = r[3];
  $('rTemp').textContent = Math.round(lerp(168, 236, v));
  const sec = Math.round(lerp(0, 14.5 * 60, v)); $('rTime').textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  roast.dirty = true;
}
$('rRange').addEventListener('input', (e) => { roast.v = +e.target.value / 100; drawRoast(); });
drawRoast();

// подписка
const SUB = {
  sOrigin: ORIGINS.map((o) => [o.id, o.name, o.price]),
  sGrind: [['bean', 'В зёрнах', 0], ['filter', 'Под фильтр', 0], ['esp', 'Под эспрессо', 0]],
  sSize: [['250', '250 г', 1], ['500', '500 г', 1.9], ['1000', '1 кг', 3.6]],
  sFreq: [['2w', 'Раз в 2 недели', 1], ['4w', 'Раз в месяц', 1.05]],
};
const pick = { sOrigin: 'col', sGrind: 'bean', sSize: '250', sFreq: '2w' };
function drawSub() {
  for (const k in SUB) $(k).innerHTML = SUB[k].map(([id, name]) => `<label><input type="radio" name="${k}" value="${id}" ${pick[k] === id ? 'checked' : ''}><span>${name}</span></label>`).join('');
  const get = (k) => SUB[k].find((x) => x[0] === pick[k]);
  $('price').textContent = rub(get('sOrigin')[2] * get('sSize')[2] * get('sFreq')[2]);
}
document.querySelector('#sub .panel').addEventListener('change', (e) => { if (e.target.name in pick) { pick[e.target.name] = e.target.value; $('note').textContent = ''; const get = (k) => SUB[k].find((x) => x[0] === pick[k]); $('price').textContent = rub(get('sOrigin')[2] * get('sSize')[2] * get('sFreq')[2]); } });
$('go').addEventListener('click', () => { const g = (k) => SUB[k].find((x) => x[0] === pick[k])[1].toLowerCase(); $('note').textContent = `${SUB.sOrigin.find((x) => x[0] === pick.sOrigin)[1]}, ${g('sGrind')}, ${g('sSize')}, ${g('sFreq')}. Демо: оплата не подключена.`; });
drawSub();

document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const t = document.querySelector(a.getAttribute('href')); if (!t) return;
  e.preventDefault(); t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
}));
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.classList.add('in'); }), { threshold: 0.15 });
document.querySelectorAll('.head, .panel, .origins, .big').forEach((el) => io.observe(el));

// скролл → номер построения (дробный)
const secs = [...document.querySelectorAll('.sec')];
function formAt() {
  const mid = innerHeight / 2; let t = 0;
  for (let i = 0; i < secs.length - 1; i++) {
    const a = secs[i].getBoundingClientRect(), b = secs[i + 1].getBoundingClientRect(), ca = a.top + a.height / 2, cb = b.top + b.height / 2;
    if (mid >= ca) t = i + sstep(0.25, 0.75, (mid - ca) / (cb - ca));
  }
  return clamp(t, 0, secs.length - 1);
}

/* ------------------------------------------------------------------ */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { document.documentElement.classList.add('no-webgl'); document.body.classList.remove('is-loading'); }
if (renderer) init();

function init() {
  const N = small ? 650 : 1500;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 100); camera.position.z = 10;
  const sun = new THREE.DirectionalLight(0xfff2dd, 2.4); sun.position.set(-3, 6, 5); scene.add(sun);

  // зерно: сплюснутый эллипсоид с бороздкой
  const geo = new THREE.SphereGeometry(1, 20, 14);
  { const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i) * 0.19, y = p.getY(i) * 0.105, z = p.getZ(i) * 0.135;
      if (y > 0) y -= 0.062 * Math.exp(-(z * z) / 0.0012) * (1 - (x * x) / 0.04);
      p.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals(); }
  const beans = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.05 }), N);
  beans.instanceMatrix.setUsage(THREE.DynamicDrawUsage); beans.frustumCulled = false;
  const group = new THREE.Group(); group.add(beans); scene.add(group);

  let seed = 7; const R = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const B = Array.from({ length: N }, (_, i) => ({ a: R(), b: R(), c: R(), d: R(), e: R(), k: i % 3, axis: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), pos: new THREE.Vector3((R() - 0.5) * 16, 9 + R() * 8, (R() - 0.5) * 4), tone: 0.82 + R() * 0.36 }));

  // построения: куда должно попасть зерно i в момент t
  const out = new THREE.Vector3();
  const FORMS = [
    (b, t) => { // вихрь-кольцо
      const ang = b.a * Math.PI * 2 + t * (0.25 + b.b * 0.2), rad = 2.1 + (b.c - 0.5) * 1.5 + Math.sin(ang * 3 + t) * 0.12, tilt = 0.5;
      const y = (b.d - 0.5) * 0.9 * (1 - Math.abs(b.c - 0.5)), x = Math.cos(ang) * rad, z = Math.sin(ang) * rad;
      return out.set(x, y * Math.cos(tilt) - z * Math.sin(tilt) + 0.0, y * Math.sin(tilt) + z * Math.cos(tilt));
    },
    (b, t) => { // три сорта — три облака
      const u = b.a * Math.PI * 2 + t * 0.3 * (b.k === 1 ? -1 : 1), v = Math.acos(2 * b.b - 1), rad = 0.95 * Math.cbrt(b.c) * (hover.origin === b.k ? 1.22 : 1);
      return out.set((b.k - 1) * 3.5 + Math.sin(v) * Math.cos(u) * rad, 0 + Math.cos(v) * rad, Math.sin(v) * Math.sin(u) * rad);
    },
    (b, t) => { // барабан ростера: зёрна пересыпаются по кругу
      const rad = 1.95 * Math.sqrt(b.a), ang = b.b * Math.PI * 2 + t * 0.9 + Math.sin(t * 1.3 + b.c * 6) * 0.15;
      return out.set(Math.cos(ang) * rad, Math.sin(ang) * rad - 0.05, (b.c - 0.5) * 1.1);
    },
    (b, t) => { // струя и горка
      if (b.d < 0.42) { const f = (t * (0.32 + b.b * 0.12) + b.a) % 1; return out.set((b.c - 0.5) * 0.36 * (1 + f), 3.6 - f * f * 5.6, (b.e - 0.5) * 0.36); }
      const rad = 1.9 * Math.sqrt(b.a), ang = b.b * Math.PI * 2;
      return out.set(Math.cos(ang) * rad, -2.05 + (1.9 - rad) * 0.62 * b.c, Math.sin(ang) * rad * 0.7);
    },
    (b, t) => out.set((b.a - 0.5) * 17, ((b.b + t * 0.012 * (0.5 + b.c)) % 1 - 0.5) * 10, (b.d - 0.5) * 6 - 1.5), // россыпь
  ];
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3(1, 1, 1);

  // цвет обжарки
  const STOPS = [[0, '#8f9c5c'], [0.3, '#b9824a'], [0.62, '#6b3e22'], [1, '#24140c']].map(([p, h]) => [p, new THREE.Color(h)]);
  const col = new THREE.Color(), ORIGIN_SHIFT = [0.1, 0, -0.1];
  let roastShown = 0.48;
  function paint() {
    for (let i = 0; i < N; i++) {
      const v = clamp(roastShown + (B[i].e - 0.5) * 0.12, 0, 1); let k = 0;
      while (k < STOPS.length - 2 && v > STOPS[k + 1][0]) k++;
      col.copy(STOPS[k][1]).lerp(STOPS[k + 1][1], (v - STOPS[k][0]) / (STOPS[k + 1][0] - STOPS[k][0])).multiplyScalar(B[i].tone);
      beans.setColorAt(i, col);
    }
    beans.instanceColor.needsUpdate = true;
    beans.material.roughness = lerp(0.72, 0.32, roastShown); // тёмная обжарка блестит от масел
  }

  // где стоит группа в каждой секции: [x, y, масштаб]
  const PLACE = small ? [[0, 2.0, 0.46], [0, 2.3, 0.36], [0, 2.1, 0.62], [0, 2.3, 0.5], [0, 0, 0.7]] : [[2.7, 0, 1], [0, 1.75, 0.82], [-2.6, 0, 1], [2.9, 0.1, 0.92], [0, 0, 1]];
  const at = (t, k) => { const i = Math.min(PLACE.length - 2, Math.floor(t)), f = clamp(t - i, 0, 1); return lerp(PLACE[i][k], PLACE[i + 1][k], f); };
  const mouse = new THREE.Vector2(9, 9), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(99, 99, 0);
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', (e) => mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), { passive: true });
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

  const clock = new THREE.Clock(); let started = false, tS = formAt();
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.1);
    if (document.hidden) return;
    const time = reduceMotion ? 3 : clock.elapsedTime, k = (r) => (reduceMotion ? 1 : 1 - Math.exp(-dt * r));
    tS = lerp(tS, formAt(), k(5));
    const i0 = Math.min(FORMS.length - 2, Math.floor(tS)), f = clamp(tS - i0, 0, 1);
    const fit = Math.min(1, Math.max(0.62, camera.aspect / 1.6));
    group.position.set(at(tS, 0) * (small ? 1 : fit), at(tS, 1), 0); group.scale.setScalar(at(tS, 2) * (small ? 1 : Math.max(0.8, fit)));
    ray.setFromCamera(mouse, camera);
    if (ray.ray.intersectPlane(plane, hit)) hit.sub(group.position).divideScalar(group.scale.x); else hit.set(99, 99, 0);

    if (Math.abs(roastShown - roast.v) > 0.002 || roast.dirty) { roastShown = lerp(roastShown, roast.v, k(6)); roast.dirty = false; paint(); }

    for (let i = 0; i < N; i++) {
      const b = B[i];
      tmpA.copy(FORMS[i0](b, time)); tmpB.copy(FORMS[i0 + 1](b, time));
      const ff = sstep(0, 1, clamp(f * 1.5 - b.a * 0.5, 0, 1));
      tmpA.lerp(tmpB, ff);
      // курсор расталкивает зёрна
      const dx = tmpA.x - hit.x, dy = tmpA.y - hit.y, d = Math.hypot(dx, dy);
      if (d < 1.3) { const push = (1 - d / 1.3) * 0.75; tmpA.x += (dx / (d + 1e-4)) * push; tmpA.y += (dy / (d + 1e-4)) * push; tmpA.z += push * 0.6; }
      b.pos.lerp(tmpA, k(3.2 + b.c * 3.5));
      q.setFromAxisAngle(b.axis, time * (0.5 + b.d * 1.4) + b.e * 6.28);
      M.compose(b.pos, q, S); beans.setMatrixAt(i, M);
    }
    beans.instanceMatrix.needsUpdate = true;
    group.rotation.y = reduceMotion ? 0 : Math.sin(time * 0.25) * 0.12;

    renderer.render(scene, camera);
    if (!started) { started = true; document.body.classList.remove('is-loading'); }
  }
  paint(); frame();
}
