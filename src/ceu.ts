// O céu da roça: o sol (e a lua) andando pelo dia do jogo (R.horaDoJogo), a cor do céu, da névoa e da luz, e a
// chuva. Só enfeite: quem decide se chove é o save (src/rules.ts); aqui só se desenha.
import * as THREE from 'three';
import { horaDoJogo } from './rules';
import { TINTA } from './toon';

/**
 * Um momento do dia: cor do alto do céu, do horizonte (e da névoa), da luz direta (sol ou lua), da luz que vem do céu
 * (ambiente) e as intensidades.
 */
interface Momento {
  h: number;
  topo: number;
  horizonte: number;
  luz: number;
  forca: number;
  luzCeu: number;
  ambiente: number;
}

// De dia o céu é o papel amarelado da ilustração; a noite é azul de tinta.
const NOITE = { topo: 0x252f58, horizonte: 0x4a5a8c, luz: 0x9db2ee, forca: 0.35, luzCeu: 0x8a9ed8, ambiente: 1.26 };
const DIA = { topo: 0xf5d57a, horizonte: 0xfbe8ae, luz: 0xfff3d6, forca: 1.1, luzCeu: 0xfff4de, ambiente: 2.13 };
const MOMENTOS: Momento[] = [
  { h: 0, ...NOITE },
  { h: 0.2, ...NOITE },
  { h: 0.25, topo: 0x7a6f9a, horizonte: 0xf3a67f, luz: 0xff9a5c, forca: 0.55, luzCeu: 0xf2b48e, ambiente: 1.5 },
  { h: 0.3, topo: 0xf2b872, horizonte: 0xfbd79a, luz: 0xffc587, forca: 0.9, luzCeu: 0xffdcb4, ambiente: 1.82 },
  { h: 0.37, ...DIA },
  { h: 0.63, ...DIA },
  { h: 0.7, topo: 0xf0a868, horizonte: 0xfbcb8e, luz: 0xffb06a, forca: 0.9, luzCeu: 0xffd2a4, ambiente: 1.82 },
  { h: 0.75, topo: 0x6a5f95, horizonte: 0xec8a6c, luz: 0xff8650, forca: 0.55, luzCeu: 0xe9a08a, ambiente: 1.5 },
  { h: 0.8, ...NOITE },
  { h: 1, ...NOITE },
];
/** Cinza da chuva, misturado nas cores conforme a força dela. */
const CHUVOSO = new THREE.Color(0x9a9c96);
/** Azul claro da geada, misturado do mesmo jeito. */
const GELADO = new THREE.Color(0xcfe6f5);

const cor = new THREE.Color();
const c2 = new THREE.Color();
function misturar(a: number, b: number, k: number, chuva: number, frio = 0): THREE.Color {
  return cor.set(a).lerp(c2.set(b), k).lerp(CHUVOSO, chuva * 0.55).lerp(GELADO, frio * 0.6);
}

const hex = (c: THREE.Color) => `#${c.getHexString()}`;

export class Ceu {
  /** Força da chuva agora (0 a 1); vai devagar até o alvo. */
  private chuva = 0;
  private alvo = 0;
  /** Força da geada agora (0 a 1) e o alvo. */
  private frio = 0;
  private alvoFrio = 0;
  private flocos: THREE.Points;
  private gotas: THREE.LineSegments;
  private pos: Float32Array;
  private disco: THREE.Mesh;
  private lua: THREE.Mesh;
  private desde = 0;
  private ultimoFundo = '';
  /** Hora fixa para depurar (arado.hora no console); null segue o relógio. */
  fixa: number | null = null;

  constructor(
    private scene: THREE.Scene,
    private sol: THREE.DirectionalLight,
    private hemi: THREE.HemisphereLight,
    private reduzido: boolean,
  ) {
    const fundo = { fog: false, depthWrite: false };
    this.disco = new THREE.Mesh(new THREE.SphereGeometry(4.5, 24, 12), new THREE.MeshBasicMaterial({ color: 0xfffbe6, ...fundo }));
    this.lua = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 12), new THREE.MeshBasicMaterial({ color: 0xf6f1dc, ...fundo }));
    // contorno de tinta nos astros
    const tinta = new THREE.MeshBasicMaterial({ color: TINTA, side: THREE.BackSide, ...fundo });
    for (const astro of [this.disco, this.lua]) {
      const aro = new THREE.Mesh(astro.geometry, tinta);
      aro.scale.setScalar(1.07);
      astro.add(aro);
    }
    scene.add(this.disco, this.lua);

    const n = reduzido ? 250 : 900;
    this.pos = new Float32Array(n * 6);
    for (let k = 0; k < n; k++) this.soltarGota(k, Math.random() * 16);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.gotas = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x6f8fa8, transparent: true, opacity: 0 }));
    this.gotas.frustumCulled = false;
    this.gotas.visible = false;
    scene.add(this.gotas);

    // flocos da geada: caem devagar por cima da roça
    const nf = reduzido ? 120 : 420;
    const pf = new Float32Array(nf * 3);
    for (let k = 0; k < nf; k++) pf.set([(Math.random() - 0.5) * 40, Math.random() * 14, (Math.random() - 0.5) * 36 + 2], k * 3);
    const gf = new THREE.BufferGeometry();
    gf.setAttribute('position', new THREE.BufferAttribute(pf, 3));
    this.flocos = new THREE.Points(gf, new THREE.PointsMaterial({ color: 0xffffff, size: 0.3, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.flocos.frustumCulled = false;
    this.flocos.visible = false;
    scene.add(this.flocos);
  }

  /** Quanto está geando: 0 nada, 1 geada. */
  gear(forca: number) {
    this.alvoFrio = forca;
  }

  /** Quanto chove: 0 nada, 1 temporal. */
  chover(forca: number) {
    this.alvo = forca;
  }

  private soltarGota(k: number, y: number) {
    const x = (Math.random() - 0.5) * 34;
    const z = (Math.random() - 0.5) * 30 + 2;
    const p = this.pos;
    p.set([x, y, z, x + 0.06, y + 0.55, z], k * 6);
  }

  quadro(dt: number, now: number) {
    this.chuva += (this.alvo - this.chuva) * Math.min(1, dt * 0.8);
    const ch = this.chuva;
    this.frio += (this.alvoFrio - this.frio) * Math.min(1, dt * 0.8);
    const fr = this.frio;
    const h = this.fixa ?? horaDoJogo(now);
    let i = 0;
    while (MOMENTOS[i + 1].h < h) i++;
    const a = MOMENTOS[i];
    const b = MOMENTOS[i + 1];
    const k = (h - a.h) / (b.h - a.h);
    const lerp = (x: number, y: number) => x + (y - x) * k;

    // o sol nasce a leste (x+), passa por trás da roça (z-) e se põe a oeste; de noite a lua faz o mesmo caminho
    const ang = (h - 0.25) * Math.PI * 2;
    const dia = Math.sin(ang) > -0.02;
    const arco = dia ? ang : ang + Math.PI;
    const dir = new THREE.Vector3(Math.cos(arco), Math.max(0.4, Math.sin(arco)), -0.55).normalize();
    this.sol.position.copy(dir).multiplyScalar(24);
    this.sol.color.copy(misturar(a.luz, b.luz, k, ch, fr));
    this.sol.intensity = lerp(a.forca, b.forca) * (1 - ch * 0.55);
    this.hemi.intensity = lerp(a.ambiente, b.ambiente) * (1 - ch * 0.15);
    this.hemi.color.copy(misturar(a.luzCeu, b.luzCeu, k, ch, fr));

    const astro = dia ? this.disco : this.lua;
    const outro = dia ? this.lua : this.disco;
    outro.visible = false;
    astro.visible = ch < 0.8;
    astro.position.copy(dir).multiplyScalar(85);
    (astro.material as THREE.MeshBasicMaterial).opacity = 1 - ch;
    (astro.material as THREE.MeshBasicMaterial).transparent = ch > 0;

    const horizonte = misturar(a.horizonte, b.horizonte, k, ch, fr).clone();
    (this.scene.fog as THREE.Fog).color.copy(horizonte);
    const topo = misturar(a.topo, b.topo, k, ch, fr).clone();
    // o céu é o fundo da página (o canvas é transparente); trocar o estilo a cada quadro pesa, então só de vez em quando
    this.desde += dt;
    if (this.desde > 0.25) {
      this.desde = 0;
      const meio = topo.clone().lerp(horizonte, 0.55);
      const fundo = `linear-gradient(${hex(topo)} 0%, ${hex(meio)} 40%, ${hex(horizonte)} 62%)`;
      if (fundo !== this.ultimoFundo) {
        document.body.style.background = fundo;
        this.ultimoFundo = fundo;
      }
    }

    // flocos caindo
    this.flocos.visible = fr > 0.02;
    if (this.flocos.visible) {
      (this.flocos.material as THREE.PointsMaterial).opacity = Math.min(0.9, fr);
      const q = this.flocos.geometry.attributes.position as THREE.BufferAttribute;
      const vel = (this.reduzido ? 0.5 : 1.3) * dt;
      for (let g = 0; g < q.count; g++) {
        let y = q.getY(g) - vel * (0.7 + (g % 5) * 0.15);
        if (y < 0) y = 14;
        q.setY(g, y);
        q.setX(g, q.getX(g) + Math.sin(now / 900 + g) * dt * 0.25);
      }
      q.needsUpdate = true;
    }

    // gotas caindo
    this.gotas.visible = ch > 0.02;
    if (this.gotas.visible) {
      (this.gotas.material as THREE.LineBasicMaterial).opacity = Math.min(0.7, ch * 0.9);
      const vel = (this.reduzido ? 6 : 22) * dt;
      const p = this.pos;
      const n = p.length / 6;
      // temporal mostra todas as gotas; chuva fraca, parte delas
      const vivas = Math.floor(n * Math.min(1, ch * 1.2));
      for (let g = 0; g < n; g++) {
        const o = g * 6;
        if (g >= vivas) {
          p[o + 1] = p[o + 4] = -10;
          continue;
        }
        if (p[o + 1] < 0) {
          this.soltarGota(g, 14 + Math.random() * 3);
          continue;
        }
        p[o + 1] -= vel;
        p[o + 4] -= vel;
        p[o] -= vel * 0.1;
        p[o + 3] -= vel * 0.1;
      }
      this.gotas.geometry.attributes.position.needsUpdate = true;
    }
  }
}
