import React, { useMemo, useState } from 'react';
import {
  X,
  Star,
  Coins,
  Sparkles,
  ShoppingBag,
  Zap,
  Check,
  Wifi,
  ArrowUpCircle,
} from 'lucide-react';
import { OnlineStatusState, Weapon } from '../types/game';
import { getEffectiveWeaponStats } from '../data/weapons';

interface ShopModalProps {
  weapons: Weapon[];
  equippedWeaponId: string;
  favoriteWeaponId: string | null;
  coins: number;
  currentBatchIndex: number;
  onlineStatus: OnlineStatusState;
  onClose: () => void;
  onBuyWeapon: (weaponId: string) => void;
  onEquipWeapon: (weaponId: string) => void;
  onSetFavorite: (weaponId: string) => void;
  onUpgradeWeapon: (weaponId: string) => void;
  onTriggerOnlineGenerate: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  weapons,
  equippedWeaponId,
  favoriteWeaponId,
  coins,
  currentBatchIndex,
  onlineStatus,
  onClose,
  onBuyWeapon,
  onEquipWeapon,
  onSetFavorite,
  onUpgradeWeapon,
  onTriggerOnlineGenerate,
}) => {
  const [tab, setTab] = useState<'shop' | 'favorite'>('shop');
  const [filterKind, setFilterKind] = useState<string>('all');

  const ownedWeapons = useMemo(() => weapons.filter((w) => w.owned), [weapons]);
  const favoriteWeapon = useMemo(
    () => weapons.find((w) => w.id === favoriteWeaponId) ?? ownedWeapons[0] ?? weapons[0],
    [weapons, favoriteWeaponId, ownedWeapons]
  );

  const batchRemaining = useMemo(
    () => weapons.filter((w) => !w.owned && w.batchIndex === currentBatchIndex).length,
    [weapons, currentBatchIndex]
  );

  const visibleWeapons = useMemo(() => {
    const list =
      filterKind === 'all' ? weapons : weapons.filter((w) => w.kind === filterKind);
    // Show unowned current/recent first or owned, keeping bazooka prominent
    return [...list].sort((a, b) => {
      if (a.id === 'wpn_bazooka_caotica') return -1;
      if (b.id === 'wpn_bazooka_caotica') return 1;
      if (a.owned !== b.owned) return a.owned ? 1 : -1;
      return a.price - b.price;
    });
  }, [weapons, filterKind]);

  const favStats = favoriteWeapon
    ? getEffectiveWeaponStats(favoriteWeapon, favoriteWeapon.id === favoriteWeaponId)
    : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-2 md:p-4">
      <div className="w-full max-w-4xl max-h-[94%] flex flex-col rounded-2xl bg-slate-900 border-2 border-amber-500/70 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-6 h-6 text-amber-400" />
            <div>
              <h2 className="text-lg md:text-xl font-black text-white">
                Armería Infinita BloxCaos
              </h2>
              <p className="text-xs text-slate-400">
                Lote actual #{currentBatchIndex} ({batchRemaining} por comprar para desbloquear +20 armas nuevas) · Total catálogo: {weapons.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/20 border border-amber-400/60 px-3 py-1.5 text-sm font-black text-amber-300 tabular-nums">
              <Coins className="w-4 h-4" />
              {coins.toLocaleString()}
            </div>
            <button
              onClick={onClose}
              className="rounded-lg bg-slate-800 hover:bg-slate-700 p-2 text-slate-300 cursor-pointer"
              aria-label="Cerrar tienda"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs + Online Generator Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-slate-900 border-b border-slate-800">
          <div className="flex gap-2">
            <button
              onClick={() => setTab('shop')}
              className={`px-4 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                tab === 'shop'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Tienda de Armas ({weapons.length})
            </button>
            <button
              onClick={() => setTab('favorite')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                tab === 'favorite'
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              Mejorar Arma Favorita
            </button>
          </div>

          {onlineStatus.isOnline && (
            <button
              onClick={onTriggerOnlineGenerate}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 px-3 py-1.5 text-xs font-bold text-emerald-300 cursor-pointer"
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>Generar Lote IA Online (+10 armas)</span>
            </button>
          )}
        </div>

        {/* Body */}
        {tab === 'shop' ? (
          <div className="flex-1 overflow-y-auto p-5">
            {/* Kind Filters */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {[
                ['all', 'Todas'],
                ['bazooka', 'Bazucas'],
                ['melee', 'Melee'],
                ['pistol', 'Pistolas'],
                ['shotgun', 'Escopetas'],
                ['rifle', 'Rifles'],
                ['laser', 'Láser'],
              ].map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setFilterKind(k)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    filterKind === k
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleWeapons.map((w) => {
                const isEq = w.id === equippedWeaponId;
                const isFav = w.id === favoriteWeaponId;
                const stats = getEffectiveWeaponStats(w, isFav);
                const canAfford = coins >= w.price;

                return (
                  <div
                    key={w.id}
                    className={`rounded-xl p-3.5 border-2 flex flex-col justify-between transition ${
                      w.id === 'wpn_bazooka_caotica'
                        ? 'bg-gradient-to-br from-red-950/70 to-slate-900 border-red-500/80'
                        : w.owned
                          ? 'bg-slate-800/75 border-slate-700'
                          : 'bg-slate-950/80 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3.5 h-3.5 rounded-sm shrink-0 border border-white/40"
                            style={{ backgroundColor: w.color }}
                          />
                          <h3 className="text-sm font-black text-white leading-tight">
                            {w.name}
                          </h3>
                        </div>
                        <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {w.isAiGenerated ? 'IA' : `L${w.batchIndex}`}
                        </span>
                      </div>

                      <p className="text-xs text-slate-400 mb-2.5 line-clamp-2">
                        {w.description}
                      </p>

                      <div className="grid grid-cols-3 gap-1 text-[11px] font-bold text-slate-300 bg-slate-900/80 rounded-lg p-2 mb-3">
                        <div>DMG: {stats.damage}</div>
                        <div>CAD: {stats.fireRate}/s</div>
                        <div>EXP: {stats.blastRadius}m</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {w.owned ? (
                        <>
                          <button
                            onClick={() => onEquipWeapon(w.id)}
                            className={`flex-1 rounded-lg py-1.5 text-xs font-black cursor-pointer ${
                              isEq
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                            }`}
                          >
                            {isEq ? (
                              <span className="inline-flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" /> Equipada
                              </span>
                            ) : (
                              'Equipar'
                            )}
                          </button>
                          <button
                            onClick={() => onSetFavorite(w.id)}
                            title="Marcar como Arma Favorita (+25% Daño)"
                            className={`p-1.5 rounded-lg border cursor-pointer ${
                              isFav
                                ? 'bg-amber-400 border-amber-300 text-slate-950'
                                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-amber-300'
                            }`}
                          >
                            <Star className="w-4 h-4 fill-current" />
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => onBuyWeapon(w.id)}
                          disabled={!canAfford}
                          className={`w-full rounded-lg py-2 text-xs font-black cursor-pointer ${
                            canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Comprar · {w.price.toLocaleString()}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5">
            {favoriteWeapon && favStats ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="rounded-2xl bg-slate-950 border-2 border-amber-400/70 p-5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-black text-amber-400 uppercase mb-2">
                    <Sparkles className="w-4 h-4" /> Arma Favorita Activa (+25% Daño Bonus)
                  </div>
                  <h3 className="text-2xl font-black text-white mb-1">
                    {favoriteWeapon.name}
                  </h3>
                  <p className="text-xs text-slate-400 mb-4">
                    Nivel {favoriteWeapon.level} · Cada mejora sube +32% daño, +12% cadencia y radio explosivo brutal.
                  </p>

                  <div className="space-y-2 mb-5 text-sm font-bold">
                    <div className="flex justify-between bg-slate-900 rounded-lg px-3 py-2">
                      <span className="text-slate-400">Daño Real</span>
                      <span className="text-rose-400 tabular-nums">{favStats.damage}</span>
                    </div>
                    <div className="flex justify-between bg-slate-900 rounded-lg px-3 py-2">
                      <span className="text-slate-400">Cadencia</span>
                      <span className="text-sky-400 tabular-nums">{favStats.fireRate} / seg</span>
                    </div>
                    <div className="flex justify-between bg-slate-900 rounded-lg px-3 py-2">
                      <span className="text-slate-400">Onda Explosiva</span>
                      <span className="text-amber-400 tabular-nums">{favStats.blastRadius} m</span>
                    </div>
                  </div>

                  <button
                    onClick={() => onUpgradeWeapon(favoriteWeapon.id)}
                    disabled={coins < favStats.upgradeCost}
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-black border-b-4 cursor-pointer ${
                      coins >= favStats.upgradeCost
                        ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 border-sky-700'
                        : 'bg-slate-800 text-slate-500 border-slate-900 cursor-not-allowed'
                    }`}
                  >
                    <ArrowUpCircle className="w-5 h-5" />
                    Mejorar a Nivel {favoriteWeapon.level + 1} ({favStats.upgradeCost.toLocaleString()} monedas)
                  </button>
                </div>

                <div className="rounded-2xl bg-slate-950 border border-slate-800 p-5">
                  <h4 className="text-sm font-black text-white mb-3 inline-flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-400" /> Elige tu Arma Favorita
                  </h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {ownedWeapons.map((w) => {
                      const isFav = w.id === favoriteWeapon.id;
                      return (
                        <button
                          key={w.id}
                          onClick={() => onSetFavorite(w.id)}
                          className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-left border cursor-pointer ${
                            isFav
                              ? 'bg-amber-500/20 border-amber-400 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-black">{w.name}</div>
                            <div className="text-[11px] text-slate-400">Nivel {w.level}</div>
                          </div>
                          <Star
                            className={`w-4 h-4 ${
                              isFav ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};
