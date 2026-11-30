import * as THREE from 'three';

export interface SkinAnalysisResult {
  dataUrl: string;
  width: number;
  height: number;
  isLegacy64x32: boolean;
  isSlim: boolean;
  warning: string | null;
}

export interface MinecraftBoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Normalizes any uploaded PNG into a crisp 64x64 (or 64x32) nearest-neighbor canvas
 * and detects whether the source image was blurry / smoothly upscaled / odd aspect ratio.
 */
export async function processMinecraftSkinFile(file: File): Promise<SkinAnalysisResult> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo PNG'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Archivo de imagen inválido'));
    el.src = rawUrl;
  });

  const w = img.naturalWidth;
  const h = img.naturalHeight;
  let warning: string | null = null;

  const isNative64x64 = w === 64 && h === 64;
  const isNative64x32 = w === 64 && h === 32;
  const isHDExact = (w === 128 && (h === 128 || h === 64)) || (w === 256 && (h === 256 || h === 128));

  if (!isNative64x64 && !isNative64x32) {
    if (isHDExact) {
      // Check if pixels are anti-aliased/blurry inside a 2x2 or 4x4 block
      const probe = document.createElement('canvas');
      probe.width = w;
      probe.height = h;
      const pctx = probe.getContext('2d')!;
      pctx.drawImage(img, 0, 0);
      const data = pctx.getImageData(0, 0, w, h).data;
      const scale = w / 64;
      let blendedSamples = 0;
      for (let py = 0; py < 32; py += 4) {
        for (let px = 0; px < 64; px += 4) {
          const idx1 = ((py * scale) * w + (px * scale)) * 4;
          const idx2 = ((py * scale) * w + (px * scale + 1)) * 4;
          const diff =
            Math.abs(data[idx1] - data[idx2]) +
            Math.abs(data[idx1 + 1] - data[idx2 + 1]) +
            Math.abs(data[idx1 + 2] - data[idx2 + 2]);
          if (diff > 18) blendedSamples++;
        }
      }
      if (blendedSamples > 6) {
        warning = `Skin ${w}x${h} detectada con bordes suavizados/borrosos. Se aplicó filtro nítido, pero una PNG 64x64 nativa se verá más limpia.`;
      }
    } else {
      warning = `Resolución inusual (${w}x${h}). Las skins estándar de Minecraft son 64x64 o 64x32 PNG; se reescaló sin suavizado.`;
    }
  }

  // Convert legacy 64x32 or HD skin into clean 64x64 canvas (preserving sharp pixels)
  const targetH = isNative64x32 || w / h === 2 ? 32 : 64;
  const out = document.createElement('canvas');
  out.width = 64;
  out.height = 64;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 64, 64);
  ctx.drawImage(img, 0, 0, w, h, 0, 0, 64, targetH);

  // If 64x32 legacy, mirror Right Arm -> Left Arm & Right Leg -> Left Leg so full 64x64 UV works cleanly
  if (targetH === 32) {
    // Copy right leg (0,16,16,16) to left leg (16,48)
    ctx.drawImage(out, 0, 16, 16, 16, 16, 48, 16, 16);
    // Copy right arm (40,16,16,16) to left arm (32,48)
    ctx.drawImage(out, 40, 16, 16, 16, 32, 48, 16, 16);
  }

  // Detect slim Alex arms (pixels at x=54..55, y=20..31 fully transparent)
  const armProbe = ctx.getImageData(54, 20, 2, 12).data;
  let alphaSum = 0;
  for (let i = 3; i < armProbe.length; i += 4) alphaSum += armProbe[i];
  const isSlim = alphaSum === 0;

  return {
    dataUrl: out.toDataURL('image/png'),
    width: w,
    height: h,
    isLegacy64x32: targetH === 32,
    isSlim,
    warning,
  };
}

/**
 * Sets exact UV coordinates on a Three.js BoxGeometry using standard Minecraft skin box layout:
 * Box net at (u, v) of size (bw, bh, bd) in a 64x64 texture:
 *   Top:    (u + bd,            v,      bw, bd)
 *   Bottom: (u + bd + bw,       v,      bw, bd)
 *   Right:  (u,                 v + bd, bd, bh)
 *   Front:  (u + bd,            v + bd, bw, bh)
 *   Left:   (u + bd + bw,       v + bd, bd, bh)
 *   Back:   (u + bd + bw + bd,  v + bd, bw, bh)
 *
 * Character faces -Z in our Three.js world:
 *   Three.js BoxGeometry face order: 0:+X, 1:-X, 2:+Y, 3:-Y, 4:+Z(back), 5:-Z(front)
 */
export function applyMinecraftBoxUV(
  geometry: THREE.BoxGeometry,
  u: number,
  v: number,
  bw: number,
  bh: number,
  bd: number,
  texSize = 64
) {
  const rects: Record<number, MinecraftBoxRect> = {
    0: { x: u, y: v + bd, w: bd, h: bh }, // +X (character right)
    1: { x: u + bd + bw, y: v + bd, w: bd, h: bh }, // -X (character left)
    2: { x: u + bd, y: v, w: bw, h: bd }, // +Y (top)
    3: { x: u + bd + bw, y: v, w: bw, h: bd }, // -Y (bottom)
    4: { x: u + bd + bw + bd, y: v + bd, w: bw, h: bh }, // +Z (back)
    5: { x: u + bd, y: v + bd, w: bw, h: bh }, // -Z (front)
  };

  const uv = geometry.attributes.uv;
  for (let face = 0; face < 6; face++) {
    const r = rects[face];
    const u0 = r.x / texSize;
    const u1 = (r.x + r.w) / texSize;
    const vTop = 1 - r.y / texSize;
    const vBot = 1 - (r.y + r.h) / texSize;

    // Slight half-texel inset prevents bleeding at edges even under perspective
    const eps = 0.0005;
    const base = face * 4;
    if (face === 5) {
      // -Z front face: orient left-to-right naturally when looking at front
      uv.setXY(base + 0, u0 + eps, vTop - eps);
      uv.setXY(base + 1, u1 - eps, vTop - eps);
      uv.setXY(base + 2, u0 + eps, vBot + eps);
      uv.setXY(base + 3, u1 - eps, vBot + eps);
    } else {
      uv.setXY(base + 0, u0 + eps, vTop - eps);
      uv.setXY(base + 1, u1 - eps, vTop - eps);
      uv.setXY(base + 2, u0 + eps, vBot + eps);
      uv.setXY(base + 3, u1 - eps, vBot + eps);
    }
  }
  uv.needsUpdate = true;
}

export function loadCrispSkinTexture(dataUrl: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      resolve(tex);
    };
    img.onerror = () => reject(new Error('No se pudo cargar textura de skin'));
    img.src = dataUrl;
  });
}

/**
 * Generates crisp built-in 64x64 gritty tactical Minecraft skins so users can test
 * or switch skins immediately even offline.
 */
export function generatePresetMinecraftSkin(preset: 'merc' | 'biohazard' | 'ghost'): string {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;

  const pal =
    preset === 'biohazard'
      ? { skin: '#d4a373', hair: '#1c1917', shirt: '#3f6212', vest: '#eab308', pants: '#1f2937', visor: '#84cc16' }
      : preset === 'ghost'
        ? { skin: '#cbd5e1', hair: '#0f172a', shirt: '#1e293b', vest: '#dc2626', pants: '#090d16', visor: '#ef4444' }
        : { skin: '#d9a066', hair: '#1f2937', shirt: '#334155', vest: '#475569', pants: '#1e293b', visor: '#f97316' };

  const fillBox = (u: number, v: number, bw: number, bh: number, bd: number, color: string, shade = '#00000022') => {
    ctx.fillStyle = color;
    ctx.fillRect(u + bd, v, bw, bd); // top
    ctx.fillRect(u + bd + bw, v, bw, bd); // bottom
    ctx.fillRect(u, v + bd, bd, bh); // right
    ctx.fillRect(u + bd, v + bd, bw, bh); // front
    ctx.fillRect(u + bd + bw, v + bd, bd, bh); // left
    ctx.fillRect(u + bd + bw + bd, v + bd, bw, bh); // back
    ctx.fillStyle = shade;
    ctx.fillRect(u, v + bd, bd, bh);
    ctx.fillRect(u + bd + bw + bd, v + bd, bw, bh);
  };

  // Head (0,0) 8x8x8
  fillBox(0, 0, 8, 8, 8, pal.skin);
  // Hair top & back
  ctx.fillStyle = pal.hair;
  ctx.fillRect(8, 0, 8, 8);
  ctx.fillRect(24, 8, 8, 8);
  ctx.fillRect(8, 8, 8, 2);
  // Gritty eyes & scar
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(9, 11, 2, 2);
  ctx.fillRect(13, 11, 2, 2);
  ctx.fillStyle = pal.visor;
  ctx.fillRect(10, 11, 1, 1);
  ctx.fillRect(14, 11, 1, 1);
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(11, 14, 3, 1);

  // Helmet / Goggles 2nd layer (32,0)
  ctx.fillStyle = pal.vest;
  ctx.fillRect(40, 0, 8, 8);
  ctx.fillRect(32, 8, 8, 3);
  ctx.fillRect(40, 8, 8, 3);
  ctx.fillRect(48, 8, 8, 3);
  ctx.fillRect(56, 8, 8, 3);
  ctx.fillStyle = pal.visor;
  ctx.fillRect(41, 10, 6, 2);

  // Torso (16,16) 8x12x4 + tactical vest layer (16,32)
  fillBox(16, 16, 8, 12, 4, pal.shirt);
  fillBox(16, 32, 8, 12, 4, pal.vest, '#00000044');
  // Tactical belt & hazard stripe on jacket
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(20, 44, 8, 2);
  ctx.fillStyle = pal.visor;
  ctx.fillRect(21, 38, 6, 2);

  // Right Arm (40,16) + Left Arm (32,48)
  fillBox(40, 16, 4, 12, 4, pal.shirt);
  fillBox(32, 48, 4, 12, 4, pal.shirt);
  // Hands skin
  ctx.fillStyle = pal.skin;
  ctx.fillRect(44, 28, 4, 4);
  ctx.fillRect(36, 60, 4, 4);

  // Right Leg (0,16) + Left Leg (16,48)
  fillBox(0, 16, 4, 12, 4, pal.pants);
  fillBox(16, 48, 4, 12, 4, pal.pants);
  // Combat boots
  ctx.fillStyle = '#090d16';
  ctx.fillRect(4, 28, 4, 4);
  ctx.fillRect(20, 60, 4, 4);

  return c.toDataURL('image/png');
}
