import { getAuthTokenSafe } from "@store/auth/authUtils"
import { getAccessToken } from "@store/auth/authSession"
import { decodeToken } from "@utils/decodeToken"
import { getCurrentCampaignId } from "./campaignContext"

export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  body?: unknown
  token?: string
  keepalive?: boolean
}

const API_BASE = import.meta.env.VITE_API_BASE

export async function apiFetch(endpoint: string, init: RequestInit, explicitToken?: string) {
  const current = getAuthTokenSafe();
  const currentSessionId = current ? decodeToken(current)?.sessionId : undefined;
  const usesCurrentSession = !explicitToken || explicitToken === current
    || (!!currentSessionId && decodeToken(explicitToken)?.sessionId === currentSessionId);
  const token = usesCurrentSession ? await getAccessToken() : explicitToken;
  if (current && usesCurrentSession && !token) throw new Error("Authentication required");

  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, { ...init, headers });
  if (response.status !== 401 || !token || !usesCurrentSession) return response;

  const latest = getAuthTokenSafe();
  if (!latest || !currentSessionId || decodeToken(latest)?.sessionId !== currentSessionId) return response;
  const replacement = await getAccessToken();
  if (!replacement || replacement === token) return response;
  headers.set("Authorization", `Bearer ${replacement}`);
  return fetch(url, { ...init, headers });
}

export async function apiClient<T>(
  endpoint: string, 
  options: ApiOptions = {}
): Promise<T> {
  const { method = 'GET', body, token: explicitToken, keepalive } = options
  const headers: Record<string, string> = {};

  // FormData (file uploads) sets its own multipart Content-Type with the boundary.
  const isForm = body instanceof FormData
  if (body && !isForm) {
    headers["Content-Type"] = "application/json";
  }

  const campaignId = getCurrentCampaignId()
  if (campaignId) headers['X-Campaign-Id'] = campaignId

  const res = await apiFetch(endpoint, {
    method,
    headers,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    keepalive,
  }, explicitToken)

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }))
    console.error('API Request failed at apiClient.ts:', err)
    // The backend's ExceptionMiddleware serializes { Message } (PascalCase)
    throw Object.assign(new Error(err.message || err.Message || 'API request failed'), { status: res.status })
  }

  if (res.status === 204) {
    return null as T;
  }

  const text = await res.text()
  if (!text) return null as unknown as T

  try {
    return JSON.parse(text)
  } catch {
    return null as unknown as T
  }
}
