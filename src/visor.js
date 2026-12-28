import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import modelo from './modelo.glb?url';
import {ZONAS, CAPAS, ficha, esLinea} from './datos.js';

const $ = s => document.querySelector(s);
const GIRO = 11.19 * Math.PI / 180;   // endereza el patio: los generadores quedan alineados con la pantalla
const RESALTE = '#e0007a', TITULO = 76;   // TITULO: alto que ocupa el título en el celular, en píxeles
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), movil = matchMedia('(max-width:760px)');

const lienzo = $('#lienzo'); let render;
try { render = new THREE.WebGLRenderer({canvas: lienzo, antialias: true}); }
catch (e) { $('#carga').innerHTML = '<p>Este navegador no puede mostrar el modelo 3D. Prueba con otro navegador o activa la aceleración por hardware.</p>'; throw e; }
render.setPixelRatio(Math.min(devicePixelRatio, 2));
render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFShadowMap; render.shadowMap.autoUpdate = false;
render.toneMapping = THREE.NoToneMapping;
const escena = new THREE.Scene(); escena.background = new THREE.Color('#dfe4e6');
const camara = new THREE.PerspectiveCamera(38, 1, .1, 300), mando = new OrbitControls(camara, lienzo);
mando.enableDamping = false; mando.maxPolarAngle = Math.PI * .49; mando.minDistance = 1; mando.maxDistance = 120;
escena.add(new THREE.HemisphereLight('#ffffff', '#b4bdc1', 2.3));
const sol = new THREE.DirectionalLight('#fff8ee', 2); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; escena.add(sol, sol.target);

let raiz, items = [], zona = '', elegido = null, pedido = false, vuelo = null, lejos = 0;   // lejos: distancia desde la que vuelven las etiquetas de zona
const por = {};   // piezas por nombre
const marco = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: RESALTE, depthTest: false, transparent: true})); marco.renderOrder = 20;
const linea = new THREE.MeshBasicMaterial({color: RESALTE, depthTest: false, transparent: true});

// --- dibujo: solo cuando algo cambia
const pinta = () => { if (!pedido) { pedido = true; requestAnimationFrame(dibuja); } };
function dibuja(t) {
  pedido = false;
  if (vuelo) {
    const k = Math.min(1, Math.max(0, (t - vuelo.t0) / 850)), s = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    camara.position.lerpVectors(vuelo.p0, vuelo.p1, s); mando.target.lerpVectors(vuelo.q0, vuelo.q1, s);
    if (k >= 1) vuelo = null; else pinta();
  }
  mando.update(); render.render(escena, camara); etiquetas();
}
mando.addEventListener('change', pinta);
mando.addEventListener('start', () => { vuelo = null; });

// --- encuadre: el panel tapa parte de la pantalla, así que se centra en lo que queda libre
function libre() {
  const W = innerWidth, H = innerHeight, p = $('#panel'), y = p.offsetHeight + ($('#ficha').hidden ? 0 : $('#ficha').offsetHeight + 10);   // en el celular la ficha también tapa
  return movil.matches ? {W, H, x: 0, y, w: W, h: H - y - TITULO} : {W, H, x: p.offsetWidth, y: 0, w: W - p.offsetWidth, h: H};
}
function ajusta() {
  const L = libre(); render.setSize(L.W, L.H, false); camara.aspect = L.W / L.H;
  camara.setViewOffset(L.W, L.H, -L.x / 2, movil.matches ? (L.y - TITULO) / 2 : 0, L.W, L.H); camara.updateProjectionMatrix();
  document.documentElement.style.setProperty('--alto-panel', $('#panel').offsetHeight + 'px'); pinta();
}
function vuela(p, q, ya) {
  if (ya || quieto.matches) { vuelo = null; camara.position.copy(p); mando.target.copy(q); pinta(); return; }
  vuelo = {t0: performance.now(), p0: camara.position.clone(), p1: p, q0: mando.target.clone(), q1: q}; pinta();
}
// "cajas" es la lista de cajas que deben caber; se corrige el centro para que no sobre espacio de un lado
function encuadra(cajas, dir, ya, margen = 1.08) {
  const L = libre(), c = cajas.reduce((b, x) => b.union(x), new THREE.Box3()).getCenter(new THREE.Vector3()), f = dir.clone().normalize().negate();
  const r = new THREE.Vector3().crossVectors(f, camara.up).normalize(), a = new THREE.Vector3().crossVectors(r, f), p = new THREE.Vector3();
  const tv = Math.tan(camara.fov * Math.PI / 360), ty = tv * L.h / L.H / margen, tx = tv * L.w / L.H / margen, P = []; let D = 1.5;
  for (const b of cajas) for (let i = 0; i < 8; i++) { p.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(c); P.push([p.dot(r), p.dot(a), p.dot(f)]); }
  let x = 0, y = 0;
  for (let n = 0; n < 12; n++) {
    D = Math.max(1.5, ...P.map(q => Math.max(Math.abs(q[0] - x) / tx, Math.abs(q[1] - y) / ty) - q[2]));
    const X = P.map(q => (q[0] - x) / (D + q[2])), Y = P.map(q => (q[1] - y) / (D + q[2]));
    x += (Math.max(...X) + Math.min(...X)) / 2 * D * .8; y += (Math.max(...Y) + Math.min(...Y)) / 2 * D * .8;
  }
  c.addScaledVector(r, x).addScaledVector(a, y); vuela(c.clone().addScaledVector(f, -D), c, ya); return D;
}
const caja = L => L.reduce((b, o) => b.union(o.caja), new THREE.Box3());
const deCapa = (...c) => items.filter(o => c.includes(o.userData.capa));

// --- zonas
const ORDEN = CAPAS.flatMap(g => g.capas.map(c => c[0]));
function cajasZona(id) {
  if (!id) return items.filter(o => !['obra', 'pozo', 'muro'].includes(o.userData.capa)).map(o => o.caja);
  if (id === 'tanques') return deCapa('tanque', 'bomba').map(o => o.caja);
  if (id === 'C3') return [caja(deCapa('tablero')).expandByVector(new THREE.Vector3(.4, .2, .3))];
  return items.filter(o => o.zona === id).map(o => o.caja);
}
function pon(id, ya = false) {
  zona = id; elige(null);
  const z = ZONAS.find(x => x.id === id);
  document.querySelectorAll('#zonas button').forEach(b => b.setAttribute('aria-current', b.dataset.z === id));
  const E = items.filter(o => o.zona === id && o.etiqueta).sort((a, b) => ORDEN.indexOf(a.userData.capa) - ORDEN.indexOf(b.userData.capa) || a.ficha.titulo.localeCompare(b.ficha.titulo, 'es', {numeric: true})), c = $('#equipos'); c.textContent = ''; $('#bloque-equipos').hidden = !id;
  E.forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.ficha.titulo; b.o = o; b.setAttribute('aria-pressed', false); b.onclick = () => elige(o, true); c.append(b); });
  $('#pista').textContent = id ? 'Arrastra para girar, rueda para acercar. Haz clic en un equipo, tubería o cable para ver sus datos.' : 'Elige una zona o haz clic en un equipo, tubería o cable.';
  history.replaceState(null, '', id ? '#' + id : location.pathname + location.search);
  if (movil.matches) $('#zonas [aria-current=true]')?.scrollIntoView({block: 'nearest', inline: 'center'});
  ajusta(); lejos = 1.5 * encuadra(cajasZona(id), new THREE.Vector3(...(z ? z.mira : [-.12, .85, 1])), ya, id ? 1.1 : 1.12);
}

// --- selección
function elige(o, acerca) {
  marco.removeFromParent(); if (elegido) for (const x of elegido.mallas) { x.material = x.propio; x.renderOrder = x.orden; }
  elegido = null; const f = $('#ficha'); f.hidden = !o;
  document.querySelectorAll('#equipos button').forEach(b => b.setAttribute('aria-pressed', b.o === o));
  document.querySelectorAll('.capa button').forEach(b => b.setAttribute('aria-pressed', !!o && b.dataset.c === o.userData.capa));
  if (!o) { ajusta(); return; }
  const c = o.userData.capa, larga = esLinea(c), partes = larga ? deCapa(c) : [o]; muestra(c, true);
  elegido = {o, mallas: larga ? partes.flatMap(p => p.mallas) : []};
  for (const x of elegido.mallas) { x.material = linea; x.renderOrder = 19; }
  if (!larga) {
    const b = o.cajaLocal, g = new THREE.BoxGeometry(...b.getSize(new THREE.Vector3()).toArray());
    marco.geometry.dispose(); marco.geometry = new THREE.EdgesGeometry(g); g.dispose(); b.getCenter(marco.position); o.add(marco);
  }
  const d = o.ficha, L = f.querySelector('dl'); L.textContent = '';
  f.querySelector('h3').textContent = d.titulo; f.querySelector('.texto').textContent = d.texto;
  for (const [a, b] of d.datos || []) { const t = document.createElement('dt'), e = document.createElement('dd'); t.textContent = a; e.textContent = b; L.append(t, e); }
  const n = f.querySelector('.falta'); n.textContent = ''; if (d.falta) { const b = document.createElement('b'); b.textContent = 'Por confirmar: '; n.append(b, d.falta); }
  if (acerca) {
    if (movil.matches) abre(false);
    ajusta();
    const z = ZONAS.find(x => x.id === o.zona), B = caja(partes);
    if (!larga) B.expandByScalar(Math.max(.25, .9 - B.getSize(new THREE.Vector3()).length() * .15));
    encuadra(larga ? partes.map(p => p.caja) : [B], new THREE.Vector3(...(larga || !z ? [-.12, .95, 1] : z.mira)), false, larga ? 1.12 : 1.25);
  } else ajusta();
}
const rayo = new THREE.Raycaster(), punto = new THREE.Vector2(); let ab = null;
const dueno = x => { while (x && !x.userData.capa) x = x.parent; return x; };
function apunta(x, y) {
  punto.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); rayo.setFromCamera(punto, camara);
  for (const h of rayo.intersectObjects(items.filter(o => o.visible), true)) {
    if (h.object.adorno) continue;
    const o = dueno(h.object); if (o.ficha) return o;
    if (o.userData.capa !== 'muro' && o.userData.nombre !== 'Piso') return null;   // una losa tapa lo de atrás; muros y piso son transparentes
  }
  return undefined;
}
function toca(e) {
  let o = apunta(e.clientX, e.clientY);
  // los cables y tubos son delgados: si no se acertó, se busca alrededor del punto
  const R = e.pointerType === 'touch' ? [8, 16] : [4, 8];
  for (const r of R) for (let i = 0; i < 8 && !o; i++) { const c = apunta(e.clientX + r * Math.cos(i * Math.PI / 4), e.clientY + r * Math.sin(i * Math.PI / 4)); if (c && esLinea(c.userData.capa)) o = c; }
  elige(o || null);
}
lienzo.addEventListener('pointerdown', e => { ab = e.isPrimary ? [e.clientX, e.clientY] : null; });
lienzo.addEventListener('pointerup', e => { if (ab && raiz && Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) < 6) toca(e); ab = null; });
addEventListener('keydown', e => { if (e.key === 'Escape') elige(null); });
$('#cerrar').onclick = () => elige(null);

// --- etiquetas: zonas en la vista general, equipos dentro de una zona. Si dos se tapan, la segunda se corre; si no cabe, se oculta.
let etis = [];
function creaEtiquetas() {
  const nueva = (texto, ancla, z, clic, o) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'eti'; b.textContent = texto; b.onclick = clic; b.hidden = true; $('#etiquetas').append(b); etis.push({b, ancla, z, o, w: 0, h: 0}); };
  for (const z of ZONAS) { const c = cajasZona(z.id).reduce((b, x) => b.union(x), new THREE.Box3()), p = c.getCenter(new THREE.Vector3()); p.y = c.max.y + .3; nueva(z.nombre.replace('Generador ', ''), p, '', () => pon(z.id)); }
  for (const o of items) if (o.etiqueta) { const p = o.caja.getCenter(new THREE.Vector3()); p.y = o.caja.max.y + .12; if (/^G-C-/.test(o.userData.nombre)) { p.y -= .55; p.z -= 1.2; } nueva(o.ficha.titulo, p, o.zona, () => elige(o), o); }
}
const pe = new THREE.Vector3();
function etiquetas() {
  const puestas = [], z = zona && camara.position.distanceTo(mando.target) < lejos ? zona : '';
  for (const e of etis) {
    let v = e.z === z && (!e.o || e.o.visible);
    if (v) { pe.copy(e.ancla).project(camara); v = pe.z < 1; }
    if (v) {
      e.b.hidden = false; if (!e.w) { e.w = e.b.offsetWidth; e.h = e.b.offsetHeight; }
      const X = (pe.x + 1) / 2 * innerWidth, Y = (1 - pe.y) / 2 * innerHeight, W = e.w / 2 + 2; v = false;
      for (const [x, y] of [[X, Y], [X - W, Y], [X + W, Y], [X, Y - e.h - 4], [X - W, Y - e.h - 4], [X + W, Y - e.h - 4]]) {
        const r = [x - W, y - e.h - 2, x + W, y + 2]; if (puestas.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue;
        v = true; puestas.push(r); e.b.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; e.b.setAttribute('aria-pressed', !!elegido && elegido.o === e.o); break;
      }
    }
    e.b.hidden = !v;
  }
}

// --- controles
function abre(v) { $('#panel').classList.toggle('abierto', v); $('#ver').setAttribute('aria-expanded', v); $('#ver').textContent = v ? 'Cerrar' : 'Capas'; document.documentElement.style.setProperty('--alto-panel', $('#panel').offsetHeight + 'px'); }
$('#ver').onclick = () => abre(!$('#panel').classList.contains('abierto'));
for (const [id, t] of [['', 'Todo'], ...ZONAS.map(z => [z.id, z.nombre])]) { const b = document.createElement('button'); b.type = 'button'; b.dataset.z = id; b.textContent = t; b.onclick = () => { if (movil.matches) abre(false); pon(id); }; $('#zonas').append(b); }
const cajas = {}, COLOR = {};
function muestra(c, v) {
  if (cajas[c].checked !== v) cajas[c].checked = v;
  if (deCapa(c).every(o => o.visible === v)) return;
  for (const o of deCapa(c)) o.visible = v;
  if (!v && elegido?.o.userData.capa === c) elige(null);
  render.shadowMap.needsUpdate = true; pinta();
}
for (const {grupo, capas} of CAPAS) {
  const s = document.createElement('section'), h = document.createElement('h2'), D = document.createElement('div'); h.textContent = grupo; if (!capas.some(c => c[2])) D.className = 'dos'; s.append(h, D); $('#capas').append(s);
  for (const [c, t, color] of capas) {
    const f = document.createElement('div'), l = document.createElement('label'), i = document.createElement('input'); f.className = 'capa';
    i.type = 'checkbox'; i.checked = true; i.onchange = () => muestra(c, i.checked); cajas[c] = i; l.append(i); f.append(l);
    if (color) {
      COLOR[c] = color; const m = document.createElement('i'), b = document.createElement('button'); m.style.background = color; l.append(m);
      b.type = 'button'; b.dataset.c = c; b.textContent = 'Ver'; b.setAttribute('aria-label', `Ver ${t}`); b.setAttribute('aria-pressed', false); b.onclick = () => elige(deCapa(c)[0], true); f.append(b);
    }
    l.append(t); D.append(f);
  }
}
addEventListener('resize', ajusta); movil.addEventListener('change', () => { abre(false); pon(zona, true); });
function enlace(ya) { const h = decodeURIComponent(location.hash.slice(1)); pon(ZONAS.some(z => z.id === h) ? h : '', ya); }

// --- modelo
new GLTFLoader().load(modelo, g => {
  raiz = g.scene; raiz.rotation.y = GIRO; escena.add(raiz); raiz.updateMatrixWorld(true); items = raiz.children.filter(o => o.userData.capa);
  const mates = new Map();
  for (const o of items) {
    const {capa, nombre} = o.userData; por[nombre] = o; o.mallas = []; o.traverse(x => { if (x.isMesh) o.mallas.push(x); }); o.ficha = ficha(nombre, capa);
    const inv = o.matrixWorld.clone().invert(); o.cajaLocal = new THREE.Box3(); o.caja = new THREE.Box3().setFromObject(o, true);
    for (const x of o.mallas) {
      x.geometry.computeBoundingBox(); o.cajaLocal.union(x.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, x.matrixWorld)));
      const k = x.material.name + '|' + (COLOR[capa] || ''), claro = x.material.transparent;
      if (!mates.has(k)) mates.set(k, new THREE.MeshLambertMaterial({color: COLOR[capa] || x.material.color, side: THREE.DoubleSide, transparent: claro, opacity: claro ? x.material.opacity : 1, depthWrite: !claro}));
      x.material = x.propio = mates.get(k); x.orden = nombre === 'Piso' ? 1 : capa === 'muro' ? 3 : claro ? 2 : 0; x.renderOrder = x.orden;
      x.castShadow = !claro && !capa.startsWith('c-'); x.receiveShadow = true;
      if (capa === 'muro') { const e = new THREE.LineSegments(new THREE.EdgesGeometry(x.geometry, 20), new THREE.LineBasicMaterial({color: '#8c9aa1'})); e.adorno = true; x.add(e); }
    }
    o.cajaLocal.expandByScalar(.02);
  }
  // a qué zona pertenece cada pieza: los generadores por cercanía, lo demás por tipo
  const G = ZONAS.filter(z => z.id.startsWith('G-')).map(z => por[z.id]), c = new THREE.Vector3(), t = caja(deCapa('tanque')).min.x;
  for (const o of items) {
    const k = o.userData.capa; if (['obra', 'pozo', 'muro'].includes(k) || esLinea(k)) continue;
    o.caja.getCenter(c);
    o.zona = k === 'tablero' ? 'C3' : c.x > t ? 'tanques' : G.reduce((a, b) => Math.abs(a.caja.min.x - c.x) < Math.abs(b.caja.min.x - c.x) ? a : b).userData.nombre;
    o.etiqueta = !!o.ficha && !/LLAVE|CHECK|Cubeto|FILTRO DE/i.test(o.userData.nombre);
  }
  const T = caja(items), m = T.getCenter(new THREE.Vector3()), R = T.getSize(new THREE.Vector3()).length() / 2 + 1;
  sol.target.position.copy(m); sol.position.copy(m).add(new THREE.Vector3(-.5, 1, .55).setLength(60)); Object.assign(sol.shadow.camera, {left: -R, right: R, top: R, bottom: -R, near: 15, far: 110}); sol.shadow.camera.updateProjectionMatrix();
  render.shadowMap.needsUpdate = true;
  creaEtiquetas(); ajusta(); enlace(true); $('#carga').remove(); addEventListener('hashchange', () => enlace(false));
}, undefined, e => { console.error(e); $('#carga').innerHTML = '<p>No se pudo abrir el modelo. Vuelve a cargar la página.</p>'; });
