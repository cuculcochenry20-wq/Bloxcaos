import { Weapon, WeaponKind } from '../types/game';

export const INITIAL_WEAPONS_BATCH_1: Weapon[] = [
  {
    id: 'wpn_sword_bloxy',
    name: 'Espada Bloxy Clásica',
    description: 'Hoja de plástico sagrado estilo 2009. Nunca falla.',
    kind: 'melee',
    damage: 45,
    fireRate: 2.5,
    range: 3.4,
    blastRadius: 0,
    projectileSpeed: 0,
    color: '#38bdf8',
    price: 0,
    batchIndex: 1,
    level: 1,
    owned: true,
  },
  {
    id: 'wpn_pistol_stud',
    name: 'Pistola Stud 9mm',
    description: 'Dispara pernos amarillos a velocidad absurda.',
    kind: 'pistol',
    damage: 34,
    fireRate: 3.4,
    range: 34,
    blastRadius: 0,
    projectileSpeed: 42,
    color: '#facc15',
    price: 0,
    batchIndex: 1,
    level: 1,
    owned: true,
  },
  {
    id: 'wpn_tnt_instant',
    name: 'TNT Instantánea',
    description: 'Coloca bloques TNT al instante. Si chocan entre sí detonan en cadena y te lanzan por los aires.',
    kind: 'tnt',
    damage: 240,
    fireRate: 7.5,
    range: 18,
    blastRadius: 7.8,
    projectileSpeed: 0,
    color: '#dc2626',
    price: 0,
    batchIndex: 1,
    level: 1,
    owned: true,
  },
  {
    id: 'wpn_bazooka_caotica',
    name: 'Bazuca Caótica MK-I',
    description: 'El clásico lanzacohetes que desata la Guerra 3000 en un clic.',
    kind: 'bazooka',
    damage: 135,
    fireRate: 0.85,
    range: 48,
    blastRadius: 6.5,
    projectileSpeed: 28,
    color: '#ef4444',
    price: 2500,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_bat_callejero',
    name: 'Bate de Aluminio VIP',
    description: 'Sonido metálico satisfactorio contra zombies y metiches.',
    kind: 'melee',
    damage: 62,
    fireRate: 2.1,
    range: 3.6,
    blastRadius: 0,
    projectileSpeed: 0,
    color: '#94a3b8',
    price: 1200,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_shotgun_bloque',
    name: 'Escopeta Cuadrada',
    description: 'Escupe cubos de plomo a corta distancia.',
    kind: 'shotgun',
    damage: 95,
    fireRate: 1.35,
    range: 20,
    blastRadius: 1.2,
    projectileSpeed: 38,
    color: '#f97316',
    price: 3000,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_rifle_noob',
    name: 'Rifle Táctico Noob',
    description: 'Ráfagas rápidas con culata azul y amarilla.',
    kind: 'rifle',
    damage: 36,
    fireRate: 6.5,
    range: 42,
    blastRadius: 0,
    projectileSpeed: 50,
    color: '#22c55e',
    price: 3500,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_laser_hyper',
    name: 'Rayo HyperLáser',
    description: 'Funde bloques verdes de un solo rayo neón.',
    kind: 'laser',
    damage: 78,
    fireRate: 2.8,
    range: 52,
    blastRadius: 1.4,
    projectileSpeed: 64,
    color: '#ec4899',
    price: 4200,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_ban_hammer',
    name: 'Martillo BanHammer',
    description: 'Banea zombies directo al más allá con onda expansiva.',
    kind: 'melee',
    damage: 140,
    fireRate: 1.4,
    range: 4.3,
    blastRadius: 3.5,
    projectileSpeed: 0,
    color: '#a855f7',
    price: 5500,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_pizza_launcher',
    name: 'Lanzapizzas Calientes',
    description: 'Queso derretido a 400 grados directo a la cara.',
    kind: 'pistol',
    damage: 58,
    fireRate: 3.0,
    range: 36,
    blastRadius: 1.5,
    projectileSpeed: 35,
    color: '#fbbf24',
    price: 4800,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_subfusil_pixel',
    name: 'Subfusil Pixelado',
    description: 'Cadencia absurda ideal para hordas nocturnas.',
    kind: 'rifle',
    damage: 28,
    fireRate: 9.0,
    range: 36,
    blastRadius: 0,
    projectileSpeed: 54,
    color: '#06b6d4',
    price: 6000,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_bazooka_dorada',
    name: 'Bazuca Dorada 24K',
    description: 'Explota con lujo, partículas doradas y cero respeto.',
    kind: 'bazooka',
    damage: 185,
    fireRate: 1.0,
    range: 54,
    blastRadius: 7.5,
    projectileSpeed: 32,
    color: '#eab308',
    price: 8500,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_katana_neon',
    name: 'Katana Neón Obby',
    description: 'Cortes veloces para parkour y caos urbano.',
    kind: 'melee',
    damage: 96,
    fireRate: 3.4,
    range: 4.0,
    blastRadius: 0,
    projectileSpeed: 0,
    color: '#14b8a6',
    price: 7000,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_cañon_bloxy',
    name: 'Cañón de Bloxy Cola',
    description: 'Latas agitadas que estallan con furia gaseosa.',
    kind: 'bazooka',
    damage: 155,
    fireRate: 1.15,
    range: 45,
    blastRadius: 6.0,
    projectileSpeed: 30,
    color: '#dc2626',
    price: 7800,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_escopeta_triple',
    name: 'Escopeta Triple Caos',
    description: 'Tres cañones, cero puntería necesaria.',
    kind: 'shotgun',
    damage: 130,
    fireRate: 1.5,
    range: 24,
    blastRadius: 2.0,
    projectileSpeed: 40,
    color: '#ea580c',
    price: 9200,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_prisma_arcoiris',
    name: 'Rifle Prisma Arcoíris',
    description: 'Rayos multicolores que atraviesan el mapa.',
    kind: 'laser',
    damage: 92,
    fireRate: 3.8,
    range: 58,
    blastRadius: 1.8,
    projectileSpeed: 70,
    color: '#d946ef',
    price: 11000,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_guante_titan',
    name: 'Puño Titán Cuadrado',
    description: 'Manda a volar NPCs y zombies al otro barrio.',
    kind: 'melee',
    damage: 170,
    fireRate: 1.6,
    range: 4.5,
    blastRadius: 4.0,
    projectileSpeed: 0,
    color: '#6366f1',
    price: 12500,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_minigun_stud',
    name: 'Minigun Stud-Storm',
    description: 'Lluvia imparable de cubos incandescentes.',
    kind: 'rifle',
    damage: 44,
    fireRate: 11.5,
    range: 46,
    blastRadius: 0.6,
    projectileSpeed: 60,
    color: '#84cc16',
    price: 14000,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_desintegrador_z',
    name: 'Desintegrador Z-9000',
    description: 'Tecnología alienígena encontrada detrás de la casa.',
    kind: 'laser',
    damage: 145,
    fireRate: 2.6,
    range: 62,
    blastRadius: 3.0,
    projectileSpeed: 72,
    color: '#10b981',
    price: 16500,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_lanzamemes',
    name: 'Lanzador de Memes 3D',
    description: 'Dispara emojis gigantes explosivos sin piedad.',
    kind: 'bazooka',
    damage: 220,
    fireRate: 1.25,
    range: 52,
    blastRadius: 8.2,
    projectileSpeed: 31,
    color: '#f43f5e',
    price: 19000,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
  {
    id: 'wpn_omega_bazooka',
    name: 'Omega Bazuca Guerra 3000',
    description: 'La joya de la tanda 1. Cuando explota, tiembla todo el server.',
    kind: 'bazooka',
    damage: 280,
    fireRate: 1.35,
    range: 65,
    blastRadius: 9.5,
    projectileSpeed: 34,
    color: '#8b5cf6',
    price: 24000,
    batchIndex: 1,
    level: 1,
    owned: false,
  },
];

const PREFIXES = [
  'Mega', 'Ultra', 'Turbo', 'Super', 'Cyber', 'Caos', 'Noob', 'Pro', 'Galáctico',
  'Radioactivo', 'Infernal', 'Cuántico', 'Dorado', 'Tóxico', 'Blindado', 'Absurdo',
  'Mágico', 'Brutal', 'Sónico', 'Explosivo',
];

const NOUNS: Array<{ label: string; kind: WeaponKind }> = [
  { label: 'Bazuca', kind: 'bazooka' },
  { label: 'Espada', kind: 'melee' },
  { label: 'Pistola', kind: 'pistol' },
  { label: 'Escopeta', kind: 'shotgun' },
  { label: 'Rifle', kind: 'rifle' },
  { label: 'Láser', kind: 'laser' },
  { label: 'Martillo', kind: 'melee' },
  { label: 'Cañón', kind: 'bazooka' },
  { label: 'Subfusil', kind: 'rifle' },
  { label: 'Desintegrador', kind: 'laser' },
];

const SUFFIXES = [
  '3000', 'X-Pro', 'del Barrio', 'Supremo', 'Titanio', 'Robloxiano', 'VIP',
  'Zero', 'Omega', 'Vortex', 'Destructor', 'Mutante', 'Apocalipsis', 'Deluxe',
];

const COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4',
  '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f43f5e',
];

export function generateWeaponBatch(batchIndex: number, count = 20): Weapon[] {
  const result: Weapon[] = [];
  const scale = 1 + (batchIndex - 1) * 0.42;

  for (let i = 0; i < count; i++) {
    const seed = batchIndex * 97 + i * 31;
    const prefix = PREFIXES[(seed + i) % PREFIXES.length];
    const noun = NOUNS[(seed + i * 3) % NOUNS.length];
    const suffix = SUFFIXES[(seed + i * 7) % SUFFIXES.length];
    const color = COLORS[(seed + i * 5) % COLORS.length];

    const baseDamage =
      noun.kind === 'bazooka'
        ? 160
        : noun.kind === 'melee'
          ? 95
          : noun.kind === 'shotgun'
            ? 110
            : noun.kind === 'laser'
              ? 88
              : noun.kind === 'rifle'
                ? 42
                : 55;

    const fireRate =
      noun.kind === 'bazooka'
        ? 1.15 + (i % 4) * 0.1
        : noun.kind === 'rifle'
          ? 7.5 + (i % 4) * 0.8
          : noun.kind === 'shotgun'
            ? 1.5 + (i % 3) * 0.2
            : noun.kind === 'laser'
              ? 3.2 + (i % 4) * 0.35
              : noun.kind === 'melee'
                ? 2.2 + (i % 4) * 0.3
                : 3.4 + (i % 4) * 0.3;

    const blastRadius =
      noun.kind === 'bazooka'
        ? 6.5 + (i % 4) * 1.1
        : noun.kind === 'laser'
          ? 2.0
          : noun.kind === 'shotgun'
            ? 1.5
            : 0;

    const price = Math.round((3000 + i * 1450) * (1 + (batchIndex - 1) * 0.65) / 100) * 100;

    result.push({
      id: `wpn_batch_${batchIndex}_${i}_${seed}`,
      name: `${prefix} ${noun.label} ${suffix}`,
      description: `Lote #${batchIndex} desbloqueado automáticamente. Potencia x${scale.toFixed(1)}.`,
      kind: noun.kind,
      damage: Math.round(baseDamage * scale + (i % 5) * 12),
      fireRate: Number(fireRate.toFixed(2)),
      range: noun.kind === 'melee' ? 4.2 : noun.kind === 'shotgun' ? 24 : 52 + (i % 3) * 6,
      blastRadius: Number(blastRadius.toFixed(1)),
      projectileSpeed: noun.kind === 'melee' ? 0 : noun.kind === 'laser' ? 72 : noun.kind === 'bazooka' ? 32 : 50,
      color,
      price,
      batchIndex,
      level: 1,
      owned: false,
    });
  }

  return result;
}

export function getEffectiveWeaponStats(weapon: Weapon, isFavorite: boolean) {
  const lvl = Math.max(1, weapon.level);
  const favBonus = isFavorite ? 1.25 : 1.0;
  const dmgMult = (1 + (lvl - 1) * 0.32) * favBonus;
  const rateMult = 1 + (lvl - 1) * 0.12;
  const blastBonus = weapon.blastRadius > 0 ? (lvl - 1) * 0.7 : lvl >= 3 ? (lvl - 2) * 0.9 : 0;

  return {
    damage: Math.round(weapon.damage * dmgMult),
    fireRate: Number((weapon.fireRate * rateMult).toFixed(2)),
    blastRadius: Number((weapon.blastRadius + blastBonus).toFixed(1)),
    upgradeCost: Math.round(1500 * Math.pow(1.45, lvl - 1) / 100) * 100,
  };
}
