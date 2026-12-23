import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import {
  ALL_FACTORS,
  REGION_LABELS,
  calculateEmissionLocal,
} from './src/utils/emissionFactors.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);

// Security headers (relaxed CSP for Vite preview & iframe compatibility)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    frameguard: false,
  })
);

// Same-origin / allowlisted CORS configuration (no wildcard on APIs)
const allowedOrigins = new Set(
  [
    process.env.APP_URL,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ].filter(Boolean) as string[]
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin) || origin.endsWith('.run.app')) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '512kb' }));

// Rate limiter for AI routes
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AI requests. Please wait a minute and try again.' },
});

// Shared server-side Gemini client
const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const carbonInterfaceApiKey = process.env.CARBON_INTERFACE_API_KEY || '';

// --- Validation Schemas ---
const calculateSchema = z.object({
  category: z.enum(['transportation', 'food', 'energy']),
  activityType: z.string().min(1).max(80),
  quantity: z.number().positive().max(1_000_000),
  passengers: z.number().int().min(1).max(200).optional(),
  fuelType: z.string().max(40).optional(),
  region: z.enum(['GLOBAL', 'US', 'UK', 'EU', 'IN']).optional(),
  useExternalApi: z.boolean().optional(),
});

const activitySummarySchema = z.object({
  category: z.enum(['transportation', 'food', 'energy']),
  activityType: z.string().max(80),
  description: z.string().max(240).optional(),
  quantity: z.number().min(0),
  unit: z.string().max(32),
  co2Emission: z.number().min(0),
  date: z.string().max(10),
});

const contextSchema = z.object({
  profile: z
    .object({
      fullName: z.string().max(120).optional(),
      city: z.string().max(80).optional(),
      country: z.string().max(80).optional(),
      householdSize: z.number().min(1).max(20).optional(),
      dietPreference: z.string().max(40).optional(),
      transportationPreference: z.string().max(60).optional(),
      emissionRegion: z.enum(['GLOBAL', 'US', 'UK', 'EU', 'IN']).optional(),
      sustainabilityGoals: z.array(z.string().max(120)).max(8).optional(),
    })
    .optional(),
  budget: z
    .object({
      dailyBudget: z.number().min(0),
      weeklyBudget: z.number().min(0),
      monthlyBudget: z.number().min(0),
      reductionTarget: z.number().min(0).max(90),
    })
    .optional(),
  activities: z.array(activitySummarySchema).max(200),
});

const chatSchema = contextSchema.extend({
  message: z.string().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(12)
    .optional(),
});

const parseActivitySchema = z.object({
  text: z.string().min(3).max(400),
  region: z.enum(['GLOBAL', 'US', 'UK', 'EU', 'IN']).optional(),
});

function buildContextBlock(ctx: z.infer<typeof contextSchema>): string {
  const total = ctx.activities.reduce((s, a) => s + a.co2Emission, 0);
  const byCat = { transportation: 0, food: 0, energy: 0 };
  const byType: Record<string, number> = {};
  for (const a of ctx.activities) {
    byCat[a.category] += a.co2Emission;
    byType[a.activityType] = (byType[a.activityType] || 0) + a.co2Emission;
  }
  const topTypes = Object.entries(byType)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([k, v]) => `${k}: ${v.toFixed(2)} kg CO₂e`)
    .join(', ');

  const recent = ctx.activities
    .slice(0, 15)
    .map((a) => `- ${a.date} | ${a.category} | ${a.activityType} | ${a.quantity} ${a.unit} | ${a.co2Emission.toFixed(2)} kg CO₂e`)
    .join('\n');

  return [
    `User Profile: ${ctx.profile ? JSON.stringify(ctx.profile) : 'Not provided'}`,
    `Carbon Budget: ${ctx.budget ? `${ctx.budget.dailyBudget} kg/day, ${ctx.budget.weeklyBudget} kg/week, ${ctx.budget.monthlyBudget} kg/month (reduction target ${ctx.budget.reductionTarget}%)` : 'Not configured'}`,
    `Logged Activities Count: ${ctx.activities.length}`,
    `Total Emissions Logged: ${total.toFixed(2)} kg CO₂e`,
    `Breakdown: Transportation ${byCat.transportation.toFixed(2)} kg, Food ${byCat.food.toFixed(2)} kg, Energy ${byCat.energy.toFixed(2)} kg`,
    `Highest Emission Activity Types: ${topTypes || 'None'}`,
    ctx.activities.length > 0 ? `Recent Activities:\n${recent}` : 'Recent Activities: NONE (No activity records exist yet.)',
  ].join('\n');
}

function handleGeminiError(err: unknown, res: Response) {
  console.error('Gemini API error:', err instanceof Error ? err.message : String(err));
  const msg = err instanceof Error ? err.message : 'AI service error';
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return res.status(502).json({
      error: 'Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return res.status(429).json({
      error: 'Gemini API rate limit or quota reached. Please try again shortly.',
    });
  }
  return res.status(502).json({
    error: 'Unable to reach Gemini AI service right now. Please try again.',
  });
}

// --- API Routes ---

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    aiConfigured: Boolean(ai),
    carbonInterfaceConfigured: Boolean(carbonInterfaceApiKey),
  });
});

app.get('/api/emission-factors', (_req: Request, res: Response) => {
  res.json({
    regions: REGION_LABELS,
    factors: ALL_FACTORS,
    disclaimer: 'All calculated emissions are estimates expressed in kg CO₂e based on published average factors.',
  });
});

app.post('/api/calculate-emissions', async (req: Request, res: Response) => {
  const parsed = calculateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid emission calculation input.', details: parsed.error.flatten() });
  }

  const input = parsed.data;
  const fallbackResult = calculateEmissionLocal({
    category: input.category,
    activityType: input.activityType,
    quantity: input.quantity,
    passengers: input.passengers,
    fuelType: input.fuelType,
    region: input.region,
  });

  // Attempt Carbon Interface API only when key is configured, explicitly requested, and activity is electricity
  if (input.useExternalApi && carbonInterfaceApiKey && input.category === 'energy' && input.activityType === 'Electricity') {
    const countryMap: Record<string, string> = { US: 'us', UK: 'gb', EU: 'de', IN: 'in', GLOBAL: 'us' };
    try {
      const ciResp = await fetch('https://www.carboninterface.com/api/v1/estimates', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${carbonInterfaceApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'electricity',
          electricity_unit: 'kwh',
          electricity_value: input.quantity,
          country: countryMap[input.region ?? 'GLOBAL'] ?? 'us',
        }),
      });
      if (ciResp.ok) {
        const ciJson = (await ciResp.json()) as { data?: { attributes?: { carbon_kg?: number } } };
        const kg = ciJson?.data?.attributes?.carbon_kg;
        if (typeof kg === 'number' && Number.isFinite(kg)) {
          return res.json({
            co2Emission: Number(kg.toFixed(2)),
            emissionFactor: Number((kg / input.quantity).toFixed(4)),
            unit: 'kWh',
            emissionSource: 'Carbon Interface API',
            calculationMethod: 'carbon_interface',
            notes: 'Estimate retrieved directly from the Carbon Interface API.',
          });
        }
      }
      return res.json({
        ...fallbackResult,
        notes: `${fallbackResult.notes} (Carbon Interface API returned non-200; used local documented factor.)`,
      });
    } catch {
      return res.json({
        ...fallbackResult,
        notes: `${fallbackResult.notes} (Carbon Interface API unreachable; used local documented factor.)`,
      });
    }
  }

  return res.json(fallbackResult);
});

app.post('/api/ai/recommendations', aiLimiter, async (req: Request, res: Response) => {
  const parsed = contextSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request payload.' });
  }

  if (parsed.data.activities.length === 0) {
    return res.json({
      needsData: true,
      message: 'Please log at least one transportation, food, or household energy activity so EcoBot can generate recommendations grounded in your actual records.',
      recommendations: [],
    });
  }

  if (!ai) {
    return res.status(503).json({
      error: 'Gemini AI is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets to enable EcoBot.',
    });
  }

  const contextBlock = buildContextBlock(parsed.data);

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are EcoBot, a transparent, practical sustainability advisor for EcoTrack. Base every recommendation STRICTLY on the user\'s actual logged activities and calculated emissions below. Never invent activity records, savings, or guaranteed results — always phrase reductions as advisory estimates (e.g., "Est. ~1.2 kg CO₂e/week"). Return exactly 4 concise, actionable recommendations as JSON matching the schema.',
      input: `Analyze this user's actual carbon tracking data and generate 4 personalized sustainability recommendations:\n\n${contextBlock}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  impactEstimate: { type: 'string' },
                  difficulty: { type: 'string', enum: ['Easy', 'Moderate', 'Challenging'] },
                  category: { type: 'string', enum: ['transportation', 'food', 'energy', 'general'] },
                  actionSteps: { type: 'array', items: { type: 'string' } },
                },
                required: ['title', 'description', 'impactEstimate', 'difficulty', 'category', 'actionSteps'],
              },
            },
          },
          required: ['recommendations'],
        },
      },
    });

    const text = interaction.output_text?.trim() || '{}';
    const data = JSON.parse(text) as { recommendations?: unknown[] };
    return res.json({
      needsData: false,
      recommendations: Array.isArray(data.recommendations) ? data.recommendations.slice(0, 6) : [],
    });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

app.post('/api/ai/chat', aiLimiter, async (req: Request, res: Response) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid chat message payload.' });
  }

  if (!ai) {
    return res.status(503).json({
      error: 'Gemini AI is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets to chat with EcoBot.',
    });
  }

  const contextBlock = buildContextBlock(parsed.data);
  const historyText = (parsed.data.history ?? [])
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'EcoBot'}: ${m.content}`)
    .join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are EcoBot, EcoTrack\'s sustainability assistant. Always answer using ONLY the real user activity data and emission calculations provided in the context. Never invent activities or claim guaranteed carbon savings; label emission reductions as estimates. If the user has zero logged activities and asks about their footprint or savings, politely ask them to log activities first. Respond strictly as structured JSON matching the schema.',
      input: `CONTEXT:\n${contextBlock}\n\nCONVERSATION HISTORY:\n${historyText || 'None'}\n\nUSER QUESTION: ${parsed.data.message}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            explanation: { type: 'string' },
            estimatedImpact: { type: 'string' },
            difficulty: { type: 'string', enum: ['Easy', 'Moderate', 'Challenging'] },
            actionSteps: { type: 'array', items: { type: 'string' } },
          },
          required: ['title', 'explanation', 'estimatedImpact', 'difficulty', 'actionSteps'],
        },
      },
    });

    const text = interaction.output_text?.trim() || '{}';
    const structured = JSON.parse(text);
    return res.json({ structured });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

app.post('/api/ai/weekly-report', aiLimiter, async (req: Request, res: Response) => {
  const parsed = contextSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid report request payload.' });
  }

  if (parsed.data.activities.length === 0) {
    return res.json({
      summary: 'No activities were logged during this period. Start recording daily transportation, food, and energy usage to generate personalized AI commentary.',
      highlights: [],
      nextWeekFocus: ['Log your daily commute, main meals, and household electricity usage.'],
    });
  }

  if (!ai) {
    return res.status(503).json({
      error: 'Gemini AI is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets.',
    });
  }

  const contextBlock = buildContextBlock(parsed.data);

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You write concise, honest weekly sustainability reports for EcoTrack based strictly on the provided activity records. Never invent numbers. Remind the user that figures are estimates in kg CO₂e.',
      input: `Generate a brief weekly sustainability summary for:\n\n${contextBlock}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            highlights: { type: 'array', items: { type: 'string' } },
            nextWeekFocus: { type: 'array', items: { type: 'string' } },
          },
          required: ['summary', 'highlights', 'nextWeekFocus'],
        },
      },
    });

    const text = interaction.output_text?.trim() || '{}';
    return res.json(JSON.parse(text));
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

app.post('/api/ai/parse-activity', aiLimiter, async (req: Request, res: Response) => {
  const parsed = parseActivitySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please enter a short activity description (3-400 characters).' });
  }

  if (!ai) {
    return res.status(503).json({
      error: 'Gemini AI is not configured on the server. Please fill out the form manually or configure GEMINI_API_KEY.',
    });
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Extract a single carbon-tracking activity from the user\'s plain-English sentence. Allowed transportation types: Car, Motorcycle, Bus, Train, Metro, Bicycle, Walking, Electric vehicle, Flight. Allowed food types: Beef, Chicken, Fish, Dairy, Vegetables, Fruits, Grains, Plant-based meals, Other. Allowed energy types: Electricity, LPG, Natural gas, Other energy. Return strict JSON.',
      input: `Extract the activity from: "${parsed.data.text}"`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            category: { type: 'string', enum: ['transportation', 'food', 'energy'] },
            activityType: { type: 'string' },
            quantity: { type: 'number' },
            description: { type: 'string' },
            passengers: { type: 'integer' },
            fuelType: { type: 'string' },
            mealType: { type: 'string' },
          },
          required: ['category', 'activityType', 'quantity', 'description'],
        },
      },
    });

    const raw = JSON.parse(interaction.output_text?.trim() || '{}') as {
      category: 'transportation' | 'food' | 'energy';
      activityType: string;
      quantity: number;
      description: string;
      passengers?: number;
      fuelType?: string;
      mealType?: string;
    };

    const calc = calculateEmissionLocal({
      category: raw.category,
      activityType: raw.activityType,
      quantity: Math.max(0.1, Number(raw.quantity) || 1),
      passengers: raw.passengers,
      fuelType: raw.fuelType,
      region: parsed.data.region,
    });

    return res.json({
      parsed: {
        category: raw.category,
        activityType: raw.activityType,
        quantity: Math.max(0.1, Number(raw.quantity) || 1),
        description: raw.description || parsed.data.text,
        passengers: raw.passengers,
        fuelType: raw.fuelType,
        mealType: raw.mealType,
      },
      calculation: calc,
    });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

// Unknown API routes return JSON 404
app.use('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled server error:', err.message);
  res.status(500).json({ error: 'Internal server error.' });
});

// Mount Vite middleware in dev, static dist/ in production
async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`EcoTrack server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EcoTrack server:', err);
  process.exit(1);
});
