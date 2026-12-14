// A cena 3D: chão, roça, cenário, câmera e efeitos. Não guarda regra nenhuma: recebe o Save e desenha.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { col } from './toon';
import { COLS, ROWS, estagio, type CropId, type Save } from './rules';
import { Ceu } from './ceu';
import * as M from './models';

const NEVOA = 0xfbe8ae;

interface Vista {
  g: THREE.Group;
  tile?: THREE.Object3D;
  tileKey?: string;
  crop?: THREE.Object3D;
  cropKey?: string;
  pronta: boolean;
  brilho?: THREE.Object3D;
  fase: number;
}

interface Tween {
  t: number;
  dur: number;
  step: (k: number) => void;
  end?: () => void;
}

interface Particula {
  o: THREE.Mesh;
  v: THREE.Vector3;
  vida: number;
  total: number;
}

interface Galinha {
  o: THREE.Object3D;
  m: M.Galinha3D;
  /** quanto está andando agora (0 parada, 1 no passo): suaviza a troca entre andar e ciscar */
  passo: number;
  /** ciclo das pernas */
  ciclo: number;
  /** tempo que falta da sacudida de penas */
  sacode: number;
  /** há quanto tempo está encostada em outra galinha */
  toque: number;
  alvo: THREE.Vector3;
  espera: number;
  bica: number;
  fase: number;
  /** há quanto tempo anda atrás do alvo (desiste se ficar presa) */
  anda: number;
  cercado: { x0: number; x1: number; z0: number; z1: number };
}

/** raio do corpo da galinha no chão */
const GALINHA = 0.45;

const easeOutBack = (k: number) => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);

export function posCanteiro(i: number): THREE.Vector3 {
  const c = i % COLS;
  const r = Math.floor(i / COLS);
  return new THREE.Vector3((c - (COLS - 1) / 2) * M.PITCH, 0, ((ROWS - 1) / 2 - r) * M.PITCH);
}

export class Fazenda {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.5, 200);
  readonly controls: OrbitControls;
  private vistas: Vista[] = [];
  private mold = M.moldura();
  private tweens: Tween[] = [];
  private parts: Particula[] = [];
  private nuvens: THREE.Object3D[] = [];
  private galinhas: Galinha[] = [];
  /** no que as galinhas não entram (feno, moita): círculos no chão */
  private obstaculos: { x: number; z: number; r: number }[] = [];
  private relogio = new THREE.Clock();
  private ray = new THREE.Raycaster();
  private chao = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.15);
  private reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Sol, lua, cor do céu e chuva (src/ceu.ts). */
  readonly ceu: Ceu;

  constructor(private el: HTMLElement) {
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }));
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping;
    el.appendChild(r.domElement);

    const pmrem = new THREE.PMREMGenerator(r);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.12;
    this.scene.fog = new THREE.Fog(NEVOA, 40, 85);

    const hemi = new THREE.HemisphereLight(0xfff1dc, 0xe6d3ae, 2.1);
    this.scene.add(hemi);
    const sol = new THREE.DirectionalLight(0xfff0d0, 2.3);
    sol.position.set(9, 18, 8);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    const sc = sol.shadow.camera;
    sc.left = sc.bottom = -24;
    sc.right = sc.top = 24;
    sc.near = 1;
    sc.far = 60;
    sol.shadow.bias = -0.0006;
    sol.shadow.normalBias = 0.06;
    this.scene.add(sol);
    this.ceu = new Ceu(this.scene, sol, hemi, this.reduzido);

    this.montarCenario();

    for (let i = 0; i < COLS * ROWS; i++) {
      const g = new THREE.Group();
      g.position.copy(posCanteiro(i));
      this.scene.add(g);
      this.vistas.push({ g, pronta: false, fase: Math.random() * 10 });
    }
    this.mold.visible = false;
    this.scene.add(this.mold);

    const c = (this.controls = new OrbitControls(this.camera, r.domElement));
    c.target.set(0, 0, 0.2);
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    // câmera solta: dá a volta inteira no sítio, chega perto e desce quase até o chão
    c.minDistance = 6;
    c.maxDistance = 46;
    c.minPolarAngle = 0.15;
    c.maxPolarAngle = 1.42;
    c.rotateSpeed = 0.8;
    c.screenSpacePanning = false;
    c.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };

    addEventListener('resize', () => this.redimensionar());
    this.redimensionar(true);
    r.setAnimationLoop(() => this.quadro());
  }

  private redimensionar(enquadrar = false) {
    const w = this.el.clientWidth;
    const h = this.el.clientHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (enquadrar) {
      // retrato (celular em pé) precisa de mais distância para a roça caber de lado a lado
      const dist = this.camera.aspect < 1 ? 15 / this.camera.aspect + 4 : 19;
      const dir = new THREE.Vector3(0, Math.cos(0.92), Math.sin(0.92));
      this.camera.position.copy(this.controls.target).addScaledVector(dir, Math.min(dist, 32));
    }
  }

  private montarCenario() {
    const s = this.scene;
    s.add(M.chao(90, this.renderer.capabilities.getMaxAnisotropy()));

    const meiaL = (COLS * M.PITCH) / 2 + 0.55;
    const meiaP = (ROWS * M.PITCH) / 2 + 0.55;
    const por = (o: THREE.Object3D, x: number, z: number, ry = 0, y = 0) => {
      o.position.set(x, y, z);
      o.rotation.y = ry;
      s.add(o);
      return o;
    };
    s.add(M.terreiro(meiaL, meiaP));
    s.add(M.cerca(meiaL, meiaP, 1.8));

    // gramados embaixo das construções e das árvores (o resto é palha)
    const gramados: [number, number, number, number][] = [
      [-10, -6.5, 5.2, 3.6], [10.2, -6.5, 5.6, 3.8], [-10.5, 5.2, 5, 3.6], [10.5, 4.5, 4.2, 3.4], [0, -12.5, 9, 2.6], [-5.5, 13, 4.5, 3], [6, 14, 4.5, 3], [-17, -4, 3.5, 5], [17, -2, 3, 5],
    ];
    const naGrama = (x: number, z: number) => gramados.some(([gx, gz, rx, rz]) => ((x - gx) / rx) ** 2 + ((z - gz) / rz) ** 2 < 0.8);
    for (const [x, z, rx, rz] of gramados) por(M.gramado(rx, rz), x, z, 0, 0.03);

    por(M.casa(), -9.5, -6, 0.55);
    por(M.celeiro(), 9.3, -6.8, -0.5);
    por(M.lago(), -10, 5, 0, 0.09);
    por(M.poco(), -6.3, -2.2, 0.4);
    por(M.espantalho(), -meiaL - 1.6, 1.2, 0.9);

    const arvores: [number, number][] = [
      [-14, -11], [-6, -12], [-2, -13], [3, -12.5], [14.5, -11.5], [16.5, -3], [15, 4], [12, 9], [-15, -2], [-16, 9], [-7, 11], [7, 12], [-4, 15], [5, 17], [-19, -9], [19, -8],
    ];
    for (const [x, z] of arvores) por(M.arvore(), x, z, Math.random() * 6);
    for (const [x, z] of [[-6.5, -5], [6.2, -3.6], [-7, 7.5], [7.5, 6], [-12.6, -4.2], [12.5, 0], [3, 10], [-3, 10.5], [13, -3.6]]) por(M.arbusto(), x, z, Math.random() * 6);

    // morros ao longe, para o horizonte não ser uma linha reta
    for (const [x, z, sx, sy, sz] of [[-30, -40, 22, 6, 12], [5, -48, 26, 8, 12], [36, -36, 20, 5, 12], [-48, -5, 12, 5, 20], [48, 4, 12, 4, 20]]) por(M.morro(sx, sy, sz), x, z);
    // e na frente também, agora que a câmera dá a volta
    for (const [x, z, sx, sy, sz] of [[-34, 40, 22, 5, 12], [4, 50, 26, 7, 12], [38, 38, 20, 6, 12]]) por(M.morro(sx, sy, sz), x, z, Math.PI);

    // tufos de capim e flores, instanciados (um desenho cada)
    const livre = (x: number, z: number) => !(Math.abs(x) < meiaL + 0.6 && Math.abs(z) < meiaP + 0.6) && !(Math.abs(x) < 1.2 && z > 0);
    const tufos = new THREE.InstancedMesh(M.tufoGeo(), new THREE.MeshStandardMaterial({ roughness: 1 }), 620);
    const flores = new THREE.InstancedMesh(M.florGeo(), new THREE.MeshStandardMaterial({ roughness: 1 }), 150);
    const mtx = new THREE.Matrix4();
    const giro = new THREE.Quaternion();
    const eixo = new THREE.Vector3(0, 1, 0);
    const tam = new THREE.Vector3();
    const lugar = new THREE.Vector3();
    const cores = [0xfdf8ea, 0xf7d23e, 0xf29ab4, 0xe5412d];
    const palha = new THREE.Color(0xc79a3e);
    const capim = new THREE.Color(0x7fae58);
    let nt = 0;
    let nf = 0;
    while (nt < tufos.count || nf < flores.count) {
      const a = Math.random() * Math.PI * 2;
      const d = 6 + Math.pow(Math.random(), 0.7) * 30;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (!livre(x, z)) continue;
      const grama = naGrama(x, z);
      giro.setFromAxisAngle(eixo, Math.random() * 6.28);
      mtx.compose(lugar.set(x, grama ? 0.08 : 0, z), giro, tam.setScalar(0.8 + Math.random() * 0.7));
      if (nt < tufos.count) {
        // na palha o capim é seco; no gramado, verde
        tufos.setColorAt(nt, grama ? capim : palha);
        tufos.setMatrixAt(nt++, mtx);
      } else if (grama || Math.random() < 0.25) {
        flores.setColorAt(nf, new THREE.Color(cores[nf % cores.length]));
        flores.setMatrixAt(nf++, mtx);
      }
    }
    tufos.receiveShadow = flores.receiveShadow = true;
    s.add(tufos, flores);

    for (let j = 0; j < 12; j++) {
      const n = por(M.nuvem(), -55 + j * 10 + Math.random() * 6, (j % 2 ? 1 : -1) * (14 + Math.random() * 30), 0, 13 + Math.random() * 6);
      n.scale.setScalar(1.1 + Math.random() * 0.5);
      this.nuvens.push(n);
    }

    // galinhas ciscando no terreiro do celeiro
    const fx = 8.3;
    const fz = -2.4;
    const fr = -0.3;
    por(M.feno(), fx, fz, fr);
    for (const [lx, lz, r] of [[0, 0, 0.7], [1.15, 0.2, 0.7], [0.55, 0.1, 0.6], [-1.05, 0.5, 0.7]])
      this.obstaculos.push({ x: fx + lx * Math.cos(fr) + lz * Math.sin(fr), z: fz - lx * Math.sin(fr) + lz * Math.cos(fr), r });
    this.obstaculos.push({ x: 6.2, z: -3.6, r: 0.8 });
    const cercado = { x0: meiaL + 1.4, x1: meiaL + 6.5, z0: -3.6, z1: 3.2 };
    for (const cor of [0xfdf8ea, 0xfdf8ea, 0xc98a52, 0x4a4038]) {
      const m = M.galinha(cor);
      const o = por(m.o, 0, 0, Math.random() * 6);
      const g: Galinha = { o, m, passo: 0, ciclo: Math.random() * 6, sacode: 0, toque: 0, alvo: new THREE.Vector3(), espera: Math.random() * 3, bica: 0, fase: Math.random() * 10, anda: 0, cercado };
      // nasce num lugar livre, longe das outras
      for (let k = 0; k < 30; k++) {
        this.sortear(g);
        if (this.galinhas.every((q) => q.o.position.distanceTo(g.alvo) > 1)) break;
      }
      o.position.copy(g.alvo);
      this.galinhas.push(g);
    }
  }

  /** Escolhe um ponto do cercado fora dos obstáculos para a galinha ir. */
  private sortear(g: Galinha) {
    const c = g.cercado;
    for (let k = 0; k < 20; k++) {
      g.alvo.set(THREE.MathUtils.randFloat(c.x0, c.x1), 0, THREE.MathUtils.randFloat(c.z0, c.z1));
      if (this.obstaculos.every((o) => Math.hypot(g.alvo.x - o.x, g.alvo.z - o.z) > o.r + GALINHA + 0.15)) break;
    }
    g.anda = 0;
  }

  /** As galinhas andam até um ponto, param, bicam o chão e escolhem outro, sem atravessar o feno nem umas às outras. */
  private ciscar(dt: number, t: number) {
    for (const g of this.galinhas) {
      const o = g.o;
      const dx = g.alvo.x - o.position.x;
      const dz = g.alvo.z - o.position.z;
      const dist = Math.hypot(dx, dz);
      const andando = dist > 0.08;
      if (andando) {
        const ang = Math.atan2(dx, dz);
        let dif = ang - o.rotation.y;
        dif = Math.atan2(Math.sin(dif), Math.cos(dif));
        o.rotation.y += dif * Math.min(1, dt * 5);
        // anda para onde está olhando (vira antes de sair), devagar se ainda está de lado
        const vel = 0.85 * Math.max(0.25, Math.cos(dif));
        const passo = Math.min(dist, dt * vel);
        o.position.x += Math.sin(o.rotation.y) * passo;
        o.position.z += Math.cos(o.rotation.y) * passo;
        g.ciclo += dt * vel * 13;
        // presa atrás de alguma coisa: desiste e fica por ali
        g.anda += dt;
        if (g.anda > 7) g.alvo.copy(o.position).setY(0);
      } else {
        g.espera -= dt;
        // bicada: abaixa a cabeça de vez em quando enquanto espera
        g.bica = Math.max(0, g.bica - dt);
        if (g.bica === 0 && g.sacode === 0 && Math.random() < dt * 0.9) g.bica = 0.55;
        // e às vezes sacode as penas
        if (g.sacode === 0 && g.bica === 0 && Math.random() < dt * 0.25) g.sacode = 0.7;
        if (g.espera <= 0) {
          g.espera = 1.5 + Math.random() * 4;
          this.sortear(g);
        }
      }
      g.sacode = Math.max(0, g.sacode - dt);
      g.passo += ((andando ? 1 : 0) - g.passo) * Math.min(1, dt * 8);

      // pose: passo de verdade (uma perna de cada vez), o corpo gingando e a cabeça indo e voltando
      const k = g.passo;
      const c = g.ciclo;
      const m = g.m;
      const bica = Math.sin((1 - g.bica / 0.55) * Math.PI) * (g.bica > 0 ? 1 : 0);
      const treme = g.sacode > 0 ? Math.sin(g.sacode * 45) * Math.sin((g.sacode / 0.7) * Math.PI) : 0;
      const respira = Math.sin(t * 2.2 + g.fase);
      m.pernas[0].rotation.x = Math.sin(c) * 0.75 * k;
      m.pernas[1].rotation.x = -Math.sin(c) * 0.75 * k;
      // a perna que vai para a frente sobe um pouco
      m.pernas[0].position.y = 0.2 + Math.max(0, -Math.cos(c)) * 0.04 * k;
      m.pernas[1].position.y = 0.2 + Math.max(0, Math.cos(c)) * 0.04 * k;
      o.position.y = 0;
      o.rotation.x = 0;
      m.corpo.rotation.z = Math.sin(c) * 0.05 * k + treme * 0.05;
      m.corpo.rotation.x = bica * 0.3;
      m.corpo.position.y = Math.abs(Math.cos(c)) * 0.012 * k + respira * 0.004;
      m.cabeca.position.set(0, 0.5 - bica * 0.2 + m.corpo.position.y, 0.16 + Math.sin(c * 2) * 0.04 * k + bica * 0.12);
      m.cabeca.rotation.x = bica * 1.15 + Math.sin(c * 2 + 0.8) * 0.06 * k;
      m.cabeca.rotation.y = (1 - k) * (1 - bica) * Math.sin(t * 0.9 + g.fase * 3) * 0.35;
      m.rabo.rotation.x = -bica * 0.35 + Math.sin(c * 2 + 1.2) * 0.1 * k + respira * 0.04;
      m.rabo.rotation.z = Math.sin(c) * 0.12 * k + treme * 0.3;
      m.rabo.position.y = 0.46 + bica * 0.07;
      for (const l of [0, 1]) {
        const lado = l ? 1 : -1;
        m.asas[l].rotation.z = lado * (0.04 + (Math.sin(c * 2) * 0.5 + 0.5) * 0.1 * k + Math.abs(treme) * 0.7 + respira * 0.015);
        m.asas[l].rotation.x = Math.sin(c + l * Math.PI) * 0.12 * k + bica * 0.2;
      }
    }
    // colisão: empurra para fora dos obstáculos (a galinha contorna deslizando) e separa as que se encostam
    const empurra = (p: THREE.Vector3, x: number, z: number, min: number, k: number) => {
      let ex = p.x - x;
      let ez = p.z - z;
      let d = Math.hypot(ex, ez);
      if (d >= min) return 0;
      if (d < 1e-4) {
        ex = 1;
        ez = 0;
        d = 1;
      }
      const f = ((min - d) / d) * k;
      p.x += ex * f;
      p.z += ez * f;
      return f;
    };
    // quem fica de cara com outra por um tempo muda de ideia e vai para outro canto
    for (const g of this.galinhas) {
      g.toque = Math.max(0, g.toque - dt);
      if (g.toque > 0.5) {
        g.toque = 0;
        this.sortear(g);
      }
    }
    for (let i = 0; i < this.galinhas.length; i++) {
      const p = this.galinhas[i].o.position;
      for (const o of this.obstaculos) empurra(p, o.x, o.z, o.r + GALINHA, 1);
      for (let j = i + 1; j < this.galinhas.length; j++) {
        const q = this.galinhas[j].o.position;
        const f = empurra(p, q.x, q.z, GALINHA * 2, 0.5);
        if (f) {
          this.galinhas[i].toque += dt * 2;
          this.galinhas[j].toque += dt * 2;
          // a outra recua o mesmo tanto, para o lado oposto
          const ex = p.x - q.x;
          const ez = p.z - q.z;
          const d = Math.hypot(ex, ez) || 1;
          const falta = (GALINHA * 2 - d) / d;
          if (falta > 0) {
            q.x -= ex * falta;
            q.z -= ez * falta;
          }
        }
      }
    }
  }

  /**
   * Põe a cena igual ao save. `anim` é o canteiro em que a pessoa acabou de mexer (ganha animação);
   * as trocas de estágio pelo tempo também animam, menos na primeira montagem.
   */
  sync(s: Save, now: number, anim = -1) {
    for (let i = 0; i < this.vistas.length; i++) {
      const v = this.vistas[i];
      const p = s.plots[i];
      const primeira = v.tileKey === undefined;
      const tileKey = p.k;
      if (tileKey !== v.tileKey) {
        if (v.tile) v.g.remove(v.tile);
        v.tile = M.canteiro(p.k);
        v.g.add(v.tile);
        v.tileKey = tileKey;
        if (!primeira && i === anim) this.pulo(v.tile, 0.35);
      }
      const est = p.k === 'plantado' ? estagio(p, now, s.chuvas) : -1;
      const cropKey = p.k === 'plantado' ? `${p.crop}:${est}` : '';
      if (cropKey !== v.cropKey) {
        const velha = v.crop;
        if (velha) {
          if (!cropKey && i === anim) this.sumir(v.g, velha);
          else v.g.remove(velha);
        }
        v.crop = undefined;
        if (p.k === 'plantado') {
          v.crop = M.cultura(p.crop, est);
          v.crop.position.y = M.SOLO;
          v.g.add(v.crop);
          if (!primeira || i === anim) this.pulo(v.crop, 0.45);
        }
        v.cropKey = cropKey;
      }
      const pronta = est === 3;
      if (pronta !== v.pronta) {
        v.pronta = pronta;
        if (pronta) {
          v.brilho = M.brilho();
          v.g.add(v.brilho);
        } else if (v.brilho) {
          v.g.remove(v.brilho);
          v.brilho = undefined;
        }
      }
    }
  }

  /** Índice do canteiro sob o ponto da tela, ou -1. */
  pick(x: number, y: number): number {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!this.ray.ray.intersectPlane(this.chao, hit)) return -1;
    const c = Math.round(hit.x / M.PITCH + (COLS - 1) / 2);
    const r = Math.round((ROWS - 1) / 2 - hit.z / M.PITCH);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return -1;
    const centro = posCanteiro(r * COLS + c);
    if (Math.abs(hit.x - centro.x) > M.PITCH / 2 || Math.abs(hit.z - centro.z) > M.PITCH / 2) return -1;
    return r * COLS + c;
  }

  /** Posição na tela (px) de um ponto acima do canteiro. */
  naTela(i: number, altura = 0.9): { x: number; y: number } {
    const v = posCanteiro(i).setY(altura).project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height };
  }

  marcar(i: number) {
    this.mold.visible = i >= 0;
    if (i >= 0) this.mold.position.copy(posCanteiro(i)).setY(0.24);
  }

  /** Terra (ou folhas, ou moedas) pulando do canteiro. */
  poeira(i: number, cores: number[], n = 14, forca = 1) {
    if (this.reduzido) n = Math.ceil(n / 3);
    const base = posCanteiro(i);
    const geo = new THREE.IcosahedronGeometry(1, 2);
    for (let k = 0; k < n; k++) {
      const o = new THREE.Mesh(geo, col(cores[k % cores.length]));
      const s = 0.05 + Math.random() * 0.06;
      o.scale.setScalar(s);
      o.position.set(base.x + (Math.random() - 0.5) * 1.2, 0.3, base.z + (Math.random() - 0.5) * 1.2);
      const v = new THREE.Vector3((Math.random() - 0.5) * 2.5, (2.5 + Math.random() * 2.5) * forca, (Math.random() - 0.5) * 2.5);
      this.scene.add(o);
      const total = 0.6 + Math.random() * 0.4;
      this.parts.push({ o, v, vida: total, total });
    }
  }

  private pulo(o: THREE.Object3D, dur: number) {
    if (this.reduzido) return;
    o.scale.setScalar(0.01);
    this.tweens.push({ t: 0, dur, step: (k) => o.scale.setScalar(Math.max(0.01, easeOutBack(k))) });
  }

  /** A colheita sobe e encolhe. */
  private sumir(g: THREE.Group, o: THREE.Object3D) {
    if (this.reduzido) {
      g.remove(o);
      return;
    }
    const y0 = o.position.y;
    this.tweens.push({
      t: 0,
      dur: 0.45,
      step: (k) => {
        o.position.y = y0 + Math.sin(k * Math.PI * 0.5) * 0.8;
        o.scale.setScalar(k < 0.4 ? 1 + k * 0.5 : 1.2 * (1 - (k - 0.4) / 0.6));
      },
      end: () => g.remove(o),
    });
  }

  private quadro() {
    const dt = Math.min(this.relogio.getDelta(), 0.05);
    const t = this.relogio.elapsedTime;
    this.controls.update();
    // não deixa a câmera passear para longe da roça
    const tg = this.controls.target;
    const lim = new THREE.Vector3(THREE.MathUtils.clamp(tg.x, -16, 16), 0, THREE.MathUtils.clamp(tg.z, -16, 16));
    if (!lim.equals(tg)) {
      const d = lim.clone().sub(tg);
      tg.add(d);
      this.camera.position.add(d);
    }

    for (let k = this.tweens.length - 1; k >= 0; k--) {
      const tw = this.tweens[k];
      tw.t += dt;
      const f = Math.min(1, tw.t / tw.dur);
      tw.step(f);
      if (f >= 1) {
        this.tweens.splice(k, 1);
        tw.end?.();
      }
    }
    for (let k = this.parts.length - 1; k >= 0; k--) {
      const p = this.parts[k];
      p.vida -= dt;
      p.v.y -= 12 * dt;
      p.o.position.addScaledVector(p.v, dt);
      if (p.o.position.y < 0.1) {
        p.o.position.y = 0.1;
        p.v.set(p.v.x * 0.5, -p.v.y * 0.3, p.v.z * 0.5);
      }
      p.o.scale.multiplyScalar(p.vida < 0.2 ? 0.85 : 1);
      if (p.vida <= 0) {
        this.scene.remove(p.o);
        this.parts.splice(k, 1);
      }
    }
    if (!this.reduzido) {
      for (const v of this.vistas) {
        if (v.crop && !this.tweens.length) v.crop.rotation.z = Math.sin(t * 1.3 + v.fase) * 0.015;
        if (v.pronta && v.crop) v.crop.scale.y = 1 + Math.sin(t * 4 + v.fase) * 0.035;
        if (v.brilho) {
          v.brilho.rotation.y = t * 1.2 + v.fase;
          v.brilho.position.y = Math.sin(t * 2.5 + v.fase) * 0.08;
        }
      }
      this.ciscar(dt, t);
      for (const n of this.nuvens) {
        n.position.x += dt * 0.6;
        if (n.position.x > 60) n.position.x = -60;
      }
    }
    this.mold.scale.setScalar(1 + Math.sin(t * 5) * 0.012);
    this.ceu.quadro(dt, Date.now());
    this.renderer.render(this.scene, this.camera);
  }
}

/** Desenha cada semente madura num quadradinho (para a bandeja de sementes). */
export function iconesDasSementes(ids: CropId[], montar: (id: CropId) => THREE.Object3D): Record<string, string> {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(128, 128);
  r.setPixelRatio(1);
  r.toneMapping = THREE.NeutralToneMapping;
  const out: Record<string, string> = {};
  for (const id of ids) {
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff1dc, 0xe6d3ae, 2.2));
    const sol = new THREE.DirectionalLight(0xfff0d0, 1.1);
    sol.position.set(2, 4, 3);
    scene.add(sol);
    const o = montar(id);
    scene.add(o);
    const box = new THREE.Box3().setFromObject(o);
    const size = box.getSize(new THREE.Vector3());
    const centro = box.getCenter(new THREE.Vector3());
    const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
    const raio = Math.max(size.x, size.y, size.z) * 0.62;
    const dist = raio / Math.tan((15 * Math.PI) / 180);
    cam.position.set(centro.x, centro.y + dist * 0.45, centro.z + dist * 0.9);
    cam.lookAt(centro);
    r.render(scene, cam);
    out[id] = r.domElement.toDataURL('image/png');
  }
  r.dispose();
  r.forceContextLoss();
  return out;
}
