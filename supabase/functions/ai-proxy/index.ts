// =============================================================================
// NOVACRM — Supabase Edge Function: Gemini AI Proxy
// Runs 100% inside Supabase (no local Node/Express server needed!)
//
// Deploy in Supabase (optional, for hosting without Express):
// 1. Add secret GEMINI_API_KEY in Supabase Dashboard -> Edge Functions -> Secrets
// 2. Deploy: npx supabase functions deploy ai-proxy --project-ref pqqirczgsrqolvdypgpa
// 3. In frontend .env set: VITE_USE_SUPABASE_AI="true"
// =============================================================================

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MODEL_ID = 'gemini-2.5-flash';

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function safeParseJson(rawText: string): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) return {};
  try {
    return JSON.parse(trimmed);
  } catch {
    const cleaned = trimmed
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned || '{}');
  }
}

async function callGemini(
  apiKey: string,
  systemInstruction: string,
  userPrompt: string,
  expectJson: boolean
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_ID}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body: Record<string, unknown> = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    ...(expectJson ? { generationConfig: { responseMimeType: 'application/json' } } : {}),
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `Gemini API error (${res.status})`);
  }

  return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const apiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
  if (!apiKey) {
    return jsonResponse(
      { error: 'GEMINI_API_KEY secret is not configured in Supabase Edge Functions.' },
      503
    );
  }

  try {
    const url = new URL(req.url);
    const route = url.pathname.replace(/^.*\/ai-proxy\/?/, '').trim();
    const payload = await req.json().catch(() => ({}));

    switch (route) {
      case 'chat': {
        const answer = await callGemini(
          apiKey,
          `You are NOVACRM's executive AI Revenue Strategist. Answer strictly from the provided workspace CRM data. Tone: ${payload.tone || 'Executive and direct'}.`,
          `CRM Snapshot:\n${JSON.stringify(payload.crmContext ?? {})}\n\nQuestion: ${payload.question || ''}`,
          false
        );
        return jsonResponse({ answer: answer || 'No response generated.' });
      }
      case 'lead-score': {
        const text = await callGemini(
          apiKey,
          'Return JSON with keys: score (0-100 integer), tier ("Hot"|"Warm"|"Nurture"), reasons (string[]), nextActions (string[]), suggestedFollowUpDays (integer).',
          `Lead: ${JSON.stringify(payload.lead)}\nCompany: ${JSON.stringify(payload.company ?? null)}\nActivities: ${JSON.stringify(payload.relatedActivities ?? [])}`,
          true
        );
        return jsonResponse(safeParseJson(text));
      }
      case 'email': {
        const text = await callGemini(
          apiKey,
          `Write a crisp B2B email in a ${payload.tone || 'refined executive'} tone. Return JSON with keys: subject, body, callToAction.`,
          `Recipient: ${JSON.stringify(payload.recipient)}\nCompany: ${JSON.stringify(payload.company ?? null)}\nDeal: ${JSON.stringify(payload.deal ?? null)}\nPurpose: ${payload.purpose || 'Follow-up'}`,
          true
        );
        return jsonResponse(safeParseJson(text));
      }
      case 'summarize-meeting': {
        const text = await callGemini(
          apiKey,
          'Return JSON with keys: summary (string), decisions (string[]), sentiment ("Positive"|"Neutral"|"Negative"), actionItems (array of {title, dueInDays, priority}).',
          `Context: ${JSON.stringify(payload.context ?? {})}\nNotes:\n${payload.transcript || ''}`,
          true
        );
        return jsonResponse(safeParseJson(text));
      }
      case 'insights': {
        const text = await callGemini(
          apiKey,
          'Return JSON with keys: headline (string), insights (array of 4 objects with title, category, impact, recommendation).',
          `CRM Snapshot: ${JSON.stringify(payload.crmSummary ?? {})}`,
          true
        );
        return jsonResponse(safeParseJson(text));
      }
      case 'briefing': {
        const text = await callGemini(
          apiKey,
          'Return JSON with keys: greeting (string), prioritySummary (string), topFocus (string[]), risks (string[]), quickWins (string[]).',
          `Executive: ${payload.userName || 'Executive'}\nTasks: ${JSON.stringify(payload.tasks ?? [])}\nLeads: ${JSON.stringify(payload.leads ?? [])}\nDeals: ${JSON.stringify(payload.deals ?? [])}`,
          true
        );
        return jsonResponse(safeParseJson(text));
      }
      case 'sentiment': {
        const text = await callGemini(
          apiKey,
          'Return JSON with keys: sentiment ("Positive"|"Neutral"|"Negative"), confidence (0-100 integer), keyDrivers (string[]), recommendedResponseTone (string).',
          `Customer: ${payload.customerName || 'Client'}\nMessage:\n${payload.text || ''}`,
          true
        );
        return jsonResponse(safeParseJson(text));
      }
      case 'customer-intelligence': {
        const text = await callGemini(
          apiKey,
          'Return JSON with keys: executiveSummary (string), buyingSignals (string[]), riskFactors (string[]), expansionOpportunities (string[]), nextBestMove (string).',
          `Contact: ${JSON.stringify(payload.contact)}\nCompany: ${JSON.stringify(payload.company ?? null)}\nDeals: ${JSON.stringify(payload.deals ?? [])}\nActivities: ${JSON.stringify(payload.activities ?? [])}`,
          true
        );
        return jsonResponse(safeParseJson(text));
      }
      case 'content-studio': {
        const text = await callGemini(
          apiKey,
          `Craft high-impact ${payload.channel || 'LinkedIn'} copy for ${payload.audience || 'business leaders'} in a ${payload.tone || 'authoritative luxury'} voice. Return JSON with keys: headline, content, hashtags (string[]), callToAction.`,
          `Topic: ${payload.topic || ''}`,
          true
        );
        return jsonResponse(safeParseJson(text));
      }
      case 'nl-extract': {
        const text = await callGemini(
          apiKey,
          'Extract CRM entities from natural language. Return JSON with keys: entityType ("lead"|"contact"|"deal"|"task"|"bundle"), confidenceNote, lead ({name,email,phone,companyName,title,source,priority,estimatedValue,notes}), deal ({title,value,stage,closeInDays}), task ({title,type,dueInDays,priority}).',
          `User Input: "${payload.prompt || ''}"`,
          true
        );
        return jsonResponse(safeParseJson(text));
      }
      default:
        return jsonResponse({ error: `Unknown AI route: ${route}` }, 404);
    }
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Edge Function AI error' },
      500
    );
  }
});
