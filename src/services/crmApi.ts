import type { CRMState } from '../types/crm';
import { getSupabaseAccessToken, isSupabaseConfigured, supabase } from './supabaseClient';
import {
  createResourceInSupabase,
  deleteResourceFromSupabase,
  getAuthenticatedSupabaseUser,
  listResourceFromSupabase,
  loadWorkspaceFromSupabase,
  syncWorkspaceToSupabase,
  updateResourceInSupabase,
} from './supabaseBackend';

const API_TIMEOUT_MS = 12_000;

export type CRMResourceName =
  | 'leads'
  | 'contacts'
  | 'companies'
  | 'deals'
  | 'tasks'
  | 'proposals'
  | 'invoices'
  | 'workflows';

export interface AuthRegisterResponse {
  ok: boolean;
  pendingVerification: boolean;
  email: string;
  phone: string;
}

export interface AuthVerifyOtpResponse {
  ok: boolean;
  verified: boolean;
  sessionToken: string;
}

export interface AuthLoginResponse {
  ok: boolean;
  sessionToken: string;
  email: string;
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const token = await getSupabaseAccessToken();
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as { error?: string }).error || `API error (${res.status})`);
    }
    return data as T;
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Server request timed out.');
    }
    throw err instanceof Error ? err : new Error('Unexpected API failure');
  }
}

export const crmApi = {
  auth: {
    register: async (payload: { fullName: string; email: string; phone?: string; password?: string }) => {
      if (isSupabaseConfigured && supabase && payload.password) {
        const { error } = await supabase.auth.signUp({
          email: payload.email.trim(),
          password: payload.password,
          options: {
            data: { full_name: payload.fullName.trim(), phone: payload.phone?.trim() || '' },
          },
        });
        if (error) throw new Error(error.message);
        return {
          ok: true,
          pendingVerification: true,
          email: payload.email.trim(),
          phone: payload.phone?.trim() || '',
        };
      }
      return apiRequest<AuthRegisterResponse>('/api/v1/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    verifyOtp: async (payload: { email: string; code: string }) => {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.verifyOtp({
          email: payload.email.trim(),
          token: payload.code.trim(),
          type: 'signup',
        });
        if (error) throw new Error(error.message);
        return {
          ok: true,
          verified: true,
          sessionToken: data.session?.access_token || '',
        };
      }
      return apiRequest<AuthVerifyOtpResponse>('/api/v1/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    login: async (payload: { email: string; password: string }) => {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: payload.email.trim(),
          password: payload.password,
        });
        if (error) throw new Error(error.message);
        return {
          ok: true,
          sessionToken: data.session?.access_token || '',
          email: data.user?.email || payload.email.trim(),
        };
      }
      return apiRequest<AuthLoginResponse>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
  },

  workspace: {
    load: async (): Promise<{ state: CRMState | null; source?: 'supabase' | 'local' }> => {
      if (isSupabaseConfigured && supabase) {
        const user = await getAuthenticatedSupabaseUser();
        if (user) {
          return loadWorkspaceFromSupabase();
        }
      }
      return apiRequest<{ state: CRMState | null }>('/api/v1/workspace');
    },

    sync: async (state: CRMState): Promise<{ ok: boolean; syncedAt: string; source?: 'supabase' | 'local' }> => {
      if (isSupabaseConfigured && supabase) {
        const user = await getAuthenticatedSupabaseUser();
        if (user) {
          return syncWorkspaceToSupabase(state);
        }
      }
      return apiRequest<{ ok: boolean; syncedAt: string }>('/api/v1/workspace', {
        method: 'PUT',
        body: JSON.stringify({ state }),
      });
    },
  },

  resources: {
    list: async <T = Record<string, unknown>>(resource: CRMResourceName, workspaceId?: string) => {
      if (isSupabaseConfigured && supabase) {
        const user = await getAuthenticatedSupabaseUser();
        if (user) {
          return listResourceFromSupabase<T>(resource, workspaceId);
        }
      }
      const qs = workspaceId ? `?workspaceId=${encodeURIComponent(workspaceId)}` : '';
      return apiRequest<{ items: T[]; total: number }>(`/api/v1/${resource}${qs}`);
    },

    create: async <T = Record<string, unknown>>(resource: CRMResourceName, payload: Partial<T>) => {
      if (isSupabaseConfigured && supabase) {
        const user = await getAuthenticatedSupabaseUser();
        if (user) {
          return createResourceInSupabase<T>(resource, payload as Record<string, unknown>);
        }
      }
      return apiRequest<{ item: T }>(`/api/v1/${resource}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },

    update: async <T = Record<string, unknown>>(resource: CRMResourceName, id: string, patch: Partial<T>) => {
      if (isSupabaseConfigured && supabase) {
        const user = await getAuthenticatedSupabaseUser();
        if (user) {
          return updateResourceInSupabase<T>(resource, id, patch as Record<string, unknown>);
        }
      }
      return apiRequest<{ item: T }>(`/api/v1/${resource}/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
    },

    remove: async (resource: CRMResourceName, id: string) => {
      if (isSupabaseConfigured && supabase) {
        const user = await getAuthenticatedSupabaseUser();
        if (user) {
          return deleteResourceFromSupabase(resource, id);
        }
      }
      return apiRequest<{ deleted: boolean; id: string }>(`/api/v1/${resource}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    },
  },
};
