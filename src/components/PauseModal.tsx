import React from 'react';
import { Play, RotateCcw, Sliders, Flame, Smartphone, RotateCw } from 'lucide-react';
import { DeathCause } from '../types/game';

interface PauseModalProps {
  isGameOver: boolean;
  deathCause: DeathCause | null;
  heavyMode: boolean;
  cameraSensitivity: number;
  showTouchControls: boolean;
  autoLandscape: boolean;
  zombiesKilled: number;
  coins: number;
  onToggleHeavyMode: () => void;
  onChangeSensitivity: (val: number) => void;
  onToggleTouchControls: () => void;
  onToggleAutoLandscape: () => void;
  onResume: () => void;
  onRespawn: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  isGameOver,
  deathCause,
  heavyMode,
  cameraSensitivity,
  showTouchControls,
  autoLandscape,
  zombiesKilled,
  coins,
  onToggleHeavyMode,
  onChangeSensitivity,
  onToggleTouchControls,
  onToggleAutoLandscape,
  onResume,
  onRespawn,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-3">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-slate-700 p-4 shadow-2xl max-h-[94%] overflow-y-auto">
        <div className="flex items-center gap-2 mb-2">
          <Sliders className="w-5 h-5 text-sky-400" />
          <h2 className="text-xl md:text-2xl font-black text-white">
            {isGameOver ? '¡Te Mandaron al Lobby!' : 'Juego en Pausa'}
          </h2>
        </div>

        <p className="text-sm text-slate-300 mb-3">
          {isGameOver
            ? deathCause === 'npc_revenge'
              ? '¡Los NPCs cobraron su venganza y te eliminaron! Su estado hostil se reinició y volverán a patrullar en calma al reaparecer.'
              : 'Tu barra de vida llegó a 0. Reaparece dentro de la Casa (si provocaste NPCs, seguirán cazándote hasta cobrarse).'
            : `Zombies eliminados: ${zombiesKilled} · Monedas: ${coins.toLocaleString()}`}
        </p>

        <div className="space-y-2.5 mb-4">
          <div className="flex items-center justify-between rounded-xl bg-slate-800/80 p-3 border border-slate-700">
            <div>
              <div className="text-sm font-bold text-white inline-flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-rose-400" /> Diálogos Pesados (Sin Filtro)
              </div>
              <div className="text-xs text-slate-400">Insultos crudos cuando los NPCs se enojan o en Guerra 3000</div>
            </div>
            <button
              onClick={onToggleHeavyMode}
              className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                heavyMode ? 'bg-rose-500 text-white' : 'bg-slate-700 text-slate-300'
              }`}
            >
              {heavyMode ? 'ACTIVO' : 'SUAVE'}
            </button>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-800/80 p-3 border border-slate-700">
            <div>
              <div className="text-sm font-bold text-white inline-flex items-center gap-1.5">
                <RotateCw className="w-4 h-4 text-amber-400" /> Modo Horizontal (Acostado)
              </div>
              <div className="text-xs text-slate-400">Gira la pantalla 90° automáticamente en vertical</div>
            </div>
            <button
              onClick={onToggleAutoLandscape}
              className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                autoLandscape ? 'bg-amber-500 text-slate-950' : 'bg-slate-700 text-slate-300'
              }`}
            >
              {autoLandscape ? 'ACOSTADO' : 'NORMAL'}
            </button>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-800/80 p-3 border border-slate-700">
            <div>
              <div className="text-sm font-bold text-white inline-flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-sky-400" /> Controles Táctiles
              </div>
              <div className="text-xs text-slate-400">Joystick y botones en pantalla</div>
            </div>
            <button
              onClick={onToggleTouchControls}
              className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                showTouchControls ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700 text-slate-300'
              }`}
            >
              {showTouchControls ? 'VISIBLES' : 'OCULTOS'}
            </button>
          </div>

          <div className="rounded-xl bg-slate-800/80 p-3 border border-slate-700">
            <div className="flex justify-between text-xs font-bold text-slate-200 mb-1.5">
              <span>Sensibilidad de Cámara</span>
              <span>{cameraSensitivity.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min={0.4}
              max={2.2}
              step={0.1}
              value={cameraSensitivity}
              onChange={(e) => onChangeSensitivity(Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </div>
        </div>

        <div className="flex gap-3">
          {!isGameOver ? (
            <button
              onClick={onResume}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-3 border-b-4 border-emerald-700 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-slate-950" /> Seguir Jugando
            </button>
          ) : null}

          <button
            onClick={onRespawn}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3 border-b-4 border-amber-600 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Ir a la Casa
          </button>
        </div>
      </div>
    </div>
  );
};
