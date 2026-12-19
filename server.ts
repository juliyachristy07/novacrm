import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = 'gemini-4-hydrogen';
const AI_CACHE_TTL_MS = 1000 * 60 * 3; // 3-minute TTL cache for repeated AI queries
const AI_TIMEOUT_MS = 25000;

let cachedAiClient: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    cachedAiClient = null;
    cachedApiKey = undefined;
    return null;
  }
  if (!cachedAiClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAiClient;
}

// Lightweight TTL cache for identical AI insight/briefing/scoring requests
const aiResponseCache = new Map<string, { expiresAt: number; payload: unknown }>();

function getCachedAiResponse<T>(key: string): T | null {
  const entry = aiResponseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    aiResponseCache.delete(key);
    return null;
  }
  return entry.payload as T;
}

function setCachedAiResponse(key: string, payload: unknown) {
  if (aiResponseCache.size > 150) {
    const oldestKey = aiResponseCache.keys().next().value;
    if (oldestKey) aiResponseCache.delete(oldestKey);
  }
  aiResponseCache.set(key, { expiresAt: Date.now() + AI_CACHE_TTL_MS, payload });
}

function safeParseJson(rawText: string): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) return {};
  try {
    return JSON.parse(trimmed);
  } catch {
    const cleaned = trimmed.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned || '{}');
  }
}

function withTimeout<T>(promise: Promise<T>, ms = AI_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('AI request timed out. Please retry.')), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function handleAiError(res: Response, err: unknown) {
  const message = err instanceof Error ? err.message : 'Unexpected AI service error';
  const status = message.includes('timed out')
    ? 504
    : message.includes('PERMISSION_DENIED') || message.includes('403')
      ? 403
      : message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
        ? 429
        : message.includes('API_KEY_INVALID') || message.includes('400')
          ? 400
          : 500;
  res.status(status).json({ error: message });
}

async function runStructuredPrompt(
  ai: GoogleGenAI,
  systemInstruction: string,
  input: string,
  schema: Record<string, unknown>
) {
  const interaction = await withTimeout(
    ai.interactions.create({
      model: MODEL_ID,
      input,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    })
  );
  return safeParseJson(interaction.output_text || '{}');
}

function requireAi(res: Response): GoogleGenAI | null {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to run live AI queries.',
    });
    return null;
  }
  return ai;
}

// Optional Supabase Admin client (used when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set in .env)
let cachedSupabaseAdmin: SupabaseClient | null = null;
let cachedSupabaseKey = '';

function isPlaceholderValue(val: string | undefined): boolean {
  const v = val?.trim() || '';
  return !v || v.includes('MY_SUPABASE_') || v === 'undefined' || v === 'null';
}

function getSupabaseAdmin(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (isPlaceholderValue(url) || isPlaceholderValue(serviceKey)) {
    cachedSupabaseAdmin = null;
    cachedSupabaseKey = '';
    return null;
  }
  const cacheSignature = `${url}:${serviceKey.slice(0, 12)}`;
  if (!cachedSupabaseAdmin || cachedSupabaseKey !== cacheSignature) {
    cachedSupabaseKey = cacheSignature;
    cachedSupabaseAdmin = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return cachedSupabaseAdmin;
}

async function resolveAuthenticatedUserId(req: Request): Promise<string | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return null;
    return data.user.id;
  } catch {
    return null;
  }
}

// In-memory workspace snapshot fallback (used before Supabase keys are added to .env)
let workspaceSnapshot: Record<string, unknown> | null = null;

function createCollectionHandlers(collectionKey: string, idPrefix: string) {
  const getList = (): Array<Record<string, unknown>> => {
    if (!workspaceSnapshot) return [];
    const list = workspaceSnapshot[collectionKey];
    return Array.isArray(list) ? (list as Array<Record<string, unknown>>) : [];
  };

  return {
    list: (req: Request, res: Response) => {
      const wsId = typeof req.query.workspaceId === 'string' ? req.query.workspaceId : undefined;
      const items = getList().filter((item) => (!wsId ? true : item.workspaceId === wsId));
      res.json({ items, total: items.length });
    },
    create: (req: Request, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const record: Record<string, unknown> = {
        ...body,
        id: typeof body.id === 'string' && body.id ? body.id : `${idPrefix}_${Date.now().toString(36)}`,
        createdAt: typeof body.createdAt === 'string' ? body.createdAt : new Date().toISOString(),
      };
      if (workspaceSnapshot) {
        const current = getList();
        workspaceSnapshot[collectionKey] = [record, ...current];
      }
      res.status(201).json({ item: record });
    },
    update: (req: Request, res: Response) => {
      const { id } = req.params;
      const patch = (req.body || {}) as Record<string, unknown>;
      if (!workspaceSnapshot) {
        res.status(404).json({ error: 'Workspace not initialized yet.' });
        return;
      }
      const list = getList();
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) {
        res.status(404).json({ error: `${collectionKey} record not found.` });
        return;
      }
      const updated = { ...list[idx], ...patch, id };
      list[idx] = updated;
      workspaceSnapshot[collectionKey] = list;
      res.json({ item: updated });
    },
    remove: (req: Request, res: Response) => {
      const { id } = req.params;
      if (workspaceSnapshot) {
        workspaceSnapshot[collectionKey] = getList().filter((item) => item.id !== id);
      }
      res.json({ deleted: true, id });
    },
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '4mb' }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health & API Directory
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'novacrm-api',
      model: MODEL_ID,
      aiConfigured: Boolean(getAiClient()),
      supabaseConfigured: Boolean(getSupabaseAdmin()),
      workspaceSynced: Boolean(workspaceSnapshot),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/endpoints', (_req: Request, res: Response) => {
    res.json({
      ai: [
        'POST /api/ai/chat',
        'POST /api/ai/lead-score',
        'POST /api/ai/email',
        'POST /api/ai/summarize-meeting',
        'POST /api/ai/insights',
        'POST /api/ai/briefing',
        'POST /api/ai/sentiment',
        'POST /api/ai/customer-intelligence',
        'POST /api/ai/content-studio',
        'POST /api/ai/nl-extract',
      ],
      crm: [
        'GET /api/v1/workspace',
        'PUT /api/v1/workspace',
        'GET|POST /api/v1/leads',
        'PATCH|DELETE /api/v1/leads/:id',
        'GET|POST /api/v1/contacts',
        'PATCH|DELETE /api/v1/contacts/:id',
        'GET|POST /api/v1/companies',
        'PATCH|DELETE /api/v1/companies/:id',
        'GET|POST /api/v1/deals',
        'PATCH|DELETE /api/v1/deals/:id',
        'GET|POST /api/v1/tasks',
        'PATCH|DELETE /api/v1/tasks/:id',
        'GET|POST /api/v1/proposals',
        'GET|POST /api/v1/invoices',
        'GET|POST /api/v1/workflows',
      ],
      auth: [
        'POST /api/v1/auth/register',
        'POST /api/v1/auth/verify-otp',
        'POST /api/v1/auth/login',
      ],
    });
  });

  // ---------------------------------------------------------------------------
  // AUTHENTICATION REST API (/api/v1/auth/*)
  // ---------------------------------------------------------------------------
  app.post('/api/v1/auth/register', (req: Request, res: Response) => {
    const { fullName, email, phone } = (req.body || {}) as {
      fullName?: string;
      email?: string;
      phone?: string;
    };
    if (!fullName?.trim() || !email?.includes('@')) {
      res.status(400).json({ error: 'Valid fullName and work email are required.' });
      return;
    }
    res.status(201).json({
      ok: true,
      pendingVerification: true,
      email: email.trim(),
      phone: phone?.trim() || '',
    });
  });

  app.post('/api/v1/auth/verify-otp', (req: Request, res: Response) => {
    const { email, code } = (req.body || {}) as { email?: string; code?: string };
    if (!email?.includes('@') || !code || code.trim().length < 6) {
      res.status(400).json({ error: 'Valid email and 6-digit OTP code are required.' });
      return;
    }
    res.json({
      ok: true,
      verified: true,
      sessionToken: `nova_sess_${Buffer.from(email).toString('base64url').slice(0, 16)}`,
    });
  });

  app.post('/api/v1/auth/login', (req: Request, res: Response) => {
    const { email, password } = (req.body || {}) as { email?: string; password?: string };
    if (!email?.includes('@') || !password || password.length < 4) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }
    res.json({
      ok: true,
      sessionToken: `nova_sess_${Buffer.from(email).toString('base64url').slice(0, 16)}`,
      email: email.trim(),
    });
  });

  // ---------------------------------------------------------------------------
  // WORKSPACE & CRM CRUD REST API (/api/v1/*)
  // ---------------------------------------------------------------------------
  app.get('/api/v1/workspace', async (req: Request, res: Response) => {
    const supabase = getSupabaseAdmin();
    const userId = await resolveAuthenticatedUserId(req);

    if (supabase && userId) {
      const { data, error } = await supabase
        .from('crm_workspace_snapshots')
        .select('state, updated_at')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        res.status(500).json({ error: 'Unable to load workspace from Supabase.' });
        return;
      }
      res.json({ state: (data?.state as Record<string, unknown>) ?? null, source: 'supabase' });
      return;
    }

    res.json({ state: workspaceSnapshot, source: 'local' });
  });

  app.put('/api/v1/workspace', async (req: Request, res: Response) => {
    const body = req.body as { state?: Record<string, unknown> };
    if (!body?.state || typeof body.state !== 'object') {
      res.status(400).json({ error: 'Valid workspace state payload is required.' });
      return;
    }

    const syncedAt = new Date().toISOString();
    workspaceSnapshot = body.state;

    const supabase = getSupabaseAdmin();
    const userId = await resolveAuthenticatedUserId(req);

    if (supabase && userId) {
      const { error } = await supabase
        .from('crm_workspace_snapshots')
        .upsert(
          { user_id: userId, state: body.state, updated_at: syncedAt },
          { onConflict: 'user_id' }
        );
      if (error) {
        res.status(500).json({ error: 'Unable to save workspace to Supabase.' });
        return;
      }
      res.json({ ok: true, syncedAt, source: 'supabase' });
      return;
    }

    res.json({ ok: true, syncedAt, source: 'local' });
  });

  const resourceMap: Array<[string, string, string]> = [
    ['leads', 'leads', 'lead'],
    ['contacts', 'contacts', 'cnt'],
    ['companies', 'companies', 'cmp'],
    ['deals', 'deals', 'deal'],
    ['tasks', 'tasks', 'tsk'],
    ['proposals', 'proposals', 'prp'],
    ['invoices', 'invoices', 'inv'],
    ['workflows', 'workflows', 'wf'],
  ];

  resourceMap.forEach(([route, key, prefix]) => {
    const handlers = createCollectionHandlers(key, prefix);
    app.get(`/api/v1/${route}`, handlers.list);
    app.post(`/api/v1/${route}`, handlers.create);
    app.patch(`/api/v1/${route}/:id`, handlers.update);
    app.delete(`/api/v1/${route}/:id`, handlers.remove);
  });

  // ---------------------------------------------------------------------------
  // GEMINI AI API (/api/ai/*)
  // ---------------------------------------------------------------------------

  // 1. AI CRM Assistant
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;
    try {
      const { question, crmContext, tone } = (req.body || {}) as {
        question?: string;
        crmContext?: unknown;
        tone?: string;
      };
      if (!question?.trim()) {
        res.status(400).json({ error: 'Question is required.' });
        return;
      }
      const interaction = await withTimeout(
        ai.interactions.create({
          model: MODEL_ID,
          system_instruction: `You are NOVACRM's executive AI Revenue Strategist. Answer questions strictly based on the provided workspace CRM data. Be concise, quantitative, and actionable. Tone: ${tone || 'Executive and direct'}. Never invent records not present in the context.`,
          input: `CRM Workspace Snapshot:\n${JSON.stringify(crmContext ?? {})}\n\nUser Question: ${question.trim()}`,
          store: false,
        })
      );
      res.json({ answer: interaction.output_text || 'No response generated.' });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 2. AI Lead Scoring
  app.post('/api/ai/lead-score', async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;
    try {
      const { lead, company, relatedActivities, forceRefresh } = (req.body || {}) as {
        lead?: unknown;
        company?: unknown;
        relatedActivities?: unknown;
        forceRefresh?: boolean;
      };
      if (!lead) {
        res.status(400).json({ error: 'Lead object is required.' });
        return;
      }
      const cacheKey = `lead_score:${JSON.stringify({ lead, company, relatedActivities })}`;
      if (!forceRefresh) {
        const cached = getCachedAiResponse(cacheKey);
        if (cached) {
          res.json(cached);
          return;
        }
      }
      const result = await runStructuredPrompt(
        ai,
        'You are a B2B sales qualification analyst. Evaluate the lead record, company fit, source, priority, and activity history to assign an objective conversion likelihood score (0-100) and concrete next actions.',
        `Lead: ${JSON.stringify(lead)}\nCompany: ${JSON.stringify(company ?? null)}\nRecent Activities: ${JSON.stringify(relatedActivities ?? [])}`,
        {
          type: 'object',
          properties: {
            score: { type: 'integer', description: 'Score between 0 and 100' },
            tier: { type: 'string', description: 'Hot, Warm, or Nurture' },
            reasons: { type: 'array', items: { type: 'string' } },
            nextActions: { type: 'array', items: { type: 'string' } },
            suggestedFollowUpDays: { type: 'integer' },
          },
          required: ['score', 'tier', 'reasons', 'nextActions', 'suggestedFollowUpDays'],
        }
      );
      setCachedAiResponse(cacheKey, result);
      res.json(result);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 3. AI Email Generator
  app.post('/api/ai/email', async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;
    try {
      const { recipient, company, deal, purpose, tone } = (req.body || {}) as {
        recipient?: unknown;
        company?: unknown;
        deal?: unknown;
        purpose?: string;
        tone?: string;
      };
      if (!recipient) {
        res.status(400).json({ error: 'Recipient details are required.' });
        return;
      }
      const result = await runStructuredPrompt(
        ai,
        `You write crisp, high-converting B2B client emails in a ${tone || 'refined executive'} tone. Avoid fluff, cliches, and exclamation overload.`,
        `Recipient: ${JSON.stringify(recipient)}\nCompany: ${JSON.stringify(company ?? null)}\nDeal Context: ${JSON.stringify(deal ?? null)}\nEmail Purpose: ${purpose || 'Executive follow-up'}`,
        {
          type: 'object',
          properties: {
            subject: { type: 'string' },
            body: { type: 'string' },
            callToAction: { type: 'string' },
          },
          required: ['subject', 'body', 'callToAction'],
        }
      );
      res.json(result);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 4. AI Meeting Summarizer
  app.post('/api/ai/summarize-meeting', async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;
    try {
      const { transcript, context } = (req.body || {}) as { transcript?: string; context?: unknown };
      if (!transcript?.trim()) {
        res.status(400).json({ error: 'Meeting transcript or notes are required.' });
        return;
      }
      const result = await runStructuredPrompt(
        ai,
        'Extract an executive summary, key decisions, overall client sentiment, and structured follow-up action items from the meeting notes or transcript.',
        `Meeting Context: ${JSON.stringify(context ?? {})}\nNotes/Transcript:\n${transcript}`,
        {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            decisions: { type: 'array', items: { type: 'string' } },
            sentiment: { type: 'string', description: 'Positive, Neutral, or Negative' },
            actionItems: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  dueInDays: { type: 'integer' },
                  priority: { type: 'string', description: 'High, Medium, or Low' },
                },
                required: ['title', 'dueInDays', 'priority'],
              },
            },
          },
          required: ['summary', 'decisions', 'sentiment', 'actionItems'],
        }
      );
      res.json(result);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 5. AI Business Insights
  app.post('/api/ai/insights', async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;
    try {
      const { crmSummary, forceRefresh } = (req.body || {}) as {
        crmSummary?: unknown;
        forceRefresh?: boolean;
      };
      const cacheKey = `insights:${JSON.stringify(crmSummary ?? {})}`;
      if (!forceRefresh) {
        const cached = getCachedAiResponse(cacheKey);
        if (cached) {
          res.json(cached);
          return;
        }
      }
      const result = await runStructuredPrompt(
        ai,
        'Analyze the CRM metrics, deal pipeline, lead sources, and invoice health to uncover 4 concrete strategic insights and revenue recommendations.',
        `CRM Snapshot: ${JSON.stringify(crmSummary ?? {})}`,
        {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            insights: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  category: { type: 'string' },
                  impact: { type: 'string' },
                  recommendation: { type: 'string' },
                },
                required: ['title', 'category', 'impact', 'recommendation'],
              },
            },
          },
          required: ['headline', 'insights'],
        }
      );
      setCachedAiResponse(cacheKey, result);
      res.json(result);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 6. AI Daily Briefing
  app.post('/api/ai/briefing', async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;
    try {
      const { tasks, leads, deals, userName, forceRefresh } = (req.body || {}) as {
        tasks?: unknown;
        leads?: unknown;
        deals?: unknown;
        userName?: string;
        forceRefresh?: boolean;
      };
      const cacheKey = `briefing:${JSON.stringify({ tasks, leads, deals, userName })}`;
      if (!forceRefresh) {
        const cached = getCachedAiResponse(cacheKey);
        if (cached) {
          res.json(cached);
          return;
        }
      }
      const result = await runStructuredPrompt(
        ai,
        'Generate a concise morning executive briefing highlighting overdue tasks, highest-priority deals closing soon, and hot leads requiring immediate follow-up.',
        `Executive: ${userName || 'Executive'}\nTasks: ${JSON.stringify(tasks ?? [])}\nLeads: ${JSON.stringify(leads ?? [])}\nDeals: ${JSON.stringify(deals ?? [])}`,
        {
          type: 'object',
          properties: {
            greeting: { type: 'string' },
            prioritySummary: { type: 'string' },
            topFocus: { type: 'array', items: { type: 'string' } },
            risks: { type: 'array', items: { type: 'string' } },
            quickWins: { type: 'array', items: { type: 'string' } },
          },
          required: ['greeting', 'prioritySummary', 'topFocus', 'risks', 'quickWins'],
        }
      );
      setCachedAiResponse(cacheKey, result);
      res.json(result);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 7. AI Sentiment Analysis
  app.post('/api/ai/sentiment', async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;
    try {
      const { text, customerName } = (req.body || {}) as { text?: string; customerName?: string };
      if (!text?.trim()) {
        res.status(400).json({ error: 'Message text is required for sentiment analysis.' });
        return;
      }
      const result = await runStructuredPrompt(
        ai,
        'Analyze customer feedback or email communication for sentiment, emotional cues, key drivers, and recommended response approach.',
        `Customer: ${customerName || 'Client'}\nMessage:\n${text}`,
        {
          type: 'object',
          properties: {
            sentiment: { type: 'string', description: 'Positive, Neutral, or Negative' },
            confidence: { type: 'integer', description: '0-100 confidence percentage' },
            keyDrivers: { type: 'array', items: { type: 'string' } },
            recommendedResponseTone: { type: 'string' },
          },
          required: ['sentiment', 'confidence', 'keyDrivers', 'recommendedResponseTone'],
        }
      );
      res.json(result);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 8. AI Customer Intelligence
  app.post('/api/ai/customer-intelligence', async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;
    try {
      const { contact, company, deals, activities } = (req.body || {}) as {
        contact?: unknown;
        company?: unknown;
        deals?: unknown;
        activities?: unknown;
      };
      if (!contact) {
        res.status(400).json({ error: 'Contact profile is required.' });
        return;
      }
      const result = await runStructuredPrompt(
        ai,
        'Synthesize all CRM interactions, deals, and company context into an executive customer intelligence dossier.',
        `Contact: ${JSON.stringify(contact)}\nCompany: ${JSON.stringify(company ?? null)}\nDeals: ${JSON.stringify(deals ?? [])}\nActivities: ${JSON.stringify(activities ?? [])}`,
        {
          type: 'object',
          properties: {
            executiveSummary: { type: 'string' },
            buyingSignals: { type: 'array', items: { type: 'string' } },
            riskFactors: { type: 'array', items: { type: 'string' } },
            expansionOpportunities: { type: 'array', items: { type: 'string' } },
            nextBestMove: { type: 'string' },
          },
          required: [
            'executiveSummary',
            'buyingSignals',
            'riskFactors',
            'expansionOpportunities',
            'nextBestMove',
          ],
        }
      );
      res.json(result);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 9. AI Content Studio
  app.post('/api/ai/content-studio', async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;
    try {
      const { channel, topic, audience, tone } = (req.body || {}) as {
        channel?: string;
        topic?: string;
        audience?: string;
        tone?: string;
      };
      if (!topic?.trim()) {
        res.status(400).json({ error: 'Topic is required.' });
        return;
      }
      const result = await runStructuredPrompt(
        ai,
        `You are a B2B brand copywriter. Craft high-impact ${channel || 'LinkedIn'} content for ${audience || 'business leaders'} in a ${tone || 'authoritative luxury'} voice.`,
        `Topic/Offer: ${topic}`,
        {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            content: { type: 'string' },
            hashtags: { type: 'array', items: { type: 'string' } },
            callToAction: { type: 'string' },
          },
          required: ['headline', 'content', 'hashtags', 'callToAction'],
        }
      );
      res.json(result);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 10. AI Natural Language Data Entry
  app.post('/api/ai/nl-extract', async (req: Request, res: Response) => {
    const ai = requireAi(res);
    if (!ai) return;
    try {
      const { prompt } = (req.body || {}) as { prompt?: string };
      if (!prompt?.trim()) {
        res.status(400).json({ error: 'Natural language description is required.' });
        return;
      }
      const result = await runStructuredPrompt(
        ai,
        'Extract structured CRM entities from the user’s plain-language description. Populate only fields clearly supported by the text (use reasonable empty strings or 0 where absent). Always include entityType ("lead" | "contact" | "deal" | "task" | "bundle").',
        `User Input: "${prompt}"`,
        {
          type: 'object',
          properties: {
            entityType: { type: 'string' },
            confidenceNote: { type: 'string' },
            lead: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                email: { type: 'string' },
                phone: { type: 'string' },
                companyName: { type: 'string' },
                title: { type: 'string' },
                source: { type: 'string' },
                priority: { type: 'string' },
                estimatedValue: { type: 'number' },
                notes: { type: 'string' },
              },
              required: ['name', 'companyName', 'priority', 'estimatedValue', 'notes'],
            },
            deal: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                value: { type: 'number' },
                stage: { type: 'string' },
                closeInDays: { type: 'integer' },
              },
              required: ['title', 'value', 'stage', 'closeInDays'],
            },
            task: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                type: { type: 'string' },
                dueInDays: { type: 'integer' },
                priority: { type: 'string' },
              },
              required: ['title', 'type', 'dueInDays', 'priority'],
            },
          },
          required: ['entityType', 'confidenceNote', 'lead', 'deal', 'task'],
        }
      );
      res.json(result);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log('');
    console.log(`✅ NOVACRM is running!`);
    console.log(`👉 Open in your browser: http://localhost:${PORT}`);
    console.log(`   Gemini AI: ${getAiClient() ? 'Connected' : 'Not configured (add GEMINI_API_KEY in .env)'}`);
    console.log(`   Supabase:  ${getSupabaseAdmin() ? 'Connected' : 'Local mode (add Supabase keys in .env)'}`);
    console.log('');
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`❌ Port ${PORT} is already in use. Close the other terminal running NOVACRM, or change PORT in .env.`);
    } else {
      console.error('❌ Server failed to start:', err.message);
    }
    process.exit(1);
  });
}

startServer();
