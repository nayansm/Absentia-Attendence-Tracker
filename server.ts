import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';

const MESS_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

const dayMealSchema = {
  type: Type.OBJECT,
  properties: {
    breakfast: {
      type: Type.STRING,
      description: 'Breakfast dishes listed for this day, comma-separated',
    },
    lunch: {
      type: Type.STRING,
      description: 'Lunch dishes listed for this day, comma-separated',
    },
    snacks: {
      type: Type.STRING,
      description: 'Evening snacks / tea items listed for this day',
    },
    dinner: {
      type: Type.STRING,
      description: 'Dinner dishes listed for this day, comma-separated',
    },
  },
  required: ['breakfast', 'lunch', 'snacks', 'dinner'],
};

const messMenuSchema = {
  type: Type.OBJECT,
  properties: {
    weekLabel: {
      type: Type.STRING,
      description:
        'Menu week heading or date range if visible in the image (e.g. Week of Dec 14 - Dec 20), otherwise "Weekly Mess Menu"',
    },
    days: {
      type: Type.OBJECT,
      properties: {
        Monday: dayMealSchema,
        Tuesday: dayMealSchema,
        Wednesday: dayMealSchema,
        Thursday: dayMealSchema,
        Friday: dayMealSchema,
        Saturday: dayMealSchema,
        Sunday: dayMealSchema,
      },
      required: [...MESS_DAYS],
    },
  },
  required: ['weekLabel', 'days'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/parse-mess-menu', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured. Add your Gemini API key in Secrets to extract weekly menus from images.',
        });
        return;
      }

      const { imageBase64, mimeType } = req.body as {
        imageBase64?: string;
        mimeType?: string;
      };

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'No image data provided.' });
        return;
      }

      const allowedMimes = new Set([
        'image/png',
        'image/jpeg',
        'image/jpg',
        'image/webp',
      ]);
      const resolvedMime =
        mimeType && allowedMimes.has(mimeType.toLowerCase())
          ? mimeType.toLowerCase() === 'image/jpg'
            ? 'image/jpeg'
            : mimeType.toLowerCase()
          : 'image/jpeg';

      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '').trim();
      if (!cleanBase64) {
        res.status(400).json({ error: 'Invalid base64 image payload.' });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  data: cleanBase64,
                  mimeType: resolvedMime,
                },
              },
              {
                text: `Extract the complete weekly hostel mess food menu from this image.
Map every day from Monday through Sunday into breakfast, lunch, snacks (or high tea), and dinner.
If any specific meal slot is illegible or missing in the image, return an empty string "" for that slot rather than inventing food items.
Clean up OCR spacing and join multiple items with ", ".`,
              },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: messMenuSchema,
          temperature: 0.1,
        },
      });

      const rawText = response.text;
      if (!rawText) {
        res.status(502).json({
          error: 'The AI vision model returned an empty response for this image.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to parse mess menu image.';
      res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ABSENTIA server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
