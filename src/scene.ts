// A cena 3D: chão, roça, cenário, câmera e efeitos. Não guarda regra nenhuma: recebe o Save e desenha.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { col } from './toon';
import { arvorePronta, bichos, cobertas, geando, COLS, type CriacaoId, dormindo, type EnfeiteId, ENFEITES, fabricaAberta, type FabricaId, estagio, horaDoJogo, ACORDA, DORME, ovosNoNinho, ROWS, type CropId, type Save } from './rules';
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
  bichos?: THREE.Object3D;
  /** por cima do canteiro plantado: gelo da geada ou palha de quando está coberto */
  capa?: THREE.Object3D;
  capaKey?: string;
  /** penas que o corvo deixou */
  penas?: THREE.Object3D;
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

/** o que a galinha faz parada: bica, cisca (chuta a terra para trás), sacode as penas, bate as asas */
type Acao = '' | 'bica' | 'cisca' | 'sacode' | 'bate';
const DURA: Record<Exclude<Acao, ''>, number> = { bica: 1, cisca: 1.3, sacode: 0.8, bate: 1.2 };

interface Galinha {
  o: THREE.Object3D;
  m: M.Galinha3D;
  /** quanto está andando agora (0 parada, 1 no passo): suaviza a troca entre andar e ciscar */
  passo: number;
  /** quanto está correndo (0 a 1) */
  pressa: number;
  corre: boolean;
  /** ciclo das pernas: anda com o chão percorrido, para o pé não escorregar */
  ciclo: number;
  acao: Acao;
  /** há quanto tempo está na ação */
  ta: number;
  /** para onde a cabeça olha (ave olha aos trancos, não deslizando) e quando troca */
  olha: THREE.Vector3;
  troca: number;
  /** pose suavizada do tronco (x, z) e da cabeça (x, y, z) */
  tx: number;
  tz: number;
  cab: THREE.Vector3;
  /** há quanto tempo está encostada em outra galinha */
  toque: number;
  alvo: THREE.Vector3;
  espera: number;
  fase: number;
  /** há quanto tempo anda atrás do alvo (desiste se ficar presa) */
  anda: number;
  cercado: { x0: number; x1: number; z0: number; z1: number };
  /** de noite: 'cama' (vai dormir no chão), 'rampa' (subindo para o galinheiro), 'dentro'; de dia: 'solta' */
  noite: 'solta' | 'cama' | 'rampa' | 'dentro' | 'descendo';
  /** onde dorme sem galinheiro */
  cama: THREE.Vector3;
  /** quanto está dormindo (0 a 1): agacha e esconde a cabeça */
  dorme: number;
  /** altura extra (na rampa) */
  alt: number;
}

/** cores das galinhas, na ordem em que chegam */
const CORES_GALINHA = [0xfdf8ea, 0xfdf8ea, 0xc98a52, 0x4a4038, 0xfdf8ea, 0xb5683a, 0xfdf8ea, 0x6b5a4c, 0xe8d3a8, 0xc98a52];
/** onde fica o galinheiro (x, z, giro): a porta olha para o terreiro */
export const GALINHEIRO: [number, number, number] = [10.4, 2.1, -0.75];

/** tamanho da galinha na cena (o modelo sai maior; o Rafael pediu "um pouco menores" em 2026-12-15) */
const TAM_GALINHA = 0.8;
/** raio do corpo da galinha no chão */
const GALINHA = 0.45 * TAM_GALINHA;
/** tamanho da perna e abertura do passo (andando e correndo) */
const PERNA = (M.COXA + M.CANELA) * TAM_GALINHA;
const ABRE = 0.45;
const ABRE_CORRE = 0.7;
/** golpe seco: desce rápido e volta mais devagar (bicada, chute para trás) */
const golpe = (x: number) => (x <= 0 || x >= 1 ? 0 : x < 0.3 ? Math.sin((x / 0.3) * (Math.PI / 2)) : Math.cos(((x - 0.3) / 0.7) * (Math.PI / 2)) ** 2);
const suave = (x: number) => x * x * (3 - 2 * x);

const easeOutBack = (k: number) => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);

export function posCanteiro(i: number): THREE.Vector3 {
  const c = i % COLS;
  const r = Math.floor(i / COLS);
  return new THREE.Vector3((c - (COLS - 1) / 2) * M.PITCH, 0, ((ROWS - 1) / 2 - r) * M.PITCH);
}

/** Onde ficam (x, z) o ninho, as laranjeiras, o celeiro e a casa (a cozinha): as bolinhas de recolher aparecem em cima deles. */
export const NINHO: [number, number] = [7.1, 1.7];
export const LARANJEIRAS: [number, number][] = [[-3.6, -8.6], [0.2, -9.3], [3.9, -8.7]];
export const CELEIRO: [number, number] = [9.3, -6.8];
export const CASA: [number, number] = [-9.5, -6];
/** curral (centro do cercado) e apiário (a colmeia do meio); aparecem quando são construídos */
export const CURRAL: [number, number] = [9.45, 8.4];
export const APIARIO: [number, number] = [-8.3, 0.8];
/** moinho e engenho do sítio (2026-12-15), nos gramados dos lados */
export const FABRICA_LUGAR: Record<FabricaId, [number, number, number]> = { moinho: [15.6, -1.6, -0.8], engenho: [-15.2, -1.0, 0.85] };
/** onde fica cada enfeite (x, z, giro) */
const ENFEITE_LUGAR: Record<EnfeiteId, [number, number, number]> = {
  flores: [-11.2, -3.0, 0.55],
  banco: [-13.7, 4.4, Math.PI / 2],
  varal: [-13.4, -8.3, 0.55],
  casinha: [6.2, -10.4, -0.3],
  carrinho: [6.9, -5.4, 2.2],
  caminho: [0, 0, 0],
  bandeirinhas: [0, 0, 0],
  fogueira: [4.4, 6.9, 0],
  catavento: [12.8, -10.4, -0.4],
};
const CAMINHO: [number, number][] = [[-8.3, -4.0], [-7.7, -3.6], [-7.1, -3.9], [-6.5, -3.5], [-5.9, -3.8]];
const BANDEIRINHAS: [number, number][] = [[-7.2, -6.6], [0, -7.3], [7.0, -6.4]];
/** tamanho da vaca no curral */
const VACA = 0.86;
// curral maior (2026-12-15, o Rafael: "as vacas estão num espaço muito pequeno"): cinco vacas pastando sem se amontoar
const CURRAL_L = 4.3;
const CURRAL_P = 3.1;
/** passo da vaca, nas medidas do modelo: quanto o casco fica para trás enquanto apoia, a parte da passada em que ele
 * está no chão (andando devagar, sempre três cascos apoiados) e quanto sobe no ar */
const VACA_PASSO = 0.34;
const VACA_APOIO = 0.68;
const VACA_ERGUE = 0.1;
/** distância mínima entre duas vacas */
const VACA_LARGA = 1.8;
/** onde fica cada colmeia, a partir do centro do apiário */
const COLMEIAS: [number, number][] = [[0, 0], [-1.05, 0.55], [0.65, -0.8], [-1.25, -0.75], [-0.25, 1.35]];

/** O corvo que vem comer a roça: chega voando, bica a planta e vai embora (espantado ou de papo cheio). */
interface Corvo {
  m: M.Corvo3D;
  /** em qual canteiro pousa */
  i: number;
  fase: 'vem' | 'bica' | 'vai';
  /** segundos na fase */
  t: number;
  de: THREE.Vector3;
  para: THREE.Vector3;
}
/**
 * Arredores (2026-12-15, o Rafael: "parece que o mundo acaba muito abrupto"). A estrada: pontos (x, z); os de perto
 * da roça (z < 20) contam a partir da cerca. Sai pela direção `SAIDA` (graus, de +x para +z), onde os morros abrem.
 */
const ESTRADA: [number, number][] = [[0, -0.4], [0, 7], [0, 13], [1.5, 23], [6, 27], [14, 29], [24, 29], [36, 27], [50, 27], [66, 31], [84, 38], [104, 46]];
const SAIDA = 26;
const curvaDaEstrada = () => new THREE.CatmullRomCurve3(ESTRADA.map(([x, z]) => new THREE.Vector3(x, 0, z + (z < 20 ? (ROWS * M.PITCH) / 2 + 0.55 : 0))));
/** plantações dos vizinhos: x, z, largura, profundidade, giro, tipo (verde, trigo, terra arada, verde escuro) */
const CAMPOS: M.Campo[] = [
  [30, -14, 14, 9, 0.2, 0], [27.5, 10, 11, 8, -0.1, 1], [39.5, 15, 10, 9, -0.1, 3], [10, 40, 14, 8, 0.1, 2], [-10, 30, 13, 8, -0.08, 3],
  [-30, 19, 13, 8, 0.12, 1], [-29, 5.5, 12, 9, 0.05, 0], [-27, -18, 13, 10, -0.2, 2], [2, -30, 16, 9, 0, 1], [31, -31, 12, 9, 0.3, 0],
];
/** pastos ao longe: x, z, raio em x, raio em z */
const PASTOS: [number, number, number, number][] = [[-20, 31, 6, 4.5], [20, 20.5, 5.5, 3.6], [17, -24, 7, 5], [-13, -27, 7, 4.5], [-40, -6, 6, 7], [42, -3, 6, 7], [30, 40, 8, 5], [-36, 36, 8, 5]];
/** a casa do vizinho e o moinho de vento */
const VIZINHO: [number, number] = [-41, 11];
const MOINHO: [number, number] = [-37, -27];
const CORVO_VOO = 1.5;
const CORVO_TAMANHO = 1.7;

interface Vaca {
  m: M.Vaca3D;
  alvo: THREE.Vector3;
  espera: number;
  /** onde está na passada (0 a 1; uma volta são os quatro cascos) */
  ciclo: number;
  /** quanto está andando agora (0 parada, 1 no passo) */
  anda: number;
  /** parada: pastando (cabeça no chão) ou só olhando e ruminando */
  pasta: boolean;
  /** quanto a cabeça já desceu para o capim (0 a 1) */
  baixa: number;
  fase: number;
}

export class Fazenda {
  private ninhoG!: THREE.Group;
  private ninhoN = -1;
  private laranjeiras: { g: THREE.Group; cheia: boolean | null }[] = [];
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.5, 200);
  readonly controls: OrbitControls;
  private vistas: Vista[] = [];
  private mold = M.moldura();
  /** o fio da braçada: a linha no chão que liga os canteiros colhidos no traço (ver fio()) */
  private fioG = new THREE.Group();
  private fioMats = [new THREE.MeshBasicMaterial({ color: 0x3a2a20, transparent: true, depthWrite: false }), new THREE.MeshBasicMaterial({ color: 0xf2b632, transparent: true, depthWrite: false })];
  private fioGeos = [new THREE.BoxGeometry(1, 0.02, 1), new THREE.CylinderGeometry(1, 1, 0.02, 14)];
  /** segundos que o fio ainda fica antes de sumir (0: firme na tela ou já sumiu) */
  private fioSome = 0;
  private tweens: Tween[] = [];
  private parts: Particula[] = [];
  private nuvens: THREE.Object3D[] = [];
  private galinhas: Galinha[] = [];
  private galinheiroG!: THREE.Object3D;
  private curralG!: THREE.Object3D;
  private placas = {} as Record<CriacaoId, THREE.Object3D>;
  private vacas: Vaca[] = [];
  private moinho!: M.Moinho3D;
  /** o moinho e o engenho do sítio (escondidos até construir) e as placas que marcam o lugar */
  private fabricas = {} as Record<FabricaId, THREE.Object3D>;
  private placasFab = {} as Record<FabricaId, THREE.Object3D>;
  private pasSitio!: THREE.Object3D;
  private enfeites = {} as Record<EnfeiteId, THREE.Object3D>;
  private rotor!: THREE.Object3D;
  private fogo!: THREE.Object3D;
  private corvos: Corvo[] = [];
  private colmeias: THREE.Object3D[] = [];
  private abelhas: { o: THREE.Object3D; c: THREE.Vector3; fase: number; r: number; w: number }[] = [];
  /** já desenhou as criações uma vez (as que aparecem depois dão um pulinho) */
  private criacoesVistas = false;
  private temGalinheiro = false;
  private cercado = { x0: 0, x1: 0, z0: 0, z1: 0 };
  /** porta e base da rampa do galinheiro, no mundo */
  private porta = new THREE.Vector3();
  private rampa = new THREE.Vector3();
  /** hora fixa do céu (depuração) também põe as galinhas para dormir */
  private noite = false;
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
    this.scene.fog = new THREE.Fog(NEVOA, 45, 130);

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
    this.fioG.visible = false;
    this.scene.add(this.fioG);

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
    s.add(M.chao(135, this.renderer.capabilities.getMaxAnisotropy()));

    const meiaL = (COLS * M.PITCH) / 2 + 0.55;
    const meiaP = (ROWS * M.PITCH) / 2 + 0.55;
    const por = (o: THREE.Object3D, x: number, z: number, ry = 0, y = 0) => {
      o.position.set(x, y, z);
      o.rotation.y = ry;
      s.add(o);
      return o;
    };
    s.add(M.terreiro(meiaL, meiaP));
    // a estrada sai da porteira, faz a curva e some entre os morros
    const estrada = curvaDaEstrada()
      .getSpacedPoints(110)
      .map((v): [number, number] => [v.x, v.z]);
    s.add(M.estrada(estrada, 1.7));
    const naEstrada = (x: number, z: number, folga: number) => estrada.some(([ex, ez]) => Math.hypot(x - ex, z - ez) < folga);
    const noCampo = (x: number, z: number, folga: number) =>
      CAMPOS.some(([cx, cz, w, d, giro]) => {
        const lx = (x - cx) * Math.cos(giro) - (z - cz) * Math.sin(giro);
        const lz = (x - cx) * Math.sin(giro) + (z - cz) * Math.cos(giro);
        return Math.abs(lx) < w / 2 + folga && Math.abs(lz) < d / 2 + folga;
      });
    s.add(M.cerca(meiaL, meiaP, 1.8));

    // gramados embaixo das construções e das árvores (o resto é palha)
    const gramados: [number, number, number, number][] = [
      [-10, -6.5, 5.2, 3.6], [10.2, -6.5, 5.6, 3.8], [-10.5, 5.2, 5, 3.6], [10.6, 5.6, 5, 4.6], [9.2, 9.5, 6.6, 4.4], [0, -12.5, 9, 2.6], [-5.5, 13, 4.5, 3], [6, 14, 4.5, 3], [-17, -4, 3.5, 5], [-15, -0.8, 3, 2.8], [17, -2, 3, 5],
    ];
    const naGrama = (x: number, z: number) => [...gramados, ...PASTOS].some(([gx, gz, rx, rz]) => ((x - gx) / rx) ** 2 + ((z - gz) / rz) ** 2 < 0.8);
    for (const [x, z, rx, rz] of gramados) por(M.gramado(rx, rz), x, z, 0, 0.03);

    por(M.casa(), CASA[0], CASA[1], 0.55);
    por(M.celeiro(), 9.3, -6.8, -0.5);
    por(M.lago(), -10, 5, 0, 0.09);
    por(M.poco(), -6.3, -2.2, 0.4);
    por(M.espantalho(), -meiaL - 2.2, meiaP - 0.4, 1.1);

    // as três do fundo, no meio, são as laranjeiras (dão fruta; rules.ts)
    for (const [x, z] of LARANJEIRAS) {
      const g = por(new THREE.Group(), x, z, 0) as THREE.Group;
      this.laranjeiras.push({ g, cheia: null });
    }
    const arvores: [number, number][] = [
      [-14, -11], [-6, -12.5], [-2, -13.5], [3, -13], [14.5, -11.5], [18.5, -5], [15, 4], [15.8, 11.8], [-17.5, -4.5], [-16, 9], [-7, 11], [7.4, 13.6], [-4, 15], [5, 17], [-19, -9], [19, -8],
    ];
    for (const [x, z] of arvores) por(M.arvore(), x, z, Math.random() * 6);
    for (const [x, z] of [[-6.5, -5], [6.2, -3.6], [-7, 7.5], [-12.6, -4.2], [12.5, 0], [3, 10], [-3, 10.5], [13, -3.6]]) por(M.arbusto(), x, z, Math.random() * 6);

    this.arredores(naEstrada, noCampo);

    // tufos de capim e flores, instanciados (um desenho cada)
    const livre = (x: number, z: number) => !(Math.abs(x) < meiaL + 0.6 && Math.abs(z) < meiaP + 0.6) && !naEstrada(x, z, 1.3) && !noCampo(x, z, 0.3);
    const tufos = new THREE.InstancedMesh(M.tufoGeo(), new THREE.MeshStandardMaterial({ roughness: 1 }), 780);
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
      const d = 6 + Math.pow(Math.random(), 0.75) * 40;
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
      n.userData.escala = 1.1 + Math.random() * 0.5;
      n.userData.f = 1;
      n.scale.setScalar(n.userData.escala);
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
    // o ninho, no canto do terreiro
    this.ninhoG = por(new THREE.Group(), NINHO[0], NINHO[1], -0.4) as THREE.Group;
    this.obstaculos.push({ x: NINHO[0], z: NINHO[1], r: 0.7 });
    this.cercado = { x0: meiaL + 1.4, x1: meiaL + 6.5, z0: -3.6, z1: 3.2 };
    // o galinheiro (aparece quando é construído)
    const [gx, gz, gr] = GALINHEIRO;
    this.galinheiroG = por(M.galinheiro(), gx, gz, gr);
    this.galinheiroG.visible = false;
    this.galinheiroG.updateMatrixWorld();
    this.porta.set(...M.GALINHEIRO_PORTA).applyMatrix4(this.galinheiroG.matrixWorld);
    this.rampa.set(...M.GALINHEIRO_RAMPA).applyMatrix4(this.galinheiroG.matrixWorld);
    for (let k = 0; k < 4; k++) this.novaGalinha();

    // curral e apiário: antes de construir, uma placa marca o lugar
    this.curralG = por(M.curral(CURRAL_L, CURRAL_P), CURRAL[0], CURRAL[1]);
    this.curralG.visible = false;
    this.placas.vaca = por(M.placaObra(), CURRAL[0], CURRAL[1] + 0.3, -0.2);
    this.placas.abelha = por(M.placaObra(), APIARIO[0], APIARIO[1], 0.35);

    // moinho e engenho do sítio (2026-12-15): placa até construir
    const [mx, mz, mr] = FABRICA_LUGAR.moinho;
    const moinho = M.moinho();
    moinho.o.scale.setScalar(0.8);
    this.pasSitio = moinho.pas;
    this.fabricas.moinho = por(moinho.o, mx, mz, mr);
    const [ex, ez, er] = FABRICA_LUGAR.engenho;
    this.fabricas.engenho = por(M.engenho(), ex, ez, er);
    for (const id of ['moinho', 'engenho'] as FabricaId[]) {
      this.fabricas[id].visible = false;
      const [x, z, r] = FABRICA_LUGAR[id];
      this.placasFab[id] = por(M.placaObra(), x, z + 0.6, r * 0.4);
    }
    // enfeites, escondidos até comprar
    const fog = M.enfeiteFogueira();
    this.fogo = fog.fogo;
    const cat = M.enfeiteCatavento();
    this.rotor = cat.rotor;
    const modelo: Record<EnfeiteId, () => THREE.Object3D> = {
      flores: M.enfeiteFlores,
      banco: M.enfeiteBanco,
      varal: M.enfeiteVaral,
      casinha: M.enfeiteCasinha,
      carrinho: M.enfeiteCarrinho,
      caminho: () => M.enfeiteCaminho(CAMINHO),
      bandeirinhas: () => M.enfeiteBandeirinhas(BANDEIRINHAS),
      fogueira: () => fog.o,
      catavento: () => cat.o,
    };
    for (const e of ENFEITES) {
      const [x, z, r] = ENFEITE_LUGAR[e.id];
      this.enfeites[e.id] = por(modelo[e.id](), x, z, r);
      this.enfeites[e.id].visible = false;
    }
  }

  /** Moinho, engenho e enfeites: aparecem (com pulinho) quando entram no save. */
  private syncObras(s: Save) {
    for (const id of ['moinho', 'engenho'] as FabricaId[]) {
      const tem = !!s.fabrica[id];
      if (tem && !this.fabricas[id].visible && this.criacoesVistas) this.pulo(this.fabricas[id], 0.45);
      this.fabricas[id].visible = tem;
      this.placasFab[id].visible = !tem && fabricaAberta(s, id);
    }
    for (const e of ENFEITES) {
      const tem = s.enf.includes(e.id);
      const o = this.enfeites[e.id];
      if (tem && !o.visible && this.criacoesVistas) this.pulo(o, 0.45);
      o.visible = tem;
    }
  }

  /**
   * O mundo em volta do sítio, para ele não acabar de repente: plantações e pastos dos vizinhos, mata, uma casa e um
   * moinho ao longe e duas fileiras de morros (a de trás quase some na névoa). O lugar de cada coisa é sempre o mesmo.
   */
  private arredores(naEstrada: (x: number, z: number, folga: number) => boolean, noCampo: (x: number, z: number, folga: number) => boolean) {
    const s = this.scene;
    let semente = 20261215;
    const rs = () => {
      semente = (semente + 0x6d2b79f5) | 0;
      let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    s.add(M.campos(CAMPOS));
    const pastos = M.pastos(PASTOS);
    pastos.position.y = 0.03;
    s.add(pastos);

    const casa = M.casa();
    casa.position.set(VIZINHO[0], 0, VIZINHO[1]);
    casa.rotation.y = 1.25;
    this.moinho = M.moinho();
    this.moinho.o.position.set(MOINHO[0], 0, MOINHO[1]);
    this.moinho.o.rotation.y = 0.75;
    this.moinho.o.scale.setScalar(1.5);
    s.add(casa, this.moinho.o);

    // mata: alameda na estrada, capões soltos e a beirada dos morros
    const arvores: [number, number, number, number][] = [];
    const cabe = (x: number, z: number) =>
      Math.hypot(x, z) > 21.5 && !naEstrada(x, z, 2.4) && !noCampo(x, z, 1.6) && Math.hypot(x - VIZINHO[0], z - VIZINHO[1]) > 5 && Math.hypot(x - MOINHO[0], z - MOINHO[1]) > 4.5;
    const planta = (x: number, z: number, tam: number) => cabe(x, z) && arvores.push([x, z, tam, rs() * 6.28]);
    const curva = curvaDaEstrada();
    for (let k = 0; k < 26; k++) {
      const u = 0.17 + k * 0.026;
      const pt = curva.getPointAt(u);
      const tg = curva.getTangentAt(u);
      const lado = k % 2 ? 1 : -1;
      const fora = 3 + rs() * 0.8;
      const x = pt.x - tg.z * lado * fora;
      const z = pt.z + tg.x * lado * fora;
      if (!noCampo(x, z, 1.4) && Math.hypot(x, z) > 21.5) arvores.push([x, z, 1.15 + rs() * 0.35, rs() * 6.28]);
    }
    for (let k = 0; k < 16; k++) {
      const a = rs() * Math.PI * 2;
      const d = 24 + rs() * 19;
      const n = 4 + Math.floor(rs() * 5);
      for (let j = 0; j < n; j++) planta(Math.cos(a) * d + (rs() + rs() - 1) * 5, Math.sin(a) * d + (rs() + rs() - 1) * 5, 1.1 + rs() * 0.6);
    }
    for (let k = 0; k < 70; k++) {
      const a = (k / 70) * Math.PI * 2 + rs() * 0.06;
      const d = 44 + rs() * 8;
      planta(Math.cos(a) * d, Math.sin(a) * d, 1.3 + rs() * 0.7);
    }
    s.add(M.mata(arvores));

    // morros em roda, de frente para o sítio, com uma passagem para a estrada; atrás deles, a serra
    const grau = Math.PI / 180;
    const emRoda = (ang: number, raio: number, sx: number, sy: number, sz: number): M.Morro => [Math.cos(ang) * raio, Math.sin(ang) * raio, sx, sy, sz, Math.atan2(-Math.cos(ang), -Math.sin(ang))];
    const perto: M.Morro[] = [7, 5, 8.5, 6, 5.5, 8, 6.5, 4.5].map((sy, k) => emRoda((SAIDA + 40 * (k + 1)) * grau, 57 + (k % 3) * 2.5, 19 + (k % 2) * 3, sy, 11));
    const longe: M.Morro[] = [15, 11, 17, 12, 14, 18, 11, 16, 12, 14].map((sy, k) => emRoda((SAIDA + 36 * k) * grau, 96 + (k % 2) * 5, 26 + (k % 3) * 4, sy, 14));
    s.add(M.serra(perto, 0x9bbf74), M.serra(longe, 0x8fb68c, false));
  }

  private syncCriacoes(s: Save) {
    const nv = bichos(s, 'vaca');
    if (nv && !this.curralG.visible) {
      this.curralG.visible = true;
      if (this.criacoesVistas) this.pulo(this.curralG, 0.45);
    }
    this.placas.vaca.visible = !nv;
    while (this.vacas.length < nv) this.novaVaca();
    const na = bichos(s, 'abelha');
    this.placas.abelha.visible = !na;
    while (this.colmeias.length < na) {
      const k = this.colmeias.length;
      const [dx, dz] = COLMEIAS[k % COLMEIAS.length];
      const o = M.colmeia().clone();
      o.position.set(APIARIO[0] + dx, 0, APIARIO[1] + dz);
      o.rotation.y = 0.5 + dx * 0.1;
      this.scene.add(o);
      this.colmeias.push(o);
      if (this.criacoesVistas) this.pulo(o, 0.4);
      for (let j = 0; j < 3; j++) {
        const b = M.abelha().clone();
        // parada perto da colmeia (sem movimento, fica assim)
        b.position.set(o.position.x + (j - 1) * 0.35, 1.25 + j * 0.1, o.position.z + 0.3);
        this.scene.add(b);
        this.abelhas.push({ o: b, c: new THREE.Vector3(o.position.x, 0, o.position.z), fase: Math.random() * 6, r: 0.45 + Math.random() * 0.4, w: (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random()) });
      }
    }
    this.criacoesVistas = true;
  }

  private pontoNoCurral(v: THREE.Vector3) {
    return v.set(CURRAL[0] + (Math.random() * 2 - 1) * (CURRAL_L - 1.1), 0, CURRAL[1] - CURRAL_P + 1.7 + Math.random() * (2 * CURRAL_P - 2.7));
  }

  private novaVaca() {
    const k = this.vacas.length;
    const m = M.vaca(k % 3);
    // nasce longe das outras
    for (let j = 0; j < 30; j++) {
      this.pontoNoCurral(m.o.position);
      if (this.vacas.every((q) => q.m.o.position.distanceTo(m.o.position) > VACA_LARGA * 1.15)) break;
    }
    m.o.position.y = 0.07;
    m.o.rotation.y = Math.random() * 6;
    m.o.scale.setScalar(VACA);
    this.scene.add(m.o);
    const v: Vaca = { m, alvo: this.pontoNoCurral(new THREE.Vector3()), espera: Math.random() * 3, ciclo: Math.random(), anda: 0, pasta: true, baixa: 0, fase: Math.random() * 6 };
    this.vacas.push(v);
    if (this.criacoesVistas) this.pulo(m.o, 0.4);
  }

  /**
   * Passo da vaca: andadura de quatro tempos (trás, frente do mesmo lado, depois o outro lado), cada casco parado no
   * chão enquanto apoia e erguido só para voltar à frente; o tronco ginga por cima e a cabeça acompanha.
   */
  private posarVaca(v: Vaca, dt: number, t: number) {
    const m = v.m;
    const k = v.anda;
    const A = v.ciclo * Math.PI * 2;
    m.pernas.forEach((pn, i) => {
      const u = (v.ciclo + i * 0.25) % 1;
      let z = 0;
      let ergue = 0;
      let ponta = 0;
      if (u < VACA_APOIO) z = VACA_PASSO * (0.5 - u / VACA_APOIO);
      else {
        const w = (u - VACA_APOIO) / (1 - VACA_APOIO);
        z = VACA_PASSO * (w - Math.sin(w * Math.PI * 2) / (Math.PI * 2) - 0.5);
        ergue = Math.sin(w * Math.PI) * VACA_ERGUE * (pn.frente ? 1.15 : 0.9);
        // sai com a ponta do casco para baixo e chega com ele quase reto
        ponta = Math.sin(Math.min(1, w * 1.4) * Math.PI) * (1 - w) * 1.1;
      }
      M.pisarVaca(pn, pn.pisa + z * k, M.VACA_BOLETO + ergue * k - pn.alto, ponta * k);
    });
    // tronco: sobe e desce a cada casco que pisa, ginga para o lado do apoio e pende para a frente quando pasta
    m.tronco.position.y = Math.cos(A * 2 + 0.6) * 0.012 * k;
    m.tronco.rotation.z = Math.sin(A + 0.9) * 0.028 * k;
    m.tronco.rotation.y = Math.sin(A + 2.2) * 0.02 * k;
    m.tronco.rotation.x = 0.07 * v.baixa + Math.sin(A * 2) * 0.008 * k;
    // cabeça: desce para o capim devagar; andando, balança com o passo; parada, mastiga
    const quer = this.noite ? 0.22 : k < 0.3 && v.espera > 0 && v.pasta ? 1 : 0;
    v.baixa += (quer - v.baixa) * Math.min(1, dt * (quer > v.baixa ? 1.6 : 2.4));
    const b = v.baixa * v.baixa * (3 - 2 * v.baixa);
    const parada = (1 - k) * (this.noite ? 0 : 1);
    const mastiga = Math.sin(t * 6.5 + v.fase);
    m.pescoco.rotation.x = M.VACA_PESCOCO + (M.VACA_PESCOCO_PASTA - M.VACA_PESCOCO) * b + Math.sin(A * 2 + 1.2) * 0.05 * k + Math.sin(t * 0.7 + v.fase) * 0.03 * parada * (1 - b);
    m.pescoco.rotation.y = Math.sin(A + 2.2) * -0.03 * k + Math.sin(t * 0.43 + v.fase * 2) * 0.22 * parada * b;
    m.cabeca.rotation.x = M.VACA_CABECA + (M.VACA_CABECA_PASTA - M.VACA_CABECA) * b + Math.sin(A * 2 + 2) * -0.04 * k + mastiga * 0.035 * parada;
    m.cabeca.rotation.z = Math.sin(t * 3.25 + v.fase) * 0.05 * parada * (1 - b);
    // orelhas: uma sacudida de vez em quando, cada uma na sua hora
    m.orelhas.forEach((e, i) => {
      const vez = Math.max(0, Math.sin(t * 0.9 + v.fase * 3 + i * 1.9)) ** 24;
      e.rotation.y = (i ? -1 : 1) * (0.25 + vez * Math.sin(t * 28) * 0.5);
      e.rotation.z = (i ? 1 : -1) * 0.12 * b;
    });
    // rabo: balança solto e de vez em quando dá uma chicotada para espantar mosca
    const chicote = Math.max(0, Math.sin(t * 0.6 + v.fase * 2)) ** 14;
    m.rabo.rotation.z = Math.sin(t * 1.7 + v.fase) * 0.16 + Math.sin(A) * 0.1 * k + chicote * Math.sin(t * 11) * 0.7;
    m.rabo.rotation.x = 0.14 + chicote * 0.25 + Math.abs(Math.sin(A)) * 0.06 * k;
  }

  /** Vacas andando devagar e pastando no curral; abelhas voando em volta das colmeias (de noite, recolhidas). */
  private animarCriacoes(dt: number, t: number) {
    for (const v of this.vacas) {
      const o = v.m.o;
      // quanto andou neste quadro, nas medidas do modelo (virar no lugar também pede passo)
      let andou = 0;
      let andando = false;
      if (v.espera > 0 || this.noite) {
        v.espera -= dt;
        if (v.espera <= 0 && !this.noite) {
          // escolhe um canto livre: longe de onde as outras estão e de onde vão parar
          for (let j = 0; j < 12; j++) {
            this.pontoNoCurral(v.alvo);
            if (this.vacas.every((q) => q === v || (q.alvo.distanceTo(v.alvo) > VACA_LARGA * 1.2 && Math.hypot(q.m.o.position.x - v.alvo.x, q.m.o.position.z - v.alvo.z) > VACA_LARGA))) break;
          }
        }
      } else {
        const dx = v.alvo.x - o.position.x;
        const dz = v.alvo.z - o.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.08) {
          v.espera = 3 + Math.random() * 7;
          v.pasta = Math.random() < 0.75;
        } else if (v.baixa < 0.25) {
          // só sai depois de levantar a cabeça; vira devagar, que vaca não gira no eixo
          let dr = Math.atan2(dx, dz) - o.rotation.y;
          dr = Math.atan2(Math.sin(dr), Math.cos(dr));
          const giro = THREE.MathUtils.clamp(dr * 2.5, -0.9, 0.9) * dt * v.anda;
          o.rotation.y += giro;
          // anda quando está mais ou menos virada para o alvo, e chega freando
          const vel = 0.36 * Math.max(0, Math.cos(dr)) ** 2 * Math.min(1, 0.3 + d / 0.5) * v.anda;
          const passo = Math.min(d, vel * dt);
          o.position.x += Math.sin(o.rotation.y) * passo;
          o.position.z += Math.cos(o.rotation.y) * passo;
          andou = (passo + Math.abs(giro) * 0.4 * VACA) / VACA;
          andando = true;
        }
      }
      v.anda += ((andando ? 1 : 0) - v.anda) * Math.min(1, dt * (andando ? 3 : 4));
      v.ciclo = (v.ciclo + (andou * VACA_APOIO) / VACA_PASSO) % 1;
      this.posarVaca(v, dt, t);
    }
    // não entram uma na outra: as que se encostam se afastam devagar
    for (let i = 0; i < this.vacas.length; i++)
      for (let j = i + 1; j < this.vacas.length; j++) {
        const a = this.vacas[i].m.o.position;
        const b = this.vacas[j].m.o.position;
        const d = Math.hypot(a.x - b.x, a.z - b.z) || 0.01;
        if (d > VACA_LARGA) continue;
        const f = ((VACA_LARGA - d) / d) * Math.min(1, dt * 3) * 0.5;
        const dx = (a.x - b.x) * f;
        const dz = (a.z - b.z) * f;
        a.x = THREE.MathUtils.clamp(a.x + dx, CURRAL[0] - CURRAL_L + 0.9, CURRAL[0] + CURRAL_L - 0.9);
        a.z = THREE.MathUtils.clamp(a.z + dz, CURRAL[1] - CURRAL_P + 1.5, CURRAL[1] + CURRAL_P - 0.9);
        b.x = THREE.MathUtils.clamp(b.x - dx, CURRAL[0] - CURRAL_L + 0.9, CURRAL[0] + CURRAL_L - 0.9);
        b.z = THREE.MathUtils.clamp(b.z - dz, CURRAL[1] - CURRAL_P + 1.5, CURRAL[1] + CURRAL_P - 0.9);
      }
    for (const b of this.abelhas) {
      b.o.visible = !this.noite;
      if (this.noite) continue;
      const a = t * b.w + b.fase;
      b.o.position.set(b.c.x + Math.cos(a) * b.r, 0.85 + Math.sin(t * 3.1 + b.fase) * 0.25, b.c.z + Math.sin(a) * b.r);
      b.o.rotation.y = -a + (b.w > 0 ? 0 : Math.PI);
    }
  }

  /** Mais uma galinha no terreiro; `chegou` = acabou de ser comprada (sai pela porta do galinheiro). */
  private novaGalinha(chegou = false) {
    const k = this.galinhas.length;
    const m = M.galinha(CORES_GALINHA[k % CORES_GALINHA.length]);
    const o = m.o;
    o.rotation.y = Math.random() * 6;
    o.scale.setScalar(TAM_GALINHA);
    this.scene.add(o);
    // sem galinheiro, dormem juntinhas na frente do feno
    const cama = new THREE.Vector3(8.0 + (k % 3) * 0.95, 0, -0.3 + Math.floor(k / 3) * 0.95);
    const g: Galinha = { o, m, passo: 0, pressa: 0, corre: false, ciclo: Math.random() * 6, acao: '', ta: 0, olha: new THREE.Vector3(), troca: 0, tx: 0, tz: 0, cab: new THREE.Vector3(), toque: 0, alvo: new THREE.Vector3(), espera: Math.random() * 3, fase: Math.random() * 10, anda: 0, cercado: this.cercado, noite: 'solta', cama, dorme: 0, alt: 0 };
    if (chegou) {
      o.position.copy(this.porta);
      g.alt = this.porta.y;
      g.noite = 'descendo';
      g.alvo.copy(this.rampa);
    } else {
      // nasce num lugar livre, longe das outras
      for (let j = 0; j < 30; j++) {
        this.sortear(g);
        if (this.galinhas.every((q) => q.o.position.distanceTo(g.alvo) > 1)) break;
      }
      o.position.copy(g.alvo);
    }
    this.galinhas.push(g);
    return g;
  }

  /** As galinhas e o galinheiro iguais ao save. */
  private syncGalinhas(s: Save) {
    const tem = !!s.galinheiro;
    if (tem !== this.temGalinheiro) {
      this.temGalinheiro = tem;
      this.galinheiroG.visible = tem;
      const [gx, gz] = GALINHEIRO;
      const k = this.obstaculos.findIndex((o) => o.x === gx && o.z === gz);
      if (tem && k < 0) this.obstaculos.push({ x: gx, z: gz, r: 0.9 });
      if (this.vistas[0]?.tileKey !== undefined) this.pulo(this.galinheiroG, 0.4);
    }
    const primeira = this.vistas[0]?.tileKey === undefined;
    while (this.galinhas.length < s.galinhas) this.novaGalinha(!primeira && tem);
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

  /** De noite vão dormir (no galinheiro, se tiver; senão juntinhas no chão); de manhã saem. */
  private hora(g: Galinha, dt: number) {
    const o = g.o;
    const perto = (v: THREE.Vector3, d: number) => Math.hypot(o.position.x - v.x, o.position.z - v.z) < d;
    if (this.noite) {
      if (g.noite === 'dentro') return;
      if (this.temGalinheiro) {
        // quem estava descendo volta para dentro
        if (g.noite === 'descendo') g.noite = 'rampa';
        if (g.noite === 'rampa') {
          g.alvo.copy(this.porta).setY(0);
          // sobe pela rampa conforme chega perto da porta
          const falta = Math.hypot(o.position.x - this.porta.x, o.position.z - this.porta.z) / this.rampa.distanceTo(new THREE.Vector3(this.porta.x, 0, this.porta.z));
          g.alt = this.porta.y * Math.max(0, 1 - falta);
          if (perto(this.porta, 0.1)) {
            g.noite = 'dentro';
            o.visible = false;
          }
          return;
        }
        g.noite = 'cama';
        g.dorme = Math.max(0, g.dorme - dt * 3);
        g.alvo.copy(this.rampa).setY(0);
        g.corre = false;
        if (perto(this.rampa, 0.3) || g.anda > 9) g.noite = 'rampa';
        return;
      }
      g.noite = 'cama';
      g.alvo.copy(g.cama);
      g.corre = false;
      g.acao = '';
      const chegou = g.dorme > 0.3 || perto(g.cama, 0.12) || g.anda > 9;
      if (chegou) g.alvo.copy(o.position).setY(0);
      g.dorme = Math.min(1, Math.max(0, g.dorme + (chegou ? dt : -dt * 3)));
      return;
    }
    // de dia
    if (g.noite === 'dentro') {
      o.visible = true;
      o.position.copy(this.porta);
      o.rotation.y = Math.atan2(this.rampa.x - this.porta.x, this.rampa.z - this.porta.z);
      g.alt = this.porta.y;
      g.noite = 'descendo';
      g.espera = Math.random() * 2;
    }
    if (g.noite === 'descendo') {
      // espera a vez na porta e desce a rampa
      if (g.espera > 0) {
        g.espera -= dt;
        g.alvo.copy(o.position).setY(0);
        return;
      }
      g.alvo.copy(this.rampa).setY(0);
      const total = this.rampa.distanceTo(new THREE.Vector3(this.porta.x, 0, this.porta.z));
      const falta = Math.hypot(o.position.x - this.rampa.x, o.position.z - this.rampa.z) / total;
      g.alt = this.porta.y * Math.min(1, falta);
      if (perto(this.rampa, 0.1)) {
        g.alt = 0;
        g.noite = 'solta';
        g.espera = 0;
        this.sortear(g);
      }
      return;
    }
    if (g.noite !== 'solta') {
      g.dorme = Math.max(0, g.dorme - dt);
      if (g.dorme <= 0) {
        g.noite = 'solta';
        g.alt = 0;
        g.espera = Math.random() * 2;
      }
      g.alvo.copy(o.position).setY(0);
    }
  }

  /**
   * As galinhas andam até um ponto (às vezes correm), param, bicam, ciscam, sacodem as penas e escolhem outro,
   * sem atravessar o feno nem umas às outras.
   */
  private ciscar(dt: number, t: number) {
    const h = this.ceu.fixa;
    this.noite = h === null || h === undefined ? dormindo(Date.now()) : h >= DORME || h < ACORDA;
    for (const g of this.galinhas) this.hora(g, dt);
    for (const g of this.galinhas) {
      const o = g.o;
      if (g.noite === 'dentro') continue;
      const dx = g.alvo.x - o.position.x;
      const dz = g.alvo.z - o.position.z;
      const dist = Math.hypot(dx, dz);
      const andando = dist > 0.08;
      let dif = 0;
      if (andando) {
        g.acao = '';
        const ang = Math.atan2(dx, dz);
        dif = ang - o.rotation.y;
        dif = Math.atan2(Math.sin(dif), Math.cos(dif));
        o.rotation.y += dif * Math.min(1, dt * 5);
        // anda para onde está olhando (vira antes de sair), devagar se ainda está de lado
        const vel = (g.corre ? 2.2 : 0.75) * Math.max(0.25, Math.cos(dif));
        const passo = Math.min(dist, dt * vel);
        o.position.x += Math.sin(o.rotation.y) * passo;
        o.position.z += Math.cos(o.rotation.y) * passo;
        // meio ciclo por passo: o pé de apoio fica parado no chão
        g.ciclo += (passo / (2 * PERNA * Math.sin(ABRE + (ABRE_CORRE - ABRE) * g.pressa))) * Math.PI;
        // presa atrás de alguma coisa: desiste e fica por ali
        g.anda += dt;
        if (g.anda > 7 && g.noite === 'solta') g.alvo.copy(o.position).setY(0);
      } else {
        g.espera -= dt;
        if (g.acao) {
          g.ta += dt;
          if (g.ta >= DURA[g.acao]) {
            // depois de ciscar, bica o que achou
            g.acao = g.acao === 'cisca' ? 'bica' : '';
            g.ta = 0;
          }
        } else if (g.passo < 0.1 && g.noite === 'solta') {
          const r = Math.random() / dt;
          g.ta = 0;
          if (r < 0.6) g.acao = 'bica';
          else if (r < 0.9) g.acao = 'cisca';
          else if (r < 1.02) g.acao = 'sacode';
          else if (r < 1.1) g.acao = 'bate';
        }
        if (g.espera <= 0 && !g.acao && g.noite === 'solta') {
          g.espera = 1.5 + Math.random() * 4;
          g.corre = Math.random() < 0.18;
          this.sortear(g);
        }
      }
      g.passo += ((andando ? 1 : 0) - g.passo) * Math.min(1, dt * 8);
      g.pressa += ((andando && g.corre ? 1 : 0) - g.pressa) * Math.min(1, dt * 6);
      // olhar: escolhe um ponto, segura, pula para outro
      g.troca -= dt;
      if (g.troca <= 0) {
        g.troca = 0.3 + Math.random() * 1.5;
        g.olha.set((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * (andando ? 0.4 : 1.6), Math.random() < 0.35 ? (Math.random() - 0.5) * 0.8 : 0);
      }

      const k = g.passo;
      const kr = g.pressa;
      const c = g.ciclo;
      const m = g.m;
      const u = g.acao ? g.ta / DURA[g.acao] : 0;
      const env = Math.sin(u * Math.PI);
      const bica = g.acao === 'bica' ? golpe(u * 2) + golpe(u * 2 - 1) : 0;
      const cisca = g.acao === 'cisca' ? env : 0;
      const sacode = g.acao === 'sacode' ? env : 0;
      const bate = g.acao === 'bate' ? Math.min(1, env * 2) : 0;
      const treme = sacode * Math.sin(g.ta * 48);
      const respira = Math.sin(t * 2.2 + g.fase);
      const abre = ABRE + (ABRE_CORRE - ABRE) * kr;

      // pernas: meio ciclo de apoio (o pé vai da frente para trás, no chão) e meio no ar (dobra a junta e volta)
      for (const l of [0, 1]) {
        const s = (c + l * Math.PI) % (Math.PI * 2);
        let ang: number;
        let sobe = 0;
        if (s < Math.PI) ang = abre * (1 - (2 * s) / Math.PI);
        else {
          const v = (s - Math.PI) / Math.PI;
          ang = abre * (2 * suave(v) - 1);
          sobe = Math.sin(v * Math.PI);
        }
        // ciscando: esquerda, direita, esquerda, chutando a terra para trás
        const chute = cisca ? (l ? golpe(u * 3 - 1) : golpe(u * 3) + golpe(u * 3 - 2)) : 0;
        const perna = m.pernas[l];
        perna.coxa.rotation.x = -0.2 * (1 - k) - (ang + sobe * 0.55) * k + chute * 0.85;
        perna.canela.rotation.x = 0.3 * (1 - k) + sobe * (1.05 + 0.3 * kr) * k + chute * 0.35;
      }
      // o quadril desce quando as pernas estão abertas e sobe quando uma passa pela outra
      const apoio = abre * (1 - (2 * (c % Math.PI)) / Math.PI);
      o.position.y = -PERNA * (1 - Math.cos(apoio)) * k + Math.abs(Math.sin(c)) * 0.035 * TAM_GALINHA * kr + g.alt - 0.15 * TAM_GALINHA * g.dorme;
      o.rotation.x = 0;

      // tronco: tomba para bicar, inclina na corrida e na curva, ginga com o passo
      const inclina = 0.08 * k + 0.2 * kr + cisca * 0.22 - bate * 0.32;
      const r = Math.min(1, dt * 18);
      g.tx += (inclina + bica * 0.9 - g.tx) * r;
      g.tz += (Math.sin(c) * 0.06 * k - THREE.MathUtils.clamp(dif, -1, 1) * 0.18 * k - g.tz) * r;
      m.tronco.rotation.set(g.tx, Math.sin(c) * 0.06 * k, g.tz + treme * 0.1);
      m.tronco.position.y = M.QUADRIL + respira * 0.004 + bate * 0.02;
      m.tronco.scale.setScalar(1 + sacode * 0.07);

      // cabeça: fica parada no ar enquanto o corpo avança e dá o tranco para a frente a cada passo
      const uh = (c / Math.PI) % 1;
      const vai = uh < 0.7 ? 1 - (2 * uh) / 0.7 : 2 * suave((uh - 0.7) / 0.3) - 1;
      m.cabeca.position.set(0, 0.5 - M.QUADRIL, 0.16 + vai * 0.055 * k + bica * 0.05);
      const rc = Math.min(1, dt * 22);
      const solta = (1 - Math.min(1, bica)) * (1 - sacode);
      g.cab.x += (bica * 0.8 - inclina + g.olha.x * solta - g.cab.x) * rc;
      g.cab.y += (g.olha.y * solta + THREE.MathUtils.clamp(dif, -0.6, 0.6) * k - g.cab.y) * rc;
      g.cab.z += (g.olha.z * solta * (1 - k) - g.cab.z) * rc;
      // dormindo: a cabeça afunda no peito, virada de lado
      m.cabeca.rotation.set(g.cab.x + 0.7 * g.dorme, g.cab.y + 0.5 * g.dorme, g.cab.z + treme * 0.25);
      m.cabeca.position.y -= 0.07 * g.dorme;
      m.tronco.scale.y *= 1 - 0.08 * g.dorme;

      // rabo e asas: seguem o passo, abrem na corrida, tremem na sacudida, batem quando ela se estica
      m.rabo.rotation.x = -g.tx * 0.4 + Math.sin(c * 2 + 1.2) * 0.1 * k + respira * 0.04 + bate * 0.2;
      m.rabo.rotation.z = Math.sin(c + 0.6) * 0.14 * k + treme * 0.35;
      const bater = bate * (0.25 + 0.95 * (0.5 + 0.5 * Math.sin(g.ta * 26)));
      const correndo = kr * (0.35 + 0.3 * (0.5 + 0.5 * Math.sin(c * 2)));
      for (const l of [0, 1]) {
        const lado = l ? 1 : -1;
        m.asas[l].rotation.z = lado * (0.04 + (Math.sin(c * 2) * 0.5 + 0.5) * 0.06 * k + sacode * 0.25 + Math.abs(treme) * 0.5 + correndo + bater + respira * 0.015);
        m.asas[l].rotation.x = Math.sin(c + l * Math.PI) * 0.1 * k + Math.min(1, bica) * 0.15 - bate * 0.3;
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
    const livre = (g: Galinha) => g.noite !== 'rampa' && g.noite !== 'dentro' && g.noite !== 'descendo';
    for (let i = 0; i < this.galinhas.length; i++) {
      if (!livre(this.galinhas[i])) continue;
      const p = this.galinhas[i].o.position;
      for (const o of this.obstaculos) empurra(p, o.x, o.z, o.r + GALINHA, 1);
      for (let j = i + 1; j < this.galinhas.length; j++) {
        if (!livre(this.galinhas[j])) continue;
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
    this.syncGalinhas(s);
    this.syncObras(s);
    this.syncCriacoes(s);
    // ninho e laranjeiras
    const ovos = Math.min(6, ovosNoNinho(s, now));
    if (ovos !== this.ninhoN) {
      const antes = this.ninhoN;
      this.ninhoN = ovos;
      this.ninhoG.clear();
      const n = M.ninho(ovos);
      this.ninhoG.add(n);
      if (antes >= 0 && ovos > antes) this.pulo(n, 0.35);
    }
    this.laranjeiras.forEach((l, k) => {
      const cheia = arvorePronta(s, k, now);
      if (cheia === l.cheia) return;
      const antes = l.cheia;
      l.cheia = cheia;
      l.g.clear();
      const o = M.laranjeira(cheia);
      l.g.add(o);
      if (antes !== null) this.pulo(o, 0.4);
    });
    const coberto = !!cobertas(s, now);
    const frio = geando(s, now) !== null;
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
      const morta = p.k === 'plantado' && !!p.morta;
      const cropKey = p.k === 'plantado' ? `${p.crop}:${est}${morta ? ':morta' : ''}` : '';
      if (cropKey !== v.cropKey) {
        const velha = v.crop;
        if (velha) {
          if (!cropKey && i === anim) this.sumir(v.g, velha);
          else v.g.remove(velha);
        }
        v.crop = undefined;
        if (p.k === 'plantado') {
          v.crop = morta ? M.murcha(M.cultura(p.crop, est)) : M.cultura(p.crop, est);
          v.crop.position.y = M.SOLO;
          v.g.add(v.crop);
          // a que morreu não pula: murcha no lugar
          if ((!primeira || i === anim) && !morta) this.pulo(v.crop, 0.45);
        }
        v.cropKey = cropKey;
      }
      const praga = p.k === 'plantado' && p.praga !== undefined && !morta;
      if (praga !== !!v.bichos) {
        if (praga) {
          v.bichos = M.bichos();
          v.g.add(v.bichos);
          this.pulo(v.bichos, 0.4);
        } else {
          v.g.remove(v.bichos!);
          v.bichos = undefined;
        }
      }
      // geada: palha nas cobertas, gelo nas outras (a morta fica como está)
      const capaKey = p.k === 'plantado' && !morta ? (coberto ? 'palha' : frio ? 'gelo' : '') : '';
      if (capaKey !== (v.capaKey ?? '')) {
        if (v.capa) v.g.remove(v.capa);
        v.capa = capaKey ? (capaKey === 'palha' ? M.palha() : M.gelo()) : undefined;
        if (v.capa) {
          v.capa.rotation.y = Math.floor(v.fase) * (Math.PI / 2);
          v.g.add(v.capa);
          if (!primeira) this.pulo(v.capa, 0.4);
        }
        v.capaKey = capaKey;
      }
      // plantou de novo onde o corvo comeu: as penas somem
      if (v.penas && p.k === 'plantado') this.penas(i, false);
      const pronta = est === 3 && !praga && !morta;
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

  /** Penas no canteiro em que o corvo comeu (somem quando se planta de novo, ou com `on` falso). */
  penas(i: number, on: boolean) {
    const v = this.vistas[i];
    if (v.penas) v.g.remove(v.penas);
    v.penas = on ? M.penas() : undefined;
    if (v.penas) v.g.add(v.penas);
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

  /** Posição na tela (px) de um ponto do mundo; `atras` = está fora da câmera. */
  naTelaPonto(x: number, y: number, z: number): { x: number; y: number; atras: boolean } {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height, atras: v.z > 1 };
  }

  marcar(i: number) {
    this.mold.visible = i >= 0;
    if (i >= 0) this.mold.position.copy(posCanteiro(i)).setY(0.24);
  }

  /**
   * O fio da braçada: uma linha dourada de contorno a nanquim, no chão, ligando os canteiros colhidos na ordem do
   * traço. Lista vazia: o fio some devagar (a braçada fechou).
   */
  fio(is: number[]) {
    if (!is.length) {
      if (this.fioG.visible) this.fioSome = this.reduzido ? 0.01 : 0.9;
      return;
    }
    this.fioSome = 0;
    this.fioG.clear();
    this.fioG.visible = true;
    for (const m of this.fioMats) m.opacity = 1;
    const [caixa, disco] = this.fioGeos;
    const por = (geo: THREE.BufferGeometry, k: number, x: number, z: number, sx: number, sz: number, giro = 0) => {
      const o = new THREE.Mesh(geo, this.fioMats[k]);
      o.position.set(x, 0.3 + k * 0.012, z);
      o.scale.set(sx, 1, sz);
      o.rotation.y = giro;
      o.renderOrder = 5 + k;
      this.fioG.add(o);
    };
    is.forEach((i, n) => {
      const a = posCanteiro(i);
      // o nó: maior no último, que é onde o traço está
      const r = n === is.length - 1 ? 0.2 : 0.13;
      por(disco, 0, a.x, a.z, r + 0.05, r + 0.05);
      por(disco, 1, a.x, a.z, r, r);
      if (!n) return;
      const b = posCanteiro(is[n - 1]);
      const dx = a.x - b.x;
      const dz = a.z - b.z;
      const giro = Math.atan2(dx, dz);
      por(caixa, 0, (a.x + b.x) / 2, (a.z + b.z) / 2, 0.19, Math.hypot(dx, dz), giro);
      por(caixa, 1, (a.x + b.x) / 2, (a.z + b.z) / 2, 0.09, Math.hypot(dx, dz), giro);
    });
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

  /** Altura (no mundo) do topo do que está plantado no canteiro: é onde o corvo pousa. */
  private topo(i: number): number {
    const c = this.vistas[i]?.crop;
    if (!c) return 0.3;
    return Math.max(0.3, new THREE.Box3().setFromObject(c).max.y - 0.06);
  }

  /** Um corvo vem voando e pousa na planta do canteiro i. */
  corvoVem(i: number) {
    this.corvoVai();
    const m = M.corvo();
    m.o.scale.setScalar(CORVO_TAMANHO);
    const para = posCanteiro(i).setY(this.topo(i));
    const lado = Math.random() < 0.5 ? -1 : 1;
    const de = new THREE.Vector3(para.x + lado * (9 + Math.random() * 4), 7 + Math.random() * 2, para.z - 6 - Math.random() * 4);
    m.o.position.copy(de);
    this.scene.add(m.o);
    this.corvos.push({ m, i, fase: this.reduzido ? 'bica' : 'vem', t: 0, de, para });
    if (this.reduzido) m.o.position.copy(para);
  }

  /** O corvo que está na roça levanta voo e some. */
  corvoVai() {
    for (const c of this.corvos) {
      if (c.fase === 'vai') continue;
      const lado = Math.random() < 0.5 ? -1 : 1;
      c.de.copy(c.m.o.position);
      c.para.set(c.de.x + lado * (10 + Math.random() * 4), 9, c.de.z - 7 - Math.random() * 4);
      c.fase = 'vai';
      c.t = this.reduzido ? CORVO_VOO : 0;
    }
  }

  /** Onde o corvo pousado está na tela (px), um pouco acima dele; null se não tem corvo pousando. */
  corvoNaTela(): { x: number; y: number } | null {
    const c = this.corvos.find((c) => c.fase !== 'vai');
    if (!c) return null;
    const p = this.naTelaPonto(c.para.x, c.para.y + 0.95, c.para.z);
    return p.atras ? null : p;
  }

  /** O ponto da tela está em cima do corvo (ou da etiqueta dele)? O dedo mira no bicho, não no canteiro. */
  corvoPerto(x: number, y: number): boolean {
    const c = this.corvos.find((c) => c.fase !== 'vai');
    if (!c) return false;
    const pe = this.naTelaPonto(c.para.x, c.para.y, c.para.z);
    const topo = this.naTelaPonto(c.para.x, c.para.y + 0.95, c.para.z);
    if (pe.atras) return false;
    // do pé do corvo até o alto da etiqueta, com folga de dedo dos lados
    const folga = Math.max(34, (pe.y - topo.y) * 0.9);
    return Math.abs(x - pe.x) < folga && y < pe.y + folga * 0.5 && y > topo.y - 62;
  }

  private animarCorvos(dt: number, t: number) {
    for (let k = this.corvos.length - 1; k >= 0; k--) {
      const c = this.corvos[k];
      const o = c.m.o;
      c.t += dt;
      if (c.fase === 'bica') {
        // pousado: asas fechadas, bicando a planta aos trancos
        o.position.copy(c.para);
        const u = (c.t * 1.6) % 1;
        const bica = golpe(u * 2) + golpe(u * 2 - 1);
        o.rotation.set(bica * 0.75, o.rotation.y + Math.sin(t * 0.7) * dt * 0.5, 0);
        c.m.cabeca.rotation.x = bica * 0.5;
        c.m.asas.forEach((a, l) => (a.rotation.z = (l ? -1 : 1) * (1.25 - bica * 0.15)));
        continue;
      }
      const f = Math.min(1, c.t / CORVO_VOO);
      // chegando freia no fim; indo embora arranca devagar
      const e = c.fase === 'vem' ? 1 - (1 - f) ** 2 : f * f;
      o.position.lerpVectors(c.de, c.para, e);
      if (c.fase === 'vai') o.position.y += Math.sin(f * Math.PI) * 1.2;
      o.rotation.set(c.fase === 'vem' ? -0.25 * (1 - f) : -0.35, Math.atan2(c.para.x - c.de.x, c.para.z - c.de.z), 0);
      c.m.cabeca.rotation.x = 0;
      const bate = Math.sin(t * (c.fase === 'vai' ? 22 : 15)) * 0.75;
      c.m.asas.forEach((a, l) => (a.rotation.z = (l ? 1 : -1) * (bate - 0.1)));
      if (f < 1) continue;
      if (c.fase === 'vem') {
        c.fase = 'bica';
        c.t = 0;
      } else {
        this.scene.remove(o);
        this.corvos.splice(k, 1);
      }
    }
  }

  private pulo(o: THREE.Object3D, dur: number) {
    if (this.reduzido) return;
    const base = o.scale.x;
    o.scale.setScalar(0.01);
    this.tweens.push({ t: 0, dur, step: (k) => o.scale.setScalar(Math.max(0.01, easeOutBack(k)) * base) });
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

  /**
   * Com a câmera longe (lá no alto), as nuvens ficam entre ela e a roça: a nuvem que estiver no caminho do olhar
   * encolhe até sumir e volta quando sai dele.
   */
  private nuvensAbertas = false;
  private abrirNuvens(dt: number) {
    const olho = this.camera.position;
    const alvo = this.controls.target;
    const linha = new THREE.Line3(olho, alvo);
    const perto = new THREE.Vector3();
    // no primeiro quadro já abre de uma vez (senão a nuvem some devagar na frente da roça ao entrar)
    const k = this.nuvensAbertas ? 1 - Math.exp(-dt * (this.reduzido ? 40 : 5)) : 1;
    this.nuvensAbertas = true;
    for (const n of this.nuvens) {
      linha.closestPointToPoint(n.position, true, perto);
      // um cone do olho até a roça (casa e celeiro inclusos, uns 16 de raio lá embaixo), mais o tamanho da nuvem
      const raio = 5.5 * n.userData.escala + 16 * (perto.distanceTo(olho) / Math.max(1, olho.distanceTo(alvo)));
      const quer = perto.distanceTo(n.position) < raio ? 0 : 1;
      n.userData.f += (quer - n.userData.f) * k;
      n.scale.setScalar(Math.max(0.001, n.userData.f) * n.userData.escala);
      n.visible = n.userData.f > 0.02;
    }
  }

  private quadro() {
    const bruto = this.relogio.getDelta();
    const dt = Math.min(bruto, 0.05);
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
      this.animarCriacoes(dt, t);
      if (!this.reduzido) {
        this.moinho.pas.rotation.z -= dt * 0.7;
        this.pasSitio.rotation.z -= dt * 0.9;
        this.rotor.rotation.z -= dt * 3;
        this.fogo.scale.set(1 + Math.sin(t * 13) * 0.06, 1 + Math.sin(t * 9 + 1) * 0.12, 1 + Math.cos(t * 11) * 0.06);
      }
      // o corvo voa no relógio de verdade: em aparelho lento ele não pode chegar depois da hora de comer
      this.animarCorvos(Math.min(bruto, 0.3), t);
      for (const n of this.nuvens) {
        n.position.x += dt * 0.6;
        if (n.position.x > 60) n.position.x = -60;
      }
    }
    this.abrirNuvens(dt);
    this.mold.scale.setScalar(1 + Math.sin(t * 5) * 0.012);
    if (this.fioSome > 0) {
      this.fioSome -= dt;
      for (const m of this.fioMats) m.opacity = Math.max(0, Math.min(1, this.fioSome / 0.5));
      if (this.fioSome <= 0) {
        this.fioG.visible = false;
        this.fioG.clear();
      }
    }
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
