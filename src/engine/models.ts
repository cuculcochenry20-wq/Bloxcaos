import * as THREE from 'three';
import { CrateRarity, PoState, StreakPetState, Weapon } from '../types/game';
import {
  createAsphaltTexture,
  createBrickWallTexture,
  createConcreteTexture,
  createContactShadowTexture,
  createCrateDecalTexture,
  createPlankTexture,
  createRobloxFaceTexture,
  createRoofShingleTexture,
  createRustyMetalTexture,
  createStudBaseplateTexture,
  createTntBlockTexture,
} from './textures';
import { applyMinecraftBoxUV, loadCrispSkinTexture } from './minecraftSkin';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
  tag?: string;
}

export interface ArticulatedCharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  weaponAnchor: THREE.Group;
  muzzlePoint: THREE.Object3D;
  facePlane: THREE.Mesh | null;
  torsoMesh: THREE.Mesh;
  skinMeshes?: THREE.Mesh[];
}

let sharedShadowTexture: THREE.CanvasTexture | null = null;
function getShadowTexture(): THREE.CanvasTexture {
  if (!sharedShadowTexture) sharedShadowTexture = createContactShadowTexture();
  return sharedShadowTexture;
}

let sharedTntTexture: THREE.CanvasTexture | null = null;
function getTntTexture(): THREE.CanvasTexture {
  if (!sharedTntTexture) sharedTntTexture = createTntBlockTexture();
  return sharedTntTexture;
}

export function createContactShadow(radius = 0.78): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: getShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  return mesh;
}

export function createTntCrate3D(scale = 1.0): THREE.Group {
  const group = new THREE.Group();
  const sideMat = new THREE.MeshStandardMaterial({
    map: getTntTexture(),
    roughness: 0.65,
    metalness: 0.12,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: '#27272a',
    roughness: 0.75,
    metalness: 0.3,
  });

  const block = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.12, 1.12), [
    sideMat,
    sideMat,
    topMat,
    topMat,
    sideMat,
    sideMat,
  ]);
  block.position.y = 0.56;
  block.castShadow = true;
  block.receiveShadow = true;

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.14, 0.16, 8),
    new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.5, metalness: 0.7 })
  );
  cap.position.y = 1.18;

  const fuseSpark = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.16, 0.16),
    new THREE.MeshBasicMaterial({ color: '#f97316' })
  );
  fuseSpark.position.y = 1.32;

  group.add(block, cap, fuseSpark, createContactShadow(0.75));
  if (scale !== 1) group.scale.setScalar(scale);
  return group;
}

export function createWeaponMesh(weapon: Pick<Weapon, 'kind' | 'color'>): THREE.Group {
  const group = new THREE.Group();
  const gunmetal = new THREE.MeshStandardMaterial({ color: '#181b20', roughness: 0.35, metalness: 0.85 });
  const wornSteel = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.42, metalness: 0.78 });
  const accentMat = new THREE.MeshStandardMaterial({ color: weapon.color, roughness: 0.38, metalness: 0.55 });
  const gripMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.85, metalness: 0.1 });

  if (weapon.kind === 'tnt') {
    const miniTnt = createTntCrate3D(0.46);
    miniTnt.position.set(0, -0.1, -0.25);
    group.add(miniTnt);
    return group;
  }

  if (weapon.kind === 'bazooka') {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 1.48, 12), accentMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.13, -0.22);

    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.16, 0.28, 12), gunmetal);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(0, 0.13, -0.92);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.22, 12), wornSteel);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0, 0.13, 0.56);

    const optic = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.24), gunmetal);
    optic.position.set(-0.14, 0.22, -0.35);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.14), gripMat);
    grip.position.set(0, -0.06, -0.05);

    const warhead = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.35, metalness: 0.65 })
    );
    warhead.rotation.x = -Math.PI / 2;
    warhead.position.set(0, 0.13, -1.08);

    group.add(tube, shroud, exhaust, optic, grip, warhead);
  } else if (weapon.kind === 'melee') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.38, 8), gripMat);
    handle.position.set(0, 0.12, 0);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.11), gunmetal);
    guard.position.set(0, 0.3, 0);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.92, 0.045), wornSteel);
    blade.position.set(0, 0.78, 0);

    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.88, 0.055), accentMat);
    edge.position.set(0.05, 0.78, 0);

    group.rotation.x = -Math.PI / 3;
    group.add(handle, guard, blade, edge);
  } else if (weapon.kind === 'laser') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.86), gunmetal);
    chassis.position.set(0, 0.08, -0.32);

    const coil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.62, 10),
      new THREE.MeshStandardMaterial({
        color: weapon.color,
        emissive: weapon.color,
        emissiveIntensity: 1.0,
        roughness: 0.2,
      })
    );
    coil.rotation.x = Math.PI / 2;
    coil.position.set(0, 0.16, -0.36);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.12), gripMat);
    grip.position.set(0, -0.07, -0.04);

    group.add(chassis, coil, grip);
  } else {
    const barrelLen = weapon.kind === 'rifle' || weapon.kind === 'shotgun' ? 0.82 : 0.44;
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.19, barrelLen * 0.65), gunmetal);
    receiver.position.set(0, 0.06, -barrelLen * 0.32);

    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, barrelLen * 0.55), wornSteel);
    slide.position.set(0, 0.12, -barrelLen * 0.26);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.21, 0.12), gripMat);
    grip.position.set(0, -0.07, -0.03);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.22, 0.09), accentMat);
    mag.position.set(0, -0.08, -barrelLen * 0.42);
    mag.rotation.x = 0.18;

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 8), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.09, -barrelLen * 0.82);

    group.add(receiver, slide, grip, mag, barrel);
  }

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) obj.castShadow = true;
  });
  return group;
}

export function createBlockyCharacter(options: {
  skinColor: string;
  shirtColor: string;
  pantsColor: string;
  hatColor?: string;
  faceVariant?: 'player' | 'npc' | 'zombie' | 'furious';
  hasCap?: boolean;
  tacticalVest?: boolean;
  scale?: number;
}): ArticulatedCharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: options.skinColor, roughness: 0.65, metalness: 0.04 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: options.shirtColor, roughness: 0.78, metalness: 0.08 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: options.pantsColor, roughness: 0.86, metalness: 0.05 });

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.22, 0.82, 0);
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.82, 0.42), pantsMat);
  leftLeg.position.y = -0.41;
  leftLeg.castShadow = true;
  leftLegPivot.add(leftLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.22, 0.82, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.82, 0.42), pantsMat);
  rightLeg.position.y = -0.41;
  rightLeg.castShadow = true;
  rightLegPivot.add(rightLeg);

  const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.88, 0.48), shirtMat);
  torsoMesh.position.set(0, 1.26, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyPivot.add(leftLegPivot, rightLegPivot, torsoMesh);

  if (options.tacticalVest !== false) {
    const vest = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.56, 0.54),
      new THREE.MeshStandardMaterial({ color: options.hatColor || '#1e293b', roughness: 0.65, metalness: 0.35 })
    );
    vest.position.set(0, 1.32, 0);
    vest.castShadow = true;
    bodyPivot.add(vest);
  }

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.64, 1.62, 0);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.8, 0.38), skinMat);
  leftArm.position.y = -0.34;
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.64, 1.62, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.8, 0.38), skinMat);
  rightArm.position.y = -0.34;
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);

  const weaponAnchor = new THREE.Group();
  weaponAnchor.position.set(0, -0.72, -0.18);
  rightArmPivot.add(weaponAnchor);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.08, -0.95);
  weaponAnchor.add(muzzlePoint);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.72, 0);
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.62, 0.62), skinMat);
  headMesh.position.y = 0.31;
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.52),
    new THREE.MeshBasicMaterial({
      map: createRobloxFaceTexture(options.faceVariant ?? 'player'),
      transparent: true,
    })
  );
  facePlane.position.set(0, 0.31, -0.315);
  facePlane.rotation.y = Math.PI;
  headPivot.add(facePlane);

  if (options.hasCap !== false) {
    const helmMat = new THREE.MeshStandardMaterial({
      color: options.hatColor || '#1e293b',
      roughness: 0.45,
      metalness: 0.45,
    });
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.7), helmMat);
    helm.position.set(0, 0.6, 0.02);
    helm.castShadow = true;
    headPivot.add(helm);
  }

  bodyPivot.add(leftArmPivot, rightArmPivot, headPivot);
  root.add(createContactShadow(0.76));

  if (options.scale && options.scale !== 1) {
    root.scale.setScalar(options.scale);
  }

  return {
    root,
    bodyPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    weaponAnchor,
    muzzlePoint,
    facePlane,
    torsoMesh,
  };
}

/**
 * Classic yellow/blue/green articulated mold inspired by 77873.jpg
 */
export function createClassicNoobPlayer(): ArticulatedCharacterRig {
  return createBlockyCharacter({
    skinColor: '#eab308', // Yellow head & arms (77873.jpg)
    shirtColor: '#1d4ed8', // Blue torso (77873.jpg)
    pantsColor: '#65a30d', // Olive-lime green legs (77873.jpg)
    faceVariant: 'player',
    hasCap: false,
    tacticalVest: false,
  });
}

/**
 * Builds an articulated 3D character using exact Minecraft PNG skin UVs (64x64 / 64x32),
 * including 2nd-layer Hat, Jacket, Sleeves, and Pants, with crisp NearestFilter pixels!
 */
export async function createMinecraftSkinnedCharacter(
  dataUrl: string,
  isSlim = false
): Promise<ArticulatedCharacterRig> {
  const tex = await loadCrispSkinTexture(dataUrl);

  const baseMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.72,
    metalness: 0.05,
  });
  const overlayMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.7,
    metalness: 0.05,
    transparent: true,
    alphaTest: 0.1,
    side: THREE.DoubleSide,
  });

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const armW = isSlim ? 0.28 : 0.36;
  const armPxW = isSlim ? 3 : 4;

  const leftLegGeo = new THREE.BoxGeometry(0.4, 0.9, 0.4);
  applyMinecraftBoxUV(leftLegGeo, 16, 48, 4, 12, 4);
  const leftLegOverlayGeo = new THREE.BoxGeometry(0.45, 0.94, 0.45);
  applyMinecraftBoxUV(leftLegOverlayGeo, 0, 48, 4, 12, 4);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.21, 0.9, 0);
  const leftLeg = new THREE.Mesh(leftLegGeo, baseMat);
  leftLeg.position.y = -0.45;
  leftLeg.castShadow = true;
  const leftLegOv = new THREE.Mesh(leftLegOverlayGeo, overlayMat);
  leftLegOv.position.y = -0.45;
  leftLegPivot.add(leftLeg, leftLegOv);

  const rightLegGeo = new THREE.BoxGeometry(0.4, 0.9, 0.4);
  applyMinecraftBoxUV(rightLegGeo, 0, 16, 4, 12, 4);
  const rightLegOverlayGeo = new THREE.BoxGeometry(0.45, 0.94, 0.45);
  applyMinecraftBoxUV(rightLegOverlayGeo, 0, 32, 4, 12, 4);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.21, 0.9, 0);
  const rightLeg = new THREE.Mesh(rightLegGeo, baseMat);
  rightLeg.position.y = -0.45;
  rightLeg.castShadow = true;
  const rightLegOv = new THREE.Mesh(rightLegOverlayGeo, overlayMat);
  rightLegOv.position.y = -0.45;
  rightLegPivot.add(rightLeg, rightLegOv);

  const torsoGeo = new THREE.BoxGeometry(0.82, 0.92, 0.42);
  applyMinecraftBoxUV(torsoGeo, 16, 16, 8, 12, 4);
  const jacketGeo = new THREE.BoxGeometry(0.88, 0.97, 0.48);
  applyMinecraftBoxUV(jacketGeo, 16, 32, 8, 12, 4);

  const torsoMesh = new THREE.Mesh(torsoGeo, baseMat);
  torsoMesh.position.set(0, 1.36, 0);
  torsoMesh.castShadow = true;
  const jacketMesh = new THREE.Mesh(jacketGeo, overlayMat);
  jacketMesh.position.set(0, 1.36, 0);

  const leftArmGeo = new THREE.BoxGeometry(armW, 0.88, 0.4);
  applyMinecraftBoxUV(leftArmGeo, 32, 48, armPxW, 12, 4);
  const leftSleeveGeo = new THREE.BoxGeometry(armW + 0.05, 0.93, 0.45);
  applyMinecraftBoxUV(leftSleeveGeo, 48, 48, armPxW, 12, 4);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.41 - armW / 2, 1.72, 0);
  const leftArm = new THREE.Mesh(leftArmGeo, baseMat);
  leftArm.position.y = -0.36;
  leftArm.castShadow = true;
  const leftSleeve = new THREE.Mesh(leftSleeveGeo, overlayMat);
  leftSleeve.position.y = -0.36;
  leftArmPivot.add(leftArm, leftSleeve);

  const rightArmGeo = new THREE.BoxGeometry(armW, 0.88, 0.4);
  applyMinecraftBoxUV(rightArmGeo, 40, 16, armPxW, 12, 4);
  const rightSleeveGeo = new THREE.BoxGeometry(armW + 0.05, 0.93, 0.45);
  applyMinecraftBoxUV(rightSleeveGeo, 40, 32, armPxW, 12, 4);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.41 + armW / 2, 1.72, 0);
  const rightArm = new THREE.Mesh(rightArmGeo, baseMat);
  rightArm.position.y = -0.36;
  rightArm.castShadow = true;
  const rightSleeve = new THREE.Mesh(rightSleeveGeo, overlayMat);
  rightSleeve.position.y = -0.36;
  rightArmPivot.add(rightArm, rightSleeve);

  const weaponAnchor = new THREE.Group();
  weaponAnchor.position.set(0, -0.76, -0.18);
  rightArmPivot.add(weaponAnchor);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.08, -0.95);
  weaponAnchor.add(muzzlePoint);

  const headGeo = new THREE.BoxGeometry(0.68, 0.68, 0.68);
  applyMinecraftBoxUV(headGeo, 0, 0, 8, 8, 8);
  const hatGeo = new THREE.BoxGeometry(0.76, 0.76, 0.76);
  applyMinecraftBoxUV(hatGeo, 32, 0, 8, 8, 8);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.82, 0);
  const headMesh = new THREE.Mesh(headGeo, baseMat);
  headMesh.position.y = 0.34;
  headMesh.castShadow = true;
  const hatMesh = new THREE.Mesh(hatGeo, overlayMat);
  hatMesh.position.y = 0.34;
  headPivot.add(headMesh, hatMesh);

  bodyPivot.add(leftLegPivot, rightLegPivot, torsoMesh, jacketMesh, leftArmPivot, rightArmPivot, headPivot);
  root.add(createContactShadow(0.76));

  return {
    root,
    bodyPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    weaponAnchor,
    muzzlePoint,
    facePlane: null,
    torsoMesh,
    skinMeshes: [leftLeg, leftLegOv, rightLeg, rightLegOv, torsoMesh, jacketMesh, leftArm, leftSleeve, rightArm, rightSleeve, headMesh, hatMesh],
  };
}

/**
 * Classic green & brown drooling zombie modeled after 77867.jpg
 */
export function createZombieMesh(variant: number): ArticulatedCharacterRig {
  const rig = createBlockyCharacter({
    skinColor: variant % 3 === 0 ? '#698a5a' : '#739464', // Green head & outstretched arms (77867.jpg)
    shirtColor: '#4c2917', // Dark brown torso (77867.jpg)
    pantsColor: '#422212', // Dark brown legs (77867.jpg)
    hatColor: '#292524',
    faceVariant: 'zombie',
    hasCap: false,
    tacticalVest: false,
    scale: variant % 6 === 0 ? 1.15 : 1.0,
  });
  rig.leftArmPivot.rotation.x = Math.PI * 0.48;
  rig.rightArmPivot.rotation.x = Math.PI * 0.48;
  return rig;
}

export interface HouseBuildResult {
  group: THREE.Group;
  colliders: BoxCollider[];
  doorPivot: THREE.Group;
  doorwayWaypointOut: THREE.Vector3;
  doorwayWaypointIn: THREE.Vector3;
  interiorBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  interactables: Array<{
    kind: 'house_door' | 'fridge' | 'bed' | 'arcade' | 'sofa' | 'upgrade_bench';
    id: string;
    label: string;
    sublabel: string;
    pos: THREE.Vector3;
    radius: number;
  }>;
}

/**
 * Modern White & Black 2-Story House Safehouse modeled after 77900.jpg
 */
export function createHouse3D(maxAnisotropy = 4): HouseBuildResult {
  const cx = -16;
  const cz = -14;
  const w = 13.6;
  const d = 11.2;
  const h = 4.6;
  const wallT = 0.58;

  const group = new THREE.Group();
  group.position.set(cx, 0, cz);

  const whiteWallMat = new THREE.MeshStandardMaterial({
    color: '#d8dde3', // Crisp modern white stucco toned down slightly for raw dusk realism
    roughness: 0.78,
    metalness: 0.05,
  });
  const blackTrimMat = new THREE.MeshStandardMaterial({
    color: '#111317',
    roughness: 0.55,
    metalness: 0.4,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: createRoofShingleTexture(6, 4, maxAnisotropy),
    roughness: 0.82,
    metalness: 0.15,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: createPlankTexture('#4d3929', '#231911', 4, 4, maxAnisotropy),
    roughness: 0.76,
    metalness: 0.05,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.15,
    metalness: 0.85,
  });

  // Ground Floor Slab + Front Entry Porch
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), floorMat);
  floor.position.set(0, 0.07, 0);
  floor.receiveShadow = true;
  group.add(floor);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 2.4), whiteWallMat);
  porch.position.set(0, 0.07, d / 2 + 1.1);
  porch.receiveShadow = true;
  group.add(porch);

  // Back & Side Ground-Floor Walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallT), whiteWallMat);
  backWall.position.set(0, h / 2, -d / 2 + wallT / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d), whiteWallMat);
  leftWall.position.set(-w / 2 + wallT / 2, h / 2, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d), whiteWallMat);
  rightWall.position.set(w / 2 - wallT / 2, h / 2, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  group.add(leftWall, rightWall);

  // Front Left Wing (Garage Accent from 77900.jpg) & Front Right Wing (Tall Black-Framed Windows)
  const segW = (w - 3.0) / 2;
  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(segW, h, wallT), whiteWallMat);
  frontLeft.position.set(-w / 2 + segW / 2, h / 2, d / 2 - wallT / 2);
  frontLeft.castShadow = true;
  frontLeft.receiveShadow = true;

  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(segW, h, wallT), whiteWallMat);
  frontRight.position.set(w / 2 - segW / 2, h / 2, d / 2 - wallT / 2);
  frontRight.castShadow = true;
  frontRight.receiveShadow = true;

  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, wallT), whiteWallMat);
  doorHeader.position.set(0, h - 0.65, d / 2 - wallT / 2);
  doorHeader.castShadow = true;
  group.add(frontLeft, frontRight, doorHeader);

  // Black Garage Door on Left Front Wing (77900.jpg left garage)
  const garageDoor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.7, 0.14), blackTrimMat);
  garageDoor.position.set(-4.3, 1.35, d / 2 + 0.04);
  group.add(garageDoor);

  // Black-Framed Ground Windows on Right Front Wing & Side
  const winFrame1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 0.66), blackTrimMat);
  winFrame1.position.set(4.1, 2.25, d / 2 - wallT / 2);
  const winPane1 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.5, 0.7), glassMat);
  winPane1.position.set(4.1, 2.25, d / 2 - wallT / 2);
  group.add(winFrame1, winPane1);

  // Porch Roof Awning & Pitched Gable Canopy (matching 77900.jpg front entry)
  const lowerEave = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.25, 1.9), roofMat);
  lowerEave.position.set(0, 3.85, d / 2 + 0.55);
  lowerEave.rotation.x = 0.25;
  lowerEave.castShadow = true;
  group.add(lowerEave);

  const porchLeftSlope = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.24, 3.2), roofMat);
  porchLeftSlope.position.set(-1.1, 4.4, d / 2 + 1.15);
  porchLeftSlope.rotation.z = 0.45;
  const porchRightSlope = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.24, 3.2), roofMat);
  porchRightSlope.position.set(1.1, 4.4, d / 2 + 1.15);
  porchRightSlope.rotation.z = -0.45;
  const porchGable = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.5, 4), whiteWallMat);
  porchGable.rotation.y = Math.PI / 4;
  porchGable.scale.set(1.05, 1, 0.15);
  porchGable.position.set(0, 4.35, d / 2 + 2.3);
  const colL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.8, 0.24), blackTrimMat);
  colL.position.set(-1.95, 1.9, d / 2 + 2.1);
  const colR = colL.clone();
  colR.position.set(1.95, 1.9, d / 2 + 2.1);
  group.add(porchLeftSlope, porchRightSlope, porchGable, colL, colR);

  // Second-Story Modern White Facade & Black Windows (77900.jpg silhouette)
  const upperBox = new THREE.Mesh(new THREE.BoxGeometry(w - 0.8, 3.1, d - 1.4), whiteWallMat);
  upperBox.position.set(0, h + 1.45, -0.35);
  upperBox.castShadow = true;
  group.add(upperBox);

  const upperWinL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.35, 0.2), blackTrimMat);
  upperWinL.position.set(-4.0, h + 1.4, d / 2 - 0.98);
  const upperAwningL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.7), roofMat);
  upperAwningL.position.set(-4.0, h + 2.35, d / 2 - 0.75);
  upperAwningL.rotation.x = 0.35;

  const upperWinR = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 0.2), blackTrimMat);
  upperWinR.position.set(3.6, h + 1.4, d / 2 - 0.98);
  const upperAwningR = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.7), roofMat);
  upperAwningR.position.set(3.6, h + 2.35, d / 2 - 0.75);
  upperAwningR.rotation.x = 0.35;
  group.add(upperWinL, upperAwningL, upperWinR, upperAwningR);

  // Dark Charcoal Shingled Pitched Main Roof
  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.32, d * 0.64), roofMat);
  roofLeft.position.set(0, h + 3.45, -d * 0.24 - 0.25);
  roofLeft.rotation.x = -0.38;
  roofLeft.castShadow = true;

  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.32, d * 0.64), roofMat);
  roofRight.position.set(0, h + 3.45, d * 0.24 - 0.25);
  roofRight.rotation.x = 0.38;
  roofRight.castShadow = true;

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + 1.3, 0.32, 0.55), blackTrimMat);
  ridge.position.set(0, h + 4.58, -0.25);
  group.add(roofLeft, roofRight, ridge);

  // Modern Black Front Entry Door
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.42, 0.14, d / 2 - wallT / 2);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.84, 3.16, 0.2), blackTrimMat);
  doorLeaf.position.set(1.42, 1.58, 0);
  doorLeaf.castShadow = true;
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.2, 0.24), glassMat);
  doorGlass.position.set(1.42, 1.75, 0);
  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.45, 0.28),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.3, metalness: 0.85 })
  );
  handle.position.set(2.45, 1.45, 0.12);
  doorPivot.add(doorLeaf, doorGlass, handle);
  doorPivot.rotation.y = -Math.PI * 0.46;
  group.add(doorPivot);

  // Interior Warm Light + Porch Floodlight
  const homeLight = new THREE.PointLight('#fde68a', 3.4, 18, 1.4);
  homeLight.position.set(0, h - 0.45, 0);
  const porchLight = new THREE.PointLight('#fb923c', 2.1, 13, 1.5);
  porchLight.position.set(0, 3.5, d / 2 + 1.6);
  group.add(homeLight, porchLight);

  // Interior Survival Props (Fridge, Bed, Arcade, Sofa, Upgrade Bench)
  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(-4.8, 0.14, -3.7);
  const fridgeBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.6, 1.2),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.35, metalness: 0.7 })
  );
  fridgeBody.position.y = 1.3;
  fridgeBody.castShadow = true;
  const rationBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.18, 0.9),
    new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.75 })
  );
  rationBox.position.set(1.5, 1.05, 0);
  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.14, 1.2),
    new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.6, metalness: 0.5 })
  );
  tableTop.position.set(1.5, 0.92, 0);
  const tableBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.25, 0.9, 8),
    blackTrimMat
  );
  tableBase.position.set(1.5, 0.45, 0);
  fridgeGroup.add(fridgeBody, rationBox, tableTop, tableBase);
  group.add(fridgeGroup);

  const bedGroup = new THREE.Group();
  bedGroup.position.set(4.3, 0.14, -3.5);
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.5, 2.0), blackTrimMat);
  bedFrame.position.y = 0.25;
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.35, 1.8),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85 })
  );
  mattress.position.y = 0.62;
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.24, 1.4),
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 })
  );
  pillow.position.set(0.85, 0.86, 0);
  bedGroup.add(bedFrame, mattress, pillow);
  group.add(bedGroup);

  const arcadeGroup = new THREE.Group();
  arcadeGroup.position.set(-5.0, 0.14, 0.8);
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.2, 1.2),
    new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.45, metalness: 0.5 })
  );
  cab.position.y = 1.1;
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.8, 0.85),
    new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#16a34a', emissiveIntensity: 0.9 })
  );
  screen.position.set(0.54, 1.45, 0);
  arcadeGroup.add(cab, screen);
  group.add(arcadeGroup);

  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(4.7, 0.14, 1.4);
  const sofaSeat = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.55, 2.6),
    new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.85 })
  );
  sofaSeat.position.y = 0.28;
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 2.6), blackTrimMat);
  sofaBack.position.set(0.5, 0.65, 0);
  sofaGroup.add(sofaSeat, sofaBack);
  group.add(sofaGroup);

  const benchGroup = new THREE.Group();
  benchGroup.position.set(0, 0.14, -4.1);
  const benchBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.0, 1.0),
    new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.45, metalness: 0.75 })
  );
  benchBody.position.y = 0.5;
  const anvil = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.45, 0.5),
    new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.3, metalness: 0.85 })
  );
  anvil.position.y = 1.2;
  benchGroup.add(benchBody, anvil);
  group.add(benchGroup);

  // Wall Colliders (Front doorway from cx - 1.5 to cx + 1.5 stays wide open!)
  const colliders: BoxCollider[] = [
    { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz - d / 2 + wallT, maxY: h + 4, tag: 'house_wall' },
    { minX: cx - w / 2, maxX: cx - w / 2 + wallT, minZ: cz - d / 2, maxZ: cz + d / 2, maxY: h + 4, tag: 'house_wall' },
    { minX: cx + w / 2 - wallT, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, maxY: h + 4, tag: 'house_wall' },
    { minX: cx - w / 2, maxX: cx - 1.5, minZ: cz + d / 2 - wallT, maxZ: cz + d / 2, maxY: h + 4, tag: 'house_wall' },
    { minX: cx + 1.5, maxX: cx + w / 2, minZ: cz + d / 2 - wallT, maxZ: cz + d / 2, maxY: h + 4, tag: 'house_wall' },
  ];

  const interactables: HouseBuildResult['interactables'] = [
    {
      kind: 'house_door',
      id: 'door_main',
      label: 'Puerta de la Casa',
      sublabel: 'Abrir / Cerrar [E]',
      pos: new THREE.Vector3(cx, 0, cz + d / 2),
      radius: 2.6,
    },
    {
      kind: 'fridge',
      id: 'house_fridge',
      label: 'Refrigerador & Mesa',
      sublabel: 'Comer (+100% Comida, +25 Vida) [E]',
      pos: new THREE.Vector3(cx - 4.0, 0, cz - 3.3),
      radius: 2.5,
    },
    {
      kind: 'bed',
      id: 'house_bed',
      label: 'Cama del Refugio',
      sublabel: 'Descansar (Vida 100%) [E]',
      pos: new THREE.Vector3(cx + 3.8, 0, cz - 3.1),
      radius: 2.5,
    },
    {
      kind: 'arcade',
      id: 'house_arcade',
      label: 'Arcade Retro',
      sublabel: 'Hackear (+500 monedas) [E]',
      pos: new THREE.Vector3(cx - 4.1, 0, cz + 0.8),
      radius: 2.3,
    },
    {
      kind: 'sofa',
      id: 'house_sofa',
      label: 'Sofá Moderno',
      sublabel: 'Recuperar aliento (+Energía) [E]',
      pos: new THREE.Vector3(cx + 3.9, 0, cz + 1.4),
      radius: 2.3,
    },
    {
      kind: 'upgrade_bench',
      id: 'house_bench',
      label: 'Banco de Armamento',
      sublabel: 'Abrir Armería & Mejoras [E]',
      pos: new THREE.Vector3(cx, 0, cz - 3.4),
      radius: 2.4,
    },
  ];

  return {
    group,
    colliders,
    doorPivot,
    doorwayWaypointOut: new THREE.Vector3(cx, 0, cz + d / 2 + 2.3),
    doorwayWaypointIn: new THREE.Vector3(cx, 0, cz + d / 2 - 2.0),
    interiorBounds: {
      minX: cx - w / 2 + 0.4,
      maxX: cx + w / 2 - 0.4,
      minZ: cz - d / 2 + 0.4,
      maxZ: cz + d / 2 - 0.3,
    },
    interactables,
  };
}

export function createMysteryBox3D(rarity: CrateRarity): THREE.Group {
  const accentMap: Record<CrateRarity, string> = {
    comun: '#94a3b8',
    rara: '#22c55e',
    epica: '#c084fc',
    legendaria: '#f59e0b',
  };
  const accent = accentMap[rarity];

  const group = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 1.35, 1.35),
    new THREE.MeshStandardMaterial({
      map: createCrateDecalTexture(accent),
      roughness: 0.55,
      metalness: 0.45,
    })
  );
  box.position.y = 0.72;
  box.castShadow = true;

  const lidTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.44, 0.16, 1.44),
    new THREE.MeshStandardMaterial({ color: accent, roughness: 0.3, metalness: 0.75, emissive: accent, emissiveIntensity: 0.45 })
  );
  lidTrim.position.y = 1.36;

  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.42, 6.0, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beacon.position.y = 3.2;

  group.add(box, lidTrim, beacon, createContactShadow(0.9));
  return group;
}

export function createPo3D(po: PoState): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: po.color,
    roughness: 0.58,
    metalness: 0.15,
  });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.88), bodyMat);
  lower.position.y = 0.34;
  lower.castShadow = true;

  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.72), bodyMat);
  upper.position.y = 0.85;
  upper.castShadow = true;

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#09090b' });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#f97316' });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), eyeMat);
  eyeL.position.set(-0.18, 0.72, -0.43);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), eyeMat);
  eyeR.position.set(0.18, 0.72, -0.43);
  const pupL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.09), pupilMat);
  pupL.position.set(-0.2, 0.74, -0.44);
  const pupR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.09), pupilMat);
  pupR.position.set(0.16, 0.74, -0.44);

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.06), eyeMat);
  mouth.position.set(0, 0.48, -0.44);

  const hat = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.18, 0.46),
    new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.3, metalness: 0.8 })
  );
  hat.position.y = 1.18;
  hat.visible = po.hat !== 'none';

  group.add(lower, upper, eyeL, eyeR, pupL, pupR, mouth, hat, createContactShadow(0.6));
  return group;
}

export function createStreakPet3D(skin: StreakPetState['skin']): THREE.Group {
  const palette: Record<StreakPetState['skin'], { body: string; accent: string }> = {
    dragon: { body: '#9a3412', accent: '#f97316' },
    pup: { body: '#334155', accent: '#94a3b8' },
    ghost: { body: '#4c1d95', accent: '#dc2626' },
    cyber: { body: '#064e3b', accent: '#10b981' },
  };
  const pal = palette[skin];
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.52, 0.72),
    new THREE.MeshStandardMaterial({ color: pal.body, roughness: 0.42, metalness: 0.45 })
  );
  body.position.y = 0.45;
  body.castShadow = true;

  const wingL = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.08, 0.36),
    new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.3, emissive: pal.accent, emissiveIntensity: 0.35 })
  );
  wingL.position.set(-0.46, 0.56, 0);
  const wingR = wingL.clone();
  wingR.position.set(0.46, 0.56, 0);

  const earL = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.22, 0.14),
    new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.45, metalness: 0.5 })
  );
  earL.position.set(-0.2, 0.78, -0.18);
  const earR = earL.clone();
  earR.position.set(0.2, 0.78, -0.18);

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#f97316' });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.06), eyeMat);
  eyeL.position.set(-0.15, 0.5, -0.36);
  const eyeR = eyeL.clone();
  eyeR.position.set(0.15, 0.5, -0.36);

  group.add(body, wingL, wingR, earL, earR, eyeL, eyeR, createContactShadow(0.45));
  return group;
}

export const MAP_HALF_SIZE = 46;
export const PERIMETER_WALL_HEIGHT = 22;

export function createWorldEnvironment(scene: THREE.Scene, maxAnisotropy = 4): BoxCollider[] {
  const colliders: BoxCollider[] = [];

  // 1) Main Ground Baseplate with Dark Gritty Grey Studs (77873.jpg) extending outside walls too for TNT blast launches!
  const greyStudMat = new THREE.MeshStandardMaterial({
    map: createStudBaseplateTexture('grey', 48, 48, maxAnisotropy),
    roughness: 0.88,
    metalness: 0.08,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), greyStudMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 2) Darkened Green Stud Grass Yard Zones (77866.jpg) around House patio & outer sectors
  const greenStudMat = new THREE.MeshStandardMaterial({
    map: createStudBaseplateTexture('green', 10, 10, maxAnisotropy),
    roughness: 0.9,
    metalness: 0.04,
  });
  const houseYard = new THREE.Mesh(new THREE.BoxGeometry(24, 0.04, 21), greenStudMat);
  houseYard.position.set(-16, 0.02, -14);
  houseYard.receiveShadow = true;
  scene.add(houseYard);

  const eastGreenZone = new THREE.Mesh(new THREE.BoxGeometry(22, 0.04, 26), greenStudMat);
  eastGreenZone.position.set(24, 0.02, 16);
  eastGreenZone.receiveShadow = true;
  scene.add(eastGreenZone);

  const southWestGreenZone = new THREE.Mesh(new THREE.BoxGeometry(24, 0.04, 20), greenStudMat);
  southWestGreenZone.position.set(-24, 0.02, 24);
  southWestGreenZone.receiveShadow = true;
  scene.add(southWestGreenZone);

  // 3) Modern Street Asphalt in front of the House (77900.jpg road aesthetic) & Combat Plaza
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: createAsphaltTexture(12, 4, maxAnisotropy),
    roughness: 0.86,
    metalness: 0.08,
  });
  const street = new THREE.Mesh(new THREE.BoxGeometry(84, 0.055, 7.6), asphaltMat);
  street.position.set(0, 0.028, -2.2);
  street.receiveShadow = true;
  scene.add(street);

  // Road white dashed lines
  const stripeMat = new THREE.MeshBasicMaterial({ color: '#cbd5e1' });
  for (let x = -36; x <= 36; x += 6) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.22), stripeMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(x, 0.06, -2.2);
    scene.add(stripe);
  }

  // Central Grey Stud Combat Plaza & Platforms (77873.jpg stud pattern)
  const plazaStudMat = new THREE.MeshStandardMaterial({
    map: createStudBaseplateTexture('grey', 8, 8, maxAnisotropy),
    roughness: 0.82,
    metalness: 0.12,
  });
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(22, 0.08, 22), plazaStudMat);
  plaza.position.set(0, 0.04, 14);
  plaza.receiveShadow = true;
  scene.add(plaza);

  const concreteMat = new THREE.MeshStandardMaterial({
    map: createConcreteTexture('#3f444b', 4, 4, maxAnisotropy),
    roughness: 0.88,
    metalness: 0.06,
  });

  // 4) 4 MASSIVE EXTRA-TALL PERIMETER BRICK WALLS (77872.jpg with RepeatWrapping & zero stretching!)
  const wallLength = MAP_HALF_SIZE * 2 + 2.4;
  const wallHeight = PERIMETER_WALL_HEIGHT;
  const wallThick = 2.4;
  const wallMatLong = new THREE.MeshStandardMaterial({
    map: createBrickWallTexture(wallLength / 4.2, wallHeight / 4.2, maxAnisotropy),
    roughness: 0.88,
    metalness: 0.06,
  });
  const wallMatSide = new THREE.MeshStandardMaterial({
    map: createBrickWallTexture(wallLength / 4.2, wallHeight / 4.2, maxAnisotropy),
    roughness: 0.88,
    metalness: 0.06,
  });

  const wallDefs = [
    { x: 0, z: -MAP_HALF_SIZE - wallThick / 2, w: wallLength, d: wallThick, mat: wallMatLong },
    { x: 0, z: MAP_HALF_SIZE + wallThick / 2, w: wallLength, d: wallThick, mat: wallMatLong },
    { x: -MAP_HALF_SIZE - wallThick / 2, z: 0, w: wallThick, d: wallLength, mat: wallMatSide },
    { x: MAP_HALF_SIZE + wallThick / 2, z: 0, w: wallThick, d: wallLength, mat: wallMatSide },
  ];

  for (const wd of wallDefs) {
    const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(wd.w, wallHeight, wd.d), wd.mat);
    wallMesh.position.set(wd.x, wallHeight / 2, wd.z);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    scene.add(wallMesh);
    colliders.push({
      minX: wd.x - wd.w / 2,
      maxX: wd.x + wd.w / 2,
      minZ: wd.z - wd.d / 2,
      maxZ: wd.z + wd.d / 2,
      maxY: wallHeight,
      tag: 'perimeter_wall',
    });
  }

  // 5) Central Monument / War Memorial at (0, 0, 14)
  const monument = new THREE.Group();
  monument.position.set(0, 0, 14);
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.45, metalness: 0.8 });
  const rustMat = new THREE.MeshStandardMaterial({
    map: createRustyMetalTexture(2, 2, maxAnisotropy),
    roughness: 0.65,
    metalness: 0.6,
  });
  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.3, 0.75, 10), concreteMat);
  baseRing.position.y = 0.38;
  baseRing.castShadow = true;
  baseRing.receiveShadow = true;
  const obelisk = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.2, 1.15), darkMetal);
  obelisk.position.y = 1.6;
  obelisk.castShadow = true;
  const beaconCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55),
    new THREE.MeshStandardMaterial({ color: '#ea580c', emissive: '#dc2626', emissiveIntensity: 0.8, roughness: 0.25, metalness: 0.7 })
  );
  beaconCore.position.y = 3.65;
  monument.add(baseRing, obelisk, beaconCore);
  scene.add(monument);
  colliders.push({ minX: -3.0, maxX: 3.0, minZ: 11.0, maxZ: 17.0, maxY: 3.2, tag: 'monument' });

  // Concrete Jersey Barriers for Tactical Cover
  const barrierOffsets = [
    [-8, 19, 0.2], [7, 20, -0.3], [8, 8, 0.15], [-7, 7, -0.25],
  ];
  for (const [bx, bz, rot] of barrierOffsets) {
    const barrier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.15, 0.85), concreteMat);
    barrier.position.set(bx, 0.58, bz);
    barrier.rotation.y = rot;
    barrier.castShadow = true;
    barrier.receiveShadow = true;
    scene.add(barrier);
    colliders.push({
      minX: bx - 1.5,
      maxX: bx + 1.5,
      minZ: bz - 0.65,
      maxZ: bz + 0.65,
      maxY: 1.15,
      tag: 'barrier',
    });
  }

  // Industrial Streetlamps along the road
  const lampPositions = [[-22, 2.2], [-2, 2.2], [18, 2.2], [10, 22]];
  for (const [lx, lz] of lampPositions) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.2, 8), darkMetal);
    pole.position.set(lx, 3.1, lz);
    pole.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.24, 0.45), rustMat);
    head.position.set(lx, 6.1, lz);
    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.1, 0.3),
      new THREE.MeshBasicMaterial({ color: '#fb923c' })
    );
    bulb.position.set(lx, 5.95, lz);
    const lamp = new THREE.PointLight('#fb923c', 3.2, 20, 1.6);
    lamp.position.set(lx, 5.7, lz);
    scene.add(pole, head, bulb, lamp);
  }

  // Zombie Outbreak Ruins / Industrial Graveyard (+24, -20)
  const ruinBase = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, 16), concreteMat);
  ruinBase.position.set(24, 0.04, -20);
  ruinBase.receiveShadow = true;
  scene.add(ruinBase);

  const tombOffsets = [[-5, -4], [0, -5], [5, -3], [-4, 4], [4, 5]];
  for (const [ox, oz] of tombOffsets) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.8), rustMat);
    pillar.position.set(24 + ox, 1.1, -20 + oz);
    pillar.castShadow = true;
    scene.add(pillar);
    colliders.push({
      minX: 24 + ox - 0.6,
      maxX: 24 + ox + 0.6,
      minZ: -20 + oz - 0.5,
      maxZ: -20 + oz + 0.5,
      maxY: 2.2,
      tag: 'tomb',
    });
  }

  // Dark Pines around the inner yard (InstancedMesh)
  const treeCount = 26;
  const trunkGeo = new THREE.BoxGeometry(0.95, 3.4, 0.95);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#271e18', roughness: 0.95 });
  const leavesGeo = new THREE.BoxGeometry(2.6, 3.8, 2.6);
  const leavesMat = new THREE.MeshStandardMaterial({ color: '#1b2c1e', roughness: 0.88 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const leavesInst = new THREE.InstancedMesh(leavesGeo, leavesMat, treeCount);
  trunkInst.castShadow = true;
  leavesInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const leafColor = new THREE.Color();

  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2;
    const ringRadius = 35 + (i % 2) * 5;
    const tx = Math.cos(angle) * ringRadius;
    const tz = Math.sin(angle) * ringRadius;
    const s = 0.85 + (i % 4) * 0.1;

    dummy.position.set(tx, 1.7 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = (i * 0.7) % Math.PI;
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 4.3 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    leavesInst.setMatrixAt(i, dummy.matrix);

    leafColor.setHSL(0.32, 0.25, 0.14 + (i % 3) * 0.03);
    leavesInst.setColorAt(i, leafColor);

    colliders.push({
      minX: tx - 0.65 * s,
      maxX: tx + 0.65 * s,
      minZ: tz - 0.65 * s,
      maxZ: tz + 0.65 * s,
      maxY: 4 * s,
      tag: 'tree',
    });
  }
  trunkInst.computeBoundingSphere();
  leavesInst.computeBoundingSphere();
  if (leavesInst.instanceColor) leavesInst.instanceColor.needsUpdate = true;
  scene.add(trunkInst, leavesInst);

  // Elevated Dark Grey Stud Parkour Platforms (+14..+28, +18)
  const platMat = new THREE.MeshStandardMaterial({
    map: createStudBaseplateTexture('grey', 2, 2, maxAnisotropy),
    roughness: 0.75,
    metalness: 0.18,
  });
  for (let i = 0; i < 5; i++) {
    const px = 14 + i * 3.1;
    const py = 0.65 + i * 0.55;
    const pz = 18 + (i % 2) * 2.2;
    const plat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 2.4), i % 2 === 0 ? platMat : darkMetal);
    plat.position.set(px, py - 0.27, pz);
    plat.castShadow = true;
    plat.receiveShadow = true;
    scene.add(plat);
    colliders.push({
      minX: px - 1.2,
      maxX: px + 1.2,
      minZ: pz - 1.2,
      maxZ: pz + 1.2,
      maxY: py,
      tag: 'obby',
    });
  }

  return colliders;
}
