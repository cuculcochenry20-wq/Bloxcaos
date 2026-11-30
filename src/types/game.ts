export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type WeaponKind = 'melee' | 'pistol' | 'rifle' | 'shotgun' | 'bazooka' | 'laser' | 'tnt';

export interface Weapon {
  id: string;
  name: string;
  description: string;
  kind: WeaponKind;
  damage: number;
  fireRate: number;
  range: number;
  blastRadius: number;
  projectileSpeed: number;
  color: string;
  price: number;
  batchIndex: number;
  isAiGenerated?: boolean;
  level: number;
  owned: boolean;
}

export type NpcMood = 'calm' | 'friendly' | 'annoyed' | 'furious' | 'war3000';

export interface NpcProfile {
  id: string;
  name: string;
  shirtColor: string;
  pantsColor: string;
  skinColor: string;
  hatColor: string;
  weaponId: string;
  personality: string;
  mood: NpcMood;
  hp: number;
  maxHp: number;
}

export type CrateRarity = 'comun' | 'rara' | 'epica' | 'legendaria';

export type MissionType =
  | 'kill_zombies'
  | 'open_crates'
  | 'provoke_war'
  | 'eat_in_house'
  | 'upgrade_favorite'
  | 'survive_time';

export interface Mission {
  id: string;
  index: number;
  type: MissionType;
  title: string;
  description: string;
  progress: number;
  target: number;
  rewardCoins: number;
  completed: boolean;
}

export interface PoState {
  name: string;
  hunger: number;
  happiness: number;
  cleanliness: number;
  color: string;
  hat: 'none' | 'crown' | 'cap' | 'antenna';
  coinsEarned: number;
}

export interface StreakPetState {
  streakCount: number;
  bestStreak: number;
  petName: string;
  skin: 'dragon' | 'pup' | 'ghost' | 'cyber';
  multiplier: number;
  lastComboAt: number;
}

export type PhoneAppId =
  | 'home'
  | 'whatsblox'
  | 'bloxstore'
  | 'minigames'
  | 'bloxtok'
  | 'po'
  | 'streakpet'
  | 'magicmic'
  | 'localmp';

export interface ChatMessage {
  id: string;
  npcId: string;
  sender: 'player' | 'npc';
  text?: string;
  sticker?: string;
  hasAudio?: boolean;
  timestamp: number;
}

export interface TikTokPost {
  id: string;
  author: string;
  title: string;
  caption: string;
  audioTag: string;
  accentColor: string;
  likes: number;
  liked: boolean;
  sceneTag: 'bazooka' | 'zombies' | 'war3000' | 'po' | 'house';
}

export interface ScreenFloatingBubble {
  id: string;
  x: number;
  y: number;
  visible: boolean;
  text: string;
  tone: 'normal' | 'heavy' | 'war' | 'coin' | 'interact';
  name?: string;
}

export interface NearbyPrompt {
  kind: 'house_door' | 'fridge' | 'bed' | 'arcade' | 'sofa' | 'upgrade_bench' | 'npc' | 'crate' | 'po';
  id: string;
  label: string;
  sublabel: string;
}

export interface LocalMultiplayerState {
  p2KeyboardEnabled: boolean;
  tabSyncEnabled: boolean;
  peersCount: number;
  roomCode: string;
}

export interface MinecraftSkinState {
  dataUrl: string | null;
  label: string;
  isSlim: boolean;
  warning: string | null;
  width: number;
  height: number;
}

export type DeathCause = 'npc_revenge' | 'zombie' | 'explosion' | 'other';

export interface GameHudSnapshot {
  hp: number;
  maxHp: number;
  food: number;
  maxFood: number;
  isRegenerating: boolean;
  isStarving: boolean;
  isInsideHouse: boolean;
  damageFlash: number; // 0..1 lethal hit vignette
  coins: number;
  zombiesKilled: number;
  activeZombies: number;
  war3000Active: boolean;
  war3000Intensity: number;
  tntPlacedCount: number;
  activeTntCount: number;
  vengefulNpcNames: string[];
  equippedWeaponId: string;
  favoriteWeaponId: string | null;
  nearbyPrompt: NearbyPrompt | null;
  bubbles: ScreenFloatingBubble[];
  p2Active: boolean;
  p2Hp: number;
}

export type MagicWorldAction =
  | 'none'
  | 'spawn_zombies'
  | 'war3000'
  | 'rain_coins'
  | 'feed_player'
  | 'drop_crate'
  | 'dance_party';

export interface OnlineStatusState {
  isOnline: boolean;
  aiAvailable: boolean;
  aiGeneratedWeaponsCount: number;
  lastGeneratedAt: number | null;
}
