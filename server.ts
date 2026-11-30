import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const ai = getAiClient();
    res.json({
      ok: true,
      online: true,
      aiAvailable: Boolean(ai),
      timestamp: Date.now(),
    });
  });

  app.post('/api/weapons/generate', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'AI key not configured', offlineFallback: true });
      return;
    }

    const batchIndex = Number(req.body?.batchIndex ?? 1);
    const count = Math.min(20, Math.max(5, Number(req.body?.count ?? 10)));

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Genera exactamente ${count} armas caóticas, divertidas y absurdas estilo Roblox en español para el lote #${batchIndex} de una tienda infinita de un juego sandbox 3D con zombies, bazucas y Guerra 3000. Incluye variedad entre melee, pistol, rifle, shotgun, bazooka y laser.`,
        config: {
          systemInstruction:
            'Eres un diseñador de armas locas estilo Roblox. Devuelve JSON válido con nombres creativos en español, descripciones cortas y stats equilibrados pero emocionantes.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                kind: {
                  type: Type.STRING,
                  description: 'One of: melee, pistol, rifle, shotgun, bazooka, laser',
                },
                damage: { type: Type.INTEGER },
                fireRate: { type: Type.NUMBER },
                range: { type: Type.NUMBER },
                blastRadius: { type: Type.NUMBER },
                colorHex: { type: Type.STRING, description: 'Hex color like #ff3b30' },
                price: { type: Type.INTEGER },
              },
              required: ['name', 'description', 'kind', 'damage', 'fireRate', 'range', 'blastRadius', 'colorHex', 'price'],
            },
          },
        },
      });

      const items = JSON.parse((response.text ?? '[]').trim());
      res.json({ weapons: items, source: 'gemini' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error generating weapons';
      res.status(500).json({ error: message, offlineFallback: true });
    }
  });

  app.post('/api/npc/chat', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'AI key not configured', offlineFallback: true });
      return;
    }

    const npcName = String(req.body?.npcName ?? 'Noob3000');
    const mood = String(req.body?.mood ?? 'calm');
    const heavyMode = Boolean(req.body?.heavyMode ?? true);
    const userMessage = String(req.body?.message ?? 'Hola');

    try {
      const toneGuide =
        mood === 'furious' || mood === 'war3000'
          ? heavyMode
            ? 'Estás furioso en medio de una Guerra 3000 caótica estilo Roblox; responde con humor crudo, grosero y callejero mexicano/latino (puedes usar insultos fuertes cómicos).'
            : 'Estás muy enojado en medio de Guerra 3000, responde de forma explosiva y sarcástica pero sin groserías extremas.'
          : 'Estás relajado o amistoso en una plaza estilo Roblox llena de zombies, responde corto, gracioso y con vibra gamer.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `El jugador te escribió por WhatsBlox: "${userMessage}"`,
        config: {
          systemInstruction: `Eres ${npcName}, un NPC de bloques 3D en un sandbox caótico estilo Roblox. ${toneGuide} Responde en máximo 2 frases cortas en español.`,
        },
      });

      res.json({ reply: (response.text ?? '...').trim(), source: 'gemini' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error in NPC chat';
      res.status(500).json({ error: message, offlineFallback: true });
    }
  });

  app.post('/api/magic-mic', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'AI key not configured', offlineFallback: true });
      return;
    }

    const transcript = String(req.body?.transcript ?? '');
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `El jugador dijo al Micrófono Mágico: "${transcript}"`,
        config: {
          systemInstruction:
            'Eres el Micrófono Mágico IA de un sandbox 3D caótico estilo Roblox. Interpreta lo que dijo el jugador y elige UNA acción mundial opcional entre: none, spawn_zombies, war3000, rain_coins, feed_player, drop_crate, dance_party. Responde con JSON { "reply": string (máximo 2 frases graciosas), "action": string }.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING },
              action: { type: Type.STRING },
            },
            required: ['reply', 'action'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        reply: parsed.reply || '¡El Micrófono Mágico escuchó tu caos!',
        action: parsed.action || 'none',
        source: 'gemini',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error in magic mic';
      res.status(500).json({ error: message, offlineFallback: true });
    }
  });

  app.post('/api/tiktok/generate', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'AI key not configured', offlineFallback: true });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: 'Crea 4 videos cortos absurdos de BloxTok (TikTok dentro de un juego caótico estilo Roblox con zombies, Guerra 3000, Po y bazucas).',
        config: {
          systemInstruction: 'Devuelve JSON con clips de humor absurdo en español.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                author: { type: Type.STRING },
                title: { type: Type.STRING },
                caption: { type: Type.STRING },
                audioTag: { type: Type.STRING },
                accentColor: { type: Type.STRING },
              },
              required: ['author', 'title', 'caption', 'audioTag', 'accentColor'],
            },
          },
        },
      });

      const posts = JSON.parse((response.text ?? '[]').trim());
      res.json({ posts, source: 'gemini' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error generating BloxTok posts';
      res.status(500).json({ error: message, offlineFallback: true });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BloxCaos 3D server running on http://0.0.0.0:${PORT}`);
  });
}

createServer();
