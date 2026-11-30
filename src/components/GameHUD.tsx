import React, { useRef, useState } from 'react';
import {
  Coins,
  Heart,
  Utensils,
  ShoppingBag,
  Smartphone,
  Mic,
  Volume2,
  VolumeX,
  Pause,
  Star,
  Flame,
  ChevronDown,
  ChevronUp,
  Home,
  Wifi,
  WifiOff,
  UserSquare2,
  Bomb,
  Skull,
  Zap,
} from 'lucide-react';
import {
  GameHudSnapshot,
  Mission,
  OnlineStatusState,
  StreakPetState,
  Weapon,
} from '../types/game';

interface GameHUDProps {
  hud: GameHudSnapshot;
  mission: Mission;
  weapons: Weapon[];
  streakPet: StreakPetState;
  onlineStatus: OnlineStatusState;
  muted: boolean;
  showTouchControls: boolean;
  isRotatedLandscape: boolean;
  toastMessage: string | null;
  onToggleMute: () => void;
  onOpenShop: () => void;
  onOpenPhone: (initialApp?: 'home' | 'magicmic') => void;
  onOpenSkinImporter: () => void;
  onOpenPause: () => void;
  onEquipWeapon: (id: string) => void;
  onInteract: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchFire: (firing: boolean) => void;
  onTouchJump: () => void;
  onTouchSprint: (sprinting: boolean) => void;
  onCameraOrbit: (dx: number, dy: number) => void;
  onOpenCanvasTap: (clientX: number, clientY: number) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  mission,
  weapons,
  streakPet,
  onlineStatus,
  muted,
  showTouchControls,
  isRotatedLandscape,
  toastMessage,
  onToggleMute,
  onOpenShop,
  onOpenPhone,
  onOpenSkinImporter,
  onOpenPause,
  onEquipWeapon,
  onInteract,
  onTouchMove,
  onTouchFire,
  onTouchJump,
  onTouchSprint,
  onCameraOrbit,
  onOpenCanvasTap,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [sprintActive, setSprintActive] = useState(false);
  const joyRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const orbitTouchRef = useRef<{ x: number; y: number; moved: number } | null>(null);

  const ownedWeapons = weapons.filter((w) => w.owned);
  // Guarantee TNT tool is always visible in the bottom hotbar alongside weapons!
  const tntWeapon = ownedWeapons.find((w) => w.kind === 'tnt');
  const otherOwned = ownedWeapons.filter((w) => w.kind !== 'tnt');
  const hotbarWeapons = tntWeapon ? [...otherOwned.slice(0, 4), tntWeapon] : ownedWeapons.slice(0, 5);
  if (hud.equippedWeaponId && !hotbarWeapons.some((w) => w.id === hud.equippedWeaponId)) {
    const eq = ownedWeapons.find((w) => w.id === hud.equippedWeaponId);
    if (eq) hotbarWeapons[0] = eq;
  }
  const equippedIsTnt = weapons.find((w) => w.id === hud.equippedWeaponId)?.kind === 'tnt';

  const handleJoyMove = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const baseSize = isRotatedLandscape ? rect.height : rect.width;
    const maxR = baseSize / 2 - 12;
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    let dx = isRotatedLandscape ? rawDy : rawDx;
    let dy = isRotatedLandscape ? -rawDx : rawDy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    onTouchMove(dx / maxR, dy / maxR);
  };

  const resetJoy = () => {
    setKnobOffset({ x: 0, y: 0 });
    onTouchMove(0, 0);
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none overflow-hidden">
      {/* FULL-SCREEN TOUCH CAMERA ORBIT + TAP-TO-PLACE TNT LAYER (behind HUD controls) */}
      {showTouchControls && (
        <div
          className="fixed inset-0 pointer-events-auto touch-none"
          onTouchStart={(e) => {
            const t = e.touches[0];
            orbitTouchRef.current = { x: t.clientX, y: t.clientY, moved: 0 };
          }}
          onTouchMove={(e) => {
            if (!orbitTouchRef.current) return;
            const t = e.touches[0];
            const rawDx = t.clientX - orbitTouchRef.current.x;
            const rawDy = t.clientY - orbitTouchRef.current.y;
            orbitTouchRef.current.moved += Math.hypot(rawDx, rawDy);
            if (isRotatedLandscape) {
              onCameraOrbit(rawDy, -rawDx);
            } else {
              onCameraOrbit(rawDx, rawDy);
            }
            orbitTouchRef.current.x = t.clientX;
            orbitTouchRef.current.y = t.clientY;
          }}
          onTouchEnd={(e) => {
            if (orbitTouchRef.current && orbitTouchRef.current.moved < 12) {
              const t = e.changedTouches[0];
              if (t) onOpenCanvasTap(t.clientX, t.clientY);
            }
            orbitTouchRef.current = null;
          }}
        />
      )}

      {/* LETHAL DAMAGE IMPACT VIGNETTE */}
      {hud.damageFlash > 0.02 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 110px rgba(220, 38, 38, ${Math.min(0.88, hud.damageFlash * 0.9)})`,
            backgroundColor: `rgba(127, 29, 29, ${hud.damageFlash * 0.2})`,
          }}
        />
      )}

      {/* World-Space Floating Dialogue & Coin Popups */}
      {hud.bubbles.map((b) =>
        b.visible ? (
          <div
            key={b.id}
            style={{ left: `${b.x}px`, top: `${b.y}px`, transform: 'translate(-50%, -100%)' }}
            className={`absolute px-2.5 py-1 rounded-md text-xs font-bold shadow-lg max-w-[230px] text-center whitespace-pre-wrap ${
              b.tone === 'coin'
                ? 'bg-amber-500 text-zinc-950 border border-amber-200 text-sm font-black'
                : b.tone === 'heavy'
                  ? 'bg-red-800 text-white border-2 border-red-400'
                  : b.tone === 'war'
                    ? 'bg-orange-700 text-white border border-amber-300'
                    : 'bg-zinc-950/95 text-zinc-100 border border-zinc-700'
            }`}
          >
            {b.name && <div className="text-[10px] uppercase tracking-wider text-amber-400">{b.name}</div>}
            <div>{b.text}</div>
          </div>
        ) : null
      )}

      {/* TOP-LEFT COMPACT HORIZONTAL PANEL: Health, Food, Coins, Streak, Real-Time TNT Counter */}
      <div className="absolute top-2.5 left-3 flex flex-col gap-1.5 max-w-[250px]">
        <div className="rounded-lg bg-zinc-950/92 border border-zinc-700 px-2.5 py-2 shadow-xl">
          <div className="flex items-center justify-between text-[11px] font-bold mb-0.5">
            <span className="inline-flex items-center gap-1 text-red-400">
              <Heart className="w-3 h-3 fill-red-500" /> VIDA
            </span>
            <span className="tabular-nums text-white">
              {hud.hp}/{hud.maxHp}
              {hud.isRegenerating && <span className="ml-1 text-emerald-400">+CURANDO</span>}
            </span>
          </div>
          <div className="h-2 w-full rounded-sm bg-zinc-800 overflow-hidden mb-1.5">
            <div
              className="h-full bg-red-600 transition-[width] duration-100"
              style={{ width: `${(hud.hp / hud.maxHp) * 100}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-bold mb-0.5">
            <span className="inline-flex items-center gap-1 text-amber-400">
              <Utensils className="w-3 h-3" /> COMIDA
            </span>
            <span className="tabular-nums text-white">
              {hud.food}%
              {hud.isStarving && <span className="ml-1 text-red-400">¡COME!</span>}
            </span>
          </div>
          <div className="h-2 w-full rounded-sm bg-zinc-800 overflow-hidden">
            <div
              className={`h-full transition-[width] duration-100 ${
                hud.isStarving ? 'bg-red-700' : hud.isRegenerating ? 'bg-orange-500' : 'bg-amber-500'
              }`}
              style={{ width: `${(hud.food / hud.maxFood) * 100}%` }}
            />
          </div>

          {hud.isInsideHouse && (
            <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-amber-300">
              <Home className="w-3 h-3" /> Casa Refugio
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="inline-flex items-center gap-1.5 rounded-md bg-zinc-950/92 border border-amber-600/70 px-2.5 py-1 shadow-lg">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-black text-amber-300 tabular-nums text-xs">
              {hud.coins.toLocaleString()}
            </span>
          </div>

          <div className="inline-flex items-center gap-1 rounded-md bg-zinc-950/92 border border-orange-600/60 px-2 py-1 text-[11px] font-bold text-orange-400">
            <Flame className="w-3 h-3" />
            <span className="tabular-nums">x{streakPet.multiplier.toFixed(1)}</span>
          </div>

          {/* REAL-TIME TNT COUNTER */}
          <div className="inline-flex items-center gap-1 rounded-md bg-red-950/92 border border-red-500/80 px-2 py-1 text-[11px] font-black text-red-200 shadow-lg">
            <Bomb className="w-3.5 h-3.5 text-red-400" />
            <span className="tabular-nums">TNT: {hud.tntPlacedCount}</span>
            {hud.activeTntCount > 0 && (
              <span className="text-amber-300">({hud.activeTntCount})</span>
            )}
          </div>
        </div>
      </div>

      {/* TOP-CENTER COMPACT HORIZONTAL BANNER: Mission, Revenge Alert, Guerra 3000, Toast */}
      <div className="absolute top-2.5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 max-w-md w-auto">
        <div className="rounded-lg bg-zinc-950/92 border border-zinc-700 px-3 py-1.5 shadow-xl flex items-center gap-2.5">
          <div className="text-left">
            <div className="text-[10px] uppercase tracking-wider font-bold text-amber-400">
              Misión #{mission.index} · +{mission.rewardCoins.toLocaleString()}
            </div>
            <div className="text-xs font-bold text-white leading-tight">{mission.title}</div>
          </div>
          <div className="rounded bg-zinc-800 border border-zinc-600 px-2 py-0.5 text-xs font-black text-amber-300 tabular-nums">
            {mission.progress}/{mission.target}
          </div>
        </div>

        {/* DISCRETE VENGEFUL NPC PURSUIT NOTICE */}
        {hud.vengefulNpcNames.length > 0 && (
          <div className="inline-flex items-center gap-1.5 rounded-md bg-red-950/95 border border-red-500 px-3 py-1 text-[11px] font-bold text-red-200 shadow-lg">
            <Skull className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <span>
              Cacería de Venganza ({hud.vengefulNpcNames.length}): {hud.vengefulNpcNames.slice(0, 2).join(', ')}
              {hud.vengefulNpcNames.length > 2 ? ` +${hud.vengefulNpcNames.length - 2}` : ''}
            </span>
          </div>
        )}

        {hud.war3000Active && (
          <div className="rounded-md bg-red-700 border-2 border-amber-400 px-3.5 py-0.5 text-[11px] md:text-xs font-black tracking-widest text-white shadow-xl">
            GUERRA 3000 ACTIVA — ¡FUEGO LETAL SIN TREGUA!
          </div>
        )}

        {toastMessage && (
          <div className="rounded-md bg-zinc-950/95 border border-amber-500 px-3 py-1 text-[11px] font-bold text-amber-200 shadow-lg text-center">
            {toastMessage}
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Online / Mute / Pause */}
      <div className="absolute top-2.5 right-3 flex items-center gap-1.5 pointer-events-auto">
        <div className="hidden sm:inline-flex items-center gap-1 rounded-md bg-zinc-950/92 border border-zinc-700 px-2 py-1 text-[11px] font-bold text-zinc-300">
          {onlineStatus.isOnline ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              <span>ONLINE</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-amber-400" />
              <span>OFFLINE</span>
            </>
          )}
        </div>

        <button
          onClick={onToggleMute}
          className="rounded-md bg-zinc-950/92 hover:bg-zinc-800 border border-zinc-700 p-1.5 text-zinc-200 cursor-pointer"
          aria-label="Alternar sonido"
        >
          {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
        </button>

        <button
          onClick={onOpenPause}
          className="rounded-md bg-zinc-950/92 hover:bg-zinc-800 border border-zinc-700 p-1.5 text-zinc-200 cursor-pointer"
          aria-label="Pausa"
        >
          <Pause className="w-4 h-4" />
        </button>
      </div>

      {/* NEARBY INTERACTION PROMPT */}
      {hud.nearbyPrompt && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            onClick={onInteract}
            className="rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 border-b-4 border-amber-700 px-3.5 py-1.5 shadow-xl text-center cursor-pointer"
          >
            <div className="text-xs font-black uppercase tracking-wide">{hud.nearbyPrompt.label}</div>
            <div className="text-[11px] font-bold">{hud.nearbyPrompt.sublabel}</div>
          </button>
        </div>
      )}

      {/* COLLAPSIBLE BOTTOM HORIZONTAL HOTBAR */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-auto max-w-[92vw]">
        <button
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-0.5 inline-flex items-center gap-1 rounded-t-md bg-zinc-950/92 border border-b-0 border-zinc-700 px-2.5 py-0.5 text-[10px] font-bold text-zinc-300 hover:text-white cursor-pointer"
        >
          {dockCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          {dockCollapsed ? 'Mostrar Arsenal' : 'Ocultar Arsenal'}
        </button>

        {!dockCollapsed && (
          <div className="rounded-xl bg-zinc-950/94 border-2 border-zinc-700 px-2 py-1.5 shadow-2xl flex items-center gap-1.5 flex-nowrap overflow-x-auto max-w-full">
            <div className="flex items-center gap-1 shrink-0">
              {hotbarWeapons.map((w, idx) => {
                const active = w.id === hud.equippedWeaponId;
                const isFav = w.id === hud.favoriteWeaponId;
                const isTnt = w.kind === 'tnt';
                return (
                  <button
                    key={w.id}
                    onClick={() => onEquipWeapon(w.id)}
                    className={`relative rounded-lg px-2 py-1 text-left border-2 transition cursor-pointer min-w-[68px] max-w-[106px] ${
                      active
                        ? 'bg-red-700 border-amber-400 text-white'
                        : isTnt
                          ? 'bg-red-950/85 border-red-600/80 text-red-100 hover:border-red-400'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[9px] font-black opacity-85">
                      <span>{idx + 1}</span>
                      {isTnt ? (
                        <Bomb className="w-3 h-3 text-amber-300" />
                      ) : isFav ? (
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      ) : null}
                    </div>
                    <div className="text-[11px] font-bold truncate">{isTnt ? 'TNT' : w.name}</div>
                  </button>
                );
              })}
            </div>

            <div className="h-7 w-px bg-zinc-700 shrink-0" />

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={onOpenShop}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-[11px] px-2.5 py-1.5 border-b-2 border-amber-700 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Armería</span>
              </button>

              <button
                onClick={() => onOpenPhone('home')}
                className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white font-black text-[11px] px-2.5 py-1.5 cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5 text-sky-400" />
                <span className="hidden sm:inline">Teléfono</span>
              </button>

              <button
                onClick={onOpenSkinImporter}
                className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white font-black text-[11px] px-2 py-1.5 cursor-pointer"
              >
                <UserSquare2 className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden md:inline">Skin</span>
              </button>

              <button
                onClick={() => onOpenPhone('magicmic')}
                className="inline-flex items-center gap-1 rounded-lg bg-red-700 hover:bg-red-600 text-white font-black text-[11px] px-2 py-1.5 border-b-2 border-red-900 cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Voz IA</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* HORIZONTAL EDGE TOUCH CONTROLS (Left Joystick/Sprint + Right Jump/Fire-TNT) */}
      {showTouchControls && (
        <>
          <div className="fixed bottom-4 left-3 flex flex-col items-start gap-2 pointer-events-auto">
            <button
              onClick={() => {
                const next = !sprintActive;
                setSprintActive(next);
                onTouchSprint(next);
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 border text-[11px] font-black shadow-lg ${
                sprintActive
                  ? 'bg-amber-500 border-amber-300 text-zinc-950'
                  : 'bg-zinc-950/85 border-zinc-600 text-zinc-200'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              {sprintActive ? 'CORRIENDO' : 'CORRER'}
            </button>

            <div
              ref={joyRef}
              className="w-24 h-24 rounded-full bg-zinc-950/70 border-2 border-zinc-500/80 touch-none flex items-center justify-center"
              onTouchStart={(e) => handleJoyMove(e.touches[0].clientX, e.touches[0].clientY)}
              onTouchMove={(e) => handleJoyMove(e.touches[0].clientX, e.touches[0].clientY)}
              onTouchEnd={resetJoy}
              onTouchCancel={resetJoy}
            >
              <div
                className="w-10 h-10 rounded-full bg-amber-500 border-2 border-white shadow-lg"
                style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
              />
            </div>
          </div>

          <div className="fixed bottom-4 right-3 flex items-end gap-2.5 pointer-events-auto">
            <button
              onTouchStart={(e) => {
                e.preventDefault();
                onTouchJump();
              }}
              onClick={() => onTouchJump()}
              className="w-14 h-14 rounded-full bg-zinc-800/90 border-2 border-zinc-400 font-black text-[11px] text-white shadow-lg"
            >
              SALTAR
            </button>
            <button
              onTouchStart={(e) => {
                e.preventDefault();
                onTouchFire(true);
              }}
              onTouchEnd={() => onTouchFire(false)}
              onTouchCancel={() => onTouchFire(false)}
              className={`w-16 h-16 rounded-full border-2 font-black text-[11px] text-white shadow-lg ${
                equippedIsTnt
                  ? 'bg-red-700/95 border-amber-300'
                  : 'bg-red-600/95 border-amber-300'
              }`}
            >
              {equippedIsTnt ? 'PONER TNT' : 'FUEGO'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
