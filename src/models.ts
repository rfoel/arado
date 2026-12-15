// Modelos do sítio no estilo de ilustração a nanquim: formas gordinhas, cores chapadas (col), contorno de pena e
// risquinhos de tinta. Tudo "assado" com bake para poucos desenhos por quadro. Unidades: um canteiro tem TILE de
// lado; as plantas saem com a base em y = 0. As construções olham para +z (a câmera).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bake, cel, col, keyed, merge, outlineAll, outlineMat, part, proto, texMat, TINTA } from './toon';
import type { CropId } from './rules';

export const TILE = 1.55;
export const PITCH = 1.75;
/** altura de onde as plantas saem (topo dos sulcos) */
export const SOLO = 0.19;

export const CONTORNO = outlineMat(TINTA, 0.034);
export const CONTORNO_FINO = outlineMat(TINTA, 0.017);
/** para o que fica longe (nuvens, morros) */
const CONTORNO_LONGE = outlineMat(TINTA, 0.1);

/** Paleta da ilustração: tons de impressão antiga, um pouco apagados. */
const COR = {
  creme: 0xfbf1d8,
  branco: 0xfdf8ea,
  copa: 0x8dbb82,
  copaEscura: 0x6aa276,
  copaClara: 0xb4d698,
  grama: 0xa5c66e,
  tronco: 0x9a6a45,
  madeira: 0xcd9a5e,
  madeiraClara: 0xdcb078,
  madeiraEscura: 0xa26f42,
  vermelho: 0xcb4a31,
  vermelhoEscuro: 0xa53a27,
  telha: 0x7d7872,
  telhaEscura: 0x59554f,
  barro: 0xd9703f,
  barroEscuro: 0xa94f2c,
  pedra: 0xbdb6a6,
  pedraEscura: 0x979082,
  terra: 0xb98049,
  sulco: 0x9f6a3a,
  terraMolhada: 0x96623a,
  sulcoMolhado: 0x7c4f2d,
  palha: 0xe6bf5c,
  palhaEscura: 0xc99c3c,
  crista: 0xe94f5f,
  bico: 0xf0a23c,
  verdeAgua: 0x5f927c,
};

type V3 = [number, number, number];

/** Folha: comprida em +y (de 0 a 1), larga em x, com vinco no meio e a ponta caindo para +z conforme `curva`. */
function folhaGeo(curva: number, vinco = 0.22, fina = 0.45): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 8, 10);
  const q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const t = (q.getY(i) + 1) / 2;
    const x = q.getX(i) * 0.5 * (1 - fina * t * t);
    q.setXYZ(i, x, t, q.getZ(i) * 0.09 + curva * t * t - vinco * Math.abs(x));
  }
  g.computeVertexNormals();
  return g;
}

/** Sólido de revolução a partir do perfil (raio, altura), de baixo para cima. */
function torno(pts: [number, number][], seg = 14): THREE.BufferGeometry {
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}

const GEO = {
  sph: new THREE.SphereGeometry(1, 16, 12),
  ico: new THREE.IcosahedronGeometry(1, 3),
  cap: new THREE.CapsuleGeometry(0.5, 1, 4, 10),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 8),
  cyl16: new THREE.CylinderGeometry(1, 1, 1, 20),
  cone: new THREE.ConeGeometry(1, 1, 8),
  box: new THREE.BoxGeometry(1, 1, 1),
  /** caixa de quina viva, para os risquinhos de tinta */
  cubo: new THREE.BoxGeometry(1, 1, 1),
  cupula: new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  folha: folhaGeo(0.3),
  folhaReta: folhaGeo(0.06, 0.12),
  folhaLonga: folhaGeo(0.75, 0.3, 0.7),
  folhaLarga: folhaGeo(0.28, 0.3, 0.15),
  /** morango, com a ponta para baixo */
  gota: torno([[0, 0], [0.22, 0.1], [0.44, 0.4], [0.5, 0.7], [0.4, 0.92], [0, 1]]),
  cenoura: torno([[0, 0], [0.2, 0.2], [0.4, 0.7], [0.42, 0.9], [0.3, 1], [0, 1]], 10),
  tronco: torno([[1.5, 0], [1.15, 0.08], [0.9, 0.25], [0.78, 0.6], [0.72, 1], [0, 1]], 10),
  gavinha: new THREE.TorusGeometry(1, 0.2, 6, 14, Math.PI * 1.6),
  onda: new THREE.TorusGeometry(1, 0.035, 4, 20, 1.5),
};

const caixas = new Map<string, THREE.BufferGeometry>();
/** Caixa de quinas redondas no tamanho certo (escalar uma caixa unitária deformaria o arredondado). */
function caixa(w: number, h: number, d: number): THREE.BufferGeometry {
  const k = `${w}|${h}|${d}`;
  let g = caixas.get(k);
  if (!g) caixas.set(k, (g = new RoundedBoxGeometry(w, h, d, 3, Math.min(0.14, (Math.min(w, h, d) / 2) * 0.85))));
  return g;
}

function cantos(s: THREE.Path, w: number, d: number, r: number) {
  const x = -w / 2;
  const y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r);
  s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d);
  s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
}

/** Placa de cantos bem redondos vista de cima (canteiros, terra, caminho), com a borda de cima boleada. */
function placa(w: number, d: number, h: number, r: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  cantos(s, w, d, r);
  const b = Math.min(0.05, h * 0.4);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelSegments: 3, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -h / 2 + b, 0);
  return g;
}

/** Mancha de contorno irregular vista de cima (gramado, margem do lago). */
function mancha(rx: number, rz: number, h: number, torto = 0.16): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const n = 9;
  const f = Math.random() * 6;
  const pts: THREE.Vector2[] = [];
  for (let j = 0; j < n; j++) {
    const a = (j / n) * Math.PI * 2;
    const k = 1 + torto * Math.sin(a * 3 + f) + torto * 0.6 * Math.sin(a * 5 + f * 2);
    pts.push(new THREE.Vector2(Math.cos(a) * rx * k, Math.sin(a) * rz * k));
  }
  s.moveTo(pts[0].x, pts[0].y);
  s.splineThru([...pts.slice(1), pts[0]]);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 56 });
  g.rotateX(-Math.PI / 2);
  return g;
}

function p(parent: THREE.Object3D, geo: THREE.BufferGeometry, cor: number | THREE.Material, pos: V3, esc: V3, rot: V3 = [0, 0, 0]) {
  if (geo === GEO.box) {
    geo = caixa(...esc);
    esc = [1, 1, 1];
  }
  const o = new THREE.Mesh(geo, typeof cor === 'number' ? col(cor) : cor);
  o.position.set(...pos);
  o.scale.set(...esc);
  o.rotation.set(...rot);
  parent.add(o);
  return o;
}

/** Risco de tinta: pecinha fina, sem contorno (tábuas, telhas, vincos). */
function risco(parent: THREE.Object3D, cor: number, pos: V3, esc: V3, rot: V3 = [0, 0, 0]) {
  const o = p(parent, GEO.cubo, cor, pos, esc, rot);
  o.userData.noOutline = true;
  return o;
}

/** Folha saindo de (0, y, 0), virada para o ângulo `a` e inclinada `tilt` da vertical. */
function folha(g: THREE.Object3D, a: number, tilt: number, len: number, larg: number, y: number, cor: number, geo = GEO.folha) {
  const piv = new THREE.Group();
  piv.position.y = y;
  piv.rotation.y = a;
  const sub = new THREE.Group();
  sub.rotation.x = tilt;
  piv.add(sub);
  p(sub, geo, cor, [0, 0, 0], [larg, len, len]);
  g.add(piv);
  return piv;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const sorteia = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)];

// ---------- plantas ----------

const K = [0.35, 0.58, 0.82, 1];

function broto(g: THREE.Group) {
  p(g, GEO.cyl, 0x6cb04a, [0, 0.05, 0], [0.016, 0.1, 0.016]);
  folha(g, 0, 1.0, 0.15, 0.1, 0.09, 0x86cc55);
  folha(g, Math.PI, 1.0, 0.15, 0.1, 0.09, 0x97d862);
  p(g, GEO.sph, COR.sulcoMolhado, [0, 0.005, 0], [0.07, 0.025, 0.07]);
}

/** Cabinho verde em estrela em cima de uma fruta. */
function calice(g: THREE.Object3D, x: number, y: number, z: number, r: number, cor = 0x4d8f3c) {
  const c = new THREE.Group();
  c.position.set(x, y, z);
  for (let j = 0; j < 5; j++) folha(c, j * 1.257, 1.45, r, r * 0.6, 0, cor, GEO.folhaReta);
  g.add(c);
}

function rama(g: THREE.Group, s: number, n: number, len: number, larg: number, cores: number[]) {
  for (let j = 0; j < n; j++) {
    const a = (j * 2 * Math.PI) / n + 0.3;
    // cada folha tem o seu talo saindo do pé
    const r = 0.1 * K[s];
    p(g, GEO.cyl, 0x5d9a40, [Math.cos(a) * r, 0.05, Math.sin(a) * r], [0.014, 0.12, 0.014], [0.5 * Math.sin(a), 0, -0.5 * Math.cos(a)]);
    const f = folha(g, Math.PI / 2 - a, 1.15 + (j % 2) * 0.15, len * K[s], larg * K[s], 0.07, cores[j % cores.length], GEO.folhaLarga);
    f.position.x = Math.cos(a) * r;
    f.position.z = Math.sin(a) * r;
  }
}

const PLANTAS: Record<CropId, (g: THREE.Group, s: number) => void> = {
  alface(g, s) {
    const k = K[s];
    for (let j = 0; j < 7; j++) folha(g, (j * 2 * Math.PI) / 7, 1.2, 0.27 * k, 0.24 * k, 0.02, 0x7fbe4e, GEO.folhaLarga);
    for (let j = 0; j < 6; j++) folha(g, (j * Math.PI) / 3 + 0.5, 0.78, 0.23 * k, 0.2 * k, 0.03, 0x9bd464, GEO.folhaLarga);
    if (s >= 2) for (let j = 0; j < 4; j++) folha(g, (j * Math.PI) / 2 + 0.2, 0.38, 0.17 * k, 0.15 * k, 0.04, 0xb7e37c, GEO.folhaLarga);
    p(g, GEO.sph, 0xd2efa0, [0, 0.09 * k, 0], [0.085 * k, 0.09 * k, 0.085 * k]);
  },
  cenoura(g, s) {
    const k = K[s];
    const n = [0, 4, 6, 8][s];
    for (let j = 0; j < n; j++) folha(g, (j * 2 * Math.PI) / n + (j % 2) * 0.3, 0.2 + (j % 3) * 0.22, (0.3 + (j % 2) * 0.1) * k, 0.09, 0.05, j % 2 ? 0x4fa845 : 0x66ba50);
    if (s >= 2) {
      // a cenoura aponta do chão; o corpo fica enterrado (aparece inteira no ícone)
      const r = s === 3 ? 0.2 : 0.14;
      p(g, GEO.cenoura, 0xf08a2c, [0, -0.2, 0], [r, 0.28, r]);
      if (s === 3) for (const y of [-0.02, -0.08]) risco(g, 0xc96a1a, [0, y, 0.072 + y * 0.12], [0.07, 0.012, 0.012]);
    }
  },
  milho(g, s) {
    const h = [0, 0.55, 0.95, 1.35][s];
    p(g, GEO.cyl, 0x6aa343, [0, h / 2, 0], [0.04, h, 0.04]);
    const n = s * 2 + 2;
    for (let j = 0; j < n; j++) folha(g, j * 2.4, 0.62 + (j % 2) * 0.12, 0.3 + 0.3 * (h / 1.35), 0.13, h * (0.12 + (j / n) * 0.72), j % 2 ? 0x6fb04a : 0x84c459, GEO.folhaLonga);
    if (s >= 2) {
      // pendão
      for (let j = 0; j < 5; j++) folha(g, j * 1.257, 0.5, 0.2, 0.035, h - 0.02, 0xd9b35c, GEO.folhaReta);
      folha(g, 0, 0, 0.24, 0.035, h - 0.02, 0xe5c470, GEO.folhaReta);
    }
    if (s === 3)
      for (const [lado, y] of [[1, 0.42], [-1, 0.6]]) {
        const piv = new THREE.Group();
        piv.position.set(lado * 0.03, h * y, 0.02);
        piv.rotation.z = -lado * 0.5;
        p(piv, GEO.cap, 0xf5cd3c, [0, 0.17, 0], [0.12, 0.13, 0.12]);
        folha(piv, Math.PI / 2, 0.12, 0.27, 0.15, 0, 0x8fcf5a, GEO.folhaReta);
        folha(piv, -Math.PI / 2, 0.12, 0.27, 0.15, 0, 0x7cc24a, GEO.folhaReta);
        folha(piv, Math.PI, 0.1, 0.22, 0.14, 0, 0x8fcf5a, GEO.folhaReta);
        p(piv, GEO.sph, 0xb07a36, [0, 0.31, 0], [0.035, 0.04, 0.035]);
        g.add(piv);
      }
  },
  tomate(g, s) {
    const k = K[s];
    // estaca
    p(g, GEO.cyl, COR.madeira, [0.02, 0.36 * k + 0.04, -0.03], [0.022, 0.72 * k + 0.08, 0.022], [0, 0, 0.04]);
    p(g, GEO.ico, 0x4e9a45, [0, 0.2 * k, 0], [0.23 * k, 0.2 * k, 0.23 * k]);
    p(g, GEO.ico, 0x62ad4c, [0.1 * k, 0.36 * k, 0.05 * k], [0.17 * k, 0.16 * k, 0.17 * k]);
    p(g, GEO.ico, 0x478f3e, [-0.1 * k, 0.33 * k, -0.06 * k], [0.16 * k, 0.15 * k, 0.16 * k]);
    p(g, GEO.ico, 0x62ad4c, [-0.02 * k, 0.5 * k, 0], [0.12 * k, 0.11 * k, 0.12 * k]);
    if (s >= 2) {
      const n = s === 3 ? 6 : 3;
      const cor = s === 3 ? 0xe5412d : 0xa9d466;
      const r = s === 3 ? 0.075 : 0.05;
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * Math.PI) / n + 0.3;
        const x = Math.cos(a) * 0.2;
        const y = 0.13 + (j % 3) * 0.12;
        const z = Math.sin(a) * 0.2;
        p(g, GEO.sph, cor, [x, y, z], [r, r * 0.9, r]);
        if (s === 3) calice(g, x, y + r * 0.82, z, 0.045);
      }
    }
  },
  morango(g, s) {
    const k = K[s];
    for (let j = 0; j < 6; j++) folha(g, j * 1.047, 1.12, 0.21 * k, 0.2 * k, 0.03, j % 2 ? 0x4f9e45 : 0x5fae4c, GEO.folhaLarga);
    for (let j = 0; j < 3; j++) folha(g, j * 2.09 + 0.5, 0.5, 0.17 * k, 0.16 * k, 0.04, 0x6dbb54, GEO.folhaLarga);
    if (s === 2)
      for (let j = 0; j < 4; j++) {
        const x = Math.cos(j * 1.57 + 0.4) * 0.11;
        const z = Math.sin(j * 1.57 + 0.4) * 0.11;
        const fl = new THREE.Group();
        fl.position.set(x, 0.13, z);
        for (let q = 0; q < 5; q++) p(fl, GEO.sph, COR.branco, [Math.cos(q * 1.257) * 0.03, 0, Math.sin(q * 1.257) * 0.03], [0.026, 0.012, 0.026]);
        p(fl, GEO.sph, 0xf2c230, [0, 0.012, 0], [0.018, 0.014, 0.018]);
        g.add(fl);
      }
    if (s === 3)
      for (let j = 0; j < 5; j++) {
        const a = j * 1.257 + 0.4;
        const x = Math.cos(a) * 0.17;
        const z = Math.sin(a) * 0.17;
        p(g, GEO.gota, 0xe2334a, [x, 0.015, z], [0.12, 0.13, 0.12], [0.25 * Math.sin(a), 0, -0.25 * Math.cos(a)]);
        calice(g, x - Math.cos(a) * 0.02, 0.14, z - Math.sin(a) * 0.02, 0.05);
      }
  },
  abobora(g, s) {
    rama(g, s, [0, 3, 5, 6][s], 0.36, 0.34, [0x5aa548, 0x6bb552]);
    if (s === 2) {
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3;
        p(g, GEO.sph, 0xc9c452, [Math.cos(a) * 0.06, 0.11, 0.14 + Math.sin(a) * 0.06], [0.08, 0.1, 0.08]);
      }
      p(g, GEO.cyl, 0x6f8a3a, [0, 0.22, 0.14], [0.02, 0.06, 0.02]);
    }
    if (s === 3) {
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4;
        p(g, GEO.sph, j % 2 ? 0xf2902a : 0xe9801f, [Math.cos(a) * 0.15, 0.22, 0.1 + Math.sin(a) * 0.15], [0.17, 0.21, 0.17], [0, -a, 0]);
      }
      p(g, GEO.cyl, 0x6f8a3a, [0.02, 0.45, 0.1], [0.04, 0.14, 0.04], [0, 0, 0.35]);
      p(g, GEO.sph, 0x6f8a3a, [0, 0.4, 0.1], [0.09, 0.03, 0.09]);
      p(g, GEO.gavinha, 0x5d9a40, [-0.14, 0.4, 0.02], [0.07, 0.07, 0.07], [0.4, 0.5, 0]);
    }
  },
  girassol(g, s) {
    const h = [0, 0.5, 0.95, 1.4][s];
    p(g, GEO.cyl, 0x5f9a3c, [0, h / 2, 0], [0.036, h, 0.036]);
    for (let j = 0; j < s * 2; j++) folha(g, j * 2.6, 1.0, 0.28, 0.24, h * (0.18 + j * 0.13), j % 2 ? 0x62a846 : 0x72b851, GEO.folhaLarga);
    if (s === 2) {
      p(g, GEO.sph, 0x6aa83c, [0, h + 0.02, 0], [0.09, 0.08, 0.09]);
      calice(g, 0, h + 0.05, 0, 0.12, 0x7cc24a);
    }
    if (s === 3) {
      const cab = new THREE.Group();
      cab.position.set(0, h, 0.04);
      cab.rotation.x = -0.35;
      p(cab, GEO.cyl16, 0x5f9a3c, [0, 0, -0.02], [0.17, 0.05, 0.17], [Math.PI / 2, 0, 0]);
      for (let j = 0; j < 14; j++) {
        const a = (j * 2 * Math.PI) / 14;
        p(cab, GEO.sph, 0xf2ae1c, [Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0], [0.055, 0.12, 0.02], [0, 0, a - Math.PI / 2]);
        const b = a + Math.PI / 14;
        p(cab, GEO.sph, 0xf9cf3a, [Math.cos(b) * 0.2, Math.sin(b) * 0.2, 0.02], [0.05, 0.1, 0.02], [0, 0, b - Math.PI / 2]);
      }
      p(cab, GEO.sph, 0x7a4a22, [0, 0, 0.03], [0.16, 0.16, 0.05]);
      p(cab, GEO.sph, 0x55321a, [0, 0, 0.055], [0.09, 0.09, 0.035]);
      g.add(cab);
    }
  },
  rabanete(g, s) {
    const k = K[s];
    const r = [0, 0, 0.075, 0.115][s];
    const n = [0, 3, 4, 5][s];
    // as folhas saem de cima da raiz, que fica meio para fora da terra
    for (let j = 0; j < n; j++) folha(g, (j * 2 * Math.PI) / n + 0.4, 0.3 + (j % 2) * 0.3, (0.27 + (j % 2) * 0.07) * k, 0.17 * k, r * 1.1 + 0.02, j % 2 ? 0x4fa845 : 0x6dbb54, GEO.folhaLarga);
    if (s >= 2) {
      p(g, GEO.sph, 0xe2457c, [0, r * 0.4, 0], [r, r * 1.08, r]);
      p(g, GEO.sph, 0x5d9a40, [0, r * 1.42, 0], [r * 0.3, r * 0.14, r * 0.3]);
      // a ponta branca fica enterrada (aparece no ícone)
      if (s === 3) p(g, GEO.cone, COR.branco, [0, -r * 0.95, 0], [0.036, 0.13, 0.036], [Math.PI, 0, 0]);
    }
  },
  feijao(g, s) {
    const h = [0, 0.42, 0.72, 0.92][s];
    const d = 0.2;
    const L = Math.hypot(d, h);
    // três varas amarradas em cima, e o pé subindo por elas
    for (let j = 0; j < 3; j++) {
      const piv = new THREE.Group();
      piv.rotation.y = j * 2.094 + 0.5;
      const vara = new THREE.Group();
      vara.position.x = d;
      vara.rotation.z = Math.atan2(d, h);
      piv.add(vara);
      p(vara, GEO.cyl, COR.madeira, [0, L / 2 + 0.03, 0], [0.017, L + 0.06, 0.017]);
      const n = s * 2 + 1;
      for (let q = 0; q < n; q++) {
        const y = L * (0.12 + (q / n) * 0.8);
        folha(vara, q * 2.3 + j, 1.0 + (q % 2) * 0.25, 0.15 + 0.03 * (q % 3), 0.15, y, (q + j) % 2 ? 0x5aa548 : 0x74bb55, GEO.folhaLarga);
      }
      if (s >= 2)
        for (let q = 0; q < (s === 3 ? 3 : 2); q++) {
          const a = q * 2.1 + j * 1.3;
          const y = L * (0.3 + q * 0.22);
          // vagens penduradas: verdes, depois pintadas de maduras
          const cor = s === 3 ? ((q + j) % 3 === 0 ? 0xd8674a : 0xd6e472) : 0x9ccf5a;
          p(vara, GEO.cap, cor, [Math.cos(a) * 0.05, y, Math.sin(a) * 0.05], s === 3 ? [0.06, 0.1, 0.042] : [0.032, 0.05, 0.024], [0, 0, 0.25 * Math.cos(a)]);
        }
      g.add(piv);
    }
    p(g, GEO.sph, COR.palhaEscura, [0, h + 0.005, 0], [0.036, 0.03, 0.036]);
  },
  trigo(g, s) {
    const h = [0, 0.24, 0.4, 0.47][s];
    const maduro = s === 3;
    const n = s === 1 ? 4 : 6;
    for (let j = 0; j < n; j++) {
      const piv = new THREE.Group();
      piv.rotation.y = (j * 2 * Math.PI) / n + 0.3;
      const haste = new THREE.Group();
      haste.rotation.x = 0.1 + (j % 3) * 0.09;
      piv.add(haste);
      const hj = h * (0.86 + (j % 2) * 0.14);
      p(haste, GEO.cyl, maduro ? 0xd9ae45 : 0x74b34b, [0, hj / 2, 0], [0.012, hj, 0.012]);
      if (s >= 2) {
        // a espiga, com as barbas
        p(haste, GEO.cap, maduro ? 0xf2c544 : 0x9fd05c, [0, hj + 0.065, 0], [0.052, 0.07, 0.052]);
        for (let q = 0; q < 3; q++) folha(haste, q * 2.094, 0.22, 0.13, 0.02, hj + 0.1, maduro ? 0xf7d86a : 0xb4dc74, GEO.folhaReta);
        if (maduro) for (const y of [0.03, 0.075, 0.12]) risco(haste, 0xc9972e, [0, hj + y, 0.026], [0.04, 0.009, 0.009]);
      }
      g.add(piv);
      folha(g, piv.rotation.y + 0.6, 0.5, hj * 0.6, 0.045, 0.01, maduro ? 0xc9b655 : j % 2 ? 0x6fb04a : 0x84c459, GEO.folhaLonga);
    }
  },
  pimenta(g, s) {
    const k = K[s];
    const h = 0.52 * k;
    p(g, GEO.cyl, 0x5d8f3c, [0, h / 2, 0], [0.026, h, 0.026]);
    const n = [0, 5, 8, 10][s];
    for (let j = 0; j < n; j++) folha(g, j * 2.4, 1.15 + (j % 3) * 0.14, 0.2 * k + 0.05, 0.13 * k + 0.03, h * (0.3 + (j / n) * 0.7), j % 2 ? 0x3f8a48 : 0x52a04e);
    p(g, GEO.ico, 0x4a9649, [0, h + 0.03 * k, 0], [0.13 * k, 0.1 * k, 0.13 * k]);
    if (s >= 2) {
      const m = s === 3 ? 6 : 4;
      for (let j = 0; j < m; j++) {
        const a = (j * 2 * Math.PI) / m + 0.5;
        const x = Math.cos(a) * 0.17;
        const z = Math.sin(a) * 0.17;
        const y = h * (0.42 + (j % 3) * 0.14);
        // penduradas de ponta para baixo; verdes, depois vermelhas (uma ou outra amarela)
        const cor = s === 3 ? (j % 4 === 3 ? 0xf2b632 : 0xdc3b2a) : 0x8fc44e;
        const len = s === 3 ? 0.2 : 0.11;
        const r = s === 3 ? 0.085 : 0.055;
        p(g, GEO.gota, cor, [x, y - len, z], [r, len, r], [0.2 * Math.sin(a), 0, -0.2 * Math.cos(a)]);
        calice(g, x, y - len * 0.06, z, 0.04);
      }
    }
  },
  abacaxi(g, s) {
    const k = K[s];
    // coroa de folhas compridas e duras
    for (let j = 0; j < 8; j++) folha(g, (j * Math.PI) / 4, 1.05 + (j % 2) * 0.18, 0.4 * k, 0.1 * k + 0.02, 0.02, j % 2 ? 0x5f9d6e : 0x74ae72, GEO.folhaLonga);
    for (let j = 0; j < 6; j++) folha(g, (j * Math.PI) / 3 + 0.5, 0.55, 0.32 * k, 0.09 * k + 0.02, 0.04, 0x86bd7e, GEO.folhaLonga);
    if (s === 2) {
      p(g, GEO.cap, 0x9cc25a, [0, 0.2, 0], [0.13, 0.07, 0.13]);
      for (let j = 0; j < 5; j++) folha(g, j * 1.257, 0.35, 0.14, 0.05, 0.27, 0x6aa86a, GEO.folhaReta);
    }
    if (s === 3) {
      p(g, GEO.cyl, 0x6f9a52, [0, 0.12, 0], [0.035, 0.2, 0.035]);
      p(g, GEO.cap, texMat(escamas()), [0, 0.36, 0], [0.25, 0.135, 0.25]);
      for (let j = 0; j < 7; j++) folha(g, j * 0.9, 0.2 + (j % 3) * 0.22, 0.2 + (j % 2) * 0.05, 0.065, 0.48, j % 2 ? 0x5f9d6e : 0x7ab87a, GEO.folhaReta);
    }
  },
  uva(g, s) {
    // parreira: dois mourões, a ripa em cima e a videira subindo
    const h = 0.78;
    for (const x of [-0.36, 0.36]) p(g, GEO.cyl, COR.madeira, [x, h / 2, 0], [0.03, h, 0.03]);
    p(g, GEO.cyl, COR.madeiraClara, [0, h - 0.03, 0], [0.022, 0.86, 0.022], [0, 0, Math.PI / 2]);
    const sobe = [0, 0.4, 0.78, 0.78][s];
    p(g, GEO.cyl, 0x8a5f3c, [0.03, sobe / 2, 0.02], [0.028, sobe, 0.028], [0, 0, -0.07]);
    const n = [0, 3, 8, 11][s];
    for (let j = 0; j < n; j++) {
      // as primeiras folhas no tronco; depois, ao longo da ripa
      const naRipa = s > 1 && j >= 2;
      const x = naRipa ? -0.34 + ((j - 2) / (n - 3)) * 0.68 : 0.03;
      const y = naRipa ? h - 0.02 : sobe * (0.45 + j * 0.22);
      const f = folha(g, j * 2.2 + 0.4, 1.0 + (j % 3) * 0.2, 0.17 + (j % 2) * 0.04, 0.19, y, j % 2 ? 0x5aa548 : 0x74bb55, GEO.folhaLarga);
      f.position.x = x;
    }
    if (s >= 2)
      for (const [x, z, t] of [[-0.23, 0.04, 1], [0.01, 0.07, 1.15], [0.24, 0.03, 0.9]]) {
        const c = new THREE.Group();
        c.position.set(x, h - 0.07, z);
        const r = (s === 3 ? 0.047 : 0.026) * t;
        const cor = s === 3 ? [0x7b3fa0, 0x9150b8, 0x66338a] : [0xa9d466, 0xbfe07c, 0x9ccf5a];
        // o cacho: fileiras de bagos que afinam para baixo
        let q = 0;
        [3, 3, 2, 1].forEach((m, linha) => {
          for (let b = 0; b < m; b++) {
            const a = (b / m) * Math.PI * 2 + linha;
            const d = m === 1 ? 0 : r * (m === 2 ? 0.6 : 0.95);
            p(c, GEO.sph, cor[q++ % 3], [Math.cos(a) * d, -r * 1.25 * linha, Math.sin(a) * d], [r, r, r]);
          }
        });
        p(c, GEO.cyl, 0x6f8a3a, [0, r * 0.9, 0], [0.012, r * 1.4, 0.012]);
        g.add(c);
      }
  },
  cana(g, s) {
    // touceira: colmos com nós, folhas compridas que caem; madura, o colmo fica amarelo-arroxeado
    const h = [0, 0.6, 1.1, 1.5][s];
    const n = s === 1 ? 2 : 3;
    for (let j = 0; j < n; j++) {
      const piv = new THREE.Group();
      piv.rotation.y = (j * 2 * Math.PI) / n + 0.4;
      const colmo = new THREE.Group();
      colmo.position.x = 0.05;
      colmo.rotation.z = -0.08 - (j % 2) * 0.06;
      piv.add(colmo);
      const hj = h * (0.85 + (j % 2) * 0.15);
      const cor = s === 3 ? (j % 2 ? 0xc9a14a : 0xb98a54) : 0x7fb04e;
      p(colmo, GEO.cyl, cor, [0, hj / 2, 0], [0.038, hj, 0.038]);
      // nós
      for (let q = 1; q < Math.floor(hj / 0.22); q++) risco(colmo, s === 3 ? 0x8a5f3c : 0x5d8f3c, [0, q * 0.22, 0], [0.085, 0.016, 0.085]);
      const m = s + 2;
      for (let q = 0; q < m; q++) folha(colmo, q * 2.3 + j, 0.75 + (q % 2) * 0.2, 0.36 + 0.12 * (q / m), 0.07, hj * (0.45 + (q / m) * 0.55), q % 2 ? 0x6fb04a : 0x84c459, GEO.folhaLonga);
      g.add(piv);
    }
  },
  mandioca(g, s) {
    // hastes finas com nós e, no alto, a folha em mão aberta; pronta, as raízes aparecem na terra
    const h = [0, 0.45, 0.8, 1.0][s];
    const hastes: [number, number, number][] = s === 1 ? [[0, 0, 1]] : [[-0.05, 0.02, 1], [0.06, -0.03, 0.82]];
    for (const [x, z, t] of hastes) {
      const hj = h * t;
      p(g, GEO.cyl, 0xa0704a, [x, hj / 2, z], [0.024, hj, 0.024]);
      for (let q = 1; q < Math.floor(hj / 0.16); q++) risco(g, 0x7a5032, [x, q * 0.16, z], [0.05, 0.012, 0.05]);
      const topo = new THREE.Group();
      topo.position.set(x, hj, z);
      const n = s === 1 ? 5 : 7;
      for (let j = 0; j < n; j++) {
        // o talo vermelho e os dedos da folha
        const a = (j * 2 * Math.PI) / n + t;
        folha(topo, a, 1.05 + (j % 2) * 0.25, 0.26 * K[s] + 0.05, 0.075, 0, j % 2 ? 0x5aa548 : 0x74bb55, GEO.folhaReta);
      }
      p(topo, GEO.sph, 0xb5503c, [0, 0, 0], [0.03, 0.03, 0.03]);
      g.add(topo);
    }
    if (s === 3)
      for (const [a, r] of [[0.4, 0.2], [2.5, 0.18], [4.4, 0.21]]) {
        const raiz = new THREE.Group();
        raiz.position.set(Math.cos(a) * 0.06, 0.03, Math.sin(a) * 0.06);
        raiz.rotation.y = -a;
        p(raiz, GEO.cenoura, 0x8a5a35, [r * 0.5, 0, 0], [0.09, r * 1.4, 0.09], [0, 0, Math.PI / 2 + 0.25]);
        g.add(raiz);
      }
  },
  cafe(g, s) {
    // arbusto de folhas escuras e lustrosas; os grãos nascem verdes e ficam vermelhos
    const k = K[s];
    p(g, GEO.cyl, 0x8a5f3c, [0, 0.2 * k, 0], [0.03, 0.4 * k, 0.03]);
    const copas: [number, number, number, number][] = [[0, 0.32, 0, 0.24], [0.1, 0.5, 0.05, 0.19], [-0.1, 0.48, -0.06, 0.18], [0, 0.66, 0, 0.14]];
    copas.slice(0, s + 1).forEach(([x, y, z, r], j) => p(g, GEO.ico, j % 2 ? 0x4a8a48 : 0x3f7f45, [x * k, y * k, z * k], [r * 0.75 * k, r * 0.68 * k, r * 0.75 * k]));
    if (s >= 2) {
      const cor = s === 3 ? [0xd8392b, 0xb82b22] : [0x9fcf5a, 0x8fbf4a];
      for (let j = 0; j < (s === 3 ? 12 : 7); j++) {
        const a = j * 2.4;
        const y = 0.28 + (j % 4) * 0.11;
        const r = 0.16 - Math.abs(y - 0.45) * 0.3;
        p(g, GEO.sph, cor[j % 2], [Math.cos(a) * r * k, y * k, Math.sin(a) * r * k], [0.032, 0.036, 0.032]);
      }
    }
  },
  algodao(g, s) {
    // pé de galhos finos; os capulhos abrem em chumaços brancos
    const h = [0, 0.4, 0.7, 0.85][s];
    p(g, GEO.cyl, 0x7d5a3a, [0, h / 2, 0], [0.026, h, 0.026]);
    const n = s * 2 + 1;
    for (let j = 0; j < n; j++) folha(g, j * 2.4, 1.0 + (j % 2) * 0.3, 0.17, 0.17, h * (0.25 + (j / n) * 0.65), j % 2 ? 0x5a9e48 : 0x6fb052, GEO.folhaLarga);
    if (s >= 2)
      for (let j = 0; j < (s === 3 ? 6 : 4); j++) {
        const a = j * 2.1 + 0.5;
        const y = h * (0.45 + (j % 3) * 0.2);
        const r = 0.13 + (j % 2) * 0.04;
        const c = new THREE.Group();
        c.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        if (s === 3) {
          for (let q = 0; q < 4; q++) p(c, GEO.sph, COR.branco, [Math.cos(q * 1.57) * 0.03, 0.02 + (q % 2) * 0.01, Math.sin(q * 1.57) * 0.03], [0.045, 0.04, 0.045]);
          for (let q = 0; q < 4; q++) folha(c, q * 1.57 + 0.78, 1.9, 0.05, 0.04, 0, 0x8a5f3c, GEO.folhaReta);
        } else p(c, GEO.sph, 0x7fb04e, [0, 0, 0], [0.04, 0.05, 0.04]);
        g.add(c);
      }
  },
  melancia(g, s) {
    rama(g, s, [0, 3, 5, 6][s], 0.32, 0.28, [0x4f9e45, 0x5fae4c]);
    if (s === 2) p(g, GEO.sph, texMat(listras()), [0.04, 0.1, 0.12], [0.12, 0.1, 0.15], [0, 0.5, 0]);
    if (s === 3) {
      p(g, GEO.sph, texMat(listras()), [0, 0.23, 0.08], [0.31, 0.24, 0.41], [0, 0.5, 0]);
      p(g, GEO.cyl, 0x5d9a40, [-0.2, 0.3, -0.24], [0.025, 0.12, 0.025], [0.6, 0, 0.5]);
      p(g, GEO.gavinha, 0x5d9a40, [-0.3, 0.32, -0.26], [0.06, 0.06, 0.06], [0.2, 0.8, 0]);
    }
  },
};

let listrasTex: THREE.Texture | null = null;
function listras(): THREE.Texture {
  if (listrasTex) return listrasTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#6fb35a';
  x.fillRect(0, 0, 128, 128);
  x.strokeStyle = '#2f6b35';
  x.lineCap = 'round';
  for (let k = 0; k < 10; k++) {
    x.lineWidth = 5 + (k % 3) * 2;
    x.beginPath();
    for (let y = 0; y <= 128; y += 8) x.lineTo(k * 12.8 + 6 + Math.sin(y / 9 + k) * 2.8, y);
    x.stroke();
  }
  listrasTex = new THREE.CanvasTexture(c);
  listrasTex.colorSpace = THREE.SRGBColorSpace;
  return listrasTex;
}

let escamasTex: THREE.Texture | null = null;
/** Casca do abacaxi: losangos riscados a tinta. */
function escamas(): THREE.Texture {
  if (escamasTex) return escamasTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#eeb238';
  x.fillRect(0, 0, 128, 128);
  x.strokeStyle = '#b56a1c';
  x.lineWidth = 3.5;
  for (let k = -8; k < 16; k++) {
    x.beginPath();
    x.moveTo(k * 16, 0);
    x.lineTo(k * 16 + 64, 128);
    x.moveTo(k * 16 + 64, 0);
    x.lineTo(k * 16, 128);
    x.stroke();
  }
  escamasTex = new THREE.CanvasTexture(c);
  escamasTex.colorSpace = THREE.SRGBColorSpace;
  return escamasTex;
}

/** Uma planta só, sem assar (usada também para desenhar os ícones das sementes). */
export function planta(id: CropId, s: number): THREE.Group {
  const g = new THREE.Group();
  if (s === 0) broto(g);
  else PLANTAS[id](g, s);
  return g;
}

const G3 = [-0.45, 0, 0.45].flatMap((x) => [-0.45, 0, 0.45].map((z) => [x, z] as [number, number]));
const G2 = [-0.36, 0.36].flatMap((x) => [-0.36, 0.36].map((z) => [x, z] as [number, number]));
const LAYOUT: Record<CropId, [number, number][]> = {
  alface: G3,
  cenoura: G3,
  rabanete: G3,
  morango: G3,
  trigo: G3,
  milho: G2,
  feijao: G2,
  tomate: G2,
  girassol: G2,
  pimenta: G2,
  abacaxi: G2,
  abobora: [[0, 0]],
  melancia: [[0, 0]],
  uva: [[0, 0]],
  cana: G2,
  mandioca: G2,
  cafe: G2,
  algodao: G2,
};
/** plantas que olham para a câmera (não giram à toa) */
const DE_FRENTE: Partial<Record<CropId, boolean>> = { girassol: true, abobora: true, melancia: true, uva: true };
/** as de pé único ficam maiores para encher o canteiro */
const ESCALA: Partial<Record<CropId, number>> = { abobora: 1.6, melancia: 1.5, uva: 1.25 };

/** O canteiro cheio de uma cultura num estágio. */
export function cultura(id: CropId, s: number): THREE.Object3D {
  return proto(`${id}:${s}`, 3, () => {
    const g = new THREE.Group();
    const unico = LAYOUT[id].length === 1;
    const pos = s === 0 && unico ? G2 : LAYOUT[id];
    for (const [x, z] of pos) {
      const pl = planta(id, s);
      pl.position.set(x + rnd(-0.04, 0.04), 0, z + rnd(-0.04, 0.04));
      pl.rotation.y = DE_FRENTE[id] ? rnd(-0.35, 0.35) : rnd(0, Math.PI * 2);
      pl.scale.setScalar(rnd(0.92, 1.08) * (s > 0 ? ESCALA[id] ?? 1 : 1));
      g.add(pl);
    }
    return bake(g, CONTORNO_FINO);
  });
}

// ---------- canteiros ----------

/** Tufinho de capim: três lâminas em leque. */
function tufo(g: THREE.Object3D, x: number, y: number, z: number, h: number, cor: number) {
  const t = new THREE.Group();
  t.position.set(x, y, z);
  t.rotation.y = rnd(0, 6);
  folha(t, 0, 0.5, h * 0.8, 0.07, 0, cor, GEO.folhaReta);
  folha(t, 2.1, 0.12, h, 0.07, 0, cor, GEO.folhaReta);
  folha(t, 4.2, 0.55, h * 0.75, 0.07, 0, cor, GEO.folhaReta);
  g.add(t);
}

function florzinha(g: THREE.Object3D, x: number, y: number, z: number, cor: number, r = 0.035) {
  const fl = new THREE.Group();
  fl.position.set(x, y, z);
  p(fl, GEO.cyl, 0x5d9a40, [0, -0.05, 0], [0.01, 0.1, 0.01]);
  for (let q = 0; q < 5; q++) p(fl, GEO.sph, cor, [Math.cos(q * 1.257) * r, 0, Math.sin(q * 1.257) * r], [r * 0.85, r * 0.4, r * 0.85]);
  p(fl, GEO.sph, 0xf2c230, [0, r * 0.4, 0], [r * 0.6, r * 0.5, r * 0.6]);
  g.add(fl);
}

export function canteiro(tipo: 'mato' | 'grama' | 'arado' | 'plantado'): THREE.Object3D {
  return proto(`tile:${tipo}`, tipo === 'mato' ? 4 : tipo === 'grama' ? 3 : 2, () => {
    const g = new THREE.Group();
    if (tipo === 'grama') {
      p(g, placa(TILE, TILE, 0.12, 0.28), COR.grama, [0, 0.06, 0], [1, 1, 1]);
      for (let j = 0; j < 6; j++) tufo(g, rnd(-0.55, 0.55), 0.11, rnd(-0.55, 0.55), rnd(0.16, 0.24), 0x7fae58);
      if (Math.random() < 0.7) florzinha(g, rnd(-0.5, 0.5), 0.22, rnd(-0.5, 0.5), sorteia([COR.branco, 0xf7d23e, 0xf29ab4]));
    } else if (tipo === 'mato') {
      p(g, placa(TILE, TILE, 0.1, 0.28), 0x8fb563, [0, 0.05, 0], [1, 1, 1]);
      // moitas de capim alto
      for (let m = 0; m < 4; m++) {
        const cx = rnd(-0.5, 0.5);
        const cz = rnd(-0.5, 0.5);
        const n = 4 + Math.floor(Math.random() * 3);
        const moita = new THREE.Group();
        moita.position.set(cx, 0.09, cz);
        for (let j = 0; j < n; j++) folha(moita, (j * 2 * Math.PI) / n + rnd(-0.3, 0.3), rnd(0.15, 0.6), rnd(0.3, 0.55), 0.13, 0, j % 2 ? 0x5f9a50 : 0x4f8a4a, GEO.folha);
        g.add(moita);
      }
      p(g, GEO.ico, COR.pedra, [rnd(-0.5, 0.5), 0.14, rnd(-0.5, 0.5)], [0.18, 0.11, 0.14], [0, rnd(0, 3), 0]);
      if (Math.random() < 0.6) {
        const x = rnd(-0.4, 0.4);
        const z = rnd(-0.4, 0.4);
        p(g, GEO.ico, 0x5f9f55, [x, 0.22, z], [0.24, 0.18, 0.24]);
        p(g, GEO.ico, 0x72b05e, [x + 0.12, 0.3, z + 0.08], [0.15, 0.12, 0.15]);
      } else {
        // um galho caído
        p(g, GEO.cyl, COR.tronco, [rnd(-0.3, 0.3), 0.14, rnd(-0.3, 0.3)], [0.04, 0.5, 0.04], [Math.PI / 2, 0, rnd(0, 3)]);
      }
      if (Math.random() < 0.5) florzinha(g, rnd(-0.5, 0.5), 0.3, rnd(-0.5, 0.5), 0xf7d23e, 0.03);
    } else {
      const molhado = tipo === 'plantado';
      p(g, placa(TILE, TILE, 0.14, 0.28), molhado ? COR.terraMolhada : COR.terra, [0, 0.07, 0], [1, 1, 1]);
      for (const z of [-0.45, 0, 0.45]) p(g, GEO.cap, molhado ? COR.sulcoMolhado : COR.sulco, [0, 0.15, z], [0.13, TILE * 0.44, 0.27], [0, 0, Math.PI / 2]);
      // torrões soltos entre os sulcos
      for (let j = 0; j < 5; j++) {
        const r = rnd(0.035, 0.06);
        p(g, GEO.ico, molhado ? COR.sulcoMolhado : COR.sulco, [rnd(-0.6, 0.6), 0.15, sorteia([-0.23, 0.23, -0.66, 0.66]) + rnd(-0.03, 0.03)], [r, r * 0.7, r]);
      }
    }
    return bake(g, CONTORNO);
  });
}

// ---------- cenário ----------

/** O chão de palha: amarelo com risquinhos de tinta, como papel desenhado. */
export function chao(raio: number, maxAniso: number): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d')!;
  x.fillStyle = '#e8c468';
  x.fillRect(0, 0, 512, 512);
  x.lineCap = 'round';
  for (let k = 0; k < 150; k++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const len = 10 + Math.random() * 26;
    const a = (Math.random() - 0.5) * 0.5;
    x.strokeStyle = k % 5 === 0 ? '#f4dc93' : k % 3 === 0 ? '#b98f3a' : '#cfa548';
    x.lineWidth = 2 + Math.random() * 2.2;
    // repete nas bordas para o ladrilho emendar
    for (const ox of [-512, 0, 512])
      for (const oy of [-512, 0, 512]) {
        x.beginPath();
        x.moveTo(px + ox, py + oy);
        x.quadraticCurveTo(px + ox + (Math.cos(a) * len) / 2, py + oy + (Math.sin(a) * len) / 2 - 3, px + ox + Math.cos(a) * len, py + oy + Math.sin(a) * len);
        x.stroke();
      }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(raio / 4.5, raio / 4.5);
  tex.anisotropy = maxAniso;
  const m = new THREE.Mesh(new THREE.CircleGeometry(raio, 64), cel({ map: tex }));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}

/** Gramado: mancha verde no chão de palha, com tufinhos. */
export function gramado(rx: number, rz: number): THREE.Object3D {
  const g = new THREE.Group();
  p(g, mancha(rx, rz, 0.05), COR.grama, [0, 0, 0], [1, 1, 1]);
  const n = Math.round(rx * rz * 1.3);
  for (let j = 0; j < n; j++) {
    const a = rnd(0, 6.28);
    const d = Math.sqrt(Math.random()) * 0.72;
    tufo(g, Math.cos(a) * rx * d, 0.03, -Math.sin(a) * rz * d, rnd(0.12, 0.2), 0x7fae58);
  }
  return bake(g, CONTORNO, false);
}

/** Terra batida em volta dos canteiros (o caminho da porteira é a `estrada`). */
export function terreiro(meiaL: number, meiaP: number): THREE.Object3D {
  const g = new THREE.Group();
  p(g, placa(meiaL * 2 - 0.3, meiaP * 2 - 0.3, 0.06, 0.9), 0xd3a865, [0, 0.03, 0], [1, 1, 1]);
  return bake(g, CONTORNO, false);
}

/** Um lado de telhado: laje inclinada de (ax, ay) a (bx, by) no plano xy, espelhada nos dois lados, com fiadas de telha. */
function aguas(g: THREE.Object3D, ax: number, ay: number, bx: number, by: number, estica: number, fundo: number, cor: number, corRisco: number, fiadas: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const nx = uy;
  const ny = -ux;
  const ang = Math.atan2(dy, dx);
  const x0 = ax - ux * estica;
  const y0 = ay - uy * estica;
  for (const lado of [1, -1]) {
    p(g, GEO.box, cor, [lado * ((x0 + bx) / 2 + nx * 0.06), (y0 + by) / 2 + ny * 0.06, 0], [len + estica + 0.08, 0.15, fundo], [0, 0, lado * ang]);
    for (let j = 1; j <= fiadas; j++) {
      const f = j / (fiadas + 1);
      risco(g, corRisco, [lado * (x0 + (bx - x0) * f + nx * 0.14), y0 + (by - y0) * f + ny * 0.14, 0], [0.03, 0.02, fundo - 0.12], [0, 0, lado * ang]);
      // emendas das telhas, desencontradas a cada fiada
      const passo = 0.62;
      for (let z = -fundo / 2 + 0.3 + (j % 2) * passo * 0.5; z < fundo / 2 - 0.2; z += passo)
        risco(g, corRisco, [lado * (x0 + (bx - x0) * (f - 0.5 / (fiadas + 1)) + nx * 0.14), y0 + (by - y0) * (f - 0.5 / (fiadas + 1)) + ny * 0.14, z], [(len + estica) / (fiadas + 1) - 0.04, 0.02, 0.022], [0, 0, lado * ang]);
    }
  }
}

function janela(g: THREE.Object3D, x: number, y: number, z: number, cor: number) {
  p(g, GEO.box, COR.branco, [x, y, z], [0.74, 0.74, 0.07]);
  p(g, GEO.box, 0xa9d3d6, [x, y, z + 0.02], [0.56, 0.56, 0.05]);
  risco(g, COR.branco, [x, y, z + 0.05], [0.05, 0.56, 0.02]);
  risco(g, COR.branco, [x, y, z + 0.05], [0.56, 0.05, 0.02]);
  for (const l of [-1, 1]) {
    p(g, GEO.box, cor, [x + l * 0.5, y, z + 0.02], [0.2, 0.76, 0.06]);
    for (const dy of [-0.18, 0, 0.18]) risco(g, TINTA, [x + l * 0.5, y + dy, z + 0.055], [0.13, 0.014, 0.01]);
  }
  // floreira
  p(g, GEO.box, COR.madeira, [x, y - 0.46, z + 0.11], [0.8, 0.16, 0.2]);
  for (let j = 0; j < 4; j++) {
    p(g, GEO.ico, 0x62a846, [x - 0.27 + j * 0.18, y - 0.36, z + 0.11], [0.09, 0.07, 0.08]);
    p(g, GEO.sph, [0xe5412d, 0xf7d23e, 0xf29ab4, COR.branco][j], [x - 0.27 + j * 0.18, y - 0.29, z + 0.13], [0.05, 0.045, 0.05]);
  }
}

export function casa(): THREE.Object3D {
  const g = new THREE.Group();
  const L = 1.7;
  const P = 1.3;
  p(g, GEO.box, COR.pedra, [0, 0.12, 0], [2 * L + 0.16, 0.24, 2 * P + 0.16]);
  p(g, GEO.box, COR.creme, [0, 1.02, 0], [2 * L, 1.7, 2 * P]);
  // tábuas deitadas
  for (const y of [0.5, 0.78, 1.06, 1.34, 1.62]) {
    risco(g, 0xcdb88e, [0, y, P + 0.005], [2 * L - 0.12, 0.016, 0.012]);
    risco(g, 0xcdb88e, [L + 0.005, y, 0], [0.012, 0.016, 2 * P - 0.12]);
  }
  // empena (o triângulo de parede dos lados) e telhado de duas águas com a cumeeira ao longo da casa
  const telhado = new THREE.Group();
  telhado.rotation.y = Math.PI / 2;
  const s = new THREE.Shape();
  s.moveTo(-P, 0);
  s.lineTo(P, 0);
  s.lineTo(0, 1.02);
  s.closePath();
  const empena = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 2 * L - 0.06, bevelEnabled: false }), col(COR.creme));
  empena.position.set(0, 1.84, -L + 0.03);
  telhado.add(empena);
  aguas(telhado, P + 0.32, 1.72, 0, 3.02, 0, 2 * L + 0.6, COR.barro, COR.barroEscuro, 3);
  g.add(telhado);
  p(g, GEO.cap, COR.barroEscuro, [0, 3.06, 0], [0.2, L + 0.31, 0.2], [0, 0, Math.PI / 2]);
  // janelinha redonda do sótão
  for (const l of [1, -1]) {
    p(g, GEO.cyl16, COR.branco, [l * (L + 0.01), 2.2, 0], [0.24, 0.07, 0.24], [0, 0, Math.PI / 2]);
    const v = p(g, GEO.cyl16, 0xa9d3d6, [l * (L + 0.03), 2.2, 0], [0.17, 0.05, 0.17], [0, 0, Math.PI / 2]);
    v.userData.noOutline = true;
  }
  // chaminé
  p(g, GEO.box, 0xb5583c, [0.95, 2.85, -0.5], [0.44, 1.3, 0.44]);
  p(g, GEO.box, COR.pedraEscura, [0.95, 3.52, -0.5], [0.56, 0.14, 0.56]);
  for (const y of [2.75, 3.0, 3.25]) risco(g, 0x8a3f2a, [0.95, y, -0.275], [0.36, 0.014, 0.01]);
  // porta, degrau e varandinha
  p(g, GEO.box, COR.branco, [0, 0.9, P + 0.01], [0.86, 1.36, 0.08]);
  p(g, GEO.box, COR.verdeAgua, [0, 0.86, P + 0.035], [0.68, 1.2, 0.07]);
  for (const y of [0.56, 1.12]) p(g, GEO.box, 0x6fa28c, [0, y, P + 0.06], [0.42, 0.34, 0.03]);
  p(g, GEO.sph, COR.palha, [0.24, 0.84, P + 0.09], [0.04, 0.04, 0.04]);
  p(g, GEO.box, COR.pedra, [0, 0.1, P + 0.36], [1.3, 0.2, 0.62]);
  p(g, GEO.box, COR.barro, [0, 1.78, P + 0.36], [1.56, 0.11, 0.86], [0.3, 0, 0]);
  for (const x of [-0.6, 0.6]) p(g, GEO.box, COR.branco, [x, 0.92, P + 0.6], [0.1, 1.5, 0.1]);
  janela(g, -1.05, 1.12, P, COR.verdeAgua);
  janela(g, 1.05, 1.12, P, COR.verdeAgua);
  // janela do lado
  const lado = new THREE.Group();
  lado.rotation.y = Math.PI / 2;
  janela(lado, 0, 1.12, L, COR.verdeAgua);
  g.add(lado);
  // lampião da porta
  p(g, GEO.box, TINTA, [0.56, 1.42, P + 0.06], [0.05, 0.05, 0.14]);
  p(g, GEO.sph, 0xfbe08a, [0.56, 1.36, P + 0.14], [0.06, 0.07, 0.06]);
  return bake(g, CONTORNO);
}

export function celeiro(): THREE.Object3D {
  const g = new THREE.Group();
  const P = 1.6;
  const s = new THREE.Shape();
  for (const [x, y] of [[-1.7, 0], [1.7, 0], [1.7, 2], [1.08, 3], [0, 3.5], [-1.08, 3], [-1.7, 2]]) (x === -1.7 && y === 0 ? s.moveTo(x, y) : s.lineTo(x, y));
  s.closePath();
  const corpo = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 2 * P - 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2 }), col(COR.vermelho));
  corpo.position.z = -P + 0.04;
  g.add(corpo);
  p(g, GEO.box, COR.pedra, [0, 0.09, 0], [3.56, 0.18, 2 * P + 0.14]);
  // telhado de celeiro (quatro águas quebradas)
  aguas(g, 1.7, 2, 1.08, 3, 0.3, 2 * P + 0.5, COR.telha, COR.telhaEscura, 2);
  aguas(g, 1.08, 3, 0, 3.5, 0.06, 2 * P + 0.5, COR.telha, COR.telhaEscura, 2);
  p(g, GEO.cap, COR.telhaEscura, [0, 3.6, 0], [0.2, P + 0.26, 0.2], [Math.PI / 2, 0, 0]);
  // tábuas em pé
  for (const x of [-1.42, -1.1, 1.1, 1.42]) risco(g, COR.vermelhoEscuro, [x, 1.05, P + 0.005], [0.018, 1.8, 0.012]);
  for (const x of [-0.9, -0.45, 0, 0.45, 0.9]) risco(g, COR.vermelhoEscuro, [x, 2.22, P + 0.005], [0.018, 0.36, 0.012]);
  for (let z = -1.2; z <= 1.21; z += 0.4) risco(g, COR.vermelhoEscuro, [1.705, 1.05, z], [0.012, 1.8, 0.018]);
  // cantoneiras e beiral brancos
  for (const x of [-1.66, 1.66]) p(g, GEO.box, COR.branco, [x, 1.05, P], [0.12, 1.94, 0.12]);
  p(g, GEO.box, COR.branco, [0, 2.02, P + 0.02], [3.3, 0.1, 0.07]);
  // portão de duas folhas com travessas em X
  p(g, GEO.box, COR.vermelhoEscuro, [0, 0.98, P + 0.02], [1.56, 1.76, 0.06]);
  for (const x of [-0.8, 0, 0.8]) p(g, GEO.box, COR.branco, [x, 0.98, P + 0.05], [x ? 0.12 : 0.08, 1.88, 0.07]);
  p(g, GEO.box, COR.branco, [0, 1.88, P + 0.05], [1.72, 0.12, 0.07]);
  p(g, GEO.box, COR.branco, [0, 0.14, P + 0.05], [1.72, 0.1, 0.07]);
  for (const x of [-0.4, 0.4]) for (const r of [0.39, -0.39]) p(g, GEO.box, COR.branco, [x, 1.0, P + 0.045], [0.08, 1.78, 0.04], [0, 0, r]);
  // janela do paiol
  p(g, GEO.box, COR.branco, [0, 2.72, P + 0.02], [0.78, 0.66, 0.07]);
  p(g, GEO.box, 0x4a3a30, [0, 2.72, P + 0.04], [0.6, 0.48, 0.05]);
  for (const r of [0.9, -0.9]) risco(g, COR.branco, [0, 2.72, P + 0.07], [0.05, 0.72, 0.02], [0, 0, r]);

  // silo com cúpula e bandeirinha
  const sx = 2.72;
  const sz = -0.5;
  p(g, GEO.cyl16, 0xb7b2a2, [sx, 1.7, sz], [0.82, 3.4, 0.82]);
  for (const y of [0.6, 1.25, 1.9, 2.55, 3.2]) {
    const a = p(g, GEO.cyl16, COR.pedraEscura, [sx, y, sz], [0.835, 0.035, 0.835]);
    a.userData.noOutline = true;
  }
  for (let j = 0; j < 7; j++) {
    const a = -0.3 + j * 0.42;
    risco(g, COR.pedraEscura, [sx + Math.sin(a) * 0.825, 1.7, sz + Math.cos(a) * 0.825], [0.016, 3.3, 0.016]);
  }
  p(g, GEO.cyl16, COR.telhaEscura, [sx, 3.42, sz], [0.9, 0.1, 0.9]);
  p(g, GEO.cupula, 0xd8d2c0, [sx, 3.46, sz], [0.84, 0.62, 0.84]);
  p(g, GEO.sph, COR.telhaEscura, [sx, 4.1, sz], [0.07, 0.07, 0.07]);
  p(g, GEO.cyl, TINTA, [sx, 4.4, sz], [0.022, 0.6, 0.022]);
  const flag = new THREE.Shape();
  flag.moveTo(0, 0);
  flag.lineTo(0.36, 0.1);
  flag.lineTo(0, 0.2);
  flag.closePath();
  const band = new THREE.Mesh(new THREE.ExtrudeGeometry(flag, { depth: 0.03, bevelEnabled: false }), col(COR.vermelho));
  band.position.set(sx, 4.48, sz);
  g.add(band);
  // escadinha do silo
  for (const l of [-0.11, 0.11]) p(g, GEO.cyl, COR.madeiraEscura, [sx + l, 1.5, sz + 0.84], [0.02, 2.8, 0.02]);
  for (let y = 0.3; y < 2.9; y += 0.3) p(g, GEO.cyl, COR.madeiraEscura, [sx, y, sz + 0.84], [0.016, 0.22, 0.016], [0, 0, Math.PI / 2]);
  return bake(g, CONTORNO);
}

let nArvore = 0;
export function arvore(): THREE.Object3D {
  return proto('arvore', 6, () => {
    const g = new THREE.Group();
    const alamo = nArvore++ % 3 === 2;
    const h = alamo ? rnd(0.7, 1) : rnd(1.1, 1.6);
    p(g, GEO.tronco, COR.tronco, [0, 0, 0], [0.24, h + 0.5, 0.24]);
    // riscos da casca
    for (let j = 0; j < 3; j++) risco(g, 0x6f4a2e, [Math.sin(j * 2.1) * 0.2, h * (0.3 + j * 0.15), Math.cos(j * 2.1) * 0.2], [0.014, 0.2, 0.014]);
    if (alamo) {
      // árvore alta e fina
      p(g, GEO.ico, COR.copaEscura, [0, h + 0.75, 0], [0.75, 1.0, 0.75]);
      p(g, GEO.ico, 0x7aae7c, [0.08, h + 1.6, 0.05], [0.58, 0.95, 0.58]);
      p(g, GEO.ico, COR.copa, [0.12, h + 2.3, 0.08], [0.36, 0.6, 0.36]);
      return bake(g, CONTORNO);
    }
    // um galho torto
    p(g, GEO.cyl, COR.tronco, [0.26, h * 0.86, 0], [0.07, 0.6, 0.07], [0, 0, -0.8]);
    // copa: bolotas escuras embaixo, claras em cima, do lado do sol
    for (let j = 0; j < 4; j++) {
      const a = j * 1.57 + rnd(-0.3, 0.3);
      const r = rnd(0.7, 0.9);
      p(g, GEO.ico, COR.copaEscura, [Math.cos(a) * 0.62, h + 0.45 + rnd(0, 0.15), Math.sin(a) * 0.62], [r, r * 0.8, r]);
    }
    for (let j = 0; j < 3; j++) {
      const a = j * 2.09 + rnd(-0.4, 0.4);
      const r = rnd(0.7, 0.88);
      p(g, GEO.ico, COR.copa, [Math.cos(a) * 0.36, h + 1.0 + rnd(0, 0.2), Math.sin(a) * 0.36], [r, r * 0.82, r]);
    }
    p(g, GEO.ico, COR.copaClara, [0.15, h + 1.6, 0.12], [0.55, 0.42, 0.55]);
    p(g, GEO.ico, COR.copaClara, [0.6, h + 1.15, 0.45], [0.32, 0.26, 0.32]);
    if (Math.random() < 0.55) {
      const cor = sorteia([0xe5412d, 0xf2902a]);
      for (let j = 0; j < 6; j++) {
        const a = rnd(-0.6, 3.7);
        p(g, GEO.sph, cor, [Math.cos(a) * rnd(0.9, 1.25), h + rnd(0.35, 1.2), Math.sin(a) * rnd(0.9, 1.25)], [0.11, 0.11, 0.11]);
      }
    }
    return bake(g, CONTORNO);
  });
}

export function arbusto(): THREE.Object3D {
  return proto('arbusto', 4, () => {
    const g = new THREE.Group();
    p(g, GEO.ico, COR.copaEscura, [-0.28, 0.28, 0], [0.42, 0.34, 0.4]);
    p(g, GEO.ico, COR.copa, [0.2, 0.34, 0.08], [0.46, 0.4, 0.44]);
    p(g, GEO.ico, COR.copaClara, [0.02, 0.5, -0.05], [0.32, 0.26, 0.32]);
    if (Math.random() < 0.6) {
      const cor = sorteia([0xe5412d, COR.branco, 0xf29ab4]);
      for (let j = 0; j < 6; j++) p(g, GEO.sph, cor, [rnd(-0.4, 0.5), rnd(0.3, 0.6), rnd(0.2, 0.42)], [0.055, 0.055, 0.055]);
    }
    return bake(g, CONTORNO);
  });
}

/** Cerca em volta da roça, com uma abertura na frente (dois mourões altos fazem a porteira). */
export function cerca(meiaL: number, meiaP: number, abertura: number): THREE.Object3D {
  const g = new THREE.Group();
  const lado = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / 1.3));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const h = rnd(0.82, 0.92);
      const torto: V3 = [rnd(-0.05, 0.05), 0, rnd(-0.05, 0.05)];
      p(g, GEO.box, COR.madeira, [x, h / 2, z], [0.17, h, 0.17], torto);
      p(g, GEO.sph, COR.madeiraClara, [x, h, z], [0.1, 0.06, 0.1], torto);
    }
    const ang = Math.atan2(x1 - x0, z1 - z0);
    for (const y of [0.3, 0.6]) p(g, GEO.box, COR.madeiraClara, [(x0 + x1) / 2, y, (z0 + z1) / 2], [0.07, 0.12, len], [rnd(-0.01, 0.01), ang, 0]);
  };
  lado(-meiaL, -meiaP, meiaL, -meiaP);
  lado(-meiaL, -meiaP, -meiaL, meiaP);
  lado(meiaL, -meiaP, meiaL, meiaP);
  lado(-meiaL, meiaP, -abertura / 2, meiaP);
  lado(abertura / 2, meiaP, meiaL, meiaP);
  for (const l of [-1, 1]) {
    const x = (l * abertura) / 2;
    p(g, GEO.box, COR.madeiraEscura, [x, 0.65, meiaP], [0.24, 1.3, 0.24]);
    p(g, GEO.sph, COR.madeira, [x, 1.36, meiaP], [0.15, 0.13, 0.15]);
  }
  return bake(g, CONTORNO);
}

export function nuvem(): THREE.Object3D {
  const g = new THREE.Group();
  const branco = keyed('nuvem', () => cel({ color: 0xfffaf0 }));
  const n = 3 + Math.floor(Math.random() * 3);
  for (let j = 0; j < n; j++) {
    // mais alta no meio, e a base reta como nuvem de desenho
    const meio = 1 - Math.abs(j - (n - 1) / 2) / n;
    const r = rnd(1.1, 1.5) * (0.6 + meio * 0.7);
    p(g, GEO.sph, branco, [(j - (n - 1) / 2) * 1.5, r * 0.62, rnd(-0.3, 0.3)], [r, r * 0.8, r * 0.8]);
  }
  p(g, GEO.box, branco, [0, 0.1, 0], [n * 1.5 + 0.4, 0.6, 1.5]);
  return bake(g, CONTORNO_LONGE, false);
}

// ---------- arredores (o mundo em volta do sítio) ----------

const MORRO_GEO = new THREE.SphereGeometry(1, 28, 12);
const ICO_LONGE = new THREE.IcosahedronGeometry(1, 2);

/** Um morro: x, z, meia largura, altura, meia profundidade e giro (as moitas ficam do lado +z dele). */
export type Morro = [number, number, number, number, number, number];
/** Fileira de morros ao longe, numa malha só; com moitas em cima para o horizonte não ser uma linha reta. */
export function serra(lista: Morro[], cor: number, moitas = true): THREE.Object3D {
  const g = new THREE.Group();
  for (const [x, z, sx, sy, sz, giro] of lista) {
    const m = new THREE.Group();
    m.position.set(x, 0, z);
    m.rotation.y = giro;
    g.add(m);
    p(m, MORRO_GEO, cor, [0, 0, 0], [sx, sy, sz]);
    if (!moitas) continue;
    for (let j = 0; j < 6; j++) {
      const u = rnd(-0.7, 0.7);
      const y = sy * Math.sqrt(1 - u * u) * 0.95;
      const r = rnd(1, 1.7);
      p(m, ICO_LONGE, j % 2 ? COR.copa : COR.copaEscura, [u * sx, y + r * 0.35, sz * 0.25], [r, r * 0.9, r]);
    }
  }
  return bake(g, CONTORNO_LONGE, false);
}

/** Caminho de terra clara pelos pontos (x, z), com `larg` de largura: da porteira até sumir no horizonte. */
export function estrada(pts: [number, number][], larg: number): THREE.Object3D {
  const esq: [number, number][] = [];
  const dir: [number, number][] = [];
  pts.forEach(([x, z], i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (-(b[1] - a[1]) / d) * (larg / 2);
    const nz = ((b[0] - a[0]) / d) * (larg / 2);
    esq.push([x + nx, z + nz]);
    dir.push([x - nx, z - nz]);
  });
  const s = new THREE.Shape();
  [...esq, ...dir.reverse()].forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const g = new THREE.Group();
  p(g, geo, 0xf0d9a0, [0, 0, 0], [1, 1, 1]);
  return bake(g, CONTORNO, false);
}

/** Plantação de vizinho: x, z, largura, profundidade, giro e o que tem nela (índice de CAMPO_COR). */
export type Campo = [number, number, number, number, number, number];
/** chão e risco das fileiras: verde novo, trigo, terra arada, verde escuro */
const CAMPO_COR = [[0xa9cb72, 0x7fae58], [0xd9a441, 0xb9862c], [0xb98049, 0x9a6638], [0x7fb07a, 0x5f927c]];
/** As plantações em volta do sítio, com as fileiras riscadas; todas numa malha só. */
export function campos(lista: Campo[]): THREE.Object3D {
  const g = new THREE.Group();
  for (const [x, z, w, d, giro, tipo] of lista) {
    const c = new THREE.Group();
    c.position.set(x, 0, z);
    c.rotation.y = giro;
    g.add(c);
    const [cor, corRisco] = CAMPO_COR[tipo];
    p(c, placa(w, d, 0.07, 1), cor, [0, 0.035, 0], [1, 1, 1]);
    for (let k = -w / 2 + 0.9; k < w / 2 - 0.6; k += 0.85) risco(c, corRisco, [k, 0.075, 0], [0.16, 0.02, d - 1.5]);
  }
  return bake(g, CONTORNO, false);
}

/** Pastos ao longe: manchas verdes como o gramado, sem tufos (x, z, raio em x, raio em z), numa malha só. */
export function pastos(lista: [number, number, number, number][]): THREE.Object3D {
  const g = new THREE.Group();
  for (const [x, z, rx, rz] of lista) p(g, mancha(rx, rz, 0.05), COR.grama, [x, 0, z], [1, 1, 1]);
  return bake(g, CONTORNO, false);
}

/** Árvore de poucas faces para a mata de longe: duas de copa redonda e um álamo. */
function arvoreLonge(k: number): THREE.Object3D {
  const g = new THREE.Group();
  const h = k === 2 ? 0.9 : 1.2 + k * 0.25;
  p(g, GEO.tronco, COR.tronco, [0, 0, 0], [0.24, h + 0.5, 0.24]);
  if (k === 2) {
    p(g, ICO_LONGE, COR.copaEscura, [0, h + 0.75, 0], [0.75, 1.0, 0.75]);
    p(g, ICO_LONGE, 0x7aae7c, [0.08, h + 1.6, 0.05], [0.58, 0.95, 0.58]);
    p(g, ICO_LONGE, COR.copa, [0.12, h + 2.3, 0.08], [0.36, 0.6, 0.36]);
  } else {
    p(g, ICO_LONGE, COR.copaEscura, [-0.32, h + 0.55, 0.1], [1.0, 0.8, 0.95]);
    p(g, ICO_LONGE, COR.copa, [0.3, h + 0.95, -0.12], [0.92, 0.76, 0.9]);
    p(g, ICO_LONGE, COR.copaClara, [0.12, h + 1.55, 0.12], [0.6, 0.45, 0.6]);
  }
  return bake(g, CONTORNO, false);
}

/** Mata: muitas árvores de longe (x, z, tamanho, giro) em poucos desenhos (instanciadas por tipo). */
export function mata(pontos: [number, number, number, number][]): THREE.Object3D {
  const out = new THREE.Group();
  const mtx = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const eixo = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < 3; k++) {
    const meus = pontos.filter((_, j) => j % 3 === k);
    if (!meus.length) continue;
    const instanciar = (m: THREE.Mesh) => {
      const inst = new THREE.InstancedMesh(m.geometry, m.material, meus.length);
      meus.forEach(([x, z, tam, a], j) => inst.setMatrixAt(j, mtx.compose(new THREE.Vector3(x, 0, z), giro.setFromAxisAngle(eixo, a), new THREE.Vector3(tam, tam, tam))));
      inst.receiveShadow = !m.userData.isOutline;
      inst.raycast = () => {};
      out.add(inst);
    };
    for (const m of arvoreLonge(k).children as THREE.Mesh[]) {
      instanciar(m);
      for (const c of m.children as THREE.Mesh[]) instanciar(c);
    }
  }
  return out;
}

export interface Moinho3D {
  o: THREE.Group;
  /** as pás, girando em z */
  pas: THREE.Object3D;
}
/** Moinho de vento do vizinho, de frente para +z. */
export function moinho(): Moinho3D {
  const o = new THREE.Group();
  const g = new THREE.Group();
  p(g, torno([[1.15, 0], [1.1, 0.35], [0.8, 2.7], [0.76, 3.1], [0, 3.1]], 14), COR.creme, [0, 0, 0], [1, 1, 1]);
  p(g, GEO.cyl16, COR.pedra, [0, 0.18, 0], [1.2, 0.36, 1.2]);
  p(g, GEO.cone, COR.vermelho, [0, 3.6, 0], [1.0, 1.1, 1.0]);
  p(g, GEO.box, COR.madeiraEscura, [0, 0.75, 1.02], [0.5, 0.9, 0.12]);
  p(g, GEO.box, 0xa9d3d6, [0, 2.05, 0.86], [0.34, 0.4, 0.1]);
  for (const y of [1.3, 1.75, 2.5]) risco(g, 0xcdb88e, [0.35, y, 0.84 - (y - 1.3) * 0.11], [0.3, 0.016, 0.012]);
  p(g, GEO.cyl, COR.madeiraEscura, [0, 3.0, 0.75], [0.09, 0.6, 0.09], [Math.PI / 2, 0, 0]);
  o.add(bake(g, CONTORNO, false));
  const q = new THREE.Group();
  p(q, GEO.sph, COR.madeiraEscura, [0, 0, 0], [0.16, 0.16, 0.12]);
  for (let k = 0; k < 4; k++) {
    const pa = new THREE.Group();
    pa.rotation.z = (k * Math.PI) / 2 + 0.3;
    q.add(pa);
    p(pa, GEO.box, COR.madeiraEscura, [0, 1.0, 0], [0.08, 2.0, 0.06]);
    p(pa, GEO.box, COR.branco, [0.26, 1.2, 0], [0.46, 1.45, 0.04]);
    for (const y of [0.75, 1.2, 1.65]) risco(pa, 0xcdb88e, [0.26, y, 0.025], [0.4, 0.016, 0.01]);
  }
  const pas = bake(q, CONTORNO, false);
  pas.position.set(0, 3.0, 1.08);
  o.add(pas);
  return { o, pas };
}

export function lago(): THREE.Object3D {
  const g = new THREE.Group();
  p(g, mancha(2.95, 2.1, 0.05, 0.07), 0xd3b877, [0, 0, 0], [1, 1, 1]);
  const azul = keyed('agua', () => cel({ color: 0x8fcbd2 }));
  p(g, mancha(2.55, 1.72, 0.03, 0.07), azul, [0, 0.04, 0], [1, 1, 1]);
  // ondinhas
  for (const [x, z, r, a] of [[-0.9, -0.3, 0.5, 0.4], [0.8, 0.5, 0.42, 2.2], [0.2, -0.8, 0.36, 4], [-0.3, 0.7, 0.3, 1.2], [1.4, -0.5, 0.3, 5]]) {
    const o = p(g, GEO.onda, 0xd9f0ee, [x, 0.075, z], [r, r, r], [Math.PI / 2, 0, a]);
    o.userData.noOutline = true;
  }
  for (let j = 0; j < 11; j++) {
    const a = (j / 11) * Math.PI * 2 + rnd(-0.12, 0.12);
    p(g, GEO.ico, j % 3 ? COR.pedra : COR.pedraEscura, [Math.cos(a) * 2.7, 0.1, -Math.sin(a) * 1.85], [rnd(0.2, 0.34), rnd(0.12, 0.2), rnd(0.2, 0.3)], [0, rnd(0, 3), 0]);
  }
  // vitórias-régias
  for (const [x, z, flor] of [[-1.3, 0.5, 1], [1.1, -0.6, 0], [0.5, 0.8, 0]]) {
    p(g, GEO.cyl16, 0x6fb060, [x, 0.08, z], [0.3, 0.025, 0.3]);
    if (flor) {
      for (let q = 0; q < 6; q++) folha(g, q * 1.047, 0.9, 0.14, 0.09, 0.09, 0xf5a9c0, GEO.folhaReta).position.set(x, 0.09, z);
      p(g, GEO.sph, 0xf2c230, [x, 0.13, z], [0.04, 0.04, 0.04]);
    }
  }
  // taboas
  for (const [x, z] of [[2.2, 0.9], [2.45, 0.6], [2.0, 1.2], [-2.3, -0.9], [-2.0, -1.2]]) {
    const h = rnd(0.8, 1.2);
    p(g, GEO.cyl, 0x5d9a40, [x, h / 2, z], [0.02, h, 0.02], [rnd(-0.08, 0.08), 0, rnd(-0.08, 0.08)]);
    p(g, GEO.cap, 0x7a4a22, [x, h, z], [0.09, 0.11, 0.09]);
    const f = folha(g, rnd(0, 6), 0.3, h * 0.8, 0.09, 0.03, 0x6fb060, GEO.folha);
    f.position.x = x;
    f.position.z = z;
  }
  return bake(g, CONTORNO, false);
}

/** Perna de ave: a coxa gira no quadril e a canela (com o pé) gira na junta. */
export interface Perna3D {
  coxa: THREE.Group;
  canela: THREE.Group;
}

/** As partes da galinha que se mexem (quem anima é a cena). */
export interface Galinha3D {
  o: THREE.Group;
  /** corpo, asas, rabo e cabeça: gira no quadril (para bicar, o tronco todo tomba para a frente) */
  tronco: THREE.Group;
  cabeca: THREE.Object3D;
  rabo: THREE.Object3D;
  /** esquerda e direita */
  asas: [THREE.Object3D, THREE.Object3D];
  pernas: [Perna3D, Perna3D];
}

/** altura do quadril da galinha e tamanho da coxa e da canela */
export const QUADRIL = 0.3;
export const COXA = 0.11;
export const CANELA = 0.12;

/** Galinha de frente para +z, montada em partes com o pivô na junta (quadril, ombro, pescoço, base do rabo). */
export function galinha(cor = COR.branco): Galinha3D {
  const o = new THREE.Group();
  const tronco = new THREE.Group();
  tronco.position.y = QUADRIL;
  o.add(tronco);
  const escuro = new THREE.Color(cor).multiplyScalar(0.88).getHex();
  const parte = (pai: THREE.Object3D, x: number, y: number, z: number, monta: (g: THREE.Group) => void) => {
    const g = new THREE.Group();
    monta(g);
    const b = bake(g, CONTORNO_FINO);
    b.position.set(x, y, z);
    pai.add(b);
    return b;
  };
  parte(tronco, 0, -QUADRIL, 0, (g) => {
    p(g, GEO.sph, cor, [0, 0.37, -0.02], [0.24, 0.23, 0.3]);
    p(g, GEO.sph, cor, [0, 0.42, 0.14], [0.2, 0.21, 0.2]);
  });
  const lados = [-1, 1] as const;
  const perna = (l: number): Perna3D => {
    const coxa = new THREE.Group();
    coxa.position.set(l * 0.085, COXA + CANELA + 0.012, 0);
    o.add(coxa);
    parte(coxa, 0, 0, 0, (g) => {
      p(g, GEO.cyl, COR.bico, [0, -COXA / 2, 0], [0.024, COXA, 0.024]);
      // calça de pena
      p(g, GEO.sph, cor, [0, -0.02, 0], [0.05, 0.07, 0.06]);
    });
    const canela = new THREE.Group();
    canela.position.y = -COXA;
    coxa.add(canela);
    parte(canela, 0, 0, 0, (g) => {
      p(g, GEO.sph, COR.bico, [0, 0, 0], [0.026, 0.026, 0.026]);
      p(g, GEO.cyl, COR.bico, [0, -CANELA / 2, 0], [0.02, CANELA, 0.02]);
      for (const a of [-0.55, 0, 0.55]) p(g, GEO.cap, COR.bico, [Math.sin(a) * 0.045, -CANELA + 0.006, 0.045 * Math.cos(a)], [0.028, 0.05, 0.028], [Math.PI / 2, 0, -a]);
      p(g, GEO.cap, COR.bico, [0, -CANELA + 0.006, -0.03], [0.024, 0.03, 0.024], [-Math.PI / 2, 0, 0]);
    });
    return { coxa, canela };
  };
  const asa = (l: number) =>
    parte(tronco, l * 0.2, 0.47 - QUADRIL, -0.02, (g) => {
      p(g, GEO.sph, escuro, [0, -0.09, 0], [0.07, 0.14, 0.2], [0.25, 0, 0]);
      // pontas das penas
      for (const [dz, dy] of [[-0.14, -0.13], [-0.2, -0.07]]) p(g, GEO.sph, escuro, [l * 0.01, dy, dz], [0.05, 0.06, 0.09], [0.5, 0, 0]);
    });
  const rabo = parte(tronco, 0, 0.46 - QUADRIL, -0.24, (g) => {
    for (const [x, a, h] of [[0, 0, 0.2], [-0.07, 0.4, 0.17], [0.07, -0.4, 0.17], [-0.12, 0.75, 0.13], [0.12, -0.75, 0.13]])
      p(g, GEO.sph, x ? escuro : cor, [x, 0.1, -0.06 + Math.abs(x) * 0.2], [0.07, h, 0.045], [-0.6, 0, a]);
  });
  const cabeca = parte(tronco, 0, 0.5 - QUADRIL, 0.16, (g) => {
    p(g, GEO.sph, cor, [0, 0.02, 0], [0.13, 0.13, 0.13]);
    p(g, GEO.sph, cor, [0, 0.12, 0.04], [0.135, 0.16, 0.135]);
    for (const [y, z, r] of [[0.29, -0.02, 0.045], [0.31, 0.04, 0.055], [0.28, 0.1, 0.045]]) p(g, GEO.sph, COR.crista, [0, y, z], [r * 0.7, r, r]);
    p(g, GEO.sph, COR.crista, [0, 0.04, 0.16], [0.035, 0.055, 0.035]);
    p(g, GEO.cone, COR.bico, [0, 0.13, 0.19], [0.045, 0.1, 0.04], [Math.PI / 2, 0, 0]);
    for (const l of lados) p(g, GEO.sph, TINTA, [l * 0.088, 0.18, 0.11], [0.02, 0.024, 0.02]).userData.noOutline = true;
  });
  return { o, tronco, cabeca, rabo, asas: [asa(-1), asa(1)], pernas: [perna(-1), perna(1)] };
}

/** Fardos de feno empilhados. */
export function feno(): THREE.Object3D {
  const g = new THREE.Group();
  const rolo = (x: number, y: number, z: number, ry: number) => {
    const r = new THREE.Group();
    r.position.set(x, y, z);
    r.rotation.y = ry;
    p(r, GEO.cyl16, COR.palha, [0, 0, 0], [0.5, 0.8, 0.5], [0, 0, Math.PI / 2]);
    for (const l of [-1, 1]) {
      // espiral da palha enrolada
      for (const k of [0.36, 0.2]) {
        const a = p(r, GEO.onda, COR.palhaEscura, [l * 0.405, 0, 0], [k, k, k], [0, Math.PI / 2, k * 9]);
        a.userData.noOutline = true;
      }
      const c = p(r, GEO.cyl16, COR.palhaEscura, [l * 0.2, 0, 0], [0.505, 0.035, 0.505], [0, 0, Math.PI / 2]);
      c.userData.noOutline = true;
    }
    g.add(r);
  };
  rolo(0, 0.5, 0, 0.3);
  rolo(1.15, 0.5, 0.2, -0.2);
  rolo(0.55, 1.36, 0.1, 0.1);
  p(g, GEO.box, COR.palha, [-1.05, 0.25, 0.5], [0.95, 0.5, 0.55], [0, 0.4, 0]);
  for (let j = 0; j < 6; j++) folha(g, j * 1.05, 1.2, 0.3, 0.05, 0.02, COR.palhaEscura, GEO.folhaReta).position.set(0.5, 0.02, 0.6);
  return bake(g, CONTORNO);
}

export function espantalho(): THREE.Object3D {
  const g = new THREE.Group();
  p(g, GEO.cyl, COR.madeiraEscura, [0, 0.8, 0], [0.045, 1.6, 0.045]);
  p(g, GEO.cyl, COR.madeiraEscura, [0, 1.36, 0], [0.04, 1.5, 0.04], [0, 0, Math.PI / 2]);
  // camisa e macacão
  p(g, GEO.box, COR.vermelho, [0, 1.2, 0], [0.52, 0.56, 0.3]);
  for (const l of [-1, 1]) {
    p(g, GEO.cap, COR.vermelho, [l * 0.46, 1.36, 0], [0.17, 0.26, 0.17], [0, 0, Math.PI / 2 + l * 0.12]);
    // mãos de palha
    const mao = new THREE.Group();
    mao.position.set(l * 0.7, 1.33, 0);
    mao.rotation.z = -l * 1.57;
    for (let j = 0; j < 5; j++) folha(mao, j * 1.257, 0.45, 0.2, 0.05, 0, COR.palha, GEO.folhaReta);
    g.add(mao);
  }
  p(g, GEO.box, 0x4f6ea8, [0, 0.82, 0.01], [0.48, 0.42, 0.3]);
  p(g, GEO.box, 0x4f6ea8, [0, 1.16, 0.14], [0.26, 0.3, 0.05]);
  for (const l of [-1, 1]) risco(g, 0x3d5788, [l * 0.14, 1.34, 0.155], [0.045, 0.24, 0.014]);
  for (let j = 0; j < 6; j++) folha(g, j * 1.05, 2.6, 0.2, 0.05, 0.64, COR.palha, GEO.folhaReta);
  // cabeça de saco e chapéu de palha
  p(g, GEO.sph, 0xecd29a, [0, 1.68, 0], [0.21, 0.22, 0.2]);
  for (const l of [-1, 1]) p(g, GEO.sph, TINTA, [l * 0.075, 1.72, 0.185], [0.024, 0.03, 0.015]).userData.noOutline = true;
  risco(g, TINTA, [0, 1.62, 0.195], [0.11, 0.014, 0.01]);
  for (const x of [-0.04, 0, 0.04]) risco(g, TINTA, [x, 1.62, 0.2], [0.01, 0.045, 0.01]);
  p(g, GEO.cone, COR.bico, [0, 1.67, 0.23], [0.03, 0.09, 0.03], [Math.PI / 2, 0, 0]);
  p(g, GEO.cyl16, COR.palhaEscura, [0, 1.86, 0], [0.36, 0.035, 0.36], [0.08, 0, 0.06]);
  p(g, GEO.cupula, COR.palha, [0, 1.87, 0], [0.19, 0.2, 0.19], [0.08, 0, 0.06]);
  const fita = p(g, GEO.cyl16, COR.vermelho, [0, 1.9, 0], [0.195, 0.05, 0.195], [0.08, 0, 0.06]);
  fita.userData.noOutline = true;
  return bake(g, CONTORNO_FINO);
}

export function poco(): THREE.Object3D {
  const g = new THREE.Group();
  p(g, GEO.cyl16, COR.pedra, [0, 0.32, 0], [0.62, 0.64, 0.62]);
  p(g, GEO.cyl16, COR.pedraEscura, [0, 0.66, 0], [0.68, 0.1, 0.68]);
  const agua = p(g, GEO.cyl16, 0x4f7d8a, [0, 0.715, 0], [0.5, 0.01, 0.5]);
  agua.userData.noOutline = true;
  // pedras do muro
  for (let j = 0; j < 9; j++) {
    const a = j * 0.7;
    p(g, GEO.ico, j % 2 ? COR.pedraEscura : 0xcfc8b6, [Math.sin(a) * 0.6, 0.16 + (j % 3) * 0.17, Math.cos(a) * 0.6], [0.15, 0.08, 0.07], [0, a, 0]);
  }
  for (const l of [-1, 1]) p(g, GEO.box, COR.madeiraEscura, [l * 0.6, 1.0, 0], [0.11, 1.5, 0.11]);
  p(g, GEO.cyl, COR.madeira, [0, 1.36, 0], [0.05, 1.3, 0.05], [0, 0, Math.PI / 2]);
  p(g, GEO.cyl, TINTA, [0.78, 1.28, 0], [0.018, 0.2, 0.018]);
  const telhado = new THREE.Group();
  telhado.rotation.y = Math.PI / 2;
  aguas(telhado, 0.62, 1.62, 0, 2.08, 0, 1.6, COR.barro, COR.barroEscuro, 1);
  g.add(telhado);
  // corda e balde
  p(g, GEO.cyl, 0xd9c08a, [0.1, 1.12, 0], [0.012, 0.45, 0.012]);
  p(g, GEO.cyl16, COR.madeiraClara, [0.1, 0.86, 0], [0.12, 0.2, 0.12]);
  for (const y of [0.8, 0.92]) p(g, GEO.cyl16, COR.pedraEscura, [0.1, y, 0], [0.125, 0.025, 0.125]).userData.noOutline = true;
  return bake(g, CONTORNO);
}

/** Geometria de um tufo de capim para espalhar instanciado. */
export function tufoGeo(): THREE.BufferGeometry {
  return merge([
    part(GEO.folhaReta, 0, 0, 0, 0.5, 0, 0, [0.08, 0.2, 0.2]),
    part(GEO.folhaReta, 0, 0, 0, 0.15, 2.1, 0, [0.08, 0.26, 0.26]),
    part(GEO.folhaReta, 0, 0, 0, 0.55, 4.2, 0, [0.08, 0.18, 0.18]),
  ]);
}

/** Geometria de uma florzinha (só as pétalas; a cor vem por instância). */
export function florGeo(): THREE.BufferGeometry {
  const pet: THREE.BufferGeometry[] = [];
  for (let q = 0; q < 5; q++) pet.push(part(GEO.sph, Math.cos(q * 1.257) * 0.06, 0.1, Math.sin(q * 1.257) * 0.06, 0, 0, 0, [0.055, 0.025, 0.055]));
  pet.push(part(GEO.cyl, 0, 0.05, 0, 0, 0, 0, [0.012, 0.1, 0.012]));
  return merge(pet);
}

const ESTRELA = (() => {
  const s = new THREE.Shape();
  for (let j = 0; j < 8; j++) {
    const r = j % 2 ? 0.32 : 1;
    const a = (j * Math.PI) / 4;
    if (j) s.lineTo(Math.sin(a) * r, Math.cos(a) * r);
    else s.moveTo(Math.sin(a) * r, Math.cos(a) * r);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false });
  g.translate(0, 0, -0.12);
  return g;
})();

/** Estrelinhas que giram em cima do canteiro pronto. */
export function brilho(): THREE.Object3D {
  const g = new THREE.Group();
  const m = keyed('brilho', () => new THREE.MeshBasicMaterial({ color: 0xffd94a }));
  for (let j = 0; j < 3; j++) {
    const s = new THREE.Mesh(ESTRELA, m);
    const a = (j * Math.PI * 2) / 3;
    s.position.set(Math.cos(a) * 0.6, 0.95 + j * 0.12, Math.sin(a) * 0.6);
    s.rotation.y = -a;
    s.scale.setScalar(0.13 - j * 0.015);
    g.add(s);
  }
  outlineAll(g, CONTORNO_ESTRELA);
  return g;
}
const CONTORNO_ESTRELA = outlineMat(TINTA, 0.2);

/** Ninho de palha das galinhas, com `ovos` ovos dentro (0 a 6). */
export function ninho(ovos: number): THREE.Object3D {
  return proto(`ninho${ovos}`, 1, () => ninhoNovo(ovos));
}
function ninhoNovo(ovos: number): THREE.Object3D {
  const g = new THREE.Group();
  // caixote baixo de madeira com palha
  p(g, GEO.box, COR.madeira, [0, 0.16, 0], [1.05, 0.32, 0.8]);
  risco(g, COR.madeiraEscura, [0, 0.2, 0.405], [0.9, 0.025, 0.01]);
  p(g, GEO.cupula, COR.palha, [0, 0.3, 0], [0.48, 0.14, 0.36]);
  for (let j = 0; j < 7; j++) {
    const a = j * 0.9;
    risco(g, COR.palhaEscura, [Math.cos(a) * 0.42, 0.36, Math.sin(a) * 0.3], [0.2, 0.018, 0.018], [0, a + 0.6, 0.3]);
  }
  const lugares: V3[] = [[-0.2, 0, 0.05], [0.05, 0, -0.08], [0.25, 0, 0.06], [-0.05, 0, 0.16], [0.16, 0, -0.16], [-0.24, 0, -0.14]];
  for (let k = 0; k < Math.min(ovos, lugares.length); k++) {
    const [x, , z] = lugares[k];
    p(g, GEO.sph, k % 3 === 2 ? 0xe9c9a0 : COR.branco, [x, 0.42, z], [0.1, 0.13, 0.1], [0.3 * (k % 2 ? 1 : -1), k, 0]);
  }
  return bake(g, CONTORNO);
}

/** Galinheiro de madeira sobre pés, de frente para +z: portinha no alto e rampa até o chão (a base em GALINHEIRO_RAMPA). */
export const GALINHEIRO_PISO = 0.5;
export const GALINHEIRO_PORTA: V3 = [0, GALINHEIRO_PISO, 0.62];
export const GALINHEIRO_RAMPA: V3 = [0, 0, 1.5];
export function galinheiro(): THREE.Object3D {
  return proto('galinheiro', 1, () => {
    const g = new THREE.Group();
    const y0 = GALINHEIRO_PISO;
    const fundo = 1.2;
    // pés
    for (const x of [-0.68, 0.68]) for (const z of [-0.5, 0.5]) p(g, GEO.box, COR.madeiraEscura, [x, y0 / 2, z], [0.12, y0, 0.12]);
    // casinha: frente com empena
    const sh = new THREE.Shape();
    for (const [x, y] of [[-0.8, 0], [0.8, 0], [0.8, 0.95], [0, 1.45], [-0.8, 0.95]]) (x === -0.8 && y === 0 ? sh.moveTo(x, y) : sh.lineTo(x, y));
    sh.closePath();
    const corpo = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: fundo, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 2 }), col(COR.madeiraClara));
    corpo.position.set(0, y0, -fundo / 2);
    g.add(corpo);
    for (const x of [-0.5, -0.2, 0.2, 0.5]) risco(g, COR.madeiraEscura, [x, y0 + 0.55, fundo / 2 + 0.035], [0.018, 0.95, 0.012]);
    for (const x of [-0.81, 0.81]) p(g, GEO.box, COR.branco, [x, y0 + 0.48, fundo / 2], [0.09, 0.98, 0.09]);
    // telhado vermelho
    aguas(g, 0.8, y0 + 0.95, 0, y0 + 1.45, 0.2, fundo + 0.3, COR.vermelho, COR.vermelhoEscuro, 1);
    // portinha escura e janelinha redonda
    p(g, GEO.box, 0x4a3a30, [0, y0 + 0.24, fundo / 2 + 0.03], [0.4, 0.46, 0.04]);
    p(g, GEO.box, COR.branco, [0, y0 + 0.5, fundo / 2 + 0.04], [0.5, 0.07, 0.05]);
    p(g, GEO.cyl16, COR.branco, [0, y0 + 1.08, fundo / 2 + 0.02], [0.17, 0.05, 0.17], [Math.PI / 2, 0, 0]);
    p(g, GEO.cyl16, 0x4a3a30, [0, y0 + 1.08, fundo / 2 + 0.04], [0.11, 0.05, 0.11], [Math.PI / 2, 0, 0]);
    // rampa com travessinhas
    const [, , rz] = GALINHEIRO_RAMPA;
    const dz = rz - GALINHEIRO_PORTA[2];
    const len = Math.hypot(dz, y0);
    const ang = Math.atan2(y0, dz);
    p(g, GEO.box, COR.madeira, [0, y0 / 2, GALINHEIRO_PORTA[2] + dz / 2], [0.36, 0.05, len], [ang, 0, 0]);
    for (let k = 1; k < 5; k++) {
      const f = k / 5;
      p(g, GEO.box, COR.madeiraEscura, [0, y0 * (1 - f) + 0.04, GALINHEIRO_PORTA[2] + dz * f], [0.36, 0.035, 0.04], [ang, 0, 0]);
    }
    // palha saindo pela porta
    for (let j = 0; j < 4; j++) risco(g, COR.palhaEscura, [-0.12 + j * 0.08, y0 + 0.03, fundo / 2 + 0.06], [0.02, 0.015, 0.14], [0, j - 1.5, 0]);
    return bake(g, CONTORNO);
  });
}

/** Laranjeira do sítio: copa redonda; com `frutas`, carregada de laranjas. */
export function laranjeira(frutas: boolean): THREE.Object3D {
  return proto(frutas ? 'laranjeira-cheia' : 'laranjeira', 1, () => {
    const g = new THREE.Group();
    const h = 1.2;
    p(g, GEO.tronco, COR.tronco, [0, 0, 0], [0.26, h + 0.5, 0.26]);
    for (let j = 0; j < 3; j++) risco(g, 0x6f4a2e, [Math.sin(j * 2.1) * 0.22, h * (0.3 + j * 0.15), Math.cos(j * 2.1) * 0.22], [0.014, 0.2, 0.014]);
    for (let j = 0; j < 5; j++) {
      const a = j * 1.26;
      p(g, GEO.ico, j % 2 ? COR.copaEscura : COR.copa, [Math.cos(a) * 0.62, h + 0.6 + (j % 2) * 0.15, Math.sin(a) * 0.62], [0.78, 0.66, 0.78]);
    }
    p(g, GEO.ico, COR.copa, [0, h + 1.15, 0], [0.85, 0.7, 0.85]);
    p(g, GEO.ico, COR.copaClara, [0.2, h + 1.55, 0.18], [0.5, 0.38, 0.5]);
    if (frutas) {
      for (let j = 0; j < 14; j++) {
        const a = j * 2.4;
        const y = h + 0.35 + (j % 4) * 0.33;
        const r = 1.12 - Math.abs(y - h - 0.9) * 0.35;
        p(g, GEO.sph, 0xf2902a, [Math.cos(a) * r, y, Math.sin(a) * r], [0.15, 0.15, 0.15]);
      }
    } else {
      // umas verdinhas
      for (let j = 0; j < 5; j++) {
        const a = j * 2.6 + 0.4;
        p(g, GEO.sph, 0x8fbf3f, [Math.cos(a) * 1.05, h + 0.6 + (j % 3) * 0.3, Math.sin(a) * 1.05], [0.09, 0.09, 0.09]);
      }
    }
    return bake(g, CONTORNO);
  });
}

/** Geada no canteiro: placas brancas de gelo na terra e cristais espetados. */
export function gelo(): THREE.Object3D {
  return proto('gelo', 3, () => {
    const g = new THREE.Group();
    const branco = 0xf2fafe;
    const azul = 0xbfe0f2;
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + rnd(-0.3, 0.3);
      const d = rnd(0.28, 0.6);
      const r = rnd(0.16, 0.27);
      p(g, GEO.sph, k % 2 ? branco : azul, [Math.cos(a) * d, SOLO + 0.01, Math.sin(a) * d], [r, 0.035, r * rnd(0.7, 1)]);
    }
    for (let k = 0; k < 5; k++) {
      const a = k * 1.26 + rnd(-0.3, 0.3);
      const d = rnd(0.42, 0.66);
      const h = rnd(0.16, 0.3);
      p(g, GEO.cone, k % 2 ? azul : branco, [Math.cos(a) * d, SOLO + h / 2, Math.sin(a) * d], [0.05, h, 0.05], [rnd(-0.25, 0.25), 0, rnd(-0.25, 0.25)]);
    }
    return bake(g, CONTORNO_FINO, false);
  });
}

/** Planta coberta para a geada: palha forrando o canteiro e feixes amarrados em volta do pé. */
export function palha(): THREE.Object3D {
  return proto('palha', 3, () => {
    const g = new THREE.Group();
    p(g, placa(1.3, 1.3, 0.07, 0.4), COR.palha, [0, SOLO + 0.02, 0], [1, 1, 1]);
    for (let k = 0; k < 12; k++) risco(g, COR.palhaEscura, [rnd(-0.5, 0.5), SOLO + 0.062, rnd(-0.5, 0.5)], [rnd(0.2, 0.34), 0.016, 0.022], [0, rnd(0, 3.1), 0]);
    for (let k = 0; k < 4; k++) {
      const a = k * 1.57 + 0.6;
      const x = Math.cos(a) * 0.5;
      const z = Math.sin(a) * 0.5;
      // feixe inclinado para o pé da planta, com a amarra
      const incl: V3 = [Math.sin(a) * -0.35, 0, Math.cos(a) * 0.35];
      p(g, GEO.cone, COR.palha, [x, SOLO + 0.2, z], [0.13, 0.4, 0.13], incl);
      p(g, GEO.cyl, COR.vermelho, [x * 0.97, SOLO + 0.24, z * 0.97], [0.075, 0.035, 0.075], incl).userData.noOutline = true;
    }
    return bake(g, CONTORNO_FINO, false);
  });
}

/** Penas pretas no canteiro: o corvo comeu a planta daqui. */
export function penas(): THREE.Object3D {
  const g = new THREE.Group();
  for (const [x, z, a] of [[-0.25, 0.1, 0.4], [0.2, -0.15, 2.1], [0.05, 0.3, 4]]) {
    const f = new THREE.Group();
    f.position.set(x, SOLO + 0.04, z);
    f.rotation.set(-1.35, a, 0);
    p(f, GEO.folhaReta, 0x4b4658, [0, 0, 0], [0.2, 0.42, 0.42]);
    g.add(f);
  }
  return bake(g, CONTORNO_FINO, false);
}

/** Lagartas verdes em cima da planta com praga (e uma nuvenzinha de mosquitos). */
export function bichos(): THREE.Object3D {
  const g = new THREE.Group();
  const corpo = col(0x8fbf3f);
  const cabeca = col(0x5e8a2c);
  const bola = new THREE.IcosahedronGeometry(1, 1);
  const lagarta = (x: number, z: number, giro: number) => {
    const l = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const m = new THREE.Mesh(bola, k === 4 ? cabeca : corpo);
      m.scale.setScalar(k === 4 ? 0.13 : 0.115);
      m.position.set(k * 0.16 - 0.32, 0.08 + Math.sin(k * 1.4) * 0.07, 0);
      l.add(m);
    }
    l.position.set(x, 0.75, z);
    l.rotation.y = giro;
    return l;
  };
  g.add(lagarta(-0.25, 0.2, 0.6), lagarta(0.28, -0.15, -1.9));
  const mosca = col(0x3a2a20);
  for (let k = 0; k < 4; k++) {
    const m = new THREE.Mesh(bola, mosca);
    m.scale.setScalar(0.06);
    const a = k * 1.7;
    m.position.set(Math.cos(a) * 0.4, 1.35 + (k % 2) * 0.2, Math.sin(a) * 0.4);
    m.userData.noOutline = true;
    g.add(m);
  }
  outlineAll(g, CONTORNO_FINO);
  return g;
}

/** Moldura que marca o canteiro sob o cursor. */
export function moldura(): THREE.Object3D {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: 0xfffbea, transparent: true, opacity: 0.95, depthWrite: false });
  const anel = new THREE.Shape();
  const furo = new THREE.Path();
  cantos(anel, TILE + 0.2, TILE + 0.2, 0.36);
  cantos(furo, TILE + 0.03, TILE + 0.03, 0.28);
  anel.holes.push(furo);
  const geo = new THREE.ShapeGeometry(anel, 10);
  geo.rotateX(-Math.PI / 2);
  g.add(new THREE.Mesh(geo, m));
  return g;
}

// ---------- curral e apiário ----------

export interface PernaVaca {
  /** osso com o pivô no ombro (frente) ou no quadril (trás) */
  coxa: THREE.Object3D;
  /** osso com o pivô no joelho (frente) ou no jarrete (trás) */
  canela: THREE.Object3D;
  /** osso com o pivô no boleto, logo acima do casco */
  casco: THREE.Object3D;
  frente: boolean;
  /** altura do pivô, tamanho da coxa e da canela, e onde ela pisa parada (z do boleto a partir do pivô) */
  alto: number;
  a: number;
  b: number;
  pisa: number;
}
export interface Vaca3D {
  o: THREE.Group;
  /** corpo, pescoço, cabeça e rabo: ginga por cima das pernas */
  tronco: THREE.Group;
  pescoco: THREE.Object3D;
  cabeca: THREE.Object3D;
  /** esquerda e direita */
  orelhas: [THREE.Object3D, THREE.Object3D];
  rabo: THREE.Object3D;
  /** na ordem em que pisam no passo: trás esquerda, frente esquerda, trás direita, frente direita */
  pernas: PernaVaca[];
}
/** altura do boleto (a junta de cima do casco) com o casco no chão */
export const VACA_BOLETO = 0.1;
/** pescoço e cabeça da vaca parada (o pescoço sobe, a cara olha para a frente) e pastando */
export const VACA_PESCOCO = -0.4;
export const VACA_CABECA = 0.6;
export const VACA_PESCOCO_PASTA = 1.3;
export const VACA_CABECA_PASTA = 0.15;

/** As normais de vértices no mesmo lugar viram uma só: some a costura da esfera deformada. */
function alisar(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.computeVertexNormals();
  const q = g.attributes.position;
  const n = g.attributes.normal;
  const soma = new Map<string, THREE.Vector3>();
  const chave = (i: number) => `${Math.round(q.getX(i) * 1e3)},${Math.round(q.getY(i) * 1e3)},${Math.round(q.getZ(i) * 1e3)}`;
  const v = new THREE.Vector3();
  for (let i = 0; i < q.count; i++) {
    const k = chave(i);
    const s = soma.get(k) ?? new THREE.Vector3();
    soma.set(k, s.add(v.fromBufferAttribute(n, i)));
  }
  for (let i = 0; i < q.count; i++) {
    v.copy(soma.get(chave(i))!).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/**
 * Corpo da vaca, comprido em z e com o centro na origem: um feijão gordo, redondo de todo lado (forma redonda deixa
 * a sombra chapada cair em curva limpa), com o lombo um pouco mais reto e a barriga cheia. Sai de uma esfera com os
 * polos no peito e na garupa, então o couro (`couro`) se pinta em u (em volta: 0 lado -x, 0,25 barriga, 0,5 lado +x,
 * 0,75 lombo) e v (0 garupa, 1 peito).
 */
const VACA_CORPO = (() => {
  const g = new THREE.SphereGeometry(1, 40, 26);
  g.rotateX(Math.PI / 2);
  const q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const t = q.getZ(i);
    const r = Math.hypot(q.getX(i), q.getY(i)) || 1e-6;
    const cx = q.getX(i) / r;
    const cy = q.getY(i) / r;
    const R = r < 1e-4 ? 0 : (1 - Math.abs(t) ** 2.5) ** (1 / 2.5);
    const barriga = Math.exp(-(((t + 0.08) / 0.65) ** 2));
    q.setXYZ(i, cx * R * (0.39 + 0.05 * barriga), cy * R * (cy > 0 ? 0.37 : 0.38 + 0.05 * barriga), t * 0.63);
  }
  return alisar(g);
})();

/** fundo e malha de cada couro: duas malhadas de preto e branco e uma caramelo */
const COUROS: [number, number][] = [[COR.branco, 0x4a3a30], [COR.branco, 0x4a3a30], [0xd3a06a, 0xa5703f]];
const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const couros: THREE.Texture[] = [];
/** Couro malhado para vestir o corpo: poucas malhas grandes, de borda nítida (dão a volta na costura). */
function couro(tipo: number): THREE.Texture {
  if (couros[tipo]) return couros[tipo];
  const T = 512;
  const c = document.createElement('canvas');
  c.width = c.height = T;
  const x = c.getContext('2d')!;
  x.fillStyle = hex(COUROS[tipo][0]);
  x.fillRect(0, 0, T, T);
  x.fillStyle = hex(COUROS[tipo][1]);
  // a segunda malhada é a primeira no espelho (troca os lados, o lombo continua no lugar) e mais para trás
  const bola = (u: number, v: number, ru: number, rv: number, giro = 0) => {
    if (tipo === 1) [u, v, giro] = [1.5 - u, v - 0.07, -giro];
    for (const d of [-1, 0, 1]) {
      x.beginPath();
      x.ellipse((u + d) * T, (1 - v) * T, ru * T, rv * T, giro, 0, Math.PI * 2);
      x.fill();
    }
  };
  if (tipo < 2) {
    // sela no lombo, escorrendo por um lado; paleta do outro lado; garupa
    bola(0.75, 0.42, 0.15, 0.13);
    bola(0.6, 0.38, 0.1, 0.11, 0.3);
    bola(0.52, 0.46, 0.06, 0.07);
    bola(0.02, 0.72, 0.1, 0.09, -0.3);
    bola(0.93, 0.76, 0.07, 0.07);
    bola(0.72, 0.1, 0.12, 0.07);
    bola(0.1, 0.24, 0.05, 0.055);
  } else {
    bola(0.74, 0.62, 0.13, 0.1, 0.3);
    bola(0.58, 0.56, 0.07, 0.08);
    bola(0.0, 0.3, 0.09, 0.08, -0.4);
    bola(0.84, 0.18, 0.09, 0.06);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return (couros[tipo] = t);
}

const VACA_GEO = {
  pescoco: torno([[0, -0.12], [0.21, -0.1], [0.205, 0.05], [0.18, 0.26], [0.165, 0.4], [0, 0.44]], 18),
  rabo: torno([[0, -0.52], [0.02, -0.5], [0.032, 0], [0, 0.03]], 8),
};
const VACA_COURO = cel({ vertexColors: true });
const CASCO = 0x4a3a30;
const pernasGeo = new Map<string, THREE.BufferGeometry>();
/**
 * Perna inteira numa malha só, presa a três ossos (coxa, canela, casco): dobra no joelho sem emenda nem anel de
 * contorno. Sai do pivô (y = 0) para baixo; grossa em cima, casco escuro e largo embaixo. A cor vai no vértice.
 */
function pernaGeo(frente: boolean, a: number, b: number, pele: number): THREE.BufferGeometry {
  const chave = `${frente}|${pele}`;
  const pronta = pernasGeo.get(chave);
  if (pronta) return pronta;
  const fim = -a - b;
  // perfil: y, raio, esticada em z (a coxa de trás é funda), casco?
  const perfil: [number, number, number, boolean][] = frente
    ? [[0.12, 0.125, 1.15, false], [0, 0.128, 1.15, false], [-a * 0.55, 0.112, 1.1, false], [-a, 0.104, 1.05, false], [-a - b * 0.5, 0.094, 1, false], [fim + 0.035, 0.096, 1, false]]
    : [[0.14, 0.13, 1.6, false], [0, 0.14, 1.6, false], [-a * 0.5, 0.125, 1.4, false], [-a, 0.102, 1.1, false], [-a - b * 0.5, 0.094, 1, false], [fim + 0.035, 0.096, 1, false]];
  perfil.push([fim + 0.03, 0.108, 1.08, true], [fim - 0.03, 0.124, 1.12, true], [fim - 0.085, 0.128, 1.14, true], [fim - 0.1, 0.11, 1.14, true]);
  const aneis: [number, number, number, boolean][] = [];
  perfil.forEach((p, i) => {
    const q = perfil[i + 1];
    // entre a pele e o casco não se interpola: a borda da cor fica seca
    const n = !q || q[3] !== p[3] ? 1 : 4;
    for (let k = 0; k < n; k++) {
      const f = k / n;
      const s = f * f * (3 - 2 * f);
      aneis.push(q && n > 1 ? [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * s, p[2] + (q[2] - p[2]) * s, p[3]] : p);
    }
  });
  const SEG = 16;
  const pos: number[] = [];
  const cor: number[] = [];
  const osso: number[] = [];
  const peso: number[] = [];
  const cp = new THREE.Color(pele);
  const cc = new THREE.Color(CASCO);
  const passo = (x: number, de: number, ate: number) => {
    const f = THREE.MathUtils.clamp((x - de) / (ate - de), 0, 1);
    return f * f * (3 - 2 * f);
  };
  const ponto = (y: number, r: number, sz: number, casco: boolean, ang: number) => {
    pos.push(Math.cos(ang) * r, y, Math.sin(ang) * r * sz + (casco ? 0.02 : 0));
    const c = casco ? cc : cp;
    cor.push(c.r, c.g, c.b);
    const w1 = passo(y, -a + 0.09, -a - 0.09);
    const w2 = casco ? 1 : passo(y, fim + 0.08, fim + 0.03);
    osso.push(0, 1, 2, 0);
    peso.push(1 - w1, w1 * (1 - w2), w1 * w2, 0);
  };
  for (const [y, r, sz, casco] of aneis) for (let j = 0; j < SEG; j++) ponto(y, r, sz, casco, (j / SEG) * Math.PI * 2);
  const ultimo = aneis[aneis.length - 1];
  ponto(ultimo[0], 0, 1, true, 0);
  const idx: number[] = [];
  for (let i = 0; i < aneis.length - 1; i++)
    for (let j = 0; j < SEG; j++) {
      const p0 = i * SEG + j;
      const p1 = i * SEG + ((j + 1) % SEG);
      idx.push(p0, p1, p0 + SEG, p1, p1 + SEG, p0 + SEG);
    }
  const base = (aneis.length - 1) * SEG;
  for (let j = 0; j < SEG; j++) idx.push(base + j, base + ((j + 1) % SEG), aneis.length * SEG);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(osso, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(peso, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  pernasGeo.set(chave, g);
  return g;
}

/**
 * Vaca gordinha de frente para +z: corpo redondo, cabeça grande com a cara para a frente, focinho rosa largo, orelhas
 * caídas, chifrinhos e coleira com sino. As pernas são grossas, cada uma numa malha só com três ossos (`pernaGeo`),
 * dobradas por `pisarVaca`. `tipo`: 0 e 1 malhadas, 2 caramelo.
 */
export function vaca(tipo = 0): Vaca3D {
  const o = new THREE.Group();
  const tronco = new THREE.Group();
  o.add(tronco);
  const parte = (pai: THREE.Object3D, x: number, y: number, z: number, monta: (g: THREE.Group) => void) => {
    const g = new THREE.Group();
    monta(g);
    const b = bake(g, CONTORNO);
    b.position.set(x, y, z);
    pai.add(b);
    return b;
  };
  const [pele, mancha] = COUROS[tipo];
  const malhada = tipo < 2;
  const rosa = 0xf2b8c2;
  const rosaEscuro = 0xd98a9c;
  parte(tronco, 0, 0, 0, (g) => {
    p(g, VACA_CORPO, texMat(couro(tipo)), [0, 1.0, 0], [1, 1, 1]);
    // úbere
    p(g, GEO.sph, rosa, [0, 0.62, -0.22], [0.17, 0.12, 0.19]);
    for (const [x, z] of [[-0.07, -0.15], [0.07, -0.15], [-0.07, -0.29], [0.07, -0.29]]) p(g, GEO.sph, rosa, [x, 0.52, z], [0.03, 0.05, 0.03]);
  });
  const perna = (l: number, frente: boolean): PernaVaca => {
    const d = frente ? { alto: 0.78, a: 0.35, b: 0.35, pisa: 0, x: 0.215, z: 0.34 } : { alto: 0.8, a: 0.385, b: 0.36, pisa: -0.1, x: 0.235, z: -0.33 };
    const geo = pernaGeo(frente, d.a, d.b, pele);
    const malha = new THREE.SkinnedMesh(geo, VACA_COURO);
    const coxa = new THREE.Bone();
    const canela = new THREE.Bone();
    const casco = new THREE.Bone();
    canela.position.y = -d.a;
    casco.position.y = -d.b;
    coxa.add(canela);
    canela.add(casco);
    malha.add(coxa);
    const ossos = new THREE.Skeleton([coxa, canela, casco]);
    malha.bind(ossos);
    malha.castShadow = malha.receiveShadow = true;
    // o contorno dobra junto: mesma geometria, mesmos ossos
    const traco = new THREE.SkinnedMesh(geo, CONTORNO);
    traco.bind(ossos, malha.bindMatrix);
    traco.userData.isOutline = true;
    traco.raycast = () => {};
    malha.add(traco);
    // a perna dobrada sai da caixa da pose de descanso: não corta pela câmera
    malha.frustumCulled = traco.frustumCulled = false;
    malha.position.set(l * d.x, d.alto, d.z);
    o.add(malha);
    const pn: PernaVaca = { coxa, canela, casco, frente, alto: d.alto, a: d.a, b: d.b, pisa: d.pisa };
    pisarVaca(pn, d.pisa, VACA_BOLETO - d.alto, 0);
    return pn;
  };
  const pescoco = parte(tronco, 0, 1.06, 0.38, (g) => {
    p(g, VACA_GEO.pescoco, pele, [0, 0, 0], [1, 1, 1.2], [Math.PI / 2, 0, 0]);
    // coleira vermelha e sino
    p(g, GEO.cyl16, COR.vermelho, [0, 0, 0.29], [0.19, 0.055, 0.225], [Math.PI / 2, 0, 0]);
    p(g, GEO.sph, COR.palha, [0, -0.26, 0.31], [0.065, 0.07, 0.065]);
    risco(g, COR.palhaEscura, [0, -0.315, 0.31], [0.07, 0.016, 0.02]);
  });
  pescoco.rotation.x = VACA_PESCOCO;
  const cabeca = parte(pescoco, 0, 0.03, 0.36, (g) => {
    // cabeça grande e redonda, focinho rosa largo na frente
    p(g, GEO.sph, pele, [0, 0.06, 0.1], [0.255, 0.235, 0.24]);
    p(g, GEO.sph, rosa, [0, -0.075, 0.3], [0.215, 0.15, 0.16]);
    // topete
    p(g, GEO.sph, mancha, [0, 0.275, 0.1], [0.12, 0.06, 0.11]);
    if (tipo === 1) p(g, GEO.sph, mancha, [0.15, 0.2, 0.12], [0.1, 0.09, 0.12]).userData.noOutline = true;
    for (const l of [-1, 1]) {
      // narina, olho grande com brilho
      p(g, GEO.sph, rosaEscuro, [l * 0.085, -0.045, 0.447], [0.03, 0.04, 0.02]).userData.noOutline = true;
      p(g, GEO.sph, TINTA, [l * 0.125, 0.115, 0.305], [0.044, 0.06, 0.03]).userData.noOutline = true;
      p(g, GEO.sph, COR.branco, [l * 0.125 + 0.016, 0.14, 0.33], [0.015, 0.017, 0.012]).userData.noOutline = true;
      // chifrinho redondo
      p(g, GEO.sph, COR.creme, [l * 0.14, 0.29, 0.06], [0.048, 0.085, 0.048], [0, 0, -l * 0.55]);
    }
  });
  cabeca.rotation.x = VACA_CABECA;
  const orelha = (l: number) =>
    parte(cabeca, l * 0.21, 0.2, -0.02, (g) => {
      const cor = malhada && (tipo === 0 || l > 0) ? mancha : pele;
      p(g, GEO.sph, cor, [l * 0.13, 0, 0], [0.15, 0.055, 0.09], [0, 0, -l * 0.12]);
      p(g, GEO.sph, rosa, [l * 0.14, -0.005, 0.035], [0.1, 0.032, 0.062], [0, 0, -l * 0.12]).userData.noOutline = true;
    });
  const orelhas: [THREE.Object3D, THREE.Object3D] = [orelha(-1), orelha(1)];
  const rabo = parte(tronco, 0, 1.24, -0.6, (g) => {
    p(g, VACA_GEO.rabo, pele, [0, 0, 0], [1, 1, 1]);
    p(g, GEO.sph, mancha, [0, -0.56, 0], [0.065, 0.12, 0.065]);
  });
  rabo.rotation.x = 0.16;
  return { o, tronco, pescoco, cabeca, orelhas, rabo, pernas: [perna(-1, false), perna(-1, true), perna(1, false), perna(1, true)] };
}

/**
 * Põe o boleto da perna em (z, y) a partir do pivô e dobra as duas juntas para chegar lá: o joelho da frente dobra
 * para a frente, o jarrete de trás para trás. `ponta` inclina o casco (0 chapado no chão, positivo com a ponta para baixo).
 */
export function pisarVaca(pn: PernaVaca, z: number, y: number, ponta: number) {
  const { a, b } = pn;
  const d = Math.min(a + b - 0.003, Math.hypot(z, y));
  const alfa = Math.atan2(z, -y);
  const beta = Math.acos(THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const f1 = alfa + (pn.frente ? beta : -beta);
  const f2 = Math.atan2(d * Math.sin(alfa) - a * Math.sin(f1), d * Math.cos(alfa) - a * Math.cos(f1));
  pn.coxa.rotation.x = -f1;
  pn.canela.rotation.x = f1 - f2;
  pn.casco.rotation.x = ponta + f2;
}

/** Curral: cerca de madeira com a porteira para +z, cocho com capim e um montinho de feno. */
export function curral(meiaL: number, meiaP: number): THREE.Object3D {
  const g = new THREE.Group();
  g.add(cerca(meiaL, meiaP, 1.3));
  const r = new THREE.Group();
  // cocho no fundo
  p(r, GEO.box, COR.madeiraEscura, [0, 0.22, -meiaP + 0.5], [1.4, 0.32, 0.42]);
  p(r, GEO.box, COR.madeira, [0, 0.36, -meiaP + 0.5], [1.3, 0.08, 0.32]);
  for (let k = 0; k < 6; k++) risco(r, COR.palhaEscura, [-0.5 + k * 0.2, 0.42, -meiaP + 0.5], [0.2, 0.02, 0.02], [0, k, 0.2]);
  // feno no canto
  p(r, GEO.cupula, COR.palha, [meiaL - 0.6, 0, -meiaP + 0.6], [0.45, 0.35, 0.4]);
  for (let k = 0; k < 5; k++) risco(r, COR.palhaEscura, [meiaL - 0.6 + Math.cos(k) * 0.3, 0.12 + k * 0.03, -meiaP + 0.6 + Math.sin(k) * 0.25], [0.18, 0.018, 0.018], [0, k * 1.3, 0.4]);
  g.add(bake(r, CONTORNO));
  return g;
}

/** Colmeia de caixa: dois andares sobre um pé, tampa de duas águas e a fresta das abelhas para +z. */
export function colmeia(): THREE.Object3D {
  return proto('colmeia', 1, () => {
    const g = new THREE.Group();
    for (const x of [-0.2, 0.2]) for (const z of [-0.15, 0.15]) p(g, GEO.box, COR.madeiraEscura, [x, 0.12, z], [0.08, 0.24, 0.08]);
    p(g, GEO.box, COR.madeira, [0, 0.27, 0], [0.62, 0.07, 0.5]);
    p(g, GEO.box, COR.branco, [0, 0.47, 0], [0.56, 0.32, 0.46]);
    p(g, GEO.box, COR.palha, [0, 0.79, 0], [0.56, 0.3, 0.46]);
    risco(g, COR.palhaEscura, [0, 0.79, 0.235], [0.4, 0.02, 0.01]);
    risco(g, 0xcdb88e, [0, 0.47, 0.235], [0.4, 0.02, 0.01]);
    p(g, GEO.box, 0x4a3a30, [0, 0.35, 0.235], [0.2, 0.05, 0.03]);
    aguas(g, 0.36, 0.94, 0, 1.12, 0.04, 0.6, COR.vermelho, COR.vermelhoEscuro, 1);
    return bake(g, CONTORNO);
  });
}

/** Abelhinha (corpo listrado e asas), para voar em volta das colmeias. */
export function abelha(): THREE.Object3D {
  return proto('abelha', 1, () => {
    const g = new THREE.Group();
    p(g, GEO.sph, 0xf2b632, [0, 0, 0], [0.06, 0.05, 0.08]);
    risco(g, 0x3a2a20, [0, 0, -0.01], [0.125, 0.1, 0.02]);
    for (const l of [-1, 1]) p(g, GEO.sph, 0xfdf8ea, [l * 0.05, 0.05, 0], [0.05, 0.015, 0.035], [0, 0, l * 0.4]).userData.noOutline = true;
    return bake(g, CONTORNO_FINO);
  });
}

/** Placa de madeira fincada no chão: marca o lugar de uma obra que ainda não foi feita. */
export function placaObra(): THREE.Object3D {
  return proto('placaObra', 1, () => {
    const g = new THREE.Group();
    p(g, GEO.box, COR.madeiraEscura, [0, 0.45, 0], [0.1, 0.9, 0.1], [0, 0, 0.04]);
    p(g, GEO.box, COR.madeiraClara, [0, 0.85, 0.06], [0.8, 0.45, 0.06], [0, 0, -0.05]);
    for (const [y, w] of [[0.95, 0.55], [0.85, 0.42], [0.75, 0.5]]) risco(g, COR.madeiraEscura, [0, y, 0.095], [w, 0.03, 0.01], [0, 0, -0.05]);
    // estacas com fita marcando o terreno
    for (const [x, z] of [[-0.9, 0.6], [0.9, 0.6]]) p(g, GEO.box, COR.madeira, [x, 0.25, z], [0.06, 0.5, 0.06]);
    p(g, GEO.box, COR.vermelho, [0, 0.42, 0.6], [1.8, 0.04, 0.02]);
    return bake(g, CONTORNO);
  });
}

// ---------- praga que matou e corvo ----------

const SECA = cel({ color: 0x9c7a4a });
const SECA_ESCURA = cel({ color: 0x7d5f3a });

/** A planta que a praga matou: a mesma, seca (cor de palha velha) e arriada. Devolve um grupo novo em volta dela. */
export function murcha(o: THREE.Object3D): THREE.Object3D {
  let k = 0;
  o.traverse((x) => {
    if (x instanceof THREE.Mesh && !x.userData.isOutline) x.material = k++ % 2 ? SECA_ESCURA : SECA;
  });
  o.scale.set(1.06, 0.58, 1.06);
  const g = new THREE.Group();
  g.add(o);
  // folhas secas caídas em volta e moscas em cima: até o broto morto dá para ver de longe
  const resto = new THREE.Group();
  for (let j = 0; j < 7; j++) {
    const f = folha(resto, rnd(0, 6), 1.5, rnd(0.2, 0.3), rnd(0.12, 0.17), 0.02, 0, GEO.folhaLarga);
    f.position.set(rnd(-0.55, 0.55), 0.02, rnd(-0.55, 0.55));
    f.traverse((x) => x instanceof THREE.Mesh && (x.material = j % 2 ? SECA_ESCURA : SECA));
  }
  for (let j = 0; j < 4; j++) p(resto, GEO.ico, TINTA, [Math.cos(j * 1.7) * 0.3, 0.4 + (j % 2) * 0.14, Math.sin(j * 1.7) * 0.3], [0.045, 0.045, 0.045]).userData.noOutline = true;
  outlineAll(resto, CONTORNO_FINO);
  g.add(resto);
  return g;
}

/** As partes do corvo que se mexem (quem anima é a cena). */
export interface Corvo3D {
  o: THREE.Group;
  cabeca: THREE.Object3D;
  /** esquerda e direita, com o pivô no ombro */
  asas: [THREE.Object3D, THREE.Object3D];
}

/** Corvo de frente para +z, com os pés em y = 0. */
export function corvo(): Corvo3D {
  const PENA = 0x34303c;
  const PENA_CLARA = 0x4b4658;
  const BICO = 0x6b6470;
  const o = new THREE.Group();
  const parte = (x: number, y: number, z: number, monta: (g: THREE.Group) => void) => {
    const g = new THREE.Group();
    monta(g);
    const b = bake(g, CONTORNO_FINO);
    b.position.set(x, y, z);
    o.add(b);
    return b;
  };
  parte(0, 0, 0, (g) => {
    p(g, GEO.sph, PENA, [0, 0.19, -0.02], [0.13, 0.12, 0.2], [-0.25, 0, 0]);
    // rabo em leque
    for (const a of [-0.35, 0, 0.35]) p(g, GEO.sph, a ? PENA_CLARA : PENA, [Math.sin(a) * 0.1, 0.17, -0.27], [0.045, 0.02, 0.13], [0.2, a, 0]);
    for (const l of [-1, 1]) {
      p(g, GEO.cyl, BICO, [l * 0.05, 0.05, 0], [0.012, 0.1, 0.012]);
      p(g, GEO.cap, BICO, [l * 0.05, 0.008, 0.025], [0.02, 0.05, 0.02], [Math.PI / 2, 0, 0]);
    }
  });
  const cabeca = parte(0, 0.29, 0.13, (g) => {
    p(g, GEO.sph, PENA, [0, 0.03, 0.01], [0.095, 0.095, 0.1]);
    p(g, GEO.cone, BICO, [0, 0.02, 0.15], [0.04, 0.14, 0.035], [Math.PI / 2, 0, 0]);
    for (const l of [-1, 1]) p(g, GEO.sph, COR.branco, [l * 0.07, 0.055, 0.06], [0.022, 0.026, 0.022]).userData.noOutline = true;
  });
  const asa = (l: number) =>
    parte(l * 0.1, 0.24, -0.02, (g) => {
      p(g, GEO.sph, PENA_CLARA, [l * 0.17, 0, 0], [0.19, 0.022, 0.12]);
      for (const [dx, dz] of [[0.3, -0.03], [0.26, -0.09]]) p(g, GEO.sph, PENA, [l * dx, 0, dz], [0.1, 0.018, 0.06], [0, -l * 0.4, 0]);
    });
  return { o, cabeca, asas: [asa(-1), asa(1)] };
}

// ---------- engenho e enfeites (2026-12-15) ----------

/** Engenho: galpão aberto com a moenda de três rolos, o tacho no fogão de pedra e feixes de cana. Frente para +z. */
export function engenho(): THREE.Object3D {
  const g = new THREE.Group();
  const L = 1.5;
  const P = 1.1;
  p(g, placa(2 * L + 0.4, 2 * P + 0.4, 0.12, 0.2), COR.pedra, [0, 0.06, 0], [1, 1, 1]);
  for (const x of [-L, L]) for (const z of [-P, P]) p(g, GEO.box, COR.madeiraEscura, [x, 1.0, z], [0.16, 2.0, 0.16]);
  p(g, GEO.box, COR.madeira, [0, 2.02, P], [2 * L + 0.2, 0.14, 0.14]);
  p(g, GEO.box, COR.madeira, [0, 2.02, -P], [2 * L + 0.2, 0.14, 0.14]);
  const telhado = new THREE.Group();
  telhado.rotation.y = Math.PI / 2;
  aguas(telhado, P + 0.4, 1.95, 0, 2.75, 0.1, 2 * L + 0.7, COR.barro, COR.barroEscuro, 2);
  g.add(telhado);
  // parede do fundo de tábuas
  p(g, GEO.box, COR.madeiraClara, [0, 0.75, -P], [2 * L, 1.4, 0.1]);
  for (let k = 0; k < 7; k++) risco(g, COR.madeira, [-L + 0.2 + k * 0.43, 0.75, -P + 0.06], [0.02, 1.3, 0.01]);
  // moenda: três rolos de pé numa base, a almanjarra (vara) para girar
  p(g, GEO.box, COR.madeiraEscura, [-0.6, 0.35, -0.1], [0.9, 0.5, 0.6]);
  for (const x of [-0.85, -0.6, -0.35]) p(g, GEO.cyl16, COR.pedraEscura, [x, 0.85, -0.1], [0.12, 0.55, 0.12]);
  p(g, GEO.box, COR.madeiraEscura, [-0.6, 1.17, -0.1], [0.9, 0.1, 0.5]);
  p(g, GEO.cyl, COR.madeira, [-0.6, 1.3, 0.55], [0.05, 1.6, 0.05], [Math.PI / 2 - 0.15, 0, 0]);
  // fogão de pedra e o tacho de cobre
  p(g, GEO.cyl16, COR.pedra, [0.75, 0.32, 0.1], [0.5, 0.52, 0.5]);
  for (let j = 0; j < 7; j++) {
    const a = j * 0.9;
    p(g, GEO.ico, j % 2 ? COR.pedraEscura : 0xcfc8b6, [0.75 + Math.sin(a) * 0.48, 0.14 + (j % 3) * 0.15, 0.1 + Math.cos(a) * 0.48], [0.13, 0.08, 0.07], [0, a, 0]);
  }
  p(g, torno([[0, 0], [0.3, 0.02], [0.48, 0.18], [0.5, 0.24]], 16), 0xc8743a, [0.75, 0.58, 0.1], [1, 1, 1]);
  const melado = p(g, GEO.cyl16, 0xa8661c, [0.75, 0.8, 0.1], [0.44, 0.01, 0.44]);
  melado.userData.noOutline = true;
  p(g, GEO.box, 0x3a2a20, [0.75, 0.25, 0.58], [0.28, 0.18, 0.05]);
  // feixes de cana encostados
  for (let k = 0; k < 2; k++) {
    const f = new THREE.Group();
    f.position.set(L - 0.25 - k * 0.3, 0, -P + 0.35);
    f.rotation.z = 0.25 + k * 0.1;
    for (let j = 0; j < 5; j++) p(f, GEO.cyl, j % 2 ? 0xc9a14a : 0xb98a54, [(j - 2) * 0.06, 0.6, (j % 2) * 0.05], [0.035, 1.2, 0.035]);
    p(f, GEO.cyl, COR.vermelho, [0, 0.55, 0.02], [0.17, 0.06, 0.12]);
    g.add(f);
  }
  return bake(g, CONTORNO);
}

/** Canteirinho de flores de bordinha de pedra. */
export function enfeiteFlores(): THREE.Object3D {
  const g = new THREE.Group();
  p(g, placa(2.2, 0.8, 0.14, 0.35), COR.terra, [0, 0.07, 0], [1, 1, 1]);
  for (let j = 0; j < 12; j++) {
    const x = -1.1 + (j / 11) * 2.2;
    p(g, GEO.ico, j % 2 ? COR.pedraEscura : COR.pedra, [x, 0.08, 0.42], [0.11, 0.07, 0.07]);
    p(g, GEO.ico, j % 2 ? COR.pedra : COR.pedraEscura, [x, 0.08, -0.42], [0.11, 0.07, 0.07]);
  }
  const cores = [0xe5412d, 0xf7d23e, 0xf29ab4, COR.branco, 0xb06ad0];
  for (let j = 0; j < 14; j++) {
    const x = -0.9 + (j % 7) * 0.3 + (j > 6 ? 0.15 : 0);
    const z = j > 6 ? 0.15 : -0.15;
    p(g, GEO.ico, j % 2 ? 0x5aa548 : 0x6fb04a, [x, 0.22, z], [0.14, 0.12, 0.13]);
    florzinha(g, x + 0.02, 0.36, z + 0.03, cores[j % cores.length], 0.06);
  }
  return bake(g, CONTORNO_FINO);
}

export function enfeiteBanco(): THREE.Object3D {
  const g = new THREE.Group();
  for (const x of [-0.6, 0.6]) {
    p(g, GEO.box, COR.madeiraEscura, [x, 0.22, 0.12], [0.1, 0.44, 0.1]);
    p(g, GEO.box, COR.madeiraEscura, [x, 0.45, -0.15], [0.1, 0.9, 0.1]);
  }
  for (const z of [0, 0.22]) p(g, GEO.box, COR.madeira, [0, 0.46, z], [1.5, 0.07, 0.2]);
  for (const y of [0.68, 0.86]) p(g, GEO.box, COR.madeira, [0, y, -0.16], [1.5, 0.14, 0.06]);
  return bake(g, CONTORNO_FINO);
}

export function enfeiteVaral(): THREE.Object3D {
  const g = new THREE.Group();
  const W = 1.5;
  for (const x of [-W, W]) {
    p(g, GEO.cyl, COR.madeiraEscura, [x, 0.8, 0], [0.05, 1.6, 0.05]);
    p(g, GEO.cyl, COR.madeiraEscura, [x, 1.55, 0], [0.035, 0.5, 0.035], [Math.PI / 2, 0, 0]);
  }
  for (const z of [-0.2, 0.2]) {
    const fio = p(g, GEO.cyl, 0xe8dcc0, [0, 1.52, z], [0.01, 2 * W, 0.01], [0, 0, Math.PI / 2]);
    fio.userData.noOutline = true;
  }
  // roupas penduradas no fio da frente
  const roupas: [number, number, number, number][] = [[-1.0, 0.45, 0.55, 0xcb4a31], [-0.35, 0.5, 0.42, 0x7fb4d8], [0.25, 0.42, 0.62, 0xfdf8ea], [0.85, 0.5, 0.45, 0xf2b632]];
  for (const [x, w, h, cor] of roupas) {
    p(g, GEO.box, cor, [x, 1.5 - h / 2, 0.2], [w, h, 0.04]);
    for (const l of [-1, 1]) p(g, GEO.box, COR.madeira, [x + (l * w) / 2.6, 1.53, 0.2], [0.04, 0.09, 0.05]);
  }
  p(g, GEO.box, 0x4f6ea8, [0.4, 1.25, -0.2], [0.5, 0.5, 0.04]);
  return bake(g, CONTORNO_FINO);
}

export function enfeiteCasinha(): THREE.Object3D {
  const g = new THREE.Group();
  p(g, GEO.box, COR.madeiraEscura, [0, 0.9, 0], [0.1, 1.8, 0.1]);
  p(g, GEO.box, COR.madeiraClara, [0, 1.95, 0], [0.5, 0.45, 0.42]);
  const furo = p(g, GEO.cyl16, 0x3a2a20, [0, 2.0, 0.21], [0.08, 0.03, 0.08], [Math.PI / 2, 0, 0]);
  furo.userData.noOutline = true;
  p(g, GEO.cyl, COR.madeiraEscura, [0, 1.86, 0.28], [0.015, 0.14, 0.015], [Math.PI / 2, 0, 0]);
  const t = new THREE.Group();
  t.rotation.y = Math.PI / 2;
  aguas(t, 0.34, 2.12, 0, 2.38, 0, 0.6, COR.vermelho, COR.vermelhoEscuro, 1);
  g.add(t);
  // passarinho no poleiro
  p(g, GEO.sph, 0x7fb4d8, [0.12, 1.98, 0.38], [0.07, 0.06, 0.08]);
  p(g, GEO.sph, 0x7fb4d8, [0.12, 2.06, 0.42], [0.045, 0.045, 0.045]);
  p(g, GEO.cone, COR.bico, [0.12, 2.06, 0.48], [0.015, 0.04, 0.015], [Math.PI / 2, 0, 0]);
  return bake(g, CONTORNO_FINO);
}

export function enfeiteCarrinho(): THREE.Object3D {
  const g = new THREE.Group();
  p(g, GEO.cyl16, COR.madeiraEscura, [0, 0.2, 0.62], [0.2, 0.08, 0.2], [0, 0, Math.PI / 2]);
  p(g, torno([[0.3, 0], [0.45, 0.32], [0, 0.32]], 4), COR.vermelho, [0, 0.3, 0], [1.1, 1, 1.5], [0, Math.PI / 4, 0]);
  for (const x of [-0.25, 0.25]) {
    p(g, GEO.box, COR.madeira, [x, 0.38, -0.55], [0.06, 0.06, 0.9], [-0.25, 0, 0]);
    p(g, GEO.box, COR.madeiraEscura, [x, 0.15, -0.25], [0.06, 0.3, 0.06]);
  }
  for (const [x, z, r] of [[-0.12, 0.1, 0.2], [0.15, -0.1, 0.18], [0.05, 0.3, 0.16]]) {
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      p(g, GEO.sph, j % 2 ? 0xf2902a : 0xe9801f, [x + Math.cos(a) * r * 0.5, 0.66, z + Math.sin(a) * r * 0.5], [r * 0.6, r * 0.75, r * 0.6]);
    }
    p(g, GEO.cyl, 0x6f8a3a, [x, 0.66 + r * 0.8, z], [0.025, 0.08, 0.025]);
  }
  return bake(g, CONTORNO_FINO);
}

/** Pedras chatas espalhadas pelos pontos (x, z), relativas ao grupo. */
export function enfeiteCaminho(pts: [number, number][]): THREE.Object3D {
  const g = new THREE.Group();
  pts.forEach(([x, z], j) => {
    const s = 0.75 + ((j * 7) % 5) * 0.08;
    p(g, mancha(0.32 * s, 0.24 * s, 0.07, 0.2), j % 3 ? COR.pedra : 0xcfc8b6, [x, 0.02, z], [1, 1, 1], [0, j * 1.3, 0]);
  });
  return bake(g, CONTORNO_FINO);
}

/** Bandeirinhas: mastros nos pontos e fios entre eles, cada fio com bandeirinhas de cor. */
export function enfeiteBandeirinhas(pts: [number, number][], alto = 2.4): THREE.Object3D {
  const g = new THREE.Group();
  const cores = [0xcb4a31, 0xf2b632, 0x4b9a46, 0x7fb4d8, 0xf29ab4, 0xfdf8ea];
  for (const [x, z] of pts) p(g, GEO.cyl, COR.madeiraEscura, [x, alto / 2, z], [0.06, alto, 0.06]);
  let q = 0;
  for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, az] = pts[k];
    const [bx, bz] = pts[k + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const ang = Math.atan2(bz - az, bx - ax);
    const n = Math.floor(len / 0.4);
    let px = ax;
    let pz = az;
    let py = alto - 0.1;
    for (let j = 1; j <= n; j++) {
      const t = j / n;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      const y = alto - 0.1 - Math.sin(Math.PI * t) * 0.45;
      const seg = Math.hypot(x - px, y - py, z - pz);
      const fio = new THREE.Mesh(GEO.cyl, col(0x3a2a20));
      fio.position.set((x + px) / 2, (y + py) / 2, (z + pz) / 2);
      fio.scale.set(0.012, seg, 0.012);
      fio.lookAt(x, y, z);
      fio.rotateX(Math.PI / 2);
      fio.userData.noOutline = true;
      g.add(fio);
      if (j < n) {
        p(g, GEO.cone, cores[q++ % cores.length], [x, y - 0.14, z], [0.13, 0.24, 0.03], [Math.PI, -ang, 0]);
      }
      px = x;
      py = y;
      pz = z;
    }
  }
  return bake(g, CONTORNO_FINO);
}

/** Fogueira de festa: lenha em pirâmide e o fogo (o fogo à parte, para tremer). */
export function enfeiteFogueira(): { o: THREE.Group; fogo: THREE.Object3D } {
  const o = new THREE.Group();
  const g = new THREE.Group();
  for (let j = 0; j < 8; j++) {
    const a = j * 0.785;
    p(g, GEO.ico, j % 2 ? COR.pedraEscura : COR.pedra, [Math.cos(a) * 0.75, 0.08, Math.sin(a) * 0.75], [0.16, 0.1, 0.13], [0, a, 0]);
  }
  for (let j = 0; j < 7; j++) {
    const a = j * 0.9;
    const tora = new THREE.Group();
    tora.rotation.y = a;
    tora.rotation.z = 0.55;
    p(tora, GEO.cyl, j % 2 ? COR.tronco : COR.madeiraEscura, [0, 0.55, 0], [0.07, 1.25, 0.07]);
    g.add(tora);
  }
  o.add(bake(g, CONTORNO_FINO));
  const f = new THREE.Group();
  p(f, GEO.cone, 0xe5412d, [0, 0.45, 0], [0.32, 0.9, 0.32]);
  p(f, GEO.cone, 0xf2902a, [0.06, 0.4, 0.06], [0.22, 0.7, 0.22]);
  p(f, GEO.cone, 0xf7d23e, [0, 0.32, 0.1], [0.12, 0.45, 0.12]);
  const fogo = bake(f, CONTORNO_FINO);
  fogo.position.y = 0.3;
  o.add(fogo);
  return { o, fogo };
}

/** Cata-vento: mastro alto com a cauda e o rotor (girando em z). */
export function enfeiteCatavento(): { o: THREE.Group; rotor: THREE.Object3D } {
  const o = new THREE.Group();
  const g = new THREE.Group();
  for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) p(g, GEO.cyl, COR.madeiraEscura, [x * 0.5, 1.4, z * 0.5], [0.04, 2.8, 0.04], [z * 0.2, 0, -x * 0.2]);
  for (const y of [0.7, 1.5, 2.2]) p(g, GEO.box, COR.madeira, [0, y, 0], [0.5 - y * 0.12, 0.05, 0.5 - y * 0.12]);
  p(g, GEO.box, COR.madeiraEscura, [0, 2.95, -0.3], [0.06, 0.06, 0.9]);
  p(g, GEO.box, COR.vermelho, [0, 3.0, -0.78], [0.04, 0.4, 0.35]);
  o.add(bake(g, CONTORNO_FINO));
  const r = new THREE.Group();
  p(r, GEO.sph, COR.madeiraEscura, [0, 0, 0], [0.1, 0.1, 0.1]);
  for (let k = 0; k < 6; k++) {
    const pa = new THREE.Group();
    pa.rotation.z = (k * Math.PI) / 3;
    p(pa, GEO.box, k % 2 ? COR.branco : COR.vermelho, [0, 0.38, 0], [0.16, 0.6, 0.03], [0, 0.4, 0]);
    r.add(pa);
  }
  const rotor = bake(r, CONTORNO_FINO, false);
  rotor.position.set(0, 2.95, 0.2);
  o.add(rotor);
  return { o, rotor };
}
