import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CrateRarity,
  DeathCause,
  GameHudSnapshot,
  GamePhase,
  LocalMultiplayerState,
  MagicWorldAction,
  MinecraftSkinState,
  Mission,
  MissionType,
  NpcProfile,
  OnlineStatusState,
  PhoneAppId,
  PoState,
  StreakPetState,
  Weapon,
} from './types/game';
import { INITIAL_WEAPONS_BATCH_1, generateWeaponBatch, getEffectiveWeaponStats } from './data/weapons';
import { generateNextMission } from './data/missions';
import { soundEngine } from './audio/soundEngine';
import { WorldEngine } from './engine/WorldEngine';
import { TitleScreen } from './components/TitleScreen';
import { GameHUD } from './components/GameHUD';
import { ShopModal } from './components/ShopModal';
import { PhoneOverlay } from './components/PhoneOverlay';
import { PauseModal } from './components/PauseModal';
import { SkinImporterModal } from './components/SkinImporterModal';

const STORAGE_KEY = 'bloxcaos_3d_save_v2';

interface SavedState {
  coins: number;
  weapons: Weapon[];
  equippedWeaponId: string;
  favoriteWeaponId: string | null;
  currentBatchIndex: number;
  missionIndex: number;
  poState: PoState;
  streakPet: StreakPetState;
  skinState: MinecraftSkinState;
}

const DEFAULT_SKIN: MinecraftSkinState = {
  dataUrl: null,
  label: 'Operador Estándar',
  isSlim: false,
  warning: null,
  width: 64,
  height: 64,
};

function loadSavedState(): SavedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedState>;
      if (Array.isArray(parsed.weapons) && parsed.weapons.length >= 20) {
        const tntTemplate = INITIAL_WEAPONS_BATCH_1.find((w) => w.id === 'wpn_tnt_instant');
        const hasTnt = parsed.weapons.some((w) => w.id === 'wpn_tnt_instant');
        const migratedWeapons = hasTnt || !tntTemplate ? parsed.weapons : [tntTemplate, ...parsed.weapons];
        return {
          coins: typeof parsed.coins === 'number' ? parsed.coins : 2000,
          weapons: migratedWeapons,
          equippedWeaponId: parsed.equippedWeaponId || 'wpn_pistol_stud',
          favoriteWeaponId: parsed.favoriteWeaponId ?? 'wpn_pistol_stud',
          currentBatchIndex: parsed.currentBatchIndex || 1,
          missionIndex: parsed.missionIndex || 0,
          poState: parsed.poState || {
            name: 'Po',
            hunger: 85,
            happiness: 90,
            cleanliness: 95,
            color: '#92400e',
            hat: 'crown',
            coinsEarned: 0,
          },
          streakPet: parsed.streakPet || {
            streakCount: 0,
            bestStreak: 0,
            petName: 'RachaRex',
            skin: 'dragon',
            multiplier: 1,
            lastComboAt: 0,
          },
          skinState: parsed.skinState || DEFAULT_SKIN,
        };
      }
    }
  } catch {
    // ignore corrupted save
  }

  return {
    coins: 2000,
    weapons: INITIAL_WEAPONS_BATCH_1,
    equippedWeaponId: 'wpn_pistol_stud',
    favoriteWeaponId: 'wpn_pistol_stud',
    currentBatchIndex: 1,
    missionIndex: 0,
    poState: {
      name: 'Po',
      hunger: 85,
      happiness: 90,
      cleanliness: 95,
      color: '#92400e',
      hat: 'crown',
      coinsEarned: 0,
    },
    streakPet: {
      streakCount: 0,
      bestStreak: 0,
      petName: 'RachaRex',
      skin: 'dragon',
      multiplier: 1,
      lastComboAt: 0,
    },
    skinState: DEFAULT_SKIN,
  };
}

export default function App() {
  const initialSave = useRef<SavedState>(loadSavedState());
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WorldEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [shopOpen, setShopOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [skinModalOpen, setSkinModalOpen] = useState(false);
  const [phoneInitialApp, setPhoneInitialApp] = useState<PhoneAppId>('home');

  const [weapons, setWeapons] = useState<Weapon[]>(initialSave.current.weapons);
  const [equippedWeaponId, setEquippedWeaponId] = useState<string>(initialSave.current.equippedWeaponId);
  const [favoriteWeaponId, setFavoriteWeaponId] = useState<string | null>(initialSave.current.favoriteWeaponId);
  const [currentBatchIndex, setCurrentBatchIndex] = useState<number>(initialSave.current.currentBatchIndex);

  const [mission, setMission] = useState<Mission>(() => generateNextMission(initialSave.current.missionIndex));
  const [poState, setPoState] = useState<PoState>(initialSave.current.poState);
  const [streakPet, setStreakPet] = useState<StreakPetState>(initialSave.current.streakPet);
  const [skinState, setSkinState] = useState<MinecraftSkinState>(initialSave.current.skinState);
  const [localMp, setLocalMp] = useState<LocalMultiplayerState>({
    p2KeyboardEnabled: false,
    tabSyncEnabled: false,
    peersCount: 0,
    roomCode: 'CAOS3000',
  });

  const [heavyMode, setHeavyMode] = useState(true);
  const [cameraSensitivity, setCameraSensitivity] = useState(1.0);
  const [muted, setMuted] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState(() =>
    typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0)
  );
  const [autoLandscape, setAutoLandscape] = useState(true);
  const [isPortraitViewport, setIsPortraitViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [onlineStatus, setOnlineStatus] = useState<OnlineStatusState>({
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : false,
    aiAvailable: false,
    aiGeneratedWeaponsCount: 0,
    lastGeneratedAt: null,
  });

  const [deathCause, setDeathCause] = useState<DeathCause | null>(null);

  const [hud, setHud] = useState<GameHudSnapshot>({
    hp: 100,
    maxHp: 100,
    food: 100,
    maxFood: 100,
    isRegenerating: false,
    isStarving: false,
    isInsideHouse: false,
    damageFlash: 0,
    coins: initialSave.current.coins,
    zombiesKilled: 0,
    activeZombies: 6,
    war3000Active: false,
    war3000Intensity: 0,
    tntPlacedCount: 0,
    activeTntCount: 0,
    vengefulNpcNames: [],
    equippedWeaponId: initialSave.current.equippedWeaponId,
    favoriteWeaponId: initialSave.current.favoriteWeaponId,
    nearbyPrompt: null,
    bubbles: [],
    p2Active: false,
    p2Hp: 100,
  });

  const [npcsSnapshot, setNpcsSnapshot] = useState<NpcProfile[]>([]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3600);
  }, []);

  const handleMissionProgress = useCallback(
    (type: MissionType, amount: number) => {
      setMission((prev) => {
        if (prev.type !== type) return prev;
        const nextProg = Math.min(prev.target, prev.progress + amount);
        if (nextProg >= prev.target && !prev.completed) {
          engineRef.current?.addCoinsFromExternal(prev.rewardCoins);
          soundEngine.playCrateOpen();
          showToast(`¡Misión completada! +${prev.rewardCoins.toLocaleString()} monedas`);
          return generateNextMission(prev.index);
        }
        return { ...prev, progress: nextProg };
      });
    },
    [showToast]
  );

  const handleZombieKilled = useCallback((_coinsAwarded: number) => {
    setStreakPet((prev) => {
      const now = Date.now();
      const withinCombo = now - prev.lastComboAt < 12000;
      const nextCount = withinCombo ? prev.streakCount + 1 : 1;
      const nextBest = Math.max(prev.bestStreak, nextCount);
      const nextMult = Number((1 + Math.min(2.5, Math.floor(nextCount / 3) * 0.2)).toFixed(1));
      return {
        ...prev,
        streakCount: nextCount,
        bestStreak: nextBest,
        multiplier: nextMult,
        lastComboAt: now,
      };
    });
  }, []);

  const handleHouseAction = useCallback(
    (kind: 'fridge' | 'bed' | 'arcade' | 'sofa' | 'upgrade_bench') => {
      if (kind === 'upgrade_bench') {
        setShopOpen(true);
        engineRef.current?.setPhase('paused');
      } else if (kind === 'fridge') {
        showToast('Comiste raciones en el Refugio (Comida 100%)');
      } else if (kind === 'bed') {
        showToast('Descansaste en el Refugio (Vida 100%)');
      } else if (kind === 'arcade') {
        showToast('Terminal hackeada (+500 monedas)');
      }
    },
    [showToast]
  );

  // Mount isolated 3D WorldEngine ONCE
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new WorldEngine(mount, initialSave.current.weapons, {
      onHudUpdate: (snap) => setHud(snap),
      onZombieKilled: (award) => handleZombieKilled(award),
      onMissionProgress: (type, amount) => handleMissionProgress(type, amount),
      onCrateOpened: (rarity: CrateRarity) => {
        showToast(`¡Suministro ${rarity.toUpperCase()} abierto!`);
      },
      onNpcEvent: (_id, name, line, mood) => {
        if (mood === 'war3000') {
          showToast(`¡${name} desató GUERRA 3000!`);
        } else if (mood === 'furious') {
          showToast(`${name}: "${line}"`);
        }
      },
      onHouseAction: (kind) => handleHouseAction(kind),
      onPlayerDied: (cause) => {
        setDeathCause(cause);
        setPhase('gameover');
      },
      onWorldToast: (msg) => showToast(msg),
    });

    engine.setCoins(initialSave.current.coins);
    engine.syncWeapons(
      initialSave.current.weapons,
      initialSave.current.equippedWeaponId,
      initialSave.current.favoriteWeaponId
    );
    engine.updatePoState(initialSave.current.poState);
    engine.updateStreakPet(initialSave.current.streakPet);
    if (initialSave.current.skinState.dataUrl) {
      engine.applyMinecraftSkin(
        initialSave.current.skinState.dataUrl,
        initialSave.current.skinState.isSlim
      );
    }
    engineRef.current = engine;
    setNpcsSnapshot(engine.getNpcList());

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleHouseAction, handleMissionProgress, handleZombieKilled, showToast]);

  const isRotatedLandscape = autoLandscape && isPortraitViewport;

  useEffect(() => {
    const checkViewport = () => {
      setIsPortraitViewport(window.innerHeight > window.innerWidth);
    };
    window.addEventListener('resize', checkViewport);
    window.addEventListener('orientationchange', checkViewport);
    return () => {
      window.removeEventListener('resize', checkViewport);
      window.removeEventListener('orientationchange', checkViewport);
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setRotatedLandscape(isRotatedLandscape);
  }, [isRotatedLandscape]);

  const tryLockNativeLandscape = useCallback(() => {
    try {
      const ori = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
      if (ori && typeof ori.lock === 'function') {
        ori.lock('landscape').catch(() => {});
      }
    } catch {
      // ignore on browsers/iframes without orientation lock permission
    }
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const modalOpen = shopOpen || phoneOpen || skinModalOpen;
    engine.setPhase(
      phase === 'playing' && !modalOpen ? 'playing' : phase === 'title' ? 'title' : 'paused'
    );
  }, [phase, shopOpen, phoneOpen, skinModalOpen]);

  useEffect(() => {
    engineRef.current?.syncWeapons(weapons, equippedWeaponId, favoriteWeaponId);
  }, [weapons, equippedWeaponId, favoriteWeaponId]);

  useEffect(() => {
    engineRef.current?.setHeavyMode(heavyMode);
  }, [heavyMode]);

  useEffect(() => {
    engineRef.current?.setCameraSensitivity(cameraSensitivity);
  }, [cameraSensitivity]);

  useEffect(() => {
    engineRef.current?.updatePoState(poState);
  }, [poState]);

  useEffect(() => {
    engineRef.current?.updateStreakPet(streakPet);
  }, [streakPet]);

  // Auto-save offline state periodically
  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentCoins = engineRef.current?.getCoins() ?? hud.coins;
      const save: SavedState = {
        coins: currentCoins,
        weapons: weapons.slice(0, 120),
        equippedWeaponId,
        favoriteWeaponId,
        currentBatchIndex,
        missionIndex: mission.index - 1,
        poState,
        streakPet,
        skinState,
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
      } catch {
        // ignore quota
      }
    }, 4000);
    return () => window.clearInterval(timer);
  }, [weapons, equippedWeaponId, favoriteWeaponId, currentBatchIndex, mission.index, poState, streakPet, skinState, hud.coins]);

  const generateOnlineWeaponsBatch = useCallback(async () => {
    if (!navigator.onLine) return;
    try {
      const res = await fetch('/api/weapons/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchIndex: Math.floor(weapons.length / 10) + 1,
          count: 10,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.weapons) && data.weapons.length > 0) {
        const mapped: Weapon[] = data.weapons.map(
          (w: Partial<Weapon> & { colorHex?: string }, idx: number) => ({
            id: `wpn_ai_${Date.now()}_${idx}`,
            name: w.name || `Arma IA #${idx}`,
            description: w.description || 'Forjada automáticamente en la nube.',
            kind: (w.kind as Weapon['kind']) || 'rifle',
            damage: Number(w.damage) || 75,
            fireRate: Number(w.fireRate) || 3.2,
            range: Number(w.range) || 44,
            blastRadius: Number(w.blastRadius) || 0,
            projectileSpeed: w.kind === 'melee' ? 0 : w.kind === 'bazooka' ? 30 : 48,
            color: w.colorHex || '#dc2626',
            price: Number(w.price) || 4500,
            batchIndex: currentBatchIndex,
            isAiGenerated: true,
            level: 1,
            owned: false,
          })
        );
        setWeapons((prev) => [...prev, ...mapped]);
        setOnlineStatus((s) => ({
          ...s,
          aiGeneratedWeaponsCount: s.aiGeneratedWeaponsCount + mapped.length,
          lastGeneratedAt: Date.now(),
        }));
        showToast(`Conexión IA generó +${mapped.length} armas nuevas en la Armería`);
      }
    } catch {
      // silent offline fallback
    }
  }, [weapons.length, currentBatchIndex, showToast]);

  useEffect(() => {
    const checkConnectivity = async () => {
      if (!navigator.onLine) {
        setOnlineStatus((s) => ({ ...s, isOnline: false, aiAvailable: false }));
        return;
      }
      try {
        const res = await fetch('/api/health');
        if (res.ok) {
          const data = await res.json();
          setOnlineStatus((s) => ({
            ...s,
            isOnline: true,
            aiAvailable: Boolean(data.aiAvailable),
          }));
        }
      } catch {
        setOnlineStatus((s) => ({ ...s, isOnline: false, aiAvailable: false }));
      }
    };

    checkConnectivity();
    window.addEventListener('online', checkConnectivity);
    window.addEventListener('offline', checkConnectivity);
    return () => {
      window.removeEventListener('online', checkConnectivity);
      window.removeEventListener('offline', checkConnectivity);
    };
  }, []);

  useEffect(() => {
    if (!onlineStatus.isOnline || !onlineStatus.aiAvailable || phase !== 'playing') return;
    const interval = window.setInterval(() => {
      if (weapons.length < 400) {
        generateOnlineWeaponsBatch();
      }
    }, 35000);
    return () => window.clearInterval(interval);
  }, [onlineStatus.isOnline, onlineStatus.aiAvailable, phase, weapons.length, generateOnlineWeaponsBatch]);

  // Global Hotkeys (Shop T, Phone P, Magic Mic M, Skin K, Pause Esc, Hotbar 1-5)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'KeyK') {
        setShopOpen(false);
        setPhoneOpen(false);
        setSkinModalOpen((v) => !v);
        return;
      }

      if (phase === 'title') return;

      if (e.code === 'Escape') {
        if (skinModalOpen) setSkinModalOpen(false);
        else if (shopOpen) setShopOpen(false);
        else if (phoneOpen) setPhoneOpen(false);
        else if (phase === 'playing') setPhase('paused');
        else if (phase === 'paused') setPhase('playing');
      } else if (e.code === 'KeyT' && phase === 'playing') {
        setPhoneOpen(false);
        setSkinModalOpen(false);
        setShopOpen((v) => !v);
      } else if (e.code === 'KeyP' && phase === 'playing') {
        setShopOpen(false);
        setSkinModalOpen(false);
        if (engineRef.current) setNpcsSnapshot(engineRef.current.getNpcList());
        setPhoneInitialApp('home');
        setPhoneOpen((v) => !v);
      } else if (e.code === 'KeyM' && phase === 'playing') {
        setShopOpen(false);
        setSkinModalOpen(false);
        if (engineRef.current) setNpcsSnapshot(engineRef.current.getNpcList());
        setPhoneInitialApp('magicmic');
        setPhoneOpen(true);
      } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(e.code) && phase === 'playing') {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        const owned = weapons.filter((w) => w.owned);
        const tntWpn = owned.find((w) => w.kind === 'tnt');
        const others = owned.filter((w) => w.kind !== 'tnt');
        const hotbar = tntWpn ? [...others.slice(0, 4), tntWpn] : owned.slice(0, 5);
        if (hotbar[idx]) setEquippedWeaponId(hotbar[idx].id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, shopOpen, phoneOpen, skinModalOpen, weapons]);

  const handleBuyWeapon = (weaponId: string) => {
    const target = weapons.find((w) => w.id === weaponId);
    if (!target || target.owned) return;
    if (!engineRef.current?.spendCoins(target.price)) return;

    soundEngine.playCrateOpen();
    const updated = weapons.map((w) => (w.id === weaponId ? { ...w, owned: true } : w));
    const remainingInBatch = updated.filter((w) => !w.owned && w.batchIndex === currentBatchIndex).length;

    if (remainingInBatch === 0) {
      const nextBatch = currentBatchIndex + 1;
      const new20 = generateWeaponBatch(nextBatch, 20);
      setWeapons([...updated, ...new20]);
      setCurrentBatchIndex(nextBatch);
      showToast(`¡Compraste toda la tanda! +20 ARMAS NUEVAS desbloqueadas (Lote #${nextBatch})`);
    } else {
      setWeapons(updated);
    }
    setEquippedWeaponId(weaponId);
  };

  const handleUpgradeWeapon = (weaponId: string) => {
    const w = weapons.find((item) => item.id === weaponId);
    if (!w) return;
    const stats = getEffectiveWeaponStats(w, w.id === favoriteWeaponId);
    if (!engineRef.current?.spendCoins(stats.upgradeCost)) return;

    soundEngine.playCrateOpen();
    setWeapons((prev) =>
      prev.map((item) => (item.id === weaponId ? { ...item, level: item.level + 1 } : item))
    );
    handleMissionProgress('upgrade_favorite', 1);
    showToast(`¡${w.name} mejorada a Nivel ${w.level + 1}!`);
  };

  const handleApplySkin = async (nextSkin: MinecraftSkinState) => {
    setSkinState(nextSkin);
    await engineRef.current?.applyMinecraftSkin(nextSkin.dataUrl, nextSkin.isSlim);
    showToast(`Skin aplicada en 3D: ${nextSkin.label}`);
  };

  const stageStyle: React.CSSProperties = isRotatedLandscape
    ? {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100dvh',
        height: '100dvw',
        transform: 'rotate(90deg) translateY(-100%)',
        transformOrigin: 'top left',
      }
    : {
        position: 'relative',
        width: '100%',
        height: '100%',
      };

  return (
    <div className="fixed inset-0 overflow-hidden bg-zinc-950">
      <div style={stageStyle} className="overflow-hidden bg-zinc-950">
        <div ref={canvasMountRef} className="fixed inset-0" />

        {phase === 'title' && (
          <TitleScreen
            onlineStatus={onlineStatus}
            autoLandscape={autoLandscape}
            onToggleAutoLandscape={() => setAutoLandscape((v) => !v)}
            onStart={() => {
              tryLockNativeLandscape();
              setPhase('playing');
            }}
            onOpenSkinImporter={() => setSkinModalOpen(true)}
          />
        )}

        {phase !== 'title' && (
          <GameHUD
            hud={hud}
            mission={mission}
            weapons={weapons}
            streakPet={streakPet}
            onlineStatus={onlineStatus}
            muted={muted}
            showTouchControls={showTouchControls}
            isRotatedLandscape={isRotatedLandscape}
            toastMessage={toastMessage}
            onToggleMute={() => {
              const next = !muted;
              soundEngine.muted = next;
              setMuted(next);
            }}
            onOpenShop={() => {
              setPhoneOpen(false);
              setSkinModalOpen(false);
              setShopOpen(true);
            }}
            onOpenPhone={(appId = 'home') => {
              setShopOpen(false);
              setSkinModalOpen(false);
              if (engineRef.current) setNpcsSnapshot(engineRef.current.getNpcList());
              setPhoneInitialApp(appId);
              setPhoneOpen(true);
            }}
            onOpenSkinImporter={() => {
              setShopOpen(false);
              setPhoneOpen(false);
              setSkinModalOpen(true);
            }}
            onOpenPause={() => setPhase('paused')}
            onEquipWeapon={(id) => setEquippedWeaponId(id)}
            onInteract={() => engineRef.current?.triggerInteract()}
            onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
            onTouchFire={(f) => engineRef.current?.setTouchFire(f)}
            onTouchJump={() => engineRef.current?.triggerTouchJump()}
            onTouchSprint={(s) => engineRef.current?.setTouchSprint(s)}
            onCameraOrbit={(dx, dy) => engineRef.current?.orbitCameraDelta(dx, dy)}
            onOpenCanvasTap={(cx, cy) => engineRef.current?.handleOpenCanvasTap(cx, cy)}
          />
        )}

      {shopOpen && (
        <ShopModal
          weapons={weapons}
          equippedWeaponId={equippedWeaponId}
          favoriteWeaponId={favoriteWeaponId}
          coins={hud.coins}
          currentBatchIndex={currentBatchIndex}
          onlineStatus={onlineStatus}
          onClose={() => setShopOpen(false)}
          onBuyWeapon={handleBuyWeapon}
          onEquipWeapon={(id) => setEquippedWeaponId(id)}
          onSetFavorite={(id) => {
            setFavoriteWeaponId(id);
            showToast('¡Arma Favorita actualizada! (+25% Daño)');
          }}
          onUpgradeWeapon={handleUpgradeWeapon}
          onTriggerOnlineGenerate={generateOnlineWeaponsBatch}
        />
      )}

      {phoneOpen && (
        <PhoneOverlay
          initialApp={phoneInitialApp}
          coins={hud.coins}
          npcs={npcsSnapshot}
          heavyMode={heavyMode}
          poState={poState}
          streakPet={streakPet}
          localMp={localMp}
          onlineStatus={onlineStatus}
          tabPeersCount={engineRef.current?.getTabPeerCount() ?? 0}
          onClose={() => setPhoneOpen(false)}
          onAddCoins={(amt) => engineRef.current?.addCoinsFromExternal(amt)}
          onSpendCoins={(amt) => engineRef.current?.spendCoins(amt) ?? false}
          onUpdatePo={(next) => setPoState(next)}
          onUpdateStreakPet={(next) => setStreakPet(next)}
          onToggleP2Keyboard={(enabled) => {
            setLocalMp((p) => ({ ...p, p2KeyboardEnabled: enabled }));
            engineRef.current?.setLocalP2Enabled(enabled);
          }}
          onToggleTabSync={(enabled, roomCode) => {
            setLocalMp((p) => ({ ...p, tabSyncEnabled: enabled, roomCode }));
            engineRef.current?.setTabSyncEnabled(enabled, roomCode);
          }}
          onMagicAction={(action: MagicWorldAction) => {
            engineRef.current?.applyMagicWorldAction(action);
          }}
          onTriggerWar3000={() => {
            setPhoneOpen(false);
            engineRef.current?.triggerGlobalWar3000();
          }}
        />
      )}

      {skinModalOpen && (
        <SkinImporterModal
          currentSkin={skinState}
          onApplySkin={handleApplySkin}
          onClose={() => setSkinModalOpen(false)}
        />
      )}

      {(phase === 'paused' || phase === 'gameover') && (
        <PauseModal
          isGameOver={phase === 'gameover'}
          deathCause={deathCause}
          heavyMode={heavyMode}
          cameraSensitivity={cameraSensitivity}
          showTouchControls={showTouchControls}
          autoLandscape={autoLandscape}
          zombiesKilled={hud.zombiesKilled}
          coins={hud.coins}
          onToggleHeavyMode={() => setHeavyMode((v) => !v)}
          onChangeSensitivity={(v) => setCameraSensitivity(v)}
          onToggleTouchControls={() => setShowTouchControls((v) => !v)}
          onToggleAutoLandscape={() => setAutoLandscape((v) => !v)}
          onResume={() => setPhase('playing')}
          onRespawn={() => {
            setDeathCause(null);
            engineRef.current?.respawnPlayer();
            setPhase('playing');
          }}
        />
      )}
      </div>
    </div>
  );
}
