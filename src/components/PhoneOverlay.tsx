import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  MessageCircle,
  ShoppingBag,
  Gamepad2,
  Clapperboard,
  Heart,
  Flame,
  Mic,
  Users,
  Send,
  Volume2,
  Sticker,
  Sparkles,
  ArrowLeft,
  Download,
  Check,
  ThumbsUp,
  Droplets,
  Utensils,
} from 'lucide-react';
import {
  ChatMessage,
  LocalMultiplayerState,
  MagicWorldAction,
  NpcProfile,
  OnlineStatusState,
  PhoneAppId,
  PoState,
  StreakPetState,
  TikTokPost,
} from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { pickDialogue } from '../data/dialogues';

interface PhoneOverlayProps {
  initialApp: PhoneAppId;
  coins: number;
  npcs: NpcProfile[];
  heavyMode: boolean;
  poState: PoState;
  streakPet: StreakPetState;
  localMp: LocalMultiplayerState;
  onlineStatus: OnlineStatusState;
  tabPeersCount: number;
  onClose: () => void;
  onAddCoins: (amount: number) => void;
  onSpendCoins: (amount: number) => boolean;
  onUpdatePo: (next: PoState) => void;
  onUpdateStreakPet: (next: StreakPetState) => void;
  onToggleP2Keyboard: (enabled: boolean) => void;
  onToggleTabSync: (enabled: boolean, roomCode: string) => void;
  onMagicAction: (action: MagicWorldAction) => void;
  onTriggerWar3000: () => void;
}

const PRESET_STICKERS = [
  '😎🔥', '💥🚀', '🧟💀', '🍕✨', '🤖💢', '👑😂',
];

const INITIAL_TIKTOK: TikTokPost[] = [
  {
    id: 'tt_1',
    author: '@Doña_Bazuca',
    title: 'Cuando un zombie toca tu casa',
    caption: 'Pov: saliste por pizza y terminaste en Guerra 3000 #RobloxCaos',
    audioTag: 'Sonido original - Cohete en la plaza',
    accentColor: '#ef4444',
    likes: 1420,
    liked: false,
    sceneTag: 'bazooka',
  },
  {
    id: 'tt_2',
    author: '@Po_Oficial',
    title: 'Po bailando cumbia cuadrada',
    caption: 'Tengo 99% hambre pero sigo saltando frente a la casa #Po3D',
    audioTag: 'Remix Bloxy Cola 8-bit',
    accentColor: '#f59e0b',
    likes: 3890,
    liked: false,
    sceneTag: 'po',
  },
  {
    id: 'tt_3',
    author: '@ElBarto_YT',
    title: 'Noob3000 me dio un bazucazo',
    caption: 'Fuego cruzado en el centro, todos contra todos en 3 segundos 💀',
    audioTag: 'Alarma Guerra 3000',
    accentColor: '#8b5cf6',
    likes: 9240,
    liked: false,
    sceneTag: 'war3000',
  },
  {
    id: 'tt_4',
    author: '@Sniper_Taco',
    title: 'Farmeando 1,000 monedas por zombie',
    caption: 'Me compré 20 armas y aparecieron otras 20 mágicamente 🤯',
    audioTag: 'Cha-Ching x1000',
    accentColor: '#10b981',
    likes: 5610,
    liked: false,
    sceneTag: 'zombies',
  },
];

export const PhoneOverlay: React.FC<PhoneOverlayProps> = ({
  initialApp,
  coins,
  npcs,
  heavyMode,
  poState,
  streakPet,
  localMp,
  onlineStatus,
  tabPeersCount,
  onClose,
  onAddCoins,
  onSpendCoins,
  onUpdatePo,
  onUpdateStreakPet,
  onToggleP2Keyboard,
  onToggleTabSync,
  onMagicAction,
  onTriggerWar3000,
}) => {
  const [app, setApp] = useState<PhoneAppId>(initialApp);
  const [installedApps, setInstalledApps] = useState<Record<string, boolean>>({
    whatsblox: true,
    bloxstore: true,
    minigames: true,
    bloxtok: true,
    po: true,
    streakpet: true,
    magicmic: true,
    localmp: true,
  });

  // WhatsBlox state
  const [selectedNpcId, setSelectedNpcId] = useState<string>(npcs[0]?.id ?? 'npc_noob');
  const [chatInput, setChatInput] = useState('');
  const [customStickerText, setCustomStickerText] = useState('🤪💣');
  const [showStickers, setShowStickers] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      npcId: 'npc_noob',
      sender: 'npc',
      text: '¡Qué onda! Escríbeme aquí, mándame stickers o pícale al audio.',
      hasAudio: true,
      timestamp: Date.now(),
    },
  ]);

  // Minigames state
  const [miniClicks, setMiniClicks] = useState(0);
  const [rouletteResult, setRouletteResult] = useState<string>('Gira para ganar monedas');

  // BloxTok state
  const [posts, setPosts] = useState<TikTokPost[]>(INITIAL_TIKTOK);
  const [postIndex, setPostIndex] = useState(0);
  const [loadingAiTok, setLoadingAiTok] = useState(false);

  // Magic Mic state
  const [micText, setMicText] = useState('');
  const [micListening, setMicListening] = useState(false);
  const [micReply, setMicReply] = useState(
    'Dime algo o prueba un comando: "¡Guerra 3000!", "¡Lluvia de monedas!", "¡Dame comida!", "¡Más zombies!", "¡Caja legendaria!"'
  );
  const recognitionRef = useRef<unknown>(null);

  const selectedNpc = npcs.find((n) => n.id === selectedNpcId) ?? npcs[0];
  const npcMessages = messages.filter((m) => m.npcId === selectedNpcId);

  useEffect(() => {
    setApp(initialApp);
  }, [initialApp]);

  const sendWhatsBloxMessage = async (opts: { text?: string; sticker?: string; withAudio?: boolean }) => {
    if (!selectedNpc) return;
    const msg: ChatMessage = {
      id: `msg_${Date.now()}`,
      npcId: selectedNpc.id,
      sender: 'player',
      text: opts.text,
      sticker: opts.sticker,
      hasAudio: opts.withAudio,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, msg]);
    setChatInput('');
    setShowStickers(false);
    soundEngine.playPhonePing();

    if (opts.withAudio && opts.text) {
      soundEngine.speakText(opts.text, 1.1, 1.05);
    }

    // NPC reply (Online Gemini if available, else local smart/heavy bank)
    let replyText = pickDialogue(
      selectedNpc.mood,
      opts.sticker ? 'greet' : 'idle',
      heavyMode
    );

    if (onlineStatus.isOnline && onlineStatus.aiAvailable && opts.text) {
      try {
        const res = await fetch('/api/npc/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            npcName: selectedNpc.name,
            mood: selectedNpc.mood,
            heavyMode,
            message: opts.text,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.reply) replyText = data.reply;
        }
      } catch {
        // offline fallback already set
      }
    }

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `reply_${Date.now()}`,
          npcId: selectedNpc.id,
          sender: 'npc',
          text: replyText,
          hasAudio: true,
          timestamp: Date.now(),
        },
      ]);
      soundEngine.playPhonePing();
      soundEngine.speakText(replyText, selectedNpc.mood === 'furious' ? 0.85 : 1.05, 1.1);
    }, 450);
  };

  const handleMagicCommand = async (rawInput: string) => {
    const text = rawInput.trim();
    if (!text) return;
    const lower = text.toLowerCase();

    let action: MagicWorldAction = 'none';
    let reply = '';

    if (lower.includes('guerra') || lower.includes('pelea') || lower.includes('caos')) {
      action = 'war3000';
      reply = '¡Concedido! ¡Se acaba de desatar la Guerra 3000 en la plaza!';
    } else if (lower.includes('moneda') || lower.includes('dinero') || lower.includes('rico')) {
      action = 'rain_coins';
      reply = '¡Abrakadabra Bloxy! Ahí te van 3,000 monedas mágicas.';
    } else if (lower.includes('zombie') || lower.includes('horda')) {
      action = 'spawn_zombies';
      reply = '¡Invocando 6 zombies cuadrados extra! Prepárate.';
    } else if (lower.includes('comida') || lower.includes('hambre') || lower.includes('pizza')) {
      action = 'feed_player';
      reply = '¡Pizza mágica entregada! Comida al 100%.';
    } else if (lower.includes('caja') || lower.includes('sorpresa') || lower.includes('regalo')) {
      action = 'drop_crate';
      reply = '¡Caja Sorpresa Legendaria lanzada del cielo!';
    } else if (lower.includes('baila') || lower.includes('fiesta')) {
      action = 'dance_party';
      reply = '¡Modo Fiesta activado! A tirar pasos prohibidos.';
    }

    if (onlineStatus.isOnline && onlineStatus.aiAvailable) {
      try {
        const res = await fetch('/api/magic-mic', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transcript: text }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.reply) reply = data.reply;
          if (data.action && data.action !== 'none') action = data.action;
        }
      } catch {
        // fallback to offline command match
      }
    }

    if (!reply) {
      reply = `Escuché "${text}". ¡Toma +500 monedas por el cotorreo!`;
      onAddCoins(500);
    }

    setMicReply(reply);
    soundEngine.speakText(reply, 1.25, 1.08);
    if (action !== 'none') {
      onMagicAction(action);
    }
    setMicText('');
  };

  const startVoiceRecognition = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setMicReply('Tu navegador no soporta dictado directo; escribe tu hechizo abajo y te respondo con voz.');
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rec: any = new (SpeechRec as any)();
      rec.lang = 'es-MX';
      rec.interimResults = false;
      rec.onstart = () => setMicListening(true);
      rec.onend = () => setMicListening(false);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        setMicText(transcript);
        handleMagicCommand(transcript);
      };
      rec.onerror = () => setMicListening(false);
      recognitionRef.current = rec;
      rec.start();
    } catch {
      setMicListening(false);
    }
  };

  const generateAiTikTok = async () => {
    setLoadingAiTok(true);
    try {
      const res = await fetch('/api/tiktok/generate', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.posts) && data.posts.length > 0) {
          const fresh: TikTokPost[] = data.posts.map((p: Partial<TikTokPost>, idx: number) => ({
            id: `ai_tt_${Date.now()}_${idx}`,
            author: p.author || '@IA_Blox',
            title: p.title || 'Clip Absurdo IA',
            caption: p.caption || '#BloxTok',
            audioTag: p.audioTag || 'Audio Generado IA',
            accentColor: p.accentColor || '#ec4899',
            likes: 100 + Math.floor(Math.random() * 5000),
            liked: false,
            sceneTag: 'war3000',
          }));
          setPosts((prev) => [...fresh, ...prev]);
          setPostIndex(0);
        }
      }
    } finally {
      setLoadingAiTok(false);
    }
  };

  const nextTikTokPost = () => {
    setPostIndex((i) => {
      const next = i + 1;
      if (next >= posts.length - 1) {
        const topics: Array<{ title: string; cap: string; tag: TikTokPost['sceneTag']; color: string }> = [
          { title: 'Balacera en el Refugio', cap: 'Le di un tiro a Cabo_3000 y me reventó de una ☠️', tag: 'bazooka', color: '#dc2626' },
          { title: 'Horda de 40 zombies en el sector', cap: '1,000 monedas cada uno, hoy se compra la Omega Bazuca', tag: 'zombies', color: '#65a30d' },
          { title: 'Guerra 3000 nivel apocalipsis', cap: 'Se rozaron con una bazuca y ahora arde toda la plaza', tag: 'war3000', color: '#ea580c' },
          { title: 'Po sobrevivió al tiroteo', cap: 'Po sigue saltando como si nada entre las explosiones', tag: 'po', color: '#d97706' },
        ];
        const pick = topics[posts.length % topics.length];
        const newPost: TikTokPost = {
          id: `tt_proc_${Date.now()}_${posts.length}`,
          author: `@Superviviente_${100 + posts.length}`,
          title: `${pick.title} #${posts.length + 1}`,
          caption: pick.cap,
          audioTag: 'Audio táctico de combate',
          accentColor: pick.color,
          likes: 400 + ((posts.length * 173) % 9000),
          liked: false,
          sceneTag: pick.tag,
        };
        setPosts((prev) => [...prev, newPost]);
      }
      return next % (posts.length + 1);
    });
  };

  const currentPost = posts[postIndex % posts.length];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-2">
      {/* Realistic Compact Smartphone Frame */}
      <div className="w-full max-w-[390px] h-[92%] max-h-[720px] rounded-[28px] bg-slate-950 border-[4px] border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Status Notch Bar */}
        <div className="flex items-center justify-between px-5 py-2.5 bg-slate-900 border-b border-slate-800 text-xs font-bold">
          <div className="flex items-center gap-2">
            {app !== 'home' && (
              <button
                onClick={() => setApp('home')}
                className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                aria-label="Inicio teléfono"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <span className="text-sky-400 font-black">BloxOS</span>
          </div>
          <div className="text-amber-300 tabular-nums">{coins.toLocaleString()} 💰</div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-200 cursor-pointer"
            aria-label="Cerrar teléfono"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* App Viewport */}
        <div className="flex-1 overflow-y-auto p-3.5 bg-gradient-to-b from-slate-900 to-slate-950">
          {app === 'home' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-indigo-950/70 border border-indigo-500/50 p-3 text-center">
                <div className="text-xs font-black text-indigo-300">TELÉFONO TÁCTICO BLOXCAOS</div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  {onlineStatus.isOnline ? 'Conexión IA Activa' : 'Modo 100% Offline'} · Racha x{streakPet.multiplier.toFixed(1)}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'whatsblox', label: 'WhatsBlox', color: 'bg-emerald-500', icon: MessageCircle },
                  { id: 'bloxstore', label: 'Play Store', color: 'bg-sky-500', icon: ShoppingBag },
                  { id: 'minigames', label: 'Minijuegos', color: 'bg-amber-500', icon: Gamepad2 },
                  { id: 'bloxtok', label: 'BloxTok', color: 'bg-rose-500', icon: Clapperboard },
                  { id: 'po', label: 'Po 3D', color: 'bg-orange-500', icon: Heart },
                  { id: 'streakpet', label: 'Mascota', color: 'bg-purple-500', icon: Flame },
                  { id: 'magicmic', label: 'Voz IA', color: 'bg-fuchsia-600', icon: Mic },
                  { id: 'localmp', label: 'Co-op Local', color: 'bg-cyan-500', icon: Users },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setApp(item.id as PhoneAppId)}
                      className="flex flex-col items-center gap-1.5 p-2 rounded-2xl hover:bg-slate-800/70 transition cursor-pointer"
                    >
                      <div className={`w-13 h-13 rounded-2xl ${item.color} flex items-center justify-center shadow-lg text-white`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="text-[11px] font-bold text-slate-200">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={onTriggerWar3000}
                className="w-full rounded-xl bg-red-600 hover:bg-red-500 border-b-4 border-red-800 py-2.5 text-xs font-black text-white cursor-pointer"
              >
                BOTÓN ROJO: DESATAR GUERRA 3000 AHORA
              </button>
            </div>
          )}

          {/* 1. WHATSBLOX CHAT + STICKERS + AUDIO */}
          {app === 'whatsblox' && (
            <div className="flex flex-col h-full gap-2">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {npcs.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => setSelectedNpcId(n.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 cursor-pointer ${
                      n.id === selectedNpcId
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {n.name}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 rounded-xl bg-slate-950/90 border border-slate-800 p-2.5 min-h-[260px]">
                {npcMessages.length === 0 && (
                  <div className="text-center text-xs text-slate-500 mt-10">
                    Saluda a {selectedNpc?.name} o mándale un sticker.
                  </div>
                )}
                {npcMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col max-w-[82%] rounded-xl px-3 py-2 text-xs ${
                      m.sender === 'player'
                        ? 'ml-auto bg-emerald-600 text-white'
                        : 'mr-auto bg-slate-800 text-slate-100'
                    }`}
                  >
                    {m.sticker && <div className="text-2xl mb-0.5">{m.sticker}</div>}
                    {m.text && <div>{m.text}</div>}
                    {m.hasAudio && (
                      <button
                        onClick={() => soundEngine.speakText(m.text || m.sticker || 'Hola', 1.05, 1.05)}
                        className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-200 hover:underline cursor-pointer self-start"
                      >
                        <Volume2 className="w-3 h-3" /> Escuchar nota de voz
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {showStickers && (
                <div className="rounded-xl bg-slate-800 p-2 space-y-2 border border-slate-700">
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_STICKERS.map((st) => (
                      <button
                        key={st}
                        onClick={() => sendWhatsBloxMessage({ sticker: st })}
                        className="text-xl bg-slate-900 hover:bg-slate-700 rounded-lg px-2 py-1 cursor-pointer"
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      value={customStickerText}
                      onChange={(e) => setCustomStickerText(e.target.value)}
                      placeholder="Crea tu sticker..."
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                    />
                    <button
                      onClick={() => sendWhatsBloxMessage({ sticker: customStickerText })}
                      className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      Enviar
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowStickers((v) => !v)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 cursor-pointer"
                  title="Stickers"
                >
                  <Sticker className="w-4 h-4" />
                </button>
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && chatInput.trim() && sendWhatsBloxMessage({ text: chatInput })}
                  placeholder={`Mensaje a ${selectedNpc?.name}...`}
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <button
                  onClick={() => chatInput.trim() && sendWhatsBloxMessage({ text: chatInput, withAudio: true })}
                  className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
                  title="Enviar con Audio"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* 2. PLAY STORE INTERNA (BLOXSTORE) */}
          {app === 'bloxstore' && (
            <div className="space-y-3">
              <div className="text-sm font-black text-white">BloxPlay Store</div>
              {[
                { key: 'pack_po_crown', name: 'Corona Real para Po', desc: 'Corona dorada en el Po 3D', price: 1500, action: () => onUpdatePo({ ...poState, hat: 'crown', color: '#eab308' }) },
                { key: 'pack_pet_cyber', name: 'Skin Cyber Mascota Racha', desc: 'Transforma tu mascota 3D en Cyber', price: 2500, action: () => onUpdateStreakPet({ ...streakPet, skin: 'cyber' }) },
                { key: 'pack_food_vip', name: 'Membresía Pizza VIP', desc: 'Te regala +10,000 monedas al instante? No, cuesta 1,000 y da +100% felicidad Po', price: 1000, action: () => onUpdatePo({ ...poState, happiness: 100, hunger: 100 }) },
              ].map((item) => {
                const owned = installedApps[item.key];
                return (
                  <div key={item.key} className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-black text-white">{item.name}</div>
                      <div className="text-[11px] text-slate-400">{item.desc}</div>
                    </div>
                    <button
                      disabled={owned || coins < item.price}
                      onClick={() => {
                        if (onSpendCoins(item.price)) {
                          setInstalledApps((p) => ({ ...p, [item.key]: true }));
                          item.action();
                          soundEngine.playCrateOpen();
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black shrink-0 cursor-pointer ${
                        owned
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : coins >= item.price
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-slate-700 text-slate-500'
                      }`}
                    >
                      {owned ? <Check className="w-4 h-4" /> : <span className="inline-flex items-center gap-1"><Download className="w-3.5 h-3.5" /> {item.price}</span>}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* 3. MINIJUEGOS */}
          {app === 'minigames' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-800/80 border border-amber-500/50 p-3.5 text-center">
                <div className="text-sm font-black text-amber-300 mb-1">Zombie Clicker Turbo</div>
                <p className="text-[11px] text-slate-300 mb-3">Toca al zombie cuadrado para farmear monedas rápidas (+50 por toque).</p>
                <button
                  onClick={() => {
                    setMiniClicks((c) => c + 1);
                    onAddCoins(50);
                  }}
                  className="mx-auto w-24 h-24 rounded-2xl bg-lime-500 hover:bg-lime-400 active:scale-95 border-b-4 border-lime-700 font-black text-3xl shadow-lg cursor-pointer"
                >
                  🧟
                </button>
                <div className="mt-2 text-xs font-bold text-slate-300">Golpes: {miniClicks}</div>
              </div>

              <div className="rounded-2xl bg-slate-800/80 border border-purple-500/50 p-3.5 text-center">
                <div className="text-sm font-black text-purple-300 mb-1">Ruleta Bloxy Caótica</div>
                <p className="text-xs text-slate-200 mb-3">{rouletteResult}</p>
                <button
                  onClick={() => {
                    if (!onSpendCoins(300)) {
                      setRouletteResult('Necesitas 300 monedas para girar');
                      return;
                    }
                    const prizes = [0, 500, 1000, 2500, 5000];
                    const win = prizes[Math.floor(Math.random() * prizes.length)];
                    if (win > 0) {
                      onAddCoins(win);
                      setRouletteResult(`¡GANASTE +${win.toLocaleString()} monedas!`);
                    } else {
                      setRouletteResult('¡Casi! Te salió un zombie bailando.');
                    }
                  }}
                  className="w-full rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-black text-xs py-2.5 cursor-pointer"
                >
                  Girar Ruleta (300 monedas)
                </button>
              </div>
            </div>
          )}

          {/* 4. TIKTOK ABSURDO (BLOXTOK) */}
          {app === 'bloxtok' && currentPost && (
            <div className="flex flex-col h-full justify-between gap-3">
              <div
                className="flex-1 rounded-2xl p-4 flex flex-col justify-between border-2 border-slate-700 shadow-inner"
                style={{ background: `linear-gradient(160deg, ${currentPost.accentColor}44, #090d16 70%)` }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-white bg-black/50 px-2.5 py-1 rounded-full">
                    BloxTok ({postIndex + 1}/{posts.length})
                  </span>
                  {onlineStatus.isOnline && onlineStatus.aiAvailable && (
                    <button
                      onClick={generateAiTikTok}
                      disabled={loadingAiTok}
                      className="text-[11px] font-bold bg-fuchsia-600 px-2.5 py-1 rounded-full text-white cursor-pointer"
                    >
                      {loadingAiTok ? 'Generando...' : '+ Clips IA'}
                    </button>
                  )}
                </div>

                {/* Stylized Blocky Skit Visual */}
                <div className="my-auto text-center space-y-2">
                  <div className="text-5xl">
                    {currentPost.sceneTag === 'bazooka'
                      ? '🚀💥'
                      : currentPost.sceneTag === 'po'
                        ? '🥔👑'
                        : currentPost.sceneTag === 'zombies'
                          ? '🧟💰'
                          : '🤖🔥'}
                  </div>
                  <h3 className="text-lg font-black text-white leading-tight">{currentPost.title}</h3>
                  <p className="text-xs text-slate-200">{currentPost.caption}</p>
                </div>

                <div className="flex items-end justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-sky-300">{currentPost.author}</div>
                    <div className="text-[10px] text-slate-400">🎵 {currentPost.audioTag}</div>
                  </div>
                  <button
                    onClick={() => {
                      setPosts((prev) =>
                        prev.map((p) =>
                          p.id === currentPost.id
                            ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 }
                            : p
                        )
                      );
                      soundEngine.playPhonePing();
                    }}
                    className={`flex flex-col items-center px-3 py-1.5 rounded-xl cursor-pointer ${
                      currentPost.liked ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-200'
                    }`}
                  >
                    <ThumbsUp className="w-4 h-4" />
                    <span className="text-[10px] font-bold">{currentPost.likes}</span>
                  </button>
                </div>
              </div>

              <button
                onClick={nextTikTokPost}
                className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs py-2.5 cursor-pointer"
              >
                Siguiente Video Absurdo ↓
              </button>
            </div>
          )}

          {/* 5. PO 3D APP */}
          {app === 'po' && (
            <div className="space-y-3 text-center">
              <div className="rounded-2xl bg-amber-950/50 border border-amber-500/50 p-4">
                <div className="text-4xl mb-1">🥔{poState.hat === 'crown' ? '👑' : ''}</div>
                <div className="text-base font-black text-white">{poState.name} (En vivo en 3D)</div>
                <div className="text-[11px] text-amber-300">Salta frente a tu Casa y te da monedas</div>

                <div className="grid grid-cols-3 gap-2 mt-3 text-xs font-bold">
                  <div className="bg-slate-900 rounded-lg p-2">Hambre: {poState.hunger}%</div>
                  <div className="bg-slate-900 rounded-lg p-2">Feliz: {poState.happiness}%</div>
                  <div className="bg-slate-900 rounded-lg p-2">Limpio: {poState.cleanliness}%</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => {
                    onUpdatePo({ ...poState, hunger: Math.min(100, poState.hunger + 20) });
                    onAddCoins(200);
                    soundEngine.playEat();
                  }}
                  className="rounded-xl bg-amber-500 text-slate-950 font-black text-xs py-2.5 flex flex-col items-center gap-1 cursor-pointer"
                >
                  <Utensils className="w-4 h-4" /> Alimentar
                </button>
                <button
                  onClick={() => {
                    onUpdatePo({ ...poState, cleanliness: 100 });
                    onAddCoins(200);
                    soundEngine.playPhonePing();
                  }}
                  className="rounded-xl bg-sky-500 text-slate-950 font-black text-xs py-2.5 flex flex-col items-center gap-1 cursor-pointer"
                >
                  <Droplets className="w-4 h-4" /> Bañar
                </button>
                <button
                  onClick={() => {
                    onUpdatePo({ ...poState, happiness: 100 });
                    onAddCoins(250);
                    soundEngine.playCoin();
                  }}
                  className="rounded-xl bg-rose-500 text-white font-black text-xs py-2.5 flex flex-col items-center gap-1 cursor-pointer"
                >
                  <Heart className="w-4 h-4" /> Jugar
                </button>
              </div>
            </div>
          )}

          {/* 6. MASCOTA DE RACHA */}
          {app === 'streakpet' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-purple-950/50 border border-purple-500/60 p-4 text-center">
                <Flame className="w-10 h-10 text-orange-400 mx-auto mb-1" />
                <div className="text-lg font-black text-white">{streakPet.petName}</div>
                <div className="text-xs text-purple-200">
                  Racha actual: {streakPet.streakCount} · Mejor: {streakPet.bestStreak}
                </div>
                <div className="mt-2 inline-block rounded-lg bg-orange-500/20 border border-orange-400 px-3 py-1 text-xs font-black text-orange-300">
                  Multiplicador de Monedas: x{streakPet.multiplier.toFixed(1)}
                </div>
              </div>

              <div className="text-xs font-bold text-slate-300">Aspecto 3D en el mapa:</div>
              <div className="grid grid-cols-2 gap-2">
                {(['dragon', 'pup', 'ghost', 'cyber'] as const).map((skin) => (
                  <button
                    key={skin}
                    onClick={() => onUpdateStreakPet({ ...streakPet, skin })}
                    className={`rounded-xl py-2.5 text-xs font-black uppercase border cursor-pointer ${
                      streakPet.skin === skin
                        ? 'bg-purple-500 border-purple-300 text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    {skin}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 7. MICRÓFONO MÁGICO CON VOZ IA */}
          {app === 'magicmic' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-fuchsia-950/50 border border-fuchsia-500/60 p-4 text-center">
                <Sparkles className="w-7 h-7 text-fuchsia-300 mx-auto mb-1" />
                <div className="text-sm font-black text-white">Micrófono Mágico con Voz IA</div>
                <p className="text-xs text-fuchsia-200 mt-1">{micReply}</p>
              </div>

              <button
                onClick={startVoiceRecognition}
                className={`w-full rounded-xl py-3 text-xs font-black flex items-center justify-center gap-2 cursor-pointer ${
                  micListening ? 'bg-rose-500 text-white' : 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white'
                }`}
              >
                <Mic className="w-4 h-4" />
                {micListening ? 'Escuchando tu voz...' : 'Hablar por Micrófono'}
              </button>

              <div className="flex gap-1.5">
                <input
                  value={micText}
                  onChange={(e) => setMicText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleMagicCommand(micText)}
                  placeholder="O escribe tu deseo mágico..."
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <button
                  onClick={() => handleMagicCommand(micText)}
                  className="px-3 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                >
                  Lanzar
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {[
                  ['¡Guerra 3000!', '¡Guerra 3000!'],
                  ['Lluvia de Monedas', 'Dame lluvia de monedas'],
                  ['Horda Zombie', 'Invoca más zombies'],
                  ['Caja Legendaria', 'Suelta una caja legendaria'],
                ].map(([label, cmd]) => (
                  <button
                    key={label}
                    onClick={() => handleMagicCommand(cmd)}
                    className="rounded-lg bg-slate-800 hover:bg-slate-700 py-2 text-[11px] font-bold text-slate-200 cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 8. MULTIJUGADOR LOCAL */}
          {app === 'localmp' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-cyan-950/50 border border-cyan-500/60 p-3.5">
                <div className="text-sm font-black text-white">Multijugador Local 3D</div>
                <p className="text-xs text-slate-300 mt-1">
                  Juega sin internet con un amigo en el mismo teclado o sincronizando otra pestaña del navegador.
                </p>
              </div>

              <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-white">Jugador 2 (Mismo Teclado)</div>
                  <div className="text-[11px] text-slate-400">Mover: IJKL · Saltar: U · Disparar: O</div>
                </div>
                <button
                  onClick={() => onToggleP2Keyboard(!localMp.p2KeyboardEnabled)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                    localMp.p2KeyboardEnabled ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {localMp.p2KeyboardEnabled ? 'ACTIVO' : 'ACTIVAR'}
                </button>
              </div>

              <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-black text-white">Sala Local Multi-Pestaña</div>
                    <div className="text-[11px] text-slate-400">
                      Abre este juego en otra pestaña con sala "{localMp.roomCode}" · Conectados: {tabPeersCount}
                    </div>
                  </div>
                  <button
                    onClick={() => onToggleTabSync(!localMp.tabSyncEnabled, localMp.roomCode)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                      localMp.tabSyncEnabled ? 'bg-cyan-500 text-slate-950' : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {localMp.tabSyncEnabled ? 'SALA ON' : 'CONECTAR'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
