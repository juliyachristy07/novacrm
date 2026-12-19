import { getSupabaseAccessToken, isSupabaseConfigured } from './supabaseClient';

const REQUEST_TIMEOUT_MS = 26_000;
const CLIENT_CACHE_TTL_MS = 90_000;
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

const USE_SUPABASE_AI =
  (import.meta.env.VITE_USE_SUPABASE_AI as string | undefined)?.toLowerCase() === 'true' &&
  isSupabaseConfigured;
const SUPABASE_URL = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) || '').replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';

function resolveAiUrl(apiPath: string): string {
  if (USE_SUPABASE_AI && SUPABASE_URL && apiPath.startsWith('/api/ai/')) {
    const route = apiPath.slice('/api/ai/'.length);
    return `${SUPABASE_URL}/functions/v1/ai-proxy/${route}`;
  }
  return apiPath;
}

const inFlightRequests = new Map<string, Promise<unknown>>();
const clientResponseCache = new Map<string, { expiresAt: number; data: unknown }>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getCached<T>(key: string): T | null {
  const entry = clientResponseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    clientResponseCache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached(key: string, data: unknown) {
  if (clientResponseCache.size > 100) {
    const oldestKey = clientResponseCache.keys().next().value;
    if (oldestKey) clientResponseCache.delete(oldestKey);
  }
  clientResponseCache.set(key, { expiresAt: Date.now() + CLIENT_CACHE_TTL_MS, data });
}

async function fetchWithRetry<T>(
  url: string,
  init: RequestInit,
  retries = 2
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(url, {
        ...init,
        signal: controller.signal,
      });
      clearTimeout(timer);

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        return data as T;
      }

      const errorMessage =
        (data as { error?: string }).error || `Request failed (${res.status})`;

      if (RETRYABLE_STATUSES.has(res.status) && attempt < retries) {
        await sleep(450 * Math.pow(2, attempt));
        continue;
      }

      throw new Error(errorMessage);
    } catch (err) {
      clearTimeout(timer);
      const isAbort = err instanceof Error && err.name === 'AbortError';
      lastError = isAbort
        ? new Error('AI request timed out. Please retry.')
        : err instanceof Error
          ? err
          : new Error('Network error communicating with AI service');

      const isTransientNetwork =
        !isAbort &&
        err instanceof TypeError &&
        attempt < retries;

      if (isTransientNetwork) {
        await sleep(450 * Math.pow(2, attempt));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError ?? new Error('Unexpected AI request failure');
}

async function getJson<T>(url: string): Promise<T> {
  const dedupeKey = `GET:${url}`;
  const pending = inFlightRequests.get(dedupeKey);
  if (pending) return pending as Promise<T>;

  const promise = fetchWithRetry<T>(url, { method: 'GET' }, 1).finally(() => {
    inFlightRequests.delete(dedupeKey);
  });
  inFlightRequests.set(dedupeKey, promise);
  return promise;
}

async function postJson<T>(
  url: string,
  body: unknown,
  options?: { cacheable?: boolean; forceRefresh?: boolean }
): Promise<T> {
  const resolvedUrl = resolveAiUrl(url);
  const serialized = JSON.stringify(body ?? {});
  const key = `POST:${resolvedUrl}:${serialized}`;

  if (options?.cacheable && !options?.forceRefresh) {
    const cached = getCached<T>(key);
    if (cached !== null) return cached;
  }

  const pending = inFlightRequests.get(key);
  if (pending) return pending as Promise<T>;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (USE_SUPABASE_AI && SUPABASE_ANON_KEY) {
    const sessionToken = await getSupabaseAccessToken();
    headers.apikey = SUPABASE_ANON_KEY;
    headers.Authorization = `Bearer ${sessionToken || SUPABASE_ANON_KEY}`;
  }

  const promise = fetchWithRetry<T>(resolvedUrl, {
    method: 'POST',
    headers,
    body: serialized,
  })
    .then((data) => {
      if (options?.cacheable) {
        setCached(key, data);
      }
      return data;
    })
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, promise);
  return promise;
}

export interface AiHealthStatus {
  ok: boolean;
  service: string;
  model: string;
  aiConfigured: boolean;
  workspaceSynced: boolean;
  timestamp: string;
}

export interface ApiEndpointsManifest {
  ai: string[];
  crm: string[];
  auth: string[];
}

export interface LeadScoreResult {
  score: number;
  tier: string;
  reasons: string[];
  nextActions: string[];
  suggestedFollowUpDays: number;
}

export interface EmailGeneratorResult {
  subject: string;
  body: string;
  callToAction: string;
}

export interface MeetingSummaryResult {
  summary: string;
  decisions: string[];
  sentiment: 'Positive' | 'Neutral' | 'Negative' | string;
  actionItems: Array<{ title: string; dueInDays: number; priority: 'High' | 'Medium' | 'Low' }>;
}

export interface BusinessInsightsResult {
  headline: string;
  insights: Array<{
    title: string;
    category: string;
    impact: string;
    recommendation: string;
  }>;
}

export interface DailyBriefingResult {
  greeting: string;
  prioritySummary: string;
  topFocus: string[];
  risks: string[];
  quickWins: string[];
}

export interface SentimentResult {
  sentiment: 'Positive' | 'Neutral' | 'Negative' | string;
  confidence: number;
  keyDrivers: string[];
  recommendedResponseTone: string;
}

export interface CustomerIntelResult {
  executiveSummary: string;
  buyingSignals: string[];
  riskFactors: string[];
  expansionOpportunities: string[];
  nextBestMove: string;
}

export interface ContentStudioResult {
  headline: string;
  content: string;
  hashtags: string[];
  callToAction: string;
}

export interface NLExtractResult {
  entityType: string;
  confidenceNote: string;
  lead: {
    name: string;
    email?: string;
    phone?: string;
    companyName: string;
    title?: string;
    source?: string;
    priority: 'High' | 'Medium' | 'Low' | string;
    estimatedValue: number;
    notes: string;
  };
  deal: {
    title: string;
    value: number;
    stage: string;
    closeInDays: number;
  };
  task: {
    title: string;
    type: string;
    dueInDays: number;
    priority: 'High' | 'Medium' | 'Low' | string;
  };
}

export const aiClient = {
  health: () => getJson<AiHealthStatus>('/api/health'),

  endpoints: () => getJson<ApiEndpointsManifest>('/api/endpoints'),

  clearCache: () => {
    clientResponseCache.clear();
  },

  chat: (question: string, crmContext: unknown, tone?: string) =>
    postJson<{ answer: string }>('/api/ai/chat', { question, crmContext, tone }),

  scoreLead: (
    lead: unknown,
    company: unknown,
    relatedActivities: unknown,
    forceRefresh = false
  ) =>
    postJson<LeadScoreResult>(
      '/api/ai/lead-score',
      { lead, company, relatedActivities, forceRefresh },
      { cacheable: true, forceRefresh }
    ),

  generateEmail: (payload: {
    recipient: unknown;
    company?: unknown;
    deal?: unknown;
    purpose: string;
    tone?: string;
  }) => postJson<EmailGeneratorResult>('/api/ai/email', payload),

  summarizeMeeting: (transcript: string, context?: unknown) =>
    postJson<MeetingSummaryResult>('/api/ai/summarize-meeting', { transcript, context }),

  businessInsights: (crmSummary: unknown, forceRefresh = false) =>
    postJson<BusinessInsightsResult>(
      '/api/ai/insights',
      { crmSummary, forceRefresh },
      { cacheable: true, forceRefresh }
    ),

  dailyBriefing: (
    payload: { tasks: unknown; leads: unknown; deals: unknown; userName: string },
    forceRefresh = false
  ) =>
    postJson<DailyBriefingResult>(
      '/api/ai/briefing',
      { ...payload, forceRefresh },
      { cacheable: true, forceRefresh }
    ),

  analyzeSentiment: (text: string, customerName?: string) =>
    postJson<SentimentResult>('/api/ai/sentiment', { text, customerName }),

  customerIntelligence: (payload: {
    contact: unknown;
    company: unknown;
    deals: unknown;
    activities: unknown;
  }) => postJson<CustomerIntelResult>('/api/ai/customer-intelligence', payload),

  generateContent: (payload: {
    channel: string;
    topic: string;
    audience: string;
    tone: string;
  }) => postJson<ContentStudioResult>('/api/ai/content-studio', payload),

  extractNaturalLanguage: (prompt: string) =>
    postJson<NLExtractResult>('/api/ai/nl-extract', { prompt }),
};
