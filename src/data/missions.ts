import { Mission, MissionType } from '../types/game';

const TEMPLATES: Array<{
  type: MissionType;
  title: (t: number) => string;
  desc: (t: number) => string;
  baseTarget: number;
  stepScale: number;
  baseReward: number;
}> = [
  {
    type: 'kill_zombies',
    title: (t) => `Caza de Zombies (${t})`,
    desc: (t) => `Elimina ${t} zombies en el mapa 3D.`,
    baseTarget: 5,
    stepScale: 3,
    baseReward: 3000,
  },
  {
    type: 'open_crates',
    title: (t) => `Buscador de Cajas (${t})`,
    desc: (t) => `Abre ${t} cajas sorpresa 3D repartidas por el mundo.`,
    baseTarget: 1,
    stepScale: 1,
    baseReward: 2500,
  },
  {
    type: 'provoke_war',
    title: (t) => `Agente del Caos (${t})`,
    desc: (t) => `Desata o participa en ${t} choques de Guerra 3000 con NPCs.`,
    baseTarget: 2,
    stepScale: 1,
    baseReward: 4000,
  },
  {
    type: 'eat_in_house',
    title: (t) => `Hora del Bajón (${t})`,
    desc: (t) => `Entra a tu casa 3D y come o descansa ${t} veces.`,
    baseTarget: 1,
    stepScale: 1,
    baseReward: 2000,
  },
  {
    type: 'upgrade_favorite',
    title: () => `Armero Supremo`,
    desc: () => `Mejora tu arma favorita en la tienda o mesa de mejoras.`,
    baseTarget: 1,
    stepScale: 0,
    baseReward: 3500,
  },
  {
    type: 'survive_time',
    title: (t) => `Superviviente (${t}s)`,
    desc: (t) => `Aguanta vivo ${t} segundos en medio del caos.`,
    baseTarget: 45,
    stepScale: 20,
    baseReward: 3200,
  },
];

export function generateNextMission(index: number): Mission {
  const tpl = TEMPLATES[index % TEMPLATES.length];
  const cycle = Math.floor(index / TEMPLATES.length);
  const target = Math.max(1, tpl.baseTarget + cycle * tpl.stepScale);
  const rewardCoins = Math.round((tpl.baseReward * (1 + cycle * 0.45)) / 100) * 100;

  return {
    id: `mission_${index}_${Date.now()}`,
    index: index + 1,
    type: tpl.type,
    title: tpl.title(target),
    description: tpl.desc(target),
    progress: 0,
    target,
    rewardCoins,
    completed: false,
  };
}
