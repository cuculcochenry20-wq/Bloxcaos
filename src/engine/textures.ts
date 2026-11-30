import * as THREE from 'three';

export const ASSET_URLS = {
  brickWall: '/assets/aistudio/IMG_bc00c8eb-0f3d-462e-97f8-ed8d34334f77_b176a025.jpg', // 77872.jpg
  greyStuds: '/assets/aistudio/IMG_9cf31f37-4b08-4574-aa12-d52c6f7a6998_57aa1c55.jpg', // 77873.jpg
  greenStuds: '/assets/aistudio/IMG_079d9f63-a247-432a-b922-1c0ae7e2d1e7_1d4e8d50.jpg', // 77866.jpg
  modernHouse: '/assets/aistudio/IMG_bb9f3cc0-6c12-4e04-8f21-2ec249294419_74e7db71.jpg', // 77900.jpg
  zombieRef: '/assets/aistudio/IMG_9006626f-8703-4ba2-bbc4-dd10cdce0f62_89534a5a.jpg', // 77867.jpg
} as const;

function makeNoiseCanvas(
  baseHex: string,
  grainHex1: string,
  grainHex2: string,
  size = 128
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    const w = 1 + (i % 3);
    ctx.fillStyle = i % 2 === 0 ? grainHex1 : grainHex2;
    ctx.fillRect(x, y, w, w);
  }
  return [canvas, ctx];
}

/**
 * Gritty Roblox stud baseplate canvas texture (offline-ready, zero black frames),
 * asynchronously enhanced from the attached reference stud image when available.
 */
export function createStudBaseplateTexture(
  variant: 'grey' | 'green',
  repeatX = 36,
  repeatY = 36,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const size = 128;
  const baseHex = variant === 'grey' ? '#3d4047' : '#26442c';
  const grain1 = variant === 'grey' ? '#303339' : '#1b3320';
  const grain2 = variant === 'grey' ? '#4b4f57' : '#315438';
  const [canvas, ctx] = makeNoiseCanvas(baseHex, grain1, grain2, size);

  // Draw crisp 4x4 Roblox-style square studs per tile
  const step = 32;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      // Subtle bevel shadow
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(x + 7, y + 7, 18, 18);
      // Stud top
      ctx.fillStyle = variant === 'grey' ? '#4a4e57' : '#2e5235';
      ctx.fillRect(x + 8, y + 8, 16, 16);
      // Top highlight edge
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 8, y + 8, 16, 3);
      ctx.fillRect(x + 8, y + 8, 3, 16);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;

  // Asynchronously sample & darken the real attached stud image (77873.jpg / 77866.jpg)
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const tile = document.createElement('canvas');
      tile.width = 256;
      tile.height = 256;
      const tctx = tile.getContext('2d')!;
      if (variant === 'green') {
        // 77866.jpg: full green stud surface — darken slightly for gritty non-childish mood
        tctx.filter = 'brightness(0.68) contrast(1.12) saturate(0.82)';
        tctx.drawImage(img, 40, 40, Math.max(64, img.width - 80), Math.max(64, img.height - 80), 0, 0, 256, 256);
      } else {
        // 77873.jpg: crop clean lower-left grey stud patch away from the sky & character
        const sx = 0;
        const sy = Math.floor(img.height * 0.62);
        const sw = Math.floor(img.width * 0.36);
        const sh = Math.floor(img.height * 0.35);
        tctx.filter = 'brightness(0.76) contrast(1.18)';
        tctx.drawImage(img, sx, sy, sw, sh, 0, 0, 256, 256);
      }
      tctx.filter = 'none';
      // Subtle seam blend & grime edge
      tctx.fillStyle = variant === 'grey' ? 'rgba(18, 20, 24, 0.22)' : 'rgba(12, 22, 14, 0.18)';
      tctx.fillRect(0, 0, 256, 256);

      tex.image = tile;
      tex.needsUpdate = true;
    } catch {
      // keep procedural canvas fallback
    }
  };
  img.src = variant === 'grey' ? ASSET_URLS.greyStuds : ASSET_URLS.greenStuds;

  return tex;
}

/**
 * Reddish Brick Perimeter Wall Texture (77872.jpg) with RepeatWrapping and zero stretching.
 */
export function createBrickWallTexture(repeatX: number, repeatY: number, maxAnisotropy = 4): THREE.Texture {
  const [canvas, ctx] = makeNoiseCanvas('#7c2d24', '#5c1d16', '#91382c', 128);
  ctx.fillStyle = '#27272a';
  for (let y = 0; y < 128; y += 32) {
    ctx.fillRect(0, y, 128, 4);
    const offset = ((y / 32) % 2) * 64;
    ctx.fillRect(offset, y, 4, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const tile = document.createElement('canvas');
      tile.width = 512;
      tile.height = 512;
      const tctx = tile.getContext('2d')!;
      // Preserve crisp reddish brick proportions while grounding brightness slightly
      tctx.filter = 'brightness(0.88) contrast(1.08)';
      tctx.drawImage(img, 0, 0, 512, 512);
      tex.image = tile;
      tex.needsUpdate = true;
    } catch {
      // keep procedural brick fallback
    }
  };
  img.src = ASSET_URLS.brickWall;

  return tex;
}

export function createTntBlockTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Classic red sticks with gritty contrast
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#7f1d1d';
  for (let x = 0; x < size; x += 16) {
    ctx.fillRect(x, 0, 3, size);
  }

  // Dark metallic border top & bottom
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, size, 12);
  ctx.fillRect(0, size - 12, size, 12);

  // Center white label band
  ctx.fillStyle = '#f4f4f5';
  ctx.fillRect(0, 40, size, 48);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 40, size, 4);
  ctx.fillRect(0, 84, size, 4);

  ctx.fillStyle = '#09090b';
  ctx.font = '900 34px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TNT', 64, 65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

export function createAsphaltTexture(repeatX = 8, repeatY = 8, maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeNoiseCanvas('#272b31', '#1a1d21', '#353a42', 128);

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(14, 20, 40, 26);
  ctx.fillRect(72, 76, 36, 32);

  ctx.strokeStyle = 'rgba(10,10,10,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(35, 58);
  ctx.lineTo(22, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createRoofShingleTexture(repeatX = 6, repeatY = 4, maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeNoiseCanvas('#1b1d21', '#121316', '#282b30', 128);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (let y = 0; y < 128; y += 16) {
    ctx.fillRect(0, y, 128, 2);
    const ox = ((y / 16) % 2) * 16;
    for (let x = ox; x < 128; x += 32) {
      ctx.fillRect(x, y, 2, 16);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createConcreteTexture(
  baseHex = '#4b5057',
  repeatX = 4,
  repeatY = 2,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const [canvas, ctx] = makeNoiseCanvas(baseHex, '#383c42', '#5d636b', 128);

  ctx.strokeStyle = 'rgba(15, 18, 22, 0.45)';
  ctx.lineWidth = 3;
  for (let y = 0; y < 128; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
    const ox = ((y / 32) % 2) * 64;
    ctx.beginPath();
    ctx.moveTo(ox, y);
    ctx.lineTo(ox, y + 32);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createRustyMetalTexture(repeatX = 2, repeatY = 2, maxAnisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeNoiseCanvas('#3a3e44', '#5c3322', '#26292e', 128);

  for (let x = 0; x < 128; x += 16) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x, 0, 4, 128);
    ctx.fillStyle = 'rgba(120,53,15,0.22)';
    ctx.fillRect(x + 4, (x * 5) % 40, 6, 52);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPlankTexture(
  baseHex = '#4a3525',
  lineHex = '#241810',
  repeatX = 4,
  repeatY = 4,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const [canvas, ctx] = makeNoiseCanvas(baseHex, '#38271b', '#5b422f', 128);
  ctx.fillStyle = lineHex;
  for (let y = 0; y < 128; y += 32) {
    ctx.fillRect(0, y, 128, 3);
    const offset = ((y / 32) % 2) * 64;
    ctx.fillRect(offset, y, 3, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createRobloxFaceTexture(variant: 'player' | 'npc' | 'zombie' | 'furious'): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  if (variant === 'zombie') {
    // Classic 77867.jpg zombie face: black oval eyes + oval mouth + drool streak
    ctx.fillStyle = '#09090b';
    ctx.fillRect(34, 42, 16, 22);
    ctx.fillRect(78, 42, 16, 22);
    ctx.fillStyle = '#d4d4d8';
    ctx.fillRect(38, 46, 5, 6);
    ctx.fillRect(82, 46, 5, 6);

    // Classic open mouth outline
    ctx.fillStyle = '#18181b';
    ctx.fillRect(36, 78, 56, 20);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(42, 82, 44, 12);

    // Drool streak matching 77867.jpg
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(68, 94, 8, 22);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(70, 96, 4, 16);
  } else if (variant === 'furious') {
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(22, 32);
    ctx.lineTo(52, 46);
    ctx.moveTo(106, 32);
    ctx.lineTo(76, 46);
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(32, 46, 16, 11);
    ctx.fillRect(80, 46, 16, 11);

    ctx.fillStyle = '#09090b';
    ctx.fillRect(34, 78, 60, 22);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(40, 80, 48, 6);
  } else if (variant === 'player') {
    // Classic 77873.jpg determined Roblox Noob face (black oval eyes + classic smile)
    ctx.fillStyle = '#09090b';
    ctx.fillRect(36, 42, 14, 22);
    ctx.fillRect(78, 42, 14, 22);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(39, 45, 4, 5);
    ctx.fillRect(81, 45, 4, 5);

    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(64, 72, 22, 0.25 * Math.PI, 0.75 * Math.PI);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(26, 40);
    ctx.lineTo(50, 44);
    ctx.moveTo(102, 40);
    ctx.lineTo(78, 44);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(33, 47, 14, 12);
    ctx.fillRect(81, 47, 14, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(36, 49, 4, 4);
    ctx.fillRect(84, 49, 4, 4);

    ctx.fillStyle = '#991b1b';
    ctx.fillRect(86, 62, 4, 16);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(44, 82, 40, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCrateDecalTexture(accentHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#262a23';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#111310';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, size - 12, size - 12);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.strokeRect(16, 16, size - 32, size - 32);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 54px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?!', 64, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
