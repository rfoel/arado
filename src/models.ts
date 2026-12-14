// Modelos do sítio, montados com formas simples e cores chapadas (col) e "assados" com bake para poucos desenhos
// por quadro. Unidades: um canteiro tem TILE de lado; as plantas saem com a base em y = 0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bake, col, outlineMat, proto, texMat } from './toon';
import type { CropId } from './rules';

export const TILE = 1.55;
export const PITCH = 1.75;
/** altura de onde as plantas saem (topo dos sulcos) */
export const SOLO = 0.19;

export const CONTORNO = outlineMat(0x2b2118, 0.024);
const CONTORNO_FINO = outlineMat(0x2b2118, 0.012);

const GEO = {
  sph: new THREE.SphereGeometry(1, 16, 12),
  ico: new THREE.IcosahedronGeometry(1, 3),
  cap: new THREE.CapsuleGeometry(0.5, 1, 4, 10),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 8),
  cone: new THREE.ConeGeometry(1, 1, 8),
  box: new THREE.BoxGeometry(1, 1, 1),
};

type V3 = [number, number, number];

const caixas = new Map<string, THREE.BufferGeometry>();
/** Caixa de quinas redondas no tamanho certo (escalar uma caixa unitária deformaria o arredondado). */
function caixa(w: number, h: number, d: number): THREE.BufferGeometry {
  const k = `${w}|${h}|${d}`;
  let g = caixas.get(k);
  if (!g) caixas.set(k, (g = new RoundedBoxGeometry(w, h, d, 3, Math.min(0.2, (Math.min(w, h, d) / 2) * 0.85))));
  return g;
}

/** Placa de cantos bem redondos vista de cima (canteiros, terra, caminho), com a borda de cima boleada. */
export function placa(w: number, d: number, h: number, r: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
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
  const b = Math.min(0.05, h * 0.4);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelSegments: 3, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -h / 2 + b, 0);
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

/** Folha achatada saindo de (0, y, 0), virada para o ângulo `a` e inclinada `tilt` da vertical. */
function folha(g: THREE.Object3D, a: number, tilt: number, len: number, larg: number, y: number, cor: number) {
  const piv = new THREE.Group();
  piv.position.y = y;
  piv.rotation.y = a;
  const sub = new THREE.Group();
  sub.rotation.x = tilt;
  piv.add(sub);
  p(sub, GEO.sph, cor, [0, len / 2, 0], [larg, len / 2, larg * 0.32]);
  g.add(piv);
  return piv;
}

function prisma(w: number, h: number, len: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const t = 0.16;
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(t * (w / 2) / h, h - t);
  s.quadraticCurveTo(0, h + t * 0.4, -t * (w / 2) / h, h - t);
  s.closePath();
  const b = Math.min(0.08, len / 4);
  const g = new THREE.ExtrudeGeometry(s, { depth: len - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -len / 2 + b);
  return g;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

// ---------- plantas ----------

const K = [0.35, 0.55, 0.8, 1];

function broto(g: THREE.Group) {
  p(g, GEO.cyl, 0x6cbf45, [0, 0.05, 0], [0.014, 0.1, 0.014]);
  folha(g, 0, 1.1, 0.13, 0.055, 0.08, 0x7fd14f);
  folha(g, Math.PI, 1.1, 0.13, 0.055, 0.08, 0x8fdc5a);
}

const PLANTAS: Record<CropId, (g: THREE.Group, s: number) => void> = {
  alface(g, s) {
    const k = K[s];
    for (let j = 0; j < 6; j++) folha(g, (j * Math.PI) / 3, 1.2, 0.22 * k, 0.14 * k, 0.02, 0x8fd457);
    for (let j = 0; j < 4; j++) folha(g, (j * Math.PI) / 2 + 0.4, 0.55, 0.17 * k, 0.12 * k, 0.03, 0xa9e070);
    p(g, GEO.sph, 0xc8ec8e, [0, 0.09 * k, 0], [0.09 * k, 0.08 * k, 0.09 * k]);
  },
  cenoura(g, s) {
    const k = K[s];
    const n = s === 1 ? 3 : 5;
    for (let j = 0; j < n; j++) folha(g, (j * 2 * Math.PI) / n, 0.35, 0.34 * k, 0.04, 0.02, 0x4fae3a);
    if (s >= 2) {
      p(g, GEO.cone, 0xf07f22, [0, -0.02, 0], [0.06 * k + 0.01, 0.24, 0.06 * k + 0.01], [Math.PI, 0, 0]);
    }
  },
  milho(g, s) {
    const h = [0, 0.5, 0.9, 1.3][s];
    p(g, GEO.cyl, 0x6aa83c, [0, h / 2, 0], [0.035, h, 0.035]);
    const n = s * 2 + 1;
    for (let j = 0; j < n; j++) folha(g, j * 2.4, 0.95 - j * 0.04, 0.22 + 0.2 * (h / 1.3), 0.06, h * (0.12 + (j / n) * 0.6), 0x7cc24a);
    if (s >= 2) for (let j = 0; j < 4; j++) folha(g, j * 1.57, 0.5, 0.14, 0.015, h - 0.02, 0xd8b45a);
    if (s === 3) {
      const piv = new THREE.Group();
      piv.position.y = h * 0.55;
      piv.rotation.z = -0.4;
      p(piv, GEO.sph, 0xf5cd3c, [0.05, 0.12, 0], [0.065, 0.15, 0.065]);
      p(piv, GEO.sph, 0x8fcf5a, [0.03, 0.08, 0.03], [0.05, 0.14, 0.03], [0.2, 0, -0.2]);
      p(piv, GEO.sph, 0x8fcf5a, [0.07, 0.08, -0.03], [0.05, 0.14, 0.03], [-0.2, 0, 0.2]);
      g.add(piv);
    }
  },
  tomate(g, s) {
    const k = K[s];
    p(g, GEO.ico, 0x4e9a36, [0, 0.2 * k, 0], [0.22 * k, 0.2 * k, 0.22 * k]);
    p(g, GEO.ico, 0x5aa83e, [0.1 * k, 0.34 * k, 0.05 * k], [0.16 * k, 0.15 * k, 0.16 * k]);
    p(g, GEO.ico, 0x478f31, [-0.09 * k, 0.32 * k, -0.06 * k], [0.15 * k, 0.14 * k, 0.15 * k]);
    if (s >= 2) {
      const n = s === 3 ? 6 : 3;
      const cor = s === 3 ? 0xe5392b : 0x9fd062;
      const r = s === 3 ? 0.065 : 0.045;
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * Math.PI) / n + 0.3;
        p(g, GEO.sph, cor, [Math.cos(a) * 0.19, 0.12 + (j % 3) * 0.1, Math.sin(a) * 0.19], [r, r, r]);
      }
    }
  },
  morango(g, s) {
    const k = K[s];
    for (let j = 0; j < 5; j++) folha(g, j * 1.26, 1.25, 0.18 * k, 0.13 * k, 0.02, 0x4f9e37);
    if (s === 2) for (let j = 0; j < 3; j++) p(g, GEO.sph, 0xffffff, [Math.cos(j * 2.1) * 0.08, 0.09, Math.sin(j * 2.1) * 0.08], [0.035, 0.02, 0.035]);
    if (s === 3)
      for (let j = 0; j < 4; j++) {
        const a = j * 1.57 + 0.4;
        const x = Math.cos(a) * 0.15;
        const z = Math.sin(a) * 0.15;
        p(g, GEO.cone, 0xe0304a, [x, 0.06, z], [0.05, 0.1, 0.05], [Math.PI, 0, 0]);
        p(g, GEO.sph, 0x4f9e37, [x, 0.11, z], [0.04, 0.015, 0.04]);
      }
  },
  abobora(g, s) {
    const n = s === 1 ? 3 : 5;
    for (let j = 0; j < n; j++) folha(g, (j * 2 * Math.PI) / n + 0.3, 1.25, 0.32 * K[s], 0.22 * K[s], 0.02, j % 2 ? 0x5aa53a : 0x67b244);
    if (s === 2) p(g, GEO.sph, 0xd6c24a, [0, 0.11, 0.12], [0.15, 0.11, 0.15]);
    if (s === 3) {
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4;
        p(g, GEO.sph, j % 2 ? 0xf08a24 : 0xe87d1c, [Math.cos(a) * 0.14, 0.22, 0.08 + Math.sin(a) * 0.14], [0.17, 0.21, 0.17], [0, -a, 0]);
      }
      p(g, GEO.cyl, 0x6b4a2a, [0.02, 0.45, 0.08], [0.035, 0.12, 0.035], [0, 0, 0.35]);
    }
  },
  girassol(g, s) {
    const h = [0, 0.45, 0.9, 1.35][s];
    p(g, GEO.cyl, 0x5c9a34, [0, h / 2, 0], [0.03, h, 0.03]);
    for (let j = 0; j < s * 2; j++) folha(g, j * 2.6, 1.0, 0.22, 0.12, h * (0.2 + j * 0.15), 0x6cb446);
    if (s === 2) p(g, GEO.sph, 0x6aa83c, [0, h, 0], [0.08, 0.08, 0.08]);
    if (s === 3) {
      const cab = new THREE.Group();
      cab.position.set(0, h, 0.03);
      cab.rotation.x = -0.45;
      p(cab, GEO.cyl, 0x5a3818, [0, 0, 0.02], [0.15, 0.06, 0.15], [Math.PI / 2, 0, 0]);
      for (let j = 0; j < 12; j++) {
        const a = (j * 2 * Math.PI) / 12;
        p(cab, GEO.sph, j % 2 ? 0xf7c51e : 0xf2b01a, [Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0], [0.05, 0.11, 0.02], [0, 0, a - Math.PI / 2]);
      }
      g.add(cab);
    }
  },
  melancia(g, s) {
    const n = s === 1 ? 3 : 5;
    for (let j = 0; j < n; j++) folha(g, (j * 2 * Math.PI) / n, 1.3, 0.3 * K[s], 0.18 * K[s], 0.02, j % 2 ? 0x4f9e37 : 0x5aa53a);
    if (s === 2) p(g, GEO.sph, 0x4f9c45, [0.05, 0.1, 0.1], [0.12, 0.1, 0.15]);
    if (s === 3) p(g, GEO.sph, texMat(listras()), [0, 0.24, 0.05], [0.32, 0.25, 0.42], [0, 0.5, 0]);
  },
};

let listrasTex: THREE.Texture | null = null;
function listras(): THREE.Texture {
  if (listrasTex) return listrasTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#5aa64c';
  x.fillRect(0, 0, 128, 128);
  x.strokeStyle = '#25632a';
  x.lineWidth = 7;
  for (let k = 0; k < 10; k++) {
    x.beginPath();
    for (let y = 0; y <= 128; y += 8) x.lineTo(k * 12.8 + 6 + Math.sin(y / 9 + k) * 2.5, y);
    x.stroke();
  }
  listrasTex = new THREE.CanvasTexture(c);
  listrasTex.colorSpace = THREE.SRGBColorSpace;
  return listrasTex;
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
  morango: G3,
  milho: G2,
  tomate: G2,
  girassol: G2,
  abobora: [[0, 0]],
  melancia: [[0, 0]],
};
/** plantas que olham para a câmera (não giram à toa) */
const DE_FRENTE: Partial<Record<CropId, boolean>> = { girassol: true, abobora: true, melancia: true };

/** O canteiro cheio de uma cultura num estágio. */
export function cultura(id: CropId, s: number): THREE.Object3D {
  return proto(`${id}:${s}`, 3, () => {
    const g = new THREE.Group();
    const pos = s === 0 && LAYOUT[id].length === 1 ? G2 : LAYOUT[id];
    for (const [x, z] of pos) {
      const pl = planta(id, s);
      pl.position.set(x + rnd(-0.04, 0.04), 0, z + rnd(-0.04, 0.04));
      pl.rotation.y = DE_FRENTE[id] ? rnd(-0.35, 0.35) : rnd(0, Math.PI * 2);
      pl.scale.setScalar(rnd(0.9, 1.08));
      g.add(pl);
    }
    return bake(g, CONTORNO_FINO);
  });
}

// ---------- canteiros ----------

export function canteiro(tipo: 'mato' | 'grama' | 'arado' | 'plantado'): THREE.Object3D {
  return proto(`tile:${tipo}`, tipo === 'mato' ? 4 : 1, () => {
    const g = new THREE.Group();
    if (tipo === 'grama') {
      p(g, placa(TILE, TILE, 0.12, 0.28), 0x93cf5e, [0, 0.06, 0], [1, 1, 1]);
      for (let j = 0; j < 6; j++) p(g, GEO.sph, 0x7bbd4a, [rnd(-0.55, 0.55), 0.13, rnd(-0.55, 0.55)], [0.07, 0.05, 0.07]);
    } else if (tipo === 'mato') {
      p(g, placa(TILE, TILE, 0.1, 0.28), 0x7cb34c, [0, 0.05, 0], [1, 1, 1]);
      for (let j = 0; j < 9; j++) {
        const x = rnd(-0.6, 0.6);
        const z = rnd(-0.6, 0.6);
        const h = rnd(0.25, 0.45);
        p(g, GEO.cap, j % 2 ? 0x6aa53f : 0x5e9a38, [x, 0.1 + h / 2, z], [0.11, h * 0.6, 0.11], [rnd(-0.25, 0.25), 0, rnd(-0.25, 0.25)]);
      }
      p(g, GEO.ico, 0xa9a39a, [rnd(-0.5, 0.5), 0.14, rnd(-0.5, 0.5)], [0.16, 0.1, 0.13], [0, rnd(0, 3), 0]);
      if (Math.random() < 0.6) p(g, GEO.ico, 0x5fa043, [rnd(-0.4, 0.4), 0.22, rnd(-0.4, 0.4)], [0.24, 0.18, 0.24]);
    } else {
      const solo = tipo === 'plantado' ? 0x84552f : 0x9a6a40;
      const sulco = tipo === 'plantado' ? 0x6f4426 : 0x845632;
      p(g, placa(TILE, TILE, 0.14, 0.28), solo, [0, 0.07, 0], [1, 1, 1]);
      for (const z of [-0.45, 0, 0.45]) p(g, GEO.cap, sulco, [0, 0.15, z], [0.13, TILE * 0.44, 0.27], [0, 0, Math.PI / 2]);
    }
    return bake(g, CONTORNO);
  });
}

// ---------- cenário ----------

export function casa(): THREE.Object3D {
  const g = new THREE.Group();
  p(g, GEO.box, 0xf3e3c3, [0, 0.9, 0], [3.2, 1.8, 2.6]);
  p(g, GEO.box, 0xc9b48c, [0, 0.08, 0], [3.3, 0.16, 2.7]);
  const telhado = new THREE.Mesh(prisma(3.1, 1.3, 3.7), col(0xc9553b));
  telhado.rotation.y = Math.PI / 2;
  telhado.position.y = 1.8;
  g.add(telhado);
  p(g, GEO.box, 0xa04434, [0.85, 2.4, -0.35], [0.35, 0.9, 0.35]);
  p(g, GEO.box, 0x8a5a35, [0, 0.6, 1.31], [0.62, 1.1, 0.06]);
  p(g, GEO.sph, 0xe0b040, [0.2, 0.6, 1.35], [0.04, 0.04, 0.04]);
  for (const x of [-1, 1]) {
    p(g, GEO.box, 0xffffff, [x, 1.05, 1.31], [0.66, 0.6, 0.05]);
    p(g, GEO.box, 0x9fd3e6, [x, 1.05, 1.33], [0.52, 0.46, 0.04]);
    p(g, GEO.box, 0x3f7fa6, [x - 0.38, 1.05, 1.33], [0.12, 0.62, 0.06]);
    p(g, GEO.box, 0x3f7fa6, [x + 0.38, 1.05, 1.33], [0.12, 0.62, 0.06]);
  }
  return bake(g, CONTORNO);
}

export function celeiro(): THREE.Object3D {
  const g = new THREE.Group();
  p(g, GEO.box, 0xb73a30, [0, 1.2, 0], [3.4, 2.4, 3]);
  const telhado = new THREE.Mesh(prisma(3.7, 1.5, 3.6), col(0x5d4a43));
  telhado.position.y = 2.4;
  g.add(telhado);
  const tri = new THREE.Mesh(prisma(3.4, 1.35, 0.1), col(0xb73a30));
  tri.position.set(0, 2.4, 1.46);
  g.add(tri);
  p(g, GEO.box, 0x8f2a22, [0, 0.85, 1.51], [1.5, 1.7, 0.05]);
  for (const r of [0.85, -0.85]) p(g, GEO.box, 0xffffff, [0, 0.85, 1.55], [0.1, 2.15, 0.04], [0, 0, r]);
  for (const [x, y, w, h] of [[0, 1.72, 1.7, 0.12], [-0.8, 0.85, 0.12, 1.8], [0.8, 0.85, 0.12, 1.8]] as const)
    p(g, GEO.box, 0xffffff, [x, y, 1.56], [w, h, 0.05]);
  p(g, GEO.box, 0xffffff, [0, 2.95, 1.52], [0.6, 0.5, 0.05]);
  p(g, GEO.box, 0x3a2a22, [0, 2.95, 1.54], [0.45, 0.36, 0.04]);
  return bake(g, CONTORNO);
}

export function arvore(): THREE.Object3D {
  return proto('arvore', 4, () => {
    const g = new THREE.Group();
    const h = rnd(1, 1.5);
    p(g, GEO.cyl, 0x8a5a35, [0, h / 2, 0], [0.2, h, 0.2]);
    const n = 3 + Math.floor(Math.random() * 2);
    for (let j = 0; j < n; j++) {
      const r = rnd(0.7, 1);
      p(g, GEO.ico, j % 2 ? 0x5fae47 : 0x6cbb4f, [rnd(-0.5, 0.5), h + 0.5 + rnd(0, 0.7), rnd(-0.5, 0.5)], [r, r * 0.9, r]);
    }
    if (Math.random() < 0.5) for (let j = 0; j < 4; j++) p(g, GEO.sph, 0xf28a2a, [rnd(-0.8, 0.8), h + rnd(0.3, 1.1), rnd(0.4, 0.9)], [0.1, 0.1, 0.1]);
    return bake(g, CONTORNO);
  });
}

export function arbusto(): THREE.Object3D {
  return proto('arbusto', 3, () => {
    const g = new THREE.Group();
    for (let j = 0; j < 3; j++) p(g, GEO.ico, j % 2 ? 0x5fa043 : 0x6cb04c, [rnd(-0.3, 0.3), 0.3, rnd(-0.3, 0.3)], [0.4, 0.32, 0.4]);
    return bake(g, CONTORNO);
  });
}

/** Cerca em volta da roça, com uma abertura na frente. */
export function cerca(meiaL: number, meiaP: number, abertura: number): THREE.Object3D {
  const g = new THREE.Group();
  const madeira = 0xc89a62;
  const lado = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / 1.3));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      p(g, GEO.box, madeira, [x0 + (x1 - x0) * t, 0.4, z0 + (z1 - z0) * t], [0.14, 0.8, 0.14]);
    }
    const ang = Math.atan2(x1 - x0, z1 - z0);
    for (const y of [0.32, 0.6]) p(g, GEO.box, 0xd9ad74, [(x0 + x1) / 2, y, (z0 + z1) / 2], [0.06, 0.1, len], [0, ang, 0]);
  };
  lado(-meiaL, -meiaP, meiaL, -meiaP);
  lado(-meiaL, -meiaP, -meiaL, meiaP);
  lado(meiaL, -meiaP, meiaL, meiaP);
  lado(-meiaL, meiaP, -abertura / 2, meiaP);
  lado(abertura / 2, meiaP, meiaL, meiaP);
  return bake(g, CONTORNO);
}

export function nuvem(): THREE.Object3D {
  const g = new THREE.Group();
  const n = 3 + Math.floor(Math.random() * 3);
  for (let j = 0; j < n; j++) {
    const r = rnd(1, 1.8);
    p(g, GEO.sph, 0xffffff, [j * 1.3 - n * 0.6, rnd(0, 0.5), rnd(-0.6, 0.6)], [r, r * 0.75, r]);
  }
  const b = bake(g);
  b.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = false;
  });
  return b;
}

export function lago(): THREE.Object3D {
  const g = new THREE.Group();
  const agua = new THREE.Mesh(new THREE.CircleGeometry(1, 28), col(0x7cc6e6));
  agua.rotation.x = -Math.PI / 2;
  agua.scale.set(2.6, 1.8, 1);
  agua.position.y = 0.03;
  agua.userData.noOutline = true;
  g.add(agua);
  for (let j = 0; j < 14; j++) {
    const a = (j / 14) * Math.PI * 2;
    p(g, GEO.ico, j % 3 ? 0xb5ada2 : 0x9d958a, [Math.cos(a) * 2.7, 0.06, Math.sin(a) * 1.9], [rnd(0.22, 0.32), 0.14, rnd(0.2, 0.3)]);
  }
  for (const [x, z] of [[-1.6, 0.6], [1.2, -0.7]]) {
    const v = p(g, GEO.cyl, 0x5fae47, [x, 0.05, z], [0.32, 0.02, 0.32]);
    v.userData.noOutline = true;
  }
  return bake(g, CONTORNO);
}

/** Brilhinho que gira em cima do canteiro pronto. */
export function brilho(): THREE.Object3D {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: 0xfff3a0 });
  for (let j = 0; j < 3; j++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), m);
    const a = (j * Math.PI * 2) / 3;
    s.position.set(Math.cos(a) * 0.6, 0.9 + j * 0.12, Math.sin(a) * 0.6);
    g.add(s);
  }
  return g;
}

/** Moldura que marca o canteiro sob o cursor. */
export function moldura(): THREE.Object3D {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
  const anel = new THREE.Shape();
  const furo = new THREE.Path();
  const ret = (sh: THREE.Path, l: number, r: number) => {
    const a = l / 2;
    sh.moveTo(-a + r, -a);
    sh.lineTo(a - r, -a);
    sh.quadraticCurveTo(a, -a, a, -a + r);
    sh.lineTo(a, a - r);
    sh.quadraticCurveTo(a, a, a - r, a);
    sh.lineTo(-a + r, a);
    sh.quadraticCurveTo(-a, a, -a, a - r);
    sh.lineTo(-a, -a + r);
    sh.quadraticCurveTo(-a, -a, -a + r, -a);
  };
  ret(anel, TILE + 0.16, 0.34);
  ret(furo, TILE + 0.02, 0.27);
  anel.holes.push(furo);
  const geo = new THREE.ShapeGeometry(anel, 10);
  geo.rotateX(-Math.PI / 2);
  g.add(new THREE.Mesh(geo, m));
  return g;
}
