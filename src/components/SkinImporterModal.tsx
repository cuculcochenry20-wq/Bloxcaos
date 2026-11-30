import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Upload, X, AlertTriangle, CheckCircle2, RotateCcw, UserCheck } from 'lucide-react';
import { MinecraftSkinState } from '../types/game';
import {
  generatePresetMinecraftSkin,
  processMinecraftSkinFile,
} from '../engine/minecraftSkin';
import {
  createBlockyCharacter,
  createMinecraftSkinnedCharacter,
} from '../engine/models';

interface SkinImporterModalProps {
  currentSkin: MinecraftSkinState;
  onApplySkin: (skin: MinecraftSkinState) => void;
  onClose: () => void;
}

export const SkinImporterModal: React.FC<SkinImporterModalProps> = ({
  currentSkin,
  onApplySkin,
  onClose,
}) => {
  const previewMountRef = useRef<HTMLDivElement | null>(null);
  const [draft, setDraft] = useState<MinecraftSkinState>(currentSkin);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  // Live 3D Articulated Preview Renderer
  useEffect(() => {
    const mount = previewMountRef.current;
    if (!mount) return;

    let disposed = false;
    let frameId = 0;

    const isSoftwareGl = (() => {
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

    const w = mount.clientWidth || 260;
    const h = mount.clientHeight || 300;
    const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, alpha: true });
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 40);
    camera.position.set(0, 1.45, 4.2);
    camera.lookAt(0, 1.2, 0);

    scene.add(new THREE.HemisphereLight('#94a3b8', '#1c1917', 0.9));
    const key = new THREE.DirectionalLight('#ffedd5', 1.9);
    key.position.set(3, 5, 4);
    scene.add(key);

    // Turntable pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.15, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.4, metalness: 0.75 })
    );
    pedestal.position.y = -0.08;
    scene.add(pedestal);

    let rigGroup: THREE.Group | null = null;
    let rigWalkRefs: { leftArm: THREE.Group; rightArm: THREE.Group; leftLeg: THREE.Group; rightLeg: THREE.Group } | null = null;

    const loadPreviewRig = async () => {
      if (draft.dataUrl) {
        const rig = await createMinecraftSkinnedCharacter(draft.dataUrl, draft.isSlim);
        if (disposed) return;
        rigGroup = rig.root;
        rigWalkRefs = {
          leftArm: rig.leftArmPivot,
          rightArm: rig.rightArmPivot,
          leftLeg: rig.leftLegPivot,
          rightLeg: rig.rightLegPivot,
        };
        scene.add(rigGroup);
      } else {
        const rig = createBlockyCharacter({
          skinColor: '#d9a066',
          shirtColor: '#334155',
          pantsColor: '#1e293b',
          hatColor: '#0f172a',
          faceVariant: 'player',
        });
        rigGroup = rig.root;
        rigWalkRefs = {
          leftArm: rig.leftArmPivot,
          rightArm: rig.rightArmPivot,
          leftLeg: rig.leftLegPivot,
          rightLeg: rig.rightLegPivot,
        };
        scene.add(rigGroup);
      }
    };
    loadPreviewRig();

    let angle = Math.PI + 0.35;
    let last = performance.now();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      angle += dt * 0.9;

      if (rigGroup) {
        rigGroup.rotation.y = angle;
      }
      if (rigWalkRefs) {
        const sw = Math.sin(now * 0.004) * 0.32;
        rigWalkRefs.leftLeg.rotation.x = sw;
        rigWalkRefs.rightLeg.rotation.x = -sw;
        rigWalkRefs.leftArm.rotation.x = -sw * 0.8;
        rigWalkRefs.rightArm.rotation.x = sw * 0.8;
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        frameId = window.setTimeout(tick, 90);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [draft.dataUrl, draft.isSlim]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    if (!file.type.includes('png') && !file.name.toLowerCase().endsWith('.png')) {
      setErrorMsg('Sube una imagen PNG válida de skin de Minecraft (64x64 o 64x32).');
      return;
    }
    try {
      const res = await processMinecraftSkinFile(file);
      setDraft({
        dataUrl: res.dataUrl,
        label: file.name.replace(/\.png$/i, ''),
        isSlim: res.isSlim,
        warning: res.warning,
        width: res.width,
        height: res.height,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al procesar PNG');
    }
  };

  const applyPreset = (preset: 'merc' | 'biohazard' | 'ghost', label: string) => {
    setErrorMsg(null);
    setDraft({
      dataUrl: generatePresetMinecraftSkin(preset),
      label,
      isSlim: false,
      warning: null,
      width: 64,
      height: 64,
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-2 md:p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-zinc-900 border-2 border-zinc-700 shadow-2xl overflow-hidden flex flex-col max-h-[94%]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-zinc-950 border-b border-zinc-800">
          <div>
            <h2 className="text-lg md:text-xl font-black text-white tracking-tight">
              IMPORTADOR DE SKIN MINECRAFT 3D (NÍTIDO)
            </h2>
            <p className="text-xs text-zinc-400">
              Carga un archivo .PNG (64x64 o 64x32) con filtrado Nearest-Neighbor sin desenfoque.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-zinc-800 hover:bg-zinc-700 p-2 text-zinc-300 cursor-pointer"
            aria-label="Cerrar importador"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5 overflow-y-auto">
          {/* Left: Live 3D Articulated Turntable Preview */}
          <div className="flex flex-col items-center justify-between rounded-xl bg-zinc-950 border border-zinc-800 p-4">
            <div className="w-full flex items-center justify-between text-xs font-bold text-zinc-400 mb-2">
              <span>VISTA PREVIA 3D ARTICULADA</span>
              <span className="text-amber-400">{draft.width}x{draft.height}px</span>
            </div>

            <div
              ref={previewMountRef}
              className="w-full h-[270px] rounded-lg bg-gradient-to-b from-zinc-900 to-zinc-950 border border-zinc-800"
            />

            <div className="w-full mt-3 flex items-center justify-between gap-2">
              <div className="text-xs font-black text-white truncate">
                {draft.label}
              </div>
              {draft.dataUrl && (
                <button
                  onClick={() => setDraft((d) => ({ ...d, isSlim: !d.isSlim }))}
                  className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[11px] font-bold text-zinc-200 cursor-pointer shrink-0"
                >
                  Brazos: {draft.isSlim ? 'Slim (3px)' : 'Clásico (4px)'}
                </button>
              )}
            </div>
          </div>

          {/* Right: Upload + Diagnostics + Presets */}
          <div className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              {/* Upload Dropzone */}
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center cursor-pointer transition ${
                  dragActive
                    ? 'border-amber-400 bg-amber-500/10'
                    : 'border-zinc-700 bg-zinc-950 hover:border-zinc-500'
                }`}
              >
                <Upload className="w-7 h-7 text-amber-400 mb-2" />
                <span className="text-sm font-black text-white">
                  Subir archivo PNG de Skin Minecraft
                </span>
                <span className="text-xs text-zinc-400 mt-1">
                  Haz clic o arrastra aquí tu skin (.png)
                </span>
                <input
                  type="file"
                  accept="image/png"
                  className="hidden"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />
              </label>

              {/* Validation / Blur Warnings */}
              {errorMsg && (
                <div className="rounded-xl bg-red-950/70 border border-red-600 p-3 text-xs font-bold text-red-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {draft.warning ? (
                <div className="rounded-xl bg-amber-950/60 border border-amber-500 p-3 text-xs font-bold text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>{draft.warning}</span>
                </div>
              ) : draft.dataUrl ? (
                <div className="rounded-xl bg-emerald-950/50 border border-emerald-600/70 p-2.5 text-xs font-bold text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Píxeles nítidos (Nearest-Neighbor) + 2da capa listos.</span>
                </div>
              ) : null}

              {/* Built-in Tactical Minecraft Skins */}
              <div>
                <div className="text-xs font-bold text-zinc-400 uppercase mb-2">
                  Skins Tácticas Incluidas (64x64 Nítidas)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => applyPreset('merc', 'Mercenario Urbano')}
                    className="rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 py-2 px-2 text-xs font-bold text-zinc-100 cursor-pointer"
                  >
                    Mercenario
                  </button>
                  <button
                    onClick={() => applyPreset('biohazard', 'Soldado Biohazard')}
                    className="rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 py-2 px-2 text-xs font-bold text-lime-300 cursor-pointer"
                  >
                    Biohazard
                  </button>
                  <button
                    onClick={() => applyPreset('ghost', 'Sicario Fantasma')}
                    className="rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 py-2 px-2 text-xs font-bold text-red-300 cursor-pointer"
                  >
                    Fantasma
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() =>
                  setDraft({
                    dataUrl: null,
                    label: 'Operador Estándar',
                    isSlim: false,
                    warning: null,
                    width: 64,
                    height: 64,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3.5 py-3 text-xs font-bold text-zinc-200 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Default
              </button>
              <button
                onClick={() => {
                  onApplySkin(draft);
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-sm py-3 border-b-4 border-amber-700 cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                Aplicar y Volver al Combate
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
