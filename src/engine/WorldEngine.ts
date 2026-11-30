import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CrateRarity,
  DeathCause,
  GameHudSnapshot,
  GamePhase,
  MagicWorldAction,
  MissionType,
  NearbyPrompt,
  NpcMood,
  NpcProfile,
  PoState,
  ScreenFloatingBubble,
  StreakPetState,
  Weapon,
} from '../types/game';
import { pickDialogue } from '../data/dialogues';
import { getEffectiveWeaponStats } from '../data/weapons';
import { soundEngine } from '../audio/soundEngine';
import {
  ArticulatedCharacterRig,
  BoxCollider,
  HouseBuildResult,
  MAP_HALF_SIZE,
  PERIMETER_WALL_HEIGHT,
  createBlockyCharacter,
  createClassicNoobPlayer,
  createHouse3D,
  createMinecraftSkinnedCharacter,
  createMysteryBox3D,
  createPo3D,
  createStreakPet3D,
  createTntCrate3D,
  createWeaponMesh,
  createWorldEnvironment,
  createZombieMesh,
} from './models';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _rayHit = new THREE.Vector3();

interface ActiveZombie {
  id: string;
  rig: ArticulatedCharacterRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  hp: number;
  maxHp: number;
  speed: number;
  attackCooldown: number;
  windupTimer: number;
  hitFlash: number;
  walkPhase: number;
}

interface ActiveNpc {
  profile: NpcProfile;
  rig: ArticulatedCharacterRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  lastPos: THREE.Vector3;
  stuckTimer: number;
  avoidTimer: number;
  avoidSign: number;
  targetPos: THREE.Vector3;
  wanderTimer: number;
  attackCooldown: number;
  hitFlash: number;
  walkPhase: number;
  targetType: 'none' | 'zombie' | 'player' | 'npc';
  targetId: string | null;
  isVengeful: boolean;
  speechText: string;
  speechTone: 'normal' | 'heavy' | 'war';
  speechTimer: number;
  weaponObj: Weapon;
}

interface ActiveProjectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  damage: number;
  blastRadius: number;
  color: string;
  ownerType: 'player' | 'player2' | 'npc';
  ownerId: string;
  isRocket: boolean;
}

interface ActiveTnt {
  id: string;
  group: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  fuse: number;
  armedAge: number;
  detonating: boolean;
}

interface ActiveCrate {
  id: string;
  rarity: CrateRarity;
  group: THREE.Group;
  pos: THREE.Vector3;
  age: number;
}

interface PooledParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

interface FloatingCoinPopup {
  id: string;
  pos: THREE.Vector3;
  text: string;
  life: number;
}

export interface WorldCallbacks {
  onHudUpdate: (snapshot: GameHudSnapshot) => void;
  onZombieKilled: (coinsAwarded: number) => void;
  onMissionProgress: (type: MissionType, amount: number) => void;
  onCrateOpened: (rarity: CrateRarity) => void;
  onNpcEvent: (npcId: string, npcName: string, line: string, mood: NpcMood) => void;
  onHouseAction: (kind: 'fridge' | 'bed' | 'arcade' | 'sofa' | 'upgrade_bench') => void;
  onPlayerDied: (cause: DeathCause) => void;
  onWorldToast: (message: string) => void;
}

// Every NPC is equipped with firearms or heavy explosives!
const NPC_SEED_PROFILES: Array<Omit<NpcProfile, 'mood' | 'hp' | 'maxHp'>> = [
  { id: 'npc_noob', name: 'Cabo_3000', shirtColor: '#1e293b', pantsColor: '#0f172a', skinColor: '#d4a373', hatColor: '#334155', weaponId: 'pistol', personality: 'Gatillo rápido' },
  { id: 'npc_barto', name: 'ElBarto_Sicario', shirtColor: '#450a0a', pantsColor: '#18181b', skinColor: '#d9a066', hatColor: '#7f1d1d', weaponId: 'bazooka', personality: 'Explosivos sin filtro' },
  { id: 'npc_dona', name: 'Doña_Bazuca', shirtColor: '#3b0764', pantsColor: '#18181b', skinColor: '#c68b59', hatColor: '#9a3412', weaponId: 'bazooka', personality: 'Artillería pesada' },
  { id: 'npc_builder', name: 'Merc_Builder', shirtColor: '#365314', pantsColor: '#1c1917', skinColor: '#d4a373', hatColor: '#4d7c0f', weaponId: 'rifle', personality: 'Fuego automático' },
  { id: 'npc_chido', name: 'Chido_SpecOps', shirtColor: '#0f172a', pantsColor: '#18181b', skinColor: '#cbd5e1', hatColor: '#0284c7', weaponId: 'laser', personality: 'Frío hasta que lo provocan' },
  { id: 'npc_taco', name: 'Sniper_Taco', shirtColor: '#7c2d12', pantsColor: '#18181b', skinColor: '#d9a066', hatColor: '#27272a', weaponId: 'shotgun', personality: 'Sin piedad' },
];

export class WorldEngine {
  private container: HTMLElement;
  private callbacks: WorldCallbacks;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private raycaster = new THREE.Raycaster();
  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();

  private colliders: BoxCollider[] = [];
  private house!: HouseBuildResult;
  private houseDoorOpen = true;
  private doorAngle = -Math.PI * 0.46;

  // Player 1
  private playerRig!: ArticulatedCharacterRig;
  private playerPos = new THREE.Vector3(0, 0, 12);
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI;
  private playerGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private walkPhase = 0;
  private swingTimer = 0;
  private recoilKick = 0;
  private fireCooldown = 0;
  private hp = 100;
  private maxHp = 100;
  private food = 100;
  private maxFood = 100;
  private isRegenerating = false;
  private damageFlash = 0;
  private coins = 2000;
  private zombiesKilled = 0;
  private survivalAccum = 0;
  private danceTimer = 0;
  private touchSprint = false;
  private blastAirborneTimer = 0;

  // Muzzle Flash Light & Mesh
  private muzzleLight!: THREE.PointLight;
  private muzzleFlashMesh!: THREE.Mesh;
  private muzzleFlashTimer = 0;

  // Player 2 (Local Co-op)
  private p2Enabled = false;
  private p2Rig!: ArticulatedCharacterRig;
  private p2Pos = new THREE.Vector3(3, 0, 12);
  private p2Vel = new THREE.Vector3();
  private p2Yaw = Math.PI;
  private p2Grounded = true;
  private p2Hp = 100;
  private p2Cooldown = 0;

  // BroadcastChannel Local Tab Peers
  private tabPeers = new Map<string, { rig: ArticulatedCharacterRig; pos: THREE.Vector3; yaw: number; lastSeen: number }>();
  private myPeerId = `peer_${Math.random().toString(36).slice(2, 8)}`;
  private broadcastChannel: BroadcastChannel | null = null;
  private peerBroadcastTimer = 0;

  // Companions
  private poRig!: THREE.Group;
  private poPos = new THREE.Vector3(-10, 0, -5);
  private poState: PoState = {
    name: 'Po',
    hunger: 85,
    happiness: 90,
    cleanliness: 95,
    color: '#92400e',
    hat: 'crown',
    coinsEarned: 0,
  };

  private petRig!: THREE.Group;
  private petPos = new THREE.Vector3(-1.5, 1.2, 11);
  private streakPet: StreakPetState = {
    streakCount: 0,
    bestStreak: 0,
    petName: 'RachaRex',
    skin: 'dragon',
    multiplier: 1,
    lastComboAt: 0,
  };

  // Entities
  private zombies: ActiveZombie[] = [];
  private zombieSpawnTimer = 0.8;
  private npcs: ActiveNpc[] = [];
  private projectiles: ActiveProjectile[] = [];
  private activeTnts: ActiveTnt[] = [];
  private tntPlacedCount = 0;
  private crates: ActiveCrate[] = [];
  private crateSpawnTimer = 6;
  private particlePool: PooledParticle[] = [];
  private particleCursor = 0;
  private popups: FloatingCoinPopup[] = [];

  private projGeo = new THREE.BoxGeometry(0.24, 0.24, 0.56);

  // Camera & Feel
  private camYaw = 0;
  private camPitch = 0.36;
  private camDist = 11.5;
  private camShake = 0;
  private hitstopTimer = 0;
  private isDraggingCamera = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerMovedDist = 0;
  private titleAngle = 0;

  // State
  private phase: GamePhase = 'title';
  private heavyMode = true;
  private cameraSensitivity = 1.0;
  private weapons: Weapon[] = [];
  private equippedWeapon!: Weapon;
  private favoriteWeaponId: string | null = null;
  private war3000Timer = 0;
  private hudEmitTimer = 0;

  private keys = new Set<string>();
  private fireHeld = false;
  private touchMove = { x: 0, y: 0 };
  private rotatedLandscape = false;

  constructor(
    container: HTMLElement,
    initialWeapons: Weapon[],
    callbacks: WorldCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.weapons = initialWeapons;
    this.equippedWeapon = initialWeapons[1] || initialWeapons[0];

    this.initRendererAndScene();
    this.initParticlePool();
    this.buildWorld();
    this.bindInput();
    this.startLoop();
  }

  private initRendererAndScene() {
    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // Gritty overcast tactical sky & fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#202733');
    this.scene.fog = new THREE.FogExp2('#202733', 0.0085);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.2, 260);

    const hemi = new THREE.HemisphereLight('#94a3b8', '#1c1917', 0.62);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffedd5', 2.05);
    sun.position.set(28, 42, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 130;
    const d = 48;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight('#60a5fa', 0.48);
    rim.position.set(-28, 18, -26);
    this.scene.add(rim);

    this.muzzleLight = new THREE.PointLight('#fb923c', 0, 14, 1.5);
    this.scene.add(this.muzzleLight);

    this.muzzleFlashMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshBasicMaterial({ color: '#fde047' })
    );
    this.muzzleFlashMesh.visible = false;
    this.scene.add(this.muzzleFlashMesh);
  }

  private initParticlePool() {
    const geo = new THREE.BoxGeometry(0.26, 0.26, 0.26);
    for (let i = 0; i < 72; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#f97316' });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particlePool.push({
        mesh,
        mat,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.7,
        active: false,
      });
    }
  }

  private buildWorld() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const envColliders = createWorldEnvironment(this.scene, maxAniso);
    this.house = createHouse3D(maxAniso);
    this.scene.add(this.house.group);
    this.colliders = [...envColliders, ...this.house.colliders];

    // Classic yellow/blue/green mold from 77873.jpg
    this.playerRig = createClassicNoobPlayer();
    this.playerRig.root.position.copy(this.playerPos);
    this.scene.add(this.playerRig.root);
    this.refreshPlayerWeaponMesh();

    this.p2Rig = createBlockyCharacter({
      skinColor: '#d4a373',
      shirtColor: '#7f1d1d',
      pantsColor: '#18181b',
      hatColor: '#27272a',
      faceVariant: 'player',
    });
    this.p2Rig.weaponAnchor.add(createWeaponMesh({ kind: 'pistol', color: '#94a3b8' }));
    this.p2Rig.root.visible = false;
    this.scene.add(this.p2Rig.root);

    this.poRig = createPo3D(this.poState);
    this.poRig.position.copy(this.poPos);
    this.scene.add(this.poRig);

    this.petRig = createStreakPet3D(this.streakPet.skin);
    this.petRig.position.copy(this.petPos);
    this.scene.add(this.petRig);

    this.spawnInitialNpcs();
    this.spawnMysteryBox('rara', new THREE.Vector3(10, 0, -6));
    this.spawnMysteryBox('comun', new THREE.Vector3(-8, 0, 14));

    for (let i = 0; i < 6; i++) {
      this.spawnZombie();
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public async applyMinecraftSkin(dataUrl: string | null, isSlim = false) {
    const oldPos = this.playerRig.root.position.clone();
    const oldRot = this.playerRig.root.rotation.y;
    this.scene.remove(this.playerRig.root);

    if (dataUrl) {
      this.playerRig = await createMinecraftSkinnedCharacter(dataUrl, isSlim);
    } else {
      this.playerRig = createClassicNoobPlayer();
    }

    this.playerRig.root.position.copy(oldPos);
    this.playerRig.root.rotation.y = oldRot;
    this.scene.add(this.playerRig.root);
    this.refreshPlayerWeaponMesh();
  }

  private spawnInitialNpcs() {
    const npcWeaponPresets: Record<string, Weapon> = {
      pistol: { ...this.weapons[1], id: 'npc_pistol', kind: 'pistol', color: '#d97706', damage: 45, fireRate: 2.1, range: 32, blastRadius: 0, projectileSpeed: 42 },
      bazooka: { ...this.weapons[3] || this.weapons[2], id: 'npc_bazooka', kind: 'bazooka', color: '#dc2626', damage: 98, fireRate: 0.78, range: 38, blastRadius: 6.2, projectileSpeed: 29 },
      rifle: { ...this.weapons[1], id: 'npc_rifle', kind: 'rifle', color: '#65a30d', damage: 36, fireRate: 3.8, range: 34, blastRadius: 0, projectileSpeed: 46 },
      laser: { ...this.weapons[1], id: 'npc_laser', kind: 'laser', color: '#f97316', damage: 64, fireRate: 1.9, range: 38, blastRadius: 1.2, projectileSpeed: 54 },
      shotgun: { ...this.weapons[1], id: 'npc_shotgun', kind: 'shotgun', color: '#b45309', damage: 74, fireRate: 1.3, range: 26, blastRadius: 1.4, projectileSpeed: 38 },
    };

    NPC_SEED_PROFILES.forEach((seed, idx) => {
      const angle = (idx / NPC_SEED_PROFILES.length) * Math.PI * 2;
      const pos = new THREE.Vector3(Math.cos(angle) * 10, 0, 10 + Math.sin(angle) * 9);
      const rig = createBlockyCharacter({
        skinColor: seed.skinColor,
        shirtColor: seed.shirtColor,
        pantsColor: seed.pantsColor,
        hatColor: seed.hatColor,
        faceVariant: 'npc',
      });
      const weaponObj = npcWeaponPresets[seed.weaponId] || npcWeaponPresets.pistol;
      rig.weaponAnchor.add(createWeaponMesh(weaponObj));
      rig.root.position.copy(pos);
      this.scene.add(rig.root);

      this.npcs.push({
        profile: { ...seed, mood: 'calm', hp: 140, maxHp: 140 },
        rig,
        pos,
        vel: new THREE.Vector3(),
        lastPos: pos.clone(),
        stuckTimer: 0,
        avoidTimer: 0,
        avoidSign: idx % 2 === 0 ? 1 : -1,
        targetPos: pos.clone(),
        wanderTimer: 1 + idx * 0.6,
        attackCooldown: 0.3,
        hitFlash: 0,
        walkPhase: idx,
        targetType: 'none',
        targetId: null,
        isVengeful: false,
        speechText: '',
        speechTone: 'normal',
        speechTimer: 0,
        weaponObj,
      });
    });
  }

  private bindInput() {
    const canvas = this.renderer.domElement;
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    canvas.addEventListener('wheel', this.onWheel, { passive: true });
    canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  private onContextMenu = (e: MouseEvent) => e.preventDefault();

  public resize() {
    this.onResize();
  }

  public setRotatedLandscape(rotated: boolean) {
    this.rotatedLandscape = rotated;
    requestAnimationFrame(() => this.onResize());
  }

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onWindowBlur = () => {
    this.keys.clear();
    this.fireHeld = false;
    this.isDraggingCamera = false;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    this.keys.add(e.code);
    if (this.phase === 'playing') {
      if (e.code === 'Space') {
        this.jumpBufferTimer = 0.14;
      } else if (e.code === 'KeyE') {
        this.triggerInteract();
      } else if (e.code === 'KeyF') {
        this.fireHeld = true;
      } else if (e.code === 'KeyU' && this.p2Enabled && this.p2Grounded) {
        this.p2Vel.y = 11.5;
        this.p2Grounded = false;
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'KeyF') this.fireHeld = false;
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerMovedDist = 0;

    if (e.button === 0) {
      if (this.equippedWeapon.kind !== 'tnt') {
        this.fireHeld = true;
      }
      this.isDraggingCamera = true;
    } else if (e.button === 2) {
      this.isDraggingCamera = true;
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (!this.isDraggingCamera || this.phase !== 'playing') return;
    const rawDx = e.clientX - this.lastPointerX;
    const rawDy = e.clientY - this.lastPointerY;
    this.pointerMovedDist += Math.hypot(rawDx, rawDy);
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    const dx = this.rotatedLandscape ? rawDy : rawDx;
    const dy = this.rotatedLandscape ? -rawDx : rawDy;
    const sens = 0.0065 * this.cameraSensitivity;
    this.camYaw -= dx * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens, 0.12, 1.18);
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      if (this.phase === 'playing' && this.equippedWeapon.kind === 'tnt' && this.pointerMovedDist < 10) {
        this.placeTntAtClientPos(e.clientX, e.clientY);
      }
      this.fireHeld = false;
    }
    this.isDraggingCamera = false;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing') return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.008, 4.5, 24);
  };

  public setPhase(phase: GamePhase) {
    this.phase = phase;
    if (phase !== 'playing') {
      this.keys.clear();
      this.fireHeld = false;
    }
  }

  public setTouchMove(x: number, y: number) {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  public setTouchFire(firing: boolean) {
    this.fireHeld = firing;
    if (firing && this.equippedWeapon.kind === 'tnt' && this.fireCooldown <= 0) {
      this.spawnTntInFrontOfPlayer();
      this.fireCooldown = 0.14;
    }
  }

  public setTouchSprint(sprinting: boolean) {
    this.touchSprint = sprinting;
  }

  public triggerTouchJump() {
    this.jumpBufferTimer = 0.16;
  }

  public orbitCameraDelta(dx: number, dy: number) {
    const sens = 0.007 * this.cameraSensitivity;
    this.camYaw -= dx * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens, 0.12, 1.18);
  }

  public handleOpenCanvasTap(clientX: number, clientY: number) {
    if (this.phase !== 'playing') return;
    if (this.equippedWeapon.kind === 'tnt') {
      this.placeTntAtClientPos(clientX, clientY);
    }
  }

  public placeTntAtClientPos(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    let ndcX: number;
    let ndcY: number;
    if (this.rotatedLandscape) {
      const localW = this.container.clientWidth || rect.height;
      const localH = this.container.clientHeight || rect.width;
      const lx = clientY - rect.top;
      const ly = rect.right - clientX;
      ndcX = (lx / localW) * 2 - 1;
      ndcY = -(ly / localH) * 2 + 1;
    } else {
      ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    }
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);

    if (this.raycaster.ray.intersectPlane(_groundPlane, _rayHit)) {
      const toHit = _v2.subVectors(_rayHit, this.playerPos);
      const dist = toHit.length();
      if (dist > 14) {
        toHit.normalize().multiplyScalar(14);
        _rayHit.copy(this.playerPos).add(toHit);
      }
      this.spawnTntCrate(new THREE.Vector3(_rayHit.x, Math.max(0.15, this.playerPos.y + 0.6), _rayHit.z));
    } else {
      this.spawnTntInFrontOfPlayer();
    }
  }

  public spawnTntInFrontOfPlayer() {
    _v1.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw)).normalize();
    const pos = this.playerPos.clone().addScaledVector(_v1, 1.65);
    pos.y += 0.65;
    this.spawnTntCrate(pos);
  }

  private spawnTntCrate(pos: THREE.Vector3) {
    if (this.activeTnts.length >= 45) {
      // Detonate oldest to keep frame budget ultra-fast
      this.detonateTnt(this.activeTnts[0]);
    }
    const group = createTntCrate3D(1.0);
    // Tiny scatter so rapid taps right on top of each other collide immediately!
    const jitterX = (Math.random() - 0.5) * 0.28;
    const jitterZ = (Math.random() - 0.5) * 0.28;
    const spawnPos = new THREE.Vector3(pos.x + jitterX, pos.y, pos.z + jitterZ);
    group.position.copy(spawnPos);
    this.scene.add(group);

    this.tntPlacedCount++;
    soundEngine.playTntPlace();

    this.activeTnts.push({
      id: `tnt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      group,
      pos: spawnPos,
      vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, 2.2, (Math.random() - 0.5) * 1.4),
      fuse: 4.5,
      armedAge: 0,
      detonating: false,
    });
  }

  public setHeavyMode(heavy: boolean) {
    this.heavyMode = heavy;
  }

  public setCameraSensitivity(sens: number) {
    this.cameraSensitivity = sens;
  }

  public syncWeapons(weapons: Weapon[], equippedId: string, favoriteId: string | null) {
    this.weapons = weapons;
    this.favoriteWeaponId = favoriteId;
    const found = weapons.find((w) => w.id === equippedId);
    if (found && found.id !== this.equippedWeapon.id) {
      this.equippedWeapon = found;
      this.refreshPlayerWeaponMesh();
    } else if (found) {
      this.equippedWeapon = found;
    }
  }

  public setCoins(coins: number) {
    this.coins = coins;
  }

  public getCoins(): number {
    return this.coins;
  }

  public updatePoState(po: PoState) {
    this.poState = po;
    const pos = this.poRig.position.clone();
    this.scene.remove(this.poRig);
    this.poRig = createPo3D(po);
    this.poRig.position.copy(pos);
    this.scene.add(this.poRig);
  }

  public updateStreakPet(pet: StreakPetState) {
    const skinChanged = pet.skin !== this.streakPet.skin;
    this.streakPet = pet;
    if (skinChanged) {
      const pos = this.petRig.position.clone();
      this.scene.remove(this.petRig);
      this.petRig = createStreakPet3D(pet.skin);
      this.petRig.position.copy(pos);
      this.scene.add(this.petRig);
    }
  }

  public setLocalP2Enabled(enabled: boolean) {
    this.p2Enabled = enabled;
    this.p2Rig.root.visible = enabled;
    if (enabled) {
      this.p2Pos.set(this.playerPos.x + 2.5, 0, this.playerPos.z + 1.5);
      this.p2Hp = 100;
      this.callbacks.onWorldToast('Jugador 2 conectado (Teclas IJKL + U Saltar + O Disparar)');
    }
  }

  public setTabSyncEnabled(enabled: boolean, roomCode: string) {
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
      this.broadcastChannel = null;
    }
    for (const peer of this.tabPeers.values()) {
      this.scene.remove(peer.rig.root);
    }
    this.tabPeers.clear();

    if (enabled && typeof BroadcastChannel !== 'undefined') {
      this.broadcastChannel = new BroadcastChannel(`bloxcaos_room_${roomCode}`);
      this.broadcastChannel.onmessage = (ev) => {
        const data = ev.data;
        if (!data || data.peerId === this.myPeerId) return;
        let peer = this.tabPeers.get(data.peerId);
        if (!peer) {
          const rig = createBlockyCharacter({
            skinColor: '#d4a373',
            shirtColor: '#4c1d95',
            pantsColor: '#0f172a',
            hatColor: '#0284c7',
            faceVariant: 'player',
          });
          this.scene.add(rig.root);
          peer = { rig, pos: new THREE.Vector3(), yaw: 0, lastSeen: Date.now() };
          this.tabPeers.set(data.peerId, peer);
          this.callbacks.onWorldToast('¡Jugador local conectado desde otra pestaña!');
        }
        peer.pos.set(data.x, data.y, data.z);
        peer.yaw = data.yaw;
        peer.lastSeen = Date.now();
      };
    }
  }

  public getTabPeerCount(): number {
    return this.tabPeers.size;
  }

  public respawnPlayer() {
    this.hp = this.maxHp;
    this.food = this.maxFood;
    this.damageFlash = 0;
    this.playerPos.set(-16, 0.2, -13);
    this.playerVel.set(0, 0, 0);
    // Vengeful NPCs KEEP hunting across respawns until they kill the player themselves!
    const vengefulCount = this.npcs.filter((n) => n.isVengeful).length;
    if (vengefulCount > 0) {
      this.callbacks.onWorldToast(`Reapareciste, ¡pero ${vengefulCount} NPC(s) vengativos siguen tras de ti!`);
    } else {
      this.callbacks.onWorldToast('Reapareciste dentro del Refugio.');
    }
  }

  public applyMagicWorldAction(action: MagicWorldAction) {
    if (action === 'spawn_zombies') {
      for (let i = 0; i < 6; i++) this.spawnZombie();
      this.callbacks.onWorldToast('¡Micrófono Mágico invocó una horda zombie!');
    } else if (action === 'war3000') {
      this.triggerGlobalWar3000();
    } else if (action === 'rain_coins') {
      this.coins += 3000;
      this.spawnPopup(this.playerPos.clone().add(new THREE.Vector3(0, 2.5, 0)), '+3,000 MONEDAS');
      soundEngine.playCoin();
      this.callbacks.onWorldToast('¡Lluvia de +3,000 monedas!');
    } else if (action === 'feed_player') {
      this.food = this.maxFood;
      this.hp = Math.min(this.maxHp, this.hp + 45);
      soundEngine.playEat();
      this.callbacks.onWorldToast('¡Raciones entregadas! Comida al 100%');
    } else if (action === 'drop_crate') {
      const dropPos = this.playerPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 0, -4));
      this.spawnMysteryBox('legendaria', dropPos);
      this.callbacks.onWorldToast('¡Caja Legendaria lanzada frente a ti!');
    } else if (action === 'dance_party') {
      this.danceTimer = 8;
      this.callbacks.onWorldToast('¡Modo Caos Festivo activado 8s!');
    }
  }

  public triggerGlobalWar3000() {
    this.war3000Timer = 20;
    soundEngine.playWar3000();
    this.npcs.forEach((npc, idx) => {
      npc.profile.mood = 'war3000';
      const other = this.npcs[(idx + 1) % this.npcs.length];
      npc.targetType = 'npc';
      npc.targetId = other.profile.id;
      npc.attackCooldown = 0.05;
      this.setNpcSpeech(npc, pickDialogue('war3000', 'war', this.heavyMode), this.heavyMode ? 'heavy' : 'war');
    });
    this.callbacks.onWorldToast('¡¡GUERRA 3000 DESATADA!! Balacera total en el sector.');
  }

  public addCoinsFromExternal(amount: number) {
    this.coins += amount;
    soundEngine.playCoin();
  }

  public spendCoins(amount: number): boolean {
    if (this.coins < amount) return false;
    this.coins -= amount;
    return true;
  }

  public getNpcList(): NpcProfile[] {
    return this.npcs.map((n) => ({ ...n.profile }));
  }

  private refreshPlayerWeaponMesh() {
    this.playerRig.weaponAnchor.clear();
    this.playerRig.weaponAnchor.add(this.playerRig.muzzlePoint);
    this.playerRig.weaponAnchor.add(createWeaponMesh(this.equippedWeapon));
  }

  public triggerInteract() {
    const prompt = this.findNearbyPrompt();
    if (!prompt) return;

    if (prompt.kind === 'house_door') {
      this.houseDoorOpen = !this.houseDoorOpen;
      soundEngine.playSwing();
    } else if (prompt.kind === 'fridge') {
      this.food = this.maxFood;
      this.hp = Math.min(this.maxHp, this.hp + 25);
      soundEngine.playEat();
      this.spawnPopup(this.playerPos.clone().add(new THREE.Vector3(0, 2.4, 0)), '+100% COMIDA');
      this.callbacks.onMissionProgress('eat_in_house', 1);
      this.callbacks.onHouseAction('fridge');
    } else if (prompt.kind === 'bed') {
      this.hp = this.maxHp;
      soundEngine.playCrateOpen();
      this.spawnPopup(this.playerPos.clone().add(new THREE.Vector3(0, 2.4, 0)), 'VIDA 100%');
      this.callbacks.onMissionProgress('eat_in_house', 1);
      this.callbacks.onHouseAction('bed');
    } else if (prompt.kind === 'arcade') {
      this.coins += 500;
      soundEngine.playCoin();
      this.spawnPopup(this.playerPos.clone().add(new THREE.Vector3(0, 2.4, 0)), '+500');
      this.callbacks.onHouseAction('arcade');
    } else if (prompt.kind === 'sofa') {
      this.hp = Math.min(this.maxHp, this.hp + 20);
      this.food = Math.min(this.maxFood, this.food + 15);
      soundEngine.playEat();
      this.callbacks.onWorldToast('Recuperaste aliento en el refugio (+20 Vida, +15 Comida)');
      this.callbacks.onHouseAction('sofa');
    } else if (prompt.kind === 'upgrade_bench') {
      this.callbacks.onHouseAction('upgrade_bench');
    } else if (prompt.kind === 'crate') {
      this.openCrate(prompt.id);
    } else if (prompt.kind === 'npc') {
      const npc = this.npcs.find((n) => n.profile.id === prompt.id);
      if (npc) {
        if (npc.profile.mood === 'calm' && !npc.isVengeful) npc.profile.mood = 'friendly';
        const line = pickDialogue(npc.profile.mood, 'greet', this.heavyMode);
        this.setNpcSpeech(npc, line, npc.isVengeful || npc.profile.mood === 'furious' || npc.profile.mood === 'war3000' ? 'heavy' : 'normal');
        soundEngine.playPhonePing();
        this.callbacks.onNpcEvent(npc.profile.id, npc.profile.name, line, npc.profile.mood);
      }
    } else if (prompt.kind === 'po') {
      this.poState.happiness = Math.min(100, this.poState.happiness + 15);
      this.coins += 300;
      soundEngine.playCoin();
      this.spawnPopup(this.poPos.clone().add(new THREE.Vector3(0, 1.8, 0)), 'PO +300');
    }
  }

  private findNearbyPrompt(): NearbyPrompt | null {
    for (const c of this.crates) {
      if (c.pos.distanceTo(this.playerPos) < 2.7) {
        return {
          kind: 'crate',
          id: c.id,
          label: `Suministro (${c.rarity.toUpperCase()})`,
          sublabel: 'Abrir Caja [E]',
        };
      }
    }
    for (const item of this.house.interactables) {
      if (item.pos.distanceTo(this.playerPos) < item.radius) {
        return {
          kind: item.kind,
          id: item.id,
          label: item.label,
          sublabel: item.sublabel,
        };
      }
    }
    if (this.poPos.distanceTo(this.playerPos) < 2.6) {
      return {
        kind: 'po',
        id: 'po_3d',
        label: `${this.poState.name}`,
        sublabel: 'Acariciar (+300 monedas) [E]',
      };
    }
    for (const npc of this.npcs) {
      if (npc.pos.distanceTo(this.playerPos) < 3.2) {
        return {
          kind: 'npc',
          id: npc.profile.id,
          label: `${npc.profile.name}`,
          sublabel: npc.isVengeful || npc.profile.mood === 'furious' || npc.profile.mood === 'war3000' ? 'Hablar (¡VENGATIVO!) [E]' : 'Saludar [E]',
        };
      }
    }
    return null;
  }

  private openCrate(crateId: string) {
    const idx = this.crates.findIndex((c) => c.id === crateId);
    if (idx === -1) return;
    const crate = this.crates[idx];
    this.scene.remove(crate.group);
    this.crates.splice(idx, 1);

    soundEngine.playCrateOpen();
    this.spawnParticles(crate.pos.clone().add(new THREE.Vector3(0, 1, 0)), '#f59e0b', 14);

    const rewardMap: Record<CrateRarity, number> = {
      comun: 1500,
      rara: 3000,
      epica: 6000,
      legendaria: 12000,
    };
    const bonusCoins = rewardMap[crate.rarity];
    this.coins += bonusCoins;
    this.food = Math.min(this.maxFood, this.food + 30);
    this.spawnPopup(crate.pos.clone().add(new THREE.Vector3(0, 2, 0)), `+${bonusCoins.toLocaleString()} CAJA`);
    this.callbacks.onCrateOpened(crate.rarity);
    this.callbacks.onMissionProgress('open_crates', 1);
  }

  private spawnMysteryBox(forcedRarity?: CrateRarity, forcedPos?: THREE.Vector3) {
    if (this.crates.length >= 4) return;
    const roll = Math.random();
    const rarity: CrateRarity =
      forcedRarity ?? (roll > 0.9 ? 'legendaria' : roll > 0.68 ? 'epica' : roll > 0.35 ? 'rara' : 'comun');

    const pos =
      forcedPos ??
      new THREE.Vector3((Math.random() - 0.5) * 44, 0, (Math.random() - 0.5) * 44);
    if (pos.distanceTo(new THREE.Vector3(0, 0, 14)) < 5.5) pos.x += 8;

    const group = createMysteryBox3D(rarity);
    group.position.copy(pos);
    this.scene.add(group);
    this.crates.push({
      id: `crate_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      rarity,
      group,
      pos,
      age: 0,
    });
  }

  private spawnZombie() {
    if (this.zombies.length >= 16) return;
    const angle = Math.random() * Math.PI * 2;
    const dist = 20 + Math.random() * 14;
    const fromGraveyard = Math.random() < 0.55;
    const pos = fromGraveyard
      ? new THREE.Vector3(24 + (Math.random() - 0.5) * 12, 0, -20 + (Math.random() - 0.5) * 12)
      : new THREE.Vector3(
          THREE.MathUtils.clamp(Math.cos(angle) * dist, -40, 40),
          0,
          THREE.MathUtils.clamp(Math.sin(angle) * dist, -40, 40)
        );

    const variant = Math.floor(Math.random() * 10);
    const rig = createZombieMesh(variant);
    rig.root.position.copy(pos);
    this.scene.add(rig.root);

    const maxHp = 75 + Math.min(200, Math.floor(this.zombiesKilled * 1.4));
    this.zombies.push({
      id: `z_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      rig,
      pos,
      vel: new THREE.Vector3(),
      hp: maxHp,
      maxHp,
      speed: 4.2 + Math.random() * 1.8,
      attackCooldown: 0,
      windupTimer: 0,
      hitFlash: 0,
      walkPhase: Math.random() * 6,
    });
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      if (this.phase === 'title') {
        this.updateTitlePan(dt);
      } else if (this.phase === 'playing') {
        if (this.hitstopTimer > 0) {
          this.hitstopTimer -= dt;
        } else {
          this.stepSimulation(dt);
        }
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) this.afterDraw(tick);
    else this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTitlePan(dt: number) {
    this.titleAngle += dt * 0.2;
    const r = 26;
    this.camera.position.set(Math.cos(this.titleAngle) * r, 11.5, Math.sin(this.titleAngle) * r);
    this.camera.lookAt(-4, 2.2, -2);
    this.poRig.position.y = Math.abs(Math.sin(this.titleAngle * 5)) * 0.25;
    for (const c of this.crates) {
      c.group.rotation.y += dt * 0.9;
    }
  }

  private stepSimulation(dt: number) {
    this.survivalAccum += dt;
    if (this.survivalAccum >= 1) {
      this.survivalAccum -= 1;
      this.callbacks.onMissionProgress('survive_time', 1);
    }

    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.6);
    if (this.blastAirborneTimer > 0) this.blastAirborneTimer = Math.max(0, this.blastAirborneTimer - dt);

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) {
        this.muzzleLight.intensity = 0;
        this.muzzleFlashMesh.visible = false;
      }
    }

    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint;
    const foodDrain = sprinting ? 1.45 : 0.6;
    this.food = Math.max(0, this.food - foodDrain * dt);

    if (this.hp < this.maxHp * 0.85 && this.food > 1) {
      this.isRegenerating = true;
      this.hp = Math.min(this.maxHp, this.hp + 7.5 * dt);
      this.food = Math.max(0, this.food - 5.2 * dt);
    } else {
      this.isRegenerating = false;
    }

    this.updatePlayer1(dt);
    if (this.p2Enabled) this.updatePlayer2(dt);

    const targetDoor = this.houseDoorOpen ? -Math.PI * 0.48 : 0;
    this.doorAngle = THREE.MathUtils.damp(this.doorAngle, targetDoor, 8, dt);
    this.house.doorPivot.rotation.y = this.doorAngle;

    this.updateCompanions(dt);

    this.zombieSpawnTimer -= dt;
    if (this.zombieSpawnTimer <= 0) {
      this.spawnZombie();
      this.zombieSpawnTimer = Math.max(1.0, 2.5 - this.zombiesKilled * 0.02);
    }
    this.updateZombies(dt);

    if (this.war3000Timer > 0) this.war3000Timer = Math.max(0, this.war3000Timer - dt);
    this.updateNpcs(dt);
    this.updateTnts(dt);
    this.updateProjectiles(dt);

    this.crateSpawnTimer -= dt;
    if (this.crateSpawnTimer <= 0) {
      this.spawnMysteryBox();
      this.crateSpawnTimer = 14;
    }
    for (const c of this.crates) {
      c.age += dt;
      c.group.rotation.y += dt * 1.1;
      c.group.children[0].position.y = 0.72 + Math.sin(c.age * 3) * 0.12;
    }
    this.updateParticles(dt);

    if (this.broadcastChannel) {
      this.peerBroadcastTimer += dt;
      if (this.peerBroadcastTimer >= 0.05) {
        this.peerBroadcastTimer = 0;
        this.broadcastChannel.postMessage({
          peerId: this.myPeerId,
          x: this.playerPos.x,
          y: this.playerPos.y,
          z: this.playerPos.z,
          yaw: this.playerYaw,
        });
      }
      const now = Date.now();
      for (const [id, peer] of this.tabPeers.entries()) {
        if (now - peer.lastSeen > 5000) {
          this.scene.remove(peer.rig.root);
          this.tabPeers.delete(id);
        } else {
          peer.rig.root.position.lerp(peer.pos, 0.35);
          peer.rig.root.rotation.y = peer.yaw;
        }
      }
    }

    this.updateCamera(dt);

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.05) {
      this.hudEmitTimer = 0;
      this.emitHudSnapshot();
    }
  }

  private updatePlayer1(dt: number) {
    if (this.keys.has('KeyQ')) this.camYaw += 2.2 * dt;
    if (this.keys.has('KeyC')) this.camYaw -= 2.2 * dt;

    let moveX = this.touchMove.x;
    let moveZ = this.touchMove.y;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;

    const len = Math.hypot(moveX, moveZ);
    const isMoving = len > 0.08;
    const sprinting = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint) && this.food > 2;
    const baseSpeed = this.food <= 0 ? 5.6 : sprinting ? 12.8 : 8.6;
    const dampStrength = this.blastAirborneTimer > 0 && !this.playerGrounded ? 1.4 : 14;

    if (isMoving) {
      const nx = moveX / Math.max(1, len);
      const nz = moveZ / Math.max(1, len);
      const sin = Math.sin(this.camYaw);
      const cos = Math.cos(this.camYaw);
      const worldDirX = nx * cos + nz * sin;
      const worldDirZ = -nx * sin + nz * cos;

      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, worldDirX * baseSpeed, dampStrength, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, worldDirZ * baseSpeed, dampStrength, dt);

      const targetYaw = Math.atan2(-worldDirX, -worldDirZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 15);
    } else {
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, this.playerGrounded ? 14 : 0.85, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, this.playerGrounded ? 14 : 0.85, dt);
    }

    if (this.playerGrounded) this.coyoteTimer = 0.12;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      if (this.coyoteTimer > 0) {
        this.playerVel.y = 12.2;
        this.playerGrounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        soundEngine.playJump();
      }
    }

    this.playerVel.y -= 28 * dt;

    this.playerPos.x += this.playerVel.x * dt;
    this.resolveHorizontalCollision(this.playerPos, 0.55);
    this.playerPos.z += this.playerVel.z * dt;
    this.resolveHorizontalCollision(this.playerPos, 0.55);

    this.playerPos.y += this.playerVel.y * dt;
    const floorY = this.getFloorHeightAt(this.playerPos.x, this.playerPos.z, this.playerPos.y);
    if (this.playerPos.y <= floorY) {
      this.playerPos.y = floorY;
      this.playerVel.y = 0;
      this.playerGrounded = true;
    } else {
      this.playerGrounded = false;
    }

    // Outer world safety boundary (240x240 baseplate) — brick walls at ±46 handle inner arena unless launched over!
    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -112, 112);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -112, 112);

    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.swingTimer > 0) this.swingTimer -= dt;
    this.recoilKick = THREE.MathUtils.damp(this.recoilKick, 0, 16, dt);

    if (this.fireHeld && this.fireCooldown <= 0) {
      if (this.equippedWeapon.kind === 'tnt') {
        this.spawnTntInFrontOfPlayer();
        this.fireCooldown = 0.14;
      } else {
        this.firePlayerWeapon('player', this.playerPos, this.playerYaw, this.equippedWeapon);
        const stats = getEffectiveWeaponStats(this.equippedWeapon, this.equippedWeapon.id === this.favoriteWeaponId);
        this.fireCooldown = 1 / Math.max(0.3, stats.fireRate);
        this.swingTimer = 0.2;
      }
    }

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.playerRig.weaponAnchor.position.z = -0.18 + this.recoilKick * 0.25;

    if (this.danceTimer > 0) {
      this.danceTimer -= dt;
      const d = performance.now() * 0.012;
      this.playerRig.leftArmPivot.rotation.x = Math.sin(d) * 1.4;
      this.playerRig.rightArmPivot.rotation.x = -Math.sin(d) * 1.4;
      this.playerRig.bodyPivot.position.y = Math.abs(Math.sin(d * 2)) * 0.25;
    } else {
      this.playerRig.bodyPivot.position.y = 0;
      if (isMoving && this.playerGrounded) {
        this.walkPhase += dt * (sprinting ? 14 : 10);
        const swing = Math.sin(this.walkPhase) * 0.65;
        this.playerRig.leftLegPivot.rotation.x = swing;
        this.playerRig.rightLegPivot.rotation.x = -swing;
        this.playerRig.leftArmPivot.rotation.x = -swing * 0.8;
      } else {
        this.playerRig.leftLegPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLegPivot.rotation.x, 0, 12, dt);
        this.playerRig.rightLegPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLegPivot.rotation.x, 0, 12, dt);
        this.playerRig.leftArmPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArmPivot.rotation.x, 0, 12, dt);
      }

      if (this.swingTimer > 0 && this.equippedWeapon.kind === 'melee') {
        this.playerRig.rightArmPivot.rotation.x = Math.PI * 0.55 + Math.sin(this.swingTimer * 28) * 0.75;
      } else if (this.equippedWeapon.kind !== 'melee') {
        this.playerRig.rightArmPivot.rotation.x = Math.PI * 0.48 + this.recoilKick * 0.75;
      } else {
        this.playerRig.rightArmPivot.rotation.x = isMoving ? Math.sin(this.walkPhase) * 0.5 : 0;
      }
    }
  }

  private updatePlayer2(dt: number) {
    let mx = 0;
    let mz = 0;
    if (this.keys.has('KeyI')) mz -= 1;
    if (this.keys.has('KeyK')) mz += 1;
    if (this.keys.has('KeyJ')) mx -= 1;
    if (this.keys.has('KeyL')) mx += 1;

    const len = Math.hypot(mx, mz);
    if (len > 0) {
      const dirX = mx / len;
      const dirZ = mz / len;
      this.p2Pos.x += dirX * 8.4 * dt;
      this.resolveHorizontalCollision(this.p2Pos, 0.55);
      this.p2Pos.z += dirZ * 8.4 * dt;
      this.resolveHorizontalCollision(this.p2Pos, 0.55);
      this.p2Yaw = Math.atan2(-dirX, -dirZ);
      const sw = Math.sin(performance.now() * 0.012) * 0.6;
      this.p2Rig.leftLegPivot.rotation.x = sw;
      this.p2Rig.rightLegPivot.rotation.x = -sw;
    } else {
      this.p2Rig.leftLegPivot.rotation.x = 0;
      this.p2Rig.rightLegPivot.rotation.x = 0;
    }

    this.p2Vel.y -= 28 * dt;
    this.p2Pos.y += this.p2Vel.y * dt;
    if (this.p2Pos.y <= 0) {
      this.p2Pos.y = 0;
      this.p2Vel.y = 0;
      this.p2Grounded = true;
    }

    if (this.p2Cooldown > 0) this.p2Cooldown -= dt;
    if (this.keys.has('KeyO') && this.p2Cooldown <= 0) {
      this.p2Cooldown = 0.25;
      this.firePlayerWeapon('player2', this.p2Pos, this.p2Yaw, this.weapons[1] || this.equippedWeapon);
    }

    this.p2Rig.root.position.copy(this.p2Pos);
    this.p2Rig.root.rotation.y = this.p2Yaw;
  }

  private triggerMuzzleFlash(pos: THREE.Vector3, heavy: boolean) {
    this.muzzleLight.position.copy(pos);
    this.muzzleLight.intensity = heavy ? 8.5 : 4.5;
    this.muzzleFlashMesh.position.copy(pos);
    this.muzzleFlashMesh.scale.setScalar(heavy ? 1.65 : 0.9);
    this.muzzleFlashMesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    this.muzzleFlashMesh.visible = true;
    this.muzzleFlashTimer = 0.05;
  }

  private firePlayerWeapon(
    ownerType: 'player' | 'player2',
    originPos: THREE.Vector3,
    yaw: number,
    weapon: Weapon
  ) {
    if (weapon.kind === 'tnt') {
      this.spawnTntInFrontOfPlayer();
      return;
    }
    const isFav = ownerType === 'player' && weapon.id === this.favoriteWeaponId;
    const stats = getEffectiveWeaponStats(weapon, isFav);

    _v1.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();

    if (weapon.kind === 'melee') {
      soundEngine.playSwing();
      if (ownerType === 'player') {
        this.recoilKick = 0.35;
        this.camShake = Math.max(this.camShake, 0.12);
      }
      const hitCenter = _v2.copy(originPos).addScaledVector(_v1, weapon.range * 0.65);
      hitCenter.y += 1.0;

      for (const z of [...this.zombies]) {
        if (z.pos.distanceTo(hitCenter) <= weapon.range * 0.78) {
          this.damageZombie(z, stats.damage, _v1);
        }
      }
      for (const npc of this.npcs) {
        if (npc.pos.distanceTo(hitCenter) <= weapon.range * 0.78) {
          this.damageNpc(npc, stats.damage, 'player', 'player_1', _v1);
        }
      }
      if (stats.blastRadius > 0) {
        this.spawnParticles(hitCenter, '#f97316', 8);
      }
      return;
    }

    soundEngine.playShoot(weapon.kind);

    if (ownerType === 'player') {
      const kickAmt = weapon.kind === 'bazooka' ? 0.85 : weapon.kind === 'shotgun' ? 0.58 : weapon.kind === 'rifle' ? 0.24 : 0.32;
      this.recoilKick = Math.min(1.0, this.recoilKick + kickAmt);
      this.camShake = Math.max(this.camShake, weapon.kind === 'bazooka' ? 0.35 : weapon.kind === 'shotgun' ? 0.22 : 0.08);
    }

    const muzzlePos = originPos.clone().add(new THREE.Vector3(_v1.x * 1.15, 1.38, _v1.z * 1.15));
    this.triggerMuzzleFlash(muzzlePos, weapon.kind === 'bazooka' || weapon.kind === 'shotgun');
    this.spawnParticles(muzzlePos, '#94a3b8', weapon.kind === 'bazooka' ? 6 : 2);

    const pellets = weapon.kind === 'shotgun' ? 4 : 1;
    for (let i = 0; i < pellets; i++) {
      const spread = weapon.kind === 'shotgun' ? (i - 1.5) * 0.11 : 0;
      const dirX = _v1.x * Math.cos(spread) - _v1.z * Math.sin(spread);
      const dirZ = _v1.x * Math.sin(spread) + _v1.z * Math.cos(spread);

      const spawnPos = originPos.clone().add(new THREE.Vector3(dirX * 1.0, 1.38, dirZ * 1.0));
      const mesh = new THREE.Mesh(
        this.projGeo,
        new THREE.MeshStandardMaterial({
          color: weapon.color,
          emissive: weapon.kind === 'laser' || weapon.kind === 'bazooka' ? weapon.color : '#fb923c',
          emissiveIntensity: 1.0,
          roughness: 0.25,
        })
      );
      if (weapon.kind === 'bazooka') mesh.scale.set(1.8, 1.8, 2.3);
      else if (weapon.kind === 'laser') mesh.scale.set(0.7, 0.7, 3.0);

      mesh.position.copy(spawnPos);
      mesh.rotation.y = Math.atan2(-dirX, -dirZ);
      this.scene.add(mesh);

      this.projectiles.push({
        mesh,
        pos: spawnPos,
        vel: new THREE.Vector3(dirX * weapon.projectileSpeed, 0, dirZ * weapon.projectileSpeed),
        life: weapon.range / Math.max(8, weapon.projectileSpeed),
        damage: Math.round(stats.damage / (pellets > 1 ? 2.1 : 1)),
        blastRadius: stats.blastRadius,
        color: weapon.color,
        ownerType,
        ownerId: ownerType === 'player' ? 'player_1' : 'player_2',
        isRocket: weapon.kind === 'bazooka',
      });
    }
  }

  private updateTnts(dt: number) {
    for (let i = this.activeTnts.length - 1; i >= 0; i--) {
      const tnt = this.activeTnts[i];
      tnt.armedAge += dt;
      tnt.vel.y -= 26 * dt;
      tnt.pos.addScaledVector(tnt.vel, dt);
      const floorY = this.getFloorHeightAt(tnt.pos.x, tnt.pos.z, tnt.pos.y);
      if (tnt.pos.y <= floorY) {
        tnt.pos.y = floorY;
        tnt.vel.set(tnt.vel.x * 0.4, 0, tnt.vel.z * 0.4);
      }
      tnt.group.position.copy(tnt.pos);

      // Blink fuse ember when about to detonate
      const spark = tnt.group.children[2] as THREE.Mesh | undefined;
      if (spark) {
        spark.scale.setScalar(tnt.detonating ? 1.7 : 0.85 + Math.sin(tnt.armedAge * 20) * 0.35);
      }

      if (tnt.detonating) {
        tnt.fuse -= dt;
        if (tnt.fuse <= 0) {
          this.detonateTnt(tnt);
        }
      }
    }

    // TNT-to-TNT physical collision check -> IMMEDIATE DETONATION!
    for (let i = 0; i < this.activeTnts.length; i++) {
      const a = this.activeTnts[i];
      if (!a || a.detonating) continue;
      for (let j = i + 1; j < this.activeTnts.length; j++) {
        const b = this.activeTnts[j];
        if (!b || b.detonating) continue;
        if (a.pos.distanceTo(b.pos) < 1.32 && (a.armedAge > 0.04 || b.armedAge > 0.04)) {
          this.detonateTnt(a);
          break;
        }
      }
    }
  }

  private detonateTnt(tnt: ActiveTnt) {
    const idx = this.activeTnts.indexOf(tnt);
    if (idx === -1) return;
    this.activeTnts.splice(idx, 1);
    this.scene.remove(tnt.group);

    const center = tnt.pos.clone().add(new THREE.Vector3(0, 0.55, 0));
    soundEngine.playExplosion();
    this.spawnParticles(center, '#f97316', 14);
    this.spawnParticles(center, '#facc15', 8);
    this.spawnParticles(center, '#3f3f46', 8);

    this.muzzleLight.position.copy(center).add(new THREE.Vector3(0, 1.5, 0));
    this.muzzleLight.intensity = 14;
    this.muzzleFlashTimer = 0.09;
    this.camShake = Math.max(this.camShake, 1.05);

    const blastRadius = 8.4;
    // Chain reaction to any nearby TNT!
    for (const other of this.activeTnts) {
      const d = other.pos.distanceTo(tnt.pos);
      if (d <= blastRadius) {
        other.detonating = true;
        other.fuse = Math.min(other.fuse, 0.055 + d * 0.01);
      }
    }

    // Extreme blast launch velocity on the player (capable of flying right over the 22m brick walls!)
    const distToPlayer = this.playerPos.distanceTo(tnt.pos);
    if (distToPlayer <= 10.5) {
      const falloff = 1 - distToPlayer / 10.5;
      const radial = _v2.subVectors(this.playerPos, tnt.pos);
      radial.y = 0;
      if (radial.lengthSq() < 0.04) {
        radial.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
      } else {
        radial.normalize();
      }
      const upImpulse = 26 + falloff * 24;
      const horizImpulse = 16 + falloff * 26;
      this.playerVel.y = Math.min(96, Math.max(this.playerVel.y, 8) + upImpulse);
      this.playerVel.x += radial.x * horizImpulse;
      this.playerVel.z += radial.z * horizImpulse;
      this.playerGrounded = false;
      this.blastAirborneTimer = 2.6;
      // Light stunt knockback damage so stacking TNTs lets you soar over the brick wall!
      this.damagePlayer(4, 'explosion', true);
    }

    // Damage zombies & NPCs within blast radius
    for (const z of [...this.zombies]) {
      const d = z.pos.distanceTo(tnt.pos);
      if (d <= blastRadius) {
        const push = _v3.subVectors(z.pos, tnt.pos).setY(0).normalize();
        this.damageZombie(z, 260, push);
      }
    }
    for (const npc of this.npcs) {
      const d = npc.pos.distanceTo(tnt.pos);
      if (d <= blastRadius) {
        const push = _v3.subVectors(npc.pos, tnt.pos).setY(0).normalize();
        this.damageNpc(npc, 210, 'player', 'player_1', push);
      }
    }
  }

  private updateCompanions(dt: number) {
    const t = performance.now() * 0.001;
    const poTargetX = -10 + Math.cos(t * 0.7) * 3.2;
    const poTargetZ = -5 + Math.sin(t * 0.7) * 3.2;
    this.poPos.x = THREE.MathUtils.damp(this.poPos.x, poTargetX, 3, dt);
    this.poPos.z = THREE.MathUtils.damp(this.poPos.z, poTargetZ, 3, dt);
    const hop = Math.abs(Math.sin(t * 4.5));
    this.poRig.position.set(this.poPos.x, hop * 0.42, this.poPos.z);
    this.poRig.scale.set(1 + (1 - hop) * 0.08, 1 - (1 - hop) * 0.08, 1 + (1 - hop) * 0.08);
    this.poRig.rotation.y = t * 0.9;

    const desiredPetX = this.playerPos.x - Math.cos(this.playerYaw) * 1.45;
    const desiredPetZ = this.playerPos.z + Math.sin(this.playerYaw) * 1.45;
    this.petPos.x = THREE.MathUtils.damp(this.petPos.x, desiredPetX, 6, dt);
    this.petPos.z = THREE.MathUtils.damp(this.petPos.z, desiredPetZ, 6, dt);
    this.petPos.y = this.playerPos.y + 0.85 + Math.sin(t * 5) * 0.2;
    this.petRig.position.copy(this.petPos);
    this.petRig.rotation.y = this.playerYaw;
  }

  private isInsideHouseXZ(pos: THREE.Vector3): boolean {
    const b = this.house.interiorBounds;
    return pos.x >= b.minX && pos.x <= b.maxX && pos.z >= b.minZ && pos.z <= b.maxZ;
  }

  private updateZombies(dt: number) {
    for (const z of [...this.zombies]) {
      if (z.hitFlash > 0) {
        z.hitFlash -= dt;
        (z.rig.torsoMesh.material as THREE.MeshStandardMaterial).emissive.setHex(z.hitFlash > 0 ? 0xb91c1c : 0x000000);
      }

      let targetPos = this.playerPos;
      let targetKind: 'player' | 'npc' = 'player';
      let targetNpc: ActiveNpc | null = null;
      let bestDist = z.pos.distanceTo(this.playerPos);

      for (const npc of this.npcs) {
        const d = z.pos.distanceTo(npc.pos);
        if (d < bestDist * 0.85) {
          bestDist = d;
          targetPos = npc.pos;
          targetKind = 'npc';
          targetNpc = npc;
        }
      }

      _v1.subVectors(targetPos, z.pos);
      _v1.y = 0;
      const dist = _v1.length();

      if (dist > 1.45) {
        _v1.normalize();
        z.pos.x += _v1.x * z.speed * dt;
        this.resolveHorizontalCollision(z.pos, 0.55);
        z.pos.z += _v1.z * z.speed * dt;
        this.resolveHorizontalCollision(z.pos, 0.55);

        z.rig.root.rotation.y = Math.atan2(-_v1.x, -_v1.z);
        z.walkPhase += dt * 9.5;
        z.rig.leftLegPivot.rotation.x = Math.sin(z.walkPhase) * 0.65;
        z.rig.rightLegPivot.rotation.x = -Math.sin(z.walkPhase) * 0.65;
      }

      if (z.attackCooldown > 0) z.attackCooldown -= dt;
      if (dist <= 1.85 && z.attackCooldown <= 0) {
        z.windupTimer += dt;
        z.rig.leftArmPivot.rotation.x = Math.PI * 0.78;
        z.rig.rightArmPivot.rotation.x = Math.PI * 0.78;
        if (z.windupTimer >= 0.25) {
          z.windupTimer = 0;
          z.attackCooldown = 0.95;
          if (targetKind === 'player') {
            this.damagePlayer(18, 'zombie');
          } else if (targetNpc) {
            targetNpc.profile.hp -= 14;
            if (targetNpc.profile.hp <= 0) targetNpc.profile.hp = targetNpc.profile.maxHp;
          }
        }
      } else {
        z.windupTimer = 0;
        z.rig.leftArmPivot.rotation.x = Math.PI * 0.48;
        z.rig.rightArmPivot.rotation.x = Math.PI * 0.48;
      }

      z.rig.root.position.copy(z.pos);
    }
  }

  private updateNpcs(dt: number) {
    const playerInside = this.isInsideHouseXZ(this.playerPos);

    for (const npc of this.npcs) {
      if (npc.speechTimer > 0) npc.speechTimer -= dt;
      if (npc.avoidTimer > 0) npc.avoidTimer -= dt;
      if (npc.hitFlash > 0) {
        npc.hitFlash -= dt;
        (npc.rig.torsoMesh.material as THREE.MeshStandardMaterial).emissive.setHex(npc.hitFlash > 0 ? 0xef4444 : 0x000000);
      }

      if (npc.attackCooldown > 0) npc.attackCooldown -= dt;

      if (npc.profile.mood === 'war3000' && this.war3000Timer <= 0 && !npc.isVengeful && Math.random() < 0.004) {
        npc.profile.mood = 'calm';
        npc.targetType = 'none';
        npc.targetId = null;
      }

      let rawGoalPos = npc.targetPos;
      let combatTargetPos = npc.targetPos;
      let combatDist = Infinity;

      // Permanent Revenge AI overrides idle/zombie targeting until NPC claims revenge!
      if (npc.isVengeful) {
        npc.targetType = 'player';
        npc.targetId = 'player_1';
        if (npc.profile.mood !== 'war3000') npc.profile.mood = 'furious';
        rawGoalPos = this.playerPos;
        combatTargetPos = this.playerPos;
        combatDist = npc.pos.distanceTo(this.playerPos);
      } else if ((npc.profile.mood === 'furious' || npc.profile.mood === 'war3000') && npc.targetType !== 'none') {
        if (npc.targetType === 'player') {
          rawGoalPos = this.playerPos;
          combatTargetPos = this.playerPos;
          combatDist = npc.pos.distanceTo(this.playerPos);
        } else if (npc.targetType === 'npc' && npc.targetId) {
          const enemyNpc = this.npcs.find((o) => o.profile.id === npc.targetId);
          if (enemyNpc) {
            rawGoalPos = enemyNpc.pos;
            combatTargetPos = enemyNpc.pos;
            combatDist = npc.pos.distanceTo(enemyNpc.pos);
          }
        }
      } else {
        let nearestZ: ActiveZombie | null = null;
        let bestZDist = 26;
        for (const z of this.zombies) {
          const d = npc.pos.distanceTo(z.pos);
          if (d < bestZDist) {
            bestZDist = d;
            nearestZ = z;
          }
        }
        if (nearestZ) {
          npc.targetType = 'zombie';
          npc.targetId = nearestZ.id;
          rawGoalPos = nearestZ.pos;
          combatTargetPos = nearestZ.pos;
          combatDist = bestZDist;
        } else {
          npc.targetType = 'none';
          npc.targetId = null;
          npc.wanderTimer -= dt;
          if (npc.wanderTimer <= 0) {
            npc.wanderTimer = 3 + Math.random() * 4;
            npc.targetPos.set((Math.random() - 0.5) * 32, 0, (Math.random() - 0.5) * 32);
            if (Math.random() < 0.25) {
              this.setNpcSpeech(npc, pickDialogue(npc.profile.mood, 'idle', this.heavyMode), 'normal');
            }
          }
          rawGoalPos = npc.targetPos;
        }
      }

      // Doorway waypoint routing so vengeful NPCs enter the house cleanly instead of getting stuck outside walls!
      const npcInside = this.isInsideHouseXZ(npc.pos);
      let navGoal = rawGoalPos;
      if (npc.targetType === 'player') {
        if (playerInside && !npcInside) {
          const dDoorOut = npc.pos.distanceTo(this.house.doorwayWaypointOut);
          if (dDoorOut > 1.8 && npc.pos.z < this.house.doorwayWaypointOut.z - 0.2) {
            // NPC is behind or beside the house: head toward front doorway approach!
            navGoal = this.house.doorwayWaypointOut;
          } else if (npc.pos.z >= this.house.interiorBounds.maxZ - 0.1) {
            navGoal = this.house.doorwayWaypointIn;
            if (dDoorOut < 3.0) this.houseDoorOpen = true;
          }
        } else if (!playerInside && npcInside) {
          navGoal = this.house.doorwayWaypointOut;
          if (npc.pos.distanceTo(this.house.doorwayWaypointIn) < 3.0) this.houseDoorOpen = true;
        }
      }

      _v1.subVectors(navGoal, npc.pos);
      _v1.y = 0;
      const navDist = _v1.length();
      // If chasing player inside the house, keep closing in until inside or within lethal shooting range!
      const desiredStopDist =
        npc.targetType === 'none'
          ? 1.2
          : npc.isVengeful && playerInside && !npcInside
            ? 0.5
            : npc.isVengeful
              ? 6.5
              : 10.5;

      if (navDist > desiredStopDist) {
        _v1.normalize();
        // Obstacle tangential steering if stuck
        if (npc.avoidTimer > 0) {
          const perpX = -_v1.z * npc.avoidSign;
          const perpZ = _v1.x * npc.avoidSign;
          _v1.set(_v1.x * 0.45 + perpX * 0.85, 0, _v1.z * 0.45 + perpZ * 0.85).normalize();
        }

        const spd = npc.isVengeful ? 8.1 : npc.profile.mood === 'war3000' || npc.profile.mood === 'furious' ? 7.5 : 4.5;
        npc.pos.x += _v1.x * spd * dt;
        this.resolveHorizontalCollision(npc.pos, 0.55);
        npc.pos.z += _v1.z * spd * dt;
        this.resolveHorizontalCollision(npc.pos, 0.55);

        // Stuck detection around barriers/trees/walls
        const moved = npc.pos.distanceTo(npc.lastPos);
        if (moved < spd * dt * 0.25) {
          npc.stuckTimer += dt;
          if (npc.stuckTimer > 0.22) {
            npc.stuckTimer = 0;
            npc.avoidTimer = 0.7;
            npc.avoidSign = -npc.avoidSign;
          }
        } else {
          npc.stuckTimer = 0;
        }
        npc.lastPos.copy(npc.pos);

        npc.rig.root.rotation.y = Math.atan2(-_v1.x, -_v1.z);
        npc.walkPhase += dt * 8.5;
        npc.rig.leftLegPivot.rotation.x = Math.sin(npc.walkPhase) * 0.55;
        npc.rig.rightLegPivot.rotation.x = -Math.sin(npc.walkPhase) * 0.55;
      } else {
        npc.rig.leftLegPivot.rotation.x = 0;
        npc.rig.rightLegPivot.rotation.x = 0;
        const aimVec = _v2.subVectors(combatTargetPos, npc.pos).setY(0);
        if (aimVec.lengthSq() > 0.01) {
          npc.rig.root.rotation.y = Math.atan2(-aimVec.x, -aimVec.z);
        }
      }

      // LETHAL NPC ATTACKS (Firearms & Explosives)
      const canShootThroughHouse = !(npc.targetType === 'player' && playerInside && !npcInside);
      if (npc.targetType !== 'none' && canShootThroughHouse && combatDist <= npc.weaponObj.range && npc.attackCooldown <= 0) {
        npc.attackCooldown = 1 / Math.max(0.5, npc.weaponObj.fireRate);
        const dir = _v2.subVectors(combatTargetPos, npc.pos);
        dir.y = 0;
        if (dir.lengthSq() > 0.001) dir.normalize();

        const spawnPos = npc.pos.clone().add(new THREE.Vector3(dir.x * 1.0, 1.38, dir.z * 1.0));
        this.triggerMuzzleFlash(spawnPos, npc.weaponObj.kind === 'bazooka');
        this.spawnParticles(spawnPos, '#94a3b8', 2);
        soundEngine.playShoot(npc.weaponObj.kind);

        const mesh = new THREE.Mesh(
          this.projGeo,
          new THREE.MeshStandardMaterial({
            color: npc.weaponObj.color,
            emissive: '#fb923c',
            emissiveIntensity: 1.0,
          })
        );
        if (npc.weaponObj.kind === 'bazooka') mesh.scale.set(1.7, 1.7, 2.2);
        mesh.position.copy(spawnPos);
        mesh.rotation.y = Math.atan2(-dir.x, -dir.z);
        this.scene.add(mesh);

        this.projectiles.push({
          mesh,
          pos: spawnPos,
          vel: dir.clone().multiplyScalar(npc.weaponObj.projectileSpeed),
          life: 1.7,
          damage: npc.weaponObj.damage,
          blastRadius: npc.weaponObj.blastRadius,
          color: npc.weaponObj.color,
          ownerType: 'npc',
          ownerId: npc.profile.id,
          isRocket: npc.weaponObj.kind === 'bazooka',
        });

        if (npc.targetType === 'zombie' && Math.random() < 0.25) {
          this.setNpcSpeech(npc, pickDialogue(npc.profile.mood, 'zombie', this.heavyMode), 'normal');
        }
      }

      npc.rig.root.position.copy(npc.pos);
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      let exploded = p.life <= 0;

      if (!exploded && this.isPointInsideCollider(p.pos.x, p.pos.z, p.pos.y)) {
        exploded = true;
      }

      if (!exploded) {
        for (const tnt of this.activeTnts) {
          if (tnt.pos.distanceTo(p.pos) < 1.25) {
            exploded = true;
            this.detonateTnt(tnt);
            break;
          }
        }
      }

      if (!exploded) {
        for (const z of this.zombies) {
          if (z.pos.distanceTo(p.pos) < 1.35) {
            exploded = true;
            if (p.blastRadius <= 0) {
              this.damageZombie(z, p.damage, p.vel.clone().normalize());
            }
            break;
          }
        }
      }

      if (!exploded) {
        for (const npc of this.npcs) {
          if (p.ownerType === 'npc' && p.ownerId === npc.profile.id) continue;
          if (npc.pos.distanceTo(p.pos) < 1.3) {
            exploded = true;
            if (p.blastRadius <= 0) {
              this.damageNpc(npc, p.damage, p.ownerType === 'npc' ? 'npc' : 'player', p.ownerId, p.vel.clone().normalize());
            }
            break;
          }
        }
      }

      if (!exploded && p.ownerType === 'npc' && this.playerPos.distanceTo(p.pos) < 1.25) {
        exploded = true;
        if (p.blastRadius <= 0) {
          const attacker = this.npcs.find((n) => n.profile.id === p.ownerId);
          this.damagePlayer(Math.max(42, p.damage), attacker?.isVengeful ? 'npc_revenge' : 'other');
        }
      }

      if (exploded) {
        if (p.blastRadius > 0) {
          this.triggerExplosion(p.pos, p.blastRadius, p.damage, p.color, p.ownerType, p.ownerId, p.isRocket);
        } else {
          this.spawnParticles(p.pos, '#fb923c', 4);
        }
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private triggerExplosion(
    center: THREE.Vector3,
    radius: number,
    damage: number,
    color: string,
    ownerType: 'player' | 'player2' | 'npc',
    ownerId: string,
    heavyHit: boolean
  ) {
    soundEngine.playExplosion();
    this.spawnParticles(center, '#ea580c', 12);
    this.spawnParticles(center, '#27272a', 6);
    this.spawnParticles(center, color, 4);

    this.muzzleLight.position.copy(center).add(new THREE.Vector3(0, 1.5, 0));
    this.muzzleLight.intensity = 12;
    this.muzzleFlashTimer = 0.08;

    if (heavyHit) {
      this.camShake = Math.max(this.camShake, 0.85);
      this.hitstopTimer = 0.04;
    }

    for (const tnt of [...this.activeTnts]) {
      if (tnt.pos.distanceTo(center) <= radius) {
        this.detonateTnt(tnt);
      }
    }

    for (const z of [...this.zombies]) {
      const d = z.pos.distanceTo(center);
      if (d <= radius) {
        const push = _v3.subVectors(z.pos, center).setY(0).normalize();
        this.damageZombie(z, damage, push);
      }
    }

    for (const npc of this.npcs) {
      if (ownerType === 'npc' && ownerId === npc.profile.id) continue;
      const d = npc.pos.distanceTo(center);
      if (d <= radius) {
        const push = _v3.subVectors(npc.pos, center).setY(0).normalize();
        this.damageNpc(npc, damage, ownerType === 'npc' ? 'npc' : 'player', ownerId, push);
      }
    }

    if (ownerType === 'npc' && this.playerPos.distanceTo(center) <= radius) {
      const attacker = this.npcs.find((n) => n.profile.id === ownerId);
      this.damagePlayer(95, attacker?.isVengeful ? 'npc_revenge' : 'other');
    }
  }

  private damageZombie(z: ActiveZombie, amount: number, pushDir: THREE.Vector3) {
    z.hp -= amount;
    z.hitFlash = 0.16;
    z.pos.addScaledVector(pushDir, 0.65);
    this.spawnParticles(z.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#7f1d1d', 3);
    soundEngine.playZombieHit();

    if (z.hp <= 0) {
      const idx = this.zombies.indexOf(z);
      if (idx !== -1) {
        this.scene.remove(z.rig.root);
        this.zombies.splice(idx, 1);
      }
      this.zombiesKilled++;

      const award = Math.round(1000 * this.streakPet.multiplier);
      this.coins += award;
      soundEngine.playCoin();
      this.spawnParticles(z.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), '#991b1b', 8);
      this.spawnPopup(z.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), `+${award.toLocaleString()}`);
      this.callbacks.onZombieKilled(award);
      this.callbacks.onMissionProgress('kill_zombies', 1);
    }
  }

  private damageNpc(
    npc: ActiveNpc,
    amount: number,
    attackerType: 'player' | 'npc',
    attackerId: string,
    pushDir: THREE.Vector3
  ) {
    npc.hitFlash = 0.22;
    npc.pos.addScaledVector(pushDir, 0.5);
    this.spawnParticles(npc.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), '#991b1b', 4);
    npc.profile.hp -= Math.round(amount * 0.55);

    if (npc.profile.hp <= 0) {
      npc.profile.hp = npc.profile.maxHp;
      this.spawnParticles(npc.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#f59e0b', 8);
      // Respawn NPC across the street if killed, keeping Permanent Revenge!
      if (attackerType === 'player' || npc.isVengeful) {
        npc.pos.set((Math.random() - 0.5) * 28, 0, 18 + Math.random() * 14);
      }
    }

    if (attackerType === 'player') {
      // ACTIVATE PERMANENT REVENGE STATE!
      npc.isVengeful = true;
      npc.profile.mood = npc.profile.mood === 'war3000' ? 'war3000' : 'furious';
      npc.targetType = 'player';
      npc.targetId = 'player_1';
      npc.attackCooldown = 0.04;
      const line = pickDialogue(npc.profile.mood, 'hit', this.heavyMode);
      this.setNpcSpeech(npc, line, 'heavy');
      this.callbacks.onNpcEvent(npc.profile.id, npc.profile.name, line, npc.profile.mood);
      this.callbacks.onMissionProgress('provoke_war', 1);
    } else if (attackerType === 'npc' && attackerId !== npc.profile.id) {
      npc.profile.mood = 'war3000';
      npc.targetType = 'npc';
      npc.targetId = attackerId;
      npc.attackCooldown = 0.06;
      this.war3000Timer = Math.max(this.war3000Timer, 18);
      const line = pickDialogue('war3000', 'war', this.heavyMode);
      this.setNpcSpeech(npc, line, this.heavyMode ? 'heavy' : 'war');
      this.callbacks.onNpcEvent(npc.profile.id, npc.profile.name, line, 'war3000');
      this.callbacks.onMissionProgress('provoke_war', 1);
    }
  }

  private damagePlayer(amount: number, cause: DeathCause, nonLethalSelfBlast = false) {
    if (nonLethalSelfBlast) {
      this.hp = Math.max(12, this.hp - amount);
    } else {
      this.hp = Math.max(0, this.hp - amount);
    }
    this.damageFlash = 1.0;
    this.camShake = Math.max(this.camShake, amount >= 50 ? 0.65 : 0.35);
    this.spawnParticles(this.playerPos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#991b1b', 5);

    if (this.hp <= 0) {
      // Check if any vengeful NPC scored the kill -> Reset all vengeful NPCs back to calm patrol!
      if (cause === 'npc_revenge') {
        for (const npc of this.npcs) {
          npc.isVengeful = false;
          npc.profile.mood = 'calm';
          npc.targetType = 'none';
          npc.targetId = null;
          npc.speechText = '';
          npc.speechTimer = 0;
        }
        this.callbacks.onWorldToast('Los NPCs cobraron su venganza y volvieron a patrullar.');
      }
      this.callbacks.onPlayerDied(cause);
    }
  }

  private setNpcSpeech(npc: ActiveNpc, text: string, tone: 'normal' | 'heavy' | 'war') {
    npc.speechText = text;
    npc.speechTone = tone;
    npc.speechTimer = 4.2;
  }

  private spawnParticles(pos: THREE.Vector3, colorHex: string, count: number) {
    for (let i = 0; i < count; i++) {
      const pt = this.particlePool[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particlePool.length;
      pt.mat.color.set(colorHex);
      pt.mesh.position.copy(pos);
      pt.mesh.scale.setScalar(1);
      pt.mesh.visible = true;
      pt.vel.set((Math.random() - 0.5) * 12, 2.5 + Math.random() * 8, (Math.random() - 0.5) * 12);
      pt.life = 0.45 + Math.random() * 0.35;
      pt.maxLife = 0.8;
      pt.active = true;
    }
  }

  private spawnPopup(pos: THREE.Vector3, text: string) {
    this.popups.push({
      id: `pop_${Date.now()}_${Math.random()}`,
      pos,
      text,
      life: 1.25,
    });
  }

  private updateParticles(dt: number) {
    for (const pt of this.particlePool) {
      if (!pt.active) continue;
      pt.life -= dt;
      pt.vel.y -= 20 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.scale.setScalar(Math.max(0.05, pt.life / pt.maxLife));
      if (pt.life <= 0) {
        pt.active = false;
        pt.mesh.visible = false;
      }
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.pos.y += dt * 1.4;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  private resolveHorizontalCollision(pos: THREE.Vector3, radius: number) {
    for (const c of this.colliders) {
      if (pos.y >= c.maxY - 0.25) continue;
      const closestX = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const overlap = radius - dist;
          pos.x += (dx / dist) * overlap;
          pos.z += (dz / dist) * overlap;
        } else {
          const left = Math.abs(pos.x - c.minX);
          const right = Math.abs(c.maxX - pos.x);
          const top = Math.abs(pos.z - c.minZ);
          const bottom = Math.abs(c.maxZ - pos.z);
          const m = Math.min(left, right, top, bottom);
          if (m === left) pos.x = c.minX - radius;
          else if (m === right) pos.x = c.maxX + radius;
          else if (m === top) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }
  }

  private getFloorHeightAt(x: number, z: number, currentY: number): number {
    let floor = 0;
    const b = this.house.interiorBounds;
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
      floor = Math.max(floor, 0.14);
    }
    for (const c of this.colliders) {
      if (c.tag === 'obby' && x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && currentY >= c.maxY - 0.5) {
        floor = Math.max(floor, c.maxY);
      }
    }
    // Stand on top of placed perimeter brick walls if blast-launched onto them!
    if (
      (Math.abs(x) >= MAP_HALF_SIZE && Math.abs(x) <= MAP_HALF_SIZE + 2.4 && Math.abs(z) <= MAP_HALF_SIZE + 2.4) ||
      (Math.abs(z) >= MAP_HALF_SIZE && Math.abs(z) <= MAP_HALF_SIZE + 2.4 && Math.abs(x) <= MAP_HALF_SIZE + 2.4)
    ) {
      if (currentY >= PERIMETER_WALL_HEIGHT - 0.8) {
        floor = Math.max(floor, PERIMETER_WALL_HEIGHT);
      }
    }
    return floor;
  }

  private isPointInsideCollider(x: number, z: number, y: number): boolean {
    for (const c of this.colliders) {
      if (y <= c.maxY && x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ) return true;
    }
    return false;
  }

  private updateCamera(dt: number) {
    const targetX = this.playerPos.x;
    const targetY = this.playerPos.y + 1.85;
    const targetZ = this.playerPos.z;

    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist;

    let desiredX = targetX + Math.sin(this.camYaw) * horizDist;
    let desiredY = targetY + vertDist;
    let desiredZ = targetZ + Math.cos(this.camYaw) * horizDist;

    if (this.camShake > 0) {
      this.camShake = Math.max(0, this.camShake - dt * 2.2);
      desiredX += (Math.random() - 0.5) * this.camShake;
      desiredY += (Math.random() - 0.5) * this.camShake;
      desiredZ += (Math.random() - 0.5) * this.camShake;
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredX, 15, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, Math.max(1.2, desiredY), 15, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredZ, 15, dt);
    this.camera.lookAt(targetX, targetY, targetZ);
  }

  private emitHudSnapshot() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const bubbles: ScreenFloatingBubble[] = [];

    for (const npc of this.npcs) {
      if (npc.speechTimer <= 0) continue;
      _proj.set(npc.pos.x, npc.pos.y + 2.8, npc.pos.z).project(this.camera);
      if (_proj.z > 1) continue;
      bubbles.push({
        id: npc.profile.id,
        name: npc.profile.name,
        x: ((_proj.x + 1) / 2) * w,
        y: (-(_proj.y - 1) / 2) * h,
        visible: true,
        text: npc.speechText,
        tone: npc.speechTone,
      });
    }

    for (const pop of this.popups) {
      _proj.copy(pop.pos).project(this.camera);
      if (_proj.z > 1) continue;
      bubbles.push({
        id: pop.id,
        x: ((_proj.x + 1) / 2) * w,
        y: (-(_proj.y - 1) / 2) * h,
        visible: true,
        text: pop.text,
        tone: 'coin',
      });
    }

    const b = this.house.interiorBounds;
    const isInsideHouse =
      this.playerPos.x >= b.minX &&
      this.playerPos.x <= b.maxX &&
      this.playerPos.z >= b.minZ &&
      this.playerPos.z <= b.maxZ;

    const vengefulNpcNames = this.npcs.filter((n) => n.isVengeful).map((n) => n.profile.name);

    this.callbacks.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      food: Math.round(this.food),
      maxFood: this.maxFood,
      isRegenerating: this.isRegenerating,
      isStarving: this.food <= 1,
      isInsideHouse,
      damageFlash: this.damageFlash,
      coins: this.coins,
      zombiesKilled: this.zombiesKilled,
      activeZombies: this.zombies.length,
      war3000Active: this.war3000Timer > 0,
      war3000Intensity: Math.min(1, this.war3000Timer / 14),
      tntPlacedCount: this.tntPlacedCount,
      activeTntCount: this.activeTnts.length,
      vengefulNpcNames,
      equippedWeaponId: this.equippedWeapon.id,
      favoriteWeaponId: this.favoriteWeaponId,
      nearbyPrompt: this.findNearbyPrompt(),
      bubbles,
      p2Active: this.p2Enabled,
      p2Hp: Math.round(this.p2Hp),
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    if (this.broadcastChannel) this.broadcastChannel.close();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
