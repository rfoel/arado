// O céu da roça: o sol (e a lua) andando pelo dia do jogo (R.horaDoJogo), a cor do céu, da névoa e da luz, e a
// chuva. Só enfeite: quem decide se chove é o save (src/rules.ts); aqui só se desenha.
import * as THREE from 'three';
import { horaDoJogo } from './rules';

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

const NOITE = { topo: 0x1d2c55, horizonte: 0x3f5384, luz: 0x8ea6ea, forca: 0.6, luzCeu: 0x7f95d4, ambiente: 0.75 };
const DIA = { topo: 0x7cc3e8, horizonte: 0xe6f0d8, luz: 0xfff0d0, forca: 2.3, luzCeu: 0xfff1dc, ambiente: 1.3 };
const MOMENTOS: Momento[] = [
  { h: 0, ...NOITE },
  { h: 0.2, ...NOITE },
  { h: 0.25, topo: 0x5a6fa0, horizonte: 0xf3a67f, luz: 0xff9a5c, forca: 1.1, luzCeu: 0xf2b48e, ambiente: 0.95 },
  { h: 0.3, topo: 0x86b9df, horizonte: 0xffd29a, luz: 0xffbf7a, forca: 1.8, luzCeu: 0xffd9b0, ambiente: 1.1 },
  { h: 0.37, ...DIA },
  { h: 0.63, ...DIA },
  { h: 0.7, topo: 0x7aa6d6, horizonte: 0xffc58a, luz: 0xffad62, forca: 1.8, luzCeu: 0xffcfa0, ambiente: 1.1 },
  { h: 0.75, topo: 0x4f5f95, horizonte: 0xec8a6c, luz: 0xff8650, forca: 1.1, luzCeu: 0xe9a08a, ambiente: 0.95 },
  { h: 0.8, ...NOITE },
  { h: 1, ...NOITE },
];
/** Cinza da chuva, misturado nas cores conforme a força dela. */
const CHUVOSO = new THREE.Color(0x8d99a6);

const cor = new THREE.Color();
const c2 = new THREE.Color();
function misturar(a: number, b: number, k: number, chuva: number): THREE.Color {
  return cor.set(a).lerp(c2.set(b), k).lerp(CHUVOSO, chuva * 0.55);
}

const hex = (c: THREE.Color) => `#${c.getHexString()}`;

export class Ceu {
  /** Força da chuva agora (0 a 1); vai devagar até o alvo. */
  private chuva = 0;
  private alvo = 0;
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
    this.disco = new THREE.Mesh(new THREE.SphereGeometry(4.5, 24, 12), new THREE.MeshBasicMaterial({ color: 0xffe7a0, ...fundo }));
    this.lua = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 12), new THREE.MeshBasicMaterial({ color: 0xf1f0e4, ...fundo }));
    scene.add(this.disco, this.lua);

    const n = reduzido ? 250 : 900;
    this.pos = new Float32Array(n * 6);
    for (let k = 0; k < n; k++) this.soltarGota(k, Math.random() * 16);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.gotas = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xd6e6f5, transparent: true, opacity: 0 }));
    this.gotas.frustumCulled = false;
    this.gotas.visible = false;
    scene.add(this.gotas);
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
    this.sol.color.copy(misturar(a.luz, b.luz, k, ch));
    this.sol.intensity = lerp(a.forca, b.forca) * (1 - ch * 0.55);
    this.hemi.intensity = lerp(a.ambiente, b.ambiente) * (1 - ch * 0.15);
    this.hemi.color.copy(misturar(a.luzCeu, b.luzCeu, k, ch));

    const astro = dia ? this.disco : this.lua;
    const outro = dia ? this.lua : this.disco;
    outro.visible = false;
    astro.visible = ch < 0.8;
    astro.position.copy(dir).multiplyScalar(85);
    (astro.material as THREE.MeshBasicMaterial).opacity = 1 - ch;
    (astro.material as THREE.MeshBasicMaterial).transparent = ch > 0;

    const horizonte = misturar(a.horizonte, b.horizonte, k, ch).clone();
    (this.scene.fog as THREE.Fog).color.copy(horizonte);
    const topo = misturar(a.topo, b.topo, k, ch).clone();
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
