import React, { useEffect } from 'react';
import { Wifi, WifiOff, Play, UserSquare2, RotateCw } from 'lucide-react';
import { OnlineStatusState } from '../types/game';

interface TitleScreenProps {
  onlineStatus: OnlineStatusState;
  autoLandscape: boolean;
  onToggleAutoLandscape: () => void;
  onStart: () => void;
  onOpenSkinImporter: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onlineStatus,
  autoLandscape,
  onToggleAutoLandscape,
  onStart,
  onOpenSkinImporter,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-8 pointer-events-none bg-gradient-to-b from-zinc-950/75 via-transparent to-zinc-950/90">
      <div className="flex items-center justify-between gap-2">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-md bg-zinc-950/90 border border-zinc-700 px-3 py-1.5 text-xs font-bold text-zinc-200 tracking-wide">
          {onlineStatus.isOnline ? (
            <>
              <Wifi className="w-4 h-4 text-emerald-400" />
              <span>ONLINE · EXPANSIÓN IA ({onlineStatus.aiGeneratedWeaponsCount} armas)</span>
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4 text-amber-400" />
              <span>MODO OFFLINE ACTIVO · 100% AUTÓNOMO</span>
            </>
          )}
        </div>

        <button
          onClick={onToggleAutoLandscape}
          className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-black cursor-pointer ${
            autoLandscape
              ? 'bg-amber-500/95 border-amber-300 text-zinc-950'
              : 'bg-zinc-950/90 border-zinc-700 text-zinc-200'
          }`}
        >
          <RotateCw className="w-3.5 h-3.5" />
          {autoLandscape ? 'HORIZONTAL (ACOSTADO)' : 'ROTACIÓN NORMAL'}
        </button>
      </div>

      <div className="my-auto max-w-xl">
        <svg
          viewBox="0 0 560 165"
          className="w-full max-w-lg drop-shadow-[0_10px_24px_rgba(0,0,0,0.85)]"
          aria-label="BloxCaos 3D: Guerra 3000"
        >
          <defs>
            <linearGradient id="steelGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f4f4f5" />
              <stop offset="100%" stopColor="#71717a" />
            </linearGradient>
            <linearGradient id="bloodGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#991b1b" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
          </defs>
          <rect x="10" y="14" width="540" height="76" rx="4" fill="#09090b" stroke="#ea580c" strokeWidth="4" />
          <text
            x="280"
            y="67"
            textAnchor="middle"
            fill="url(#steelGrad)"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="48"
            letterSpacing="4"
          >
            BLOXCAOS 3D
          </text>
          <rect x="70" y="98" width="420" height="44" rx="4" fill="url(#bloodGrad)" stroke="#18181b" strokeWidth="3" />
          <text
            x="280"
            y="129"
            textAnchor="middle"
            fill="#fafafa"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="24"
            letterSpacing="6"
          >
            GUERRA 3000
          </text>
        </svg>

        <p className="mt-2 text-xs md:text-sm font-semibold text-zinc-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] max-w-lg">
          Formato horizontal 3D estilo Roblox: zombies infinitos (+1,000 monedas), NPCs con IA de venganza permanente, casa refugio moderna, TNT en cadena y skins Minecraft 3D.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3 pointer-events-auto">
          <button
            onClick={onStart}
            className="inline-flex items-center gap-2.5 rounded-lg bg-red-600 hover:bg-red-500 active:translate-y-0.5 text-white font-black text-base md:text-lg px-6 py-3 border-b-4 border-red-900 shadow-2xl transition cursor-pointer tracking-wider"
          >
            <Play className="w-5 h-5 fill-white" />
            ENTRAR AL COMBATE
          </button>

          <button
            onClick={onOpenSkinImporter}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border-2 border-zinc-600 text-zinc-100 font-bold text-xs md:text-sm px-4 py-3 shadow-xl transition cursor-pointer"
          >
            <UserSquare2 className="w-5 h-5 text-amber-400" />
            Importar Skin Minecraft
          </button>
        </div>
      </div>

      <div className="text-center text-[11px] md:text-xs font-bold text-zinc-300 tracking-wide drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
        WASD / Joystick Mover · Arrastrar Cámara · Clic / Toque Disparar o Poner TNT · E Interactuar · T Armería · P Teléfono · K Skin 3D
      </div>
    </div>
  );
};
