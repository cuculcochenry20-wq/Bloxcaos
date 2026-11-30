import { NpcMood } from '../types/game';

export const DIALOGUE_BANK = {
  calm: [
    'Qué buen día para no ser comido por un zombie cuadrado.',
    'Oye, ¿ya viste la bazuca nueva de la tienda?',
    'Me voy a echar una Bloxy Cola antes de que empiece el desmadre.',
    'Dicen que si compras todas las armas aparecen 20 más de la nada.',
    'Mi casa es tu casa... bueno, esa casa blanca es tuya.',
    'Po anda saltando allá afuera como loco otra vez.',
  ],
  greeting: [
    '¡Qué onda crack! ¿Listo para farmear mil monedas por zombie?',
    '¡Hola carnal! Hoy sí sobrevivimos sin hambre.',
    '¡Saludos, leyenda! Cuidado con la bazuca en la plaza.',
    '¡Qué tal! Si ves una caja sorpresa legendaria me avisas.',
    '¡Ey! Me caes bien, no como ese bot de camisa roja.',
  ],
  zombie_combat: [
    '¡Toma zombie mugroso! ¡Para el lobby!',
    '¡Siguen saliendo más! ¡No paran!',
    '¡Mil monedas más para la colección!',
    '¡Atrás, muerto viviente de plástico!',
    '¡Cúbranme, ahí viene otra horda!',
  ],
  annoyed: [
    '¡Oye! ¡Fíjate dónde apuntas esa cosa!',
    '¡Ey, no me pegues o se arma la gorda!',
    '¿Qué te pasa? ¡Guarda esa arma, loco!',
    '¡Un golpe más y te desconecto el servidor!',
  ],
  heavy_insults: [
    '¡Chíngate a la verga, cabrón! ¡Ahora sí te cargo la chingada!',
    '¡Te voy a partir toda tu pinche madre con la bazuca!',
    '¡Valiste pura verga, pendejo! ¡Nadie me toca así!',
    '¡A la verga todos! ¡Hoy no queda ni un puto bloque entero!',
    '¡Hijo de tu chingada madre, ven acá para reventarte el hocico!',
    '¡Me cago en tu madre! ¡Toma plomo, culero!',
  ],
  soft_angry: [
    '¡Ya me colmaste la paciencia! ¡Prepárate para la paliza!',
    '¡Nadie me dispara y se queda tan tranquilo! ¡Toma esto!',
    '¡Te vas directo al lobby sin escalas, atrevido!',
    '¡Ahora vas a conocer el poder del caos total!',
  ],
  war3000: [
    '¡¡GUERRA 3000!! ¡TODOS CONTRA TODOS!',
    '¡Fuego amigo mis polainas, aquí llueven cohetes!',
    '¡Me dio ese güey! ¡A darle en la madre a todo el mapa!',
    '¡Se desató el apocalipsis cuadrado! ¡Corre si puedes!',
  ],
  war3000_heavy: [
    '¡¡GUERRA 3000!! ¡Chinguen a su madre todos, puto caos total!',
    '¡Ese cabrón me rozó! ¡Ahora nos damos en la madre todos contra todos!',
    '¡A la verga la paz! ¡Bazucazos para el primero que se cruce!',
  ],
};

export function pickDialogue(
  mood: NpcMood,
  context: 'idle' | 'greet' | 'zombie' | 'hit' | 'war',
  heavyMode: boolean
): string {
  let pool: string[] = DIALOGUE_BANK.calm;

  if (context === 'greet') {
    pool = mood === 'furious' || mood === 'war3000'
      ? heavyMode ? DIALOGUE_BANK.heavy_insults : DIALOGUE_BANK.soft_angry
      : DIALOGUE_BANK.greeting;
  } else if (context === 'zombie') {
    pool = DIALOGUE_BANK.zombie_combat;
  } else if (context === 'hit') {
    pool =
      mood === 'annoyed'
        ? DIALOGUE_BANK.annoyed
        : heavyMode
          ? DIALOGUE_BANK.heavy_insults
          : DIALOGUE_BANK.soft_angry;
  } else if (context === 'war' || mood === 'war3000') {
    pool = heavyMode ? DIALOGUE_BANK.war3000_heavy : DIALOGUE_BANK.war3000;
  } else if (mood === 'furious') {
    pool = heavyMode ? DIALOGUE_BANK.heavy_insults : DIALOGUE_BANK.soft_angry;
  }

  return pool[Math.floor(Math.random() * pool.length)];
}
