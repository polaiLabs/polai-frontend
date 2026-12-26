import { POLAI_CONFIG } from './config';
import { BackendHealth, Market, StellarNetworkStatus, UserPosition } from './types';

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${POLAI_CONFIG.apiUrl}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  const text = await res.text();
  let parsed: { data?: T; error?: string } & Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      if (!res.ok) {
        throw new Error(text || `API request failed with status ${res.status}`);
      }
    }
  }

  if (!res.ok) {
    throw new Error(parsed.error || `API request failed with status ${res.status}`);
  }

  return (parsed.data !== undefined ? parsed.data : parsed) as T;
}

export async function fetchBackendHealth(): Promise<BackendHealth> {
  return apiRequest<BackendHealth>('/health');
}

export async function fetchStellarNetworkStatus(): Promise<StellarNetworkStatus> {
  return apiRequest<StellarNetworkStatus>('/api/stellar/network');
}

export async function fetchMarkets(category?: string): Promise<Market[]> {
  const query = category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
  const data = await apiRequest<Market[]>(`/api/markets${query}`);
  return Array.isArray(data) ? data : [];
}

export async function fetchMarketById(id: number): Promise<Market> {
  return apiRequest<Market>(`/api/markets/${id}`);
}

export interface CreateMarketPayload {
  id?: number;
  creator: string;
  resolver: string;
  title: string;
  description: string;
  category: string;
  deadline: number;
}

export async function createMarketApi(payload: CreateMarketPayload): Promise<Market> {
  return apiRequest<Market>('/api/markets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface RecordBetPayload {
  market_id: number;
  user: string;
  outcome: 'YES' | 'NO';
  amount: number;
  tx_hash: string;
}

export async function recordBetApi(payload: RecordBetPayload): Promise<UserPosition> {
  return apiRequest<UserPosition>('/api/bets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface ResolveMarketPayload {
  caller: string;
  outcome: 'YES' | 'NO' | 'INVALID';
  tx_hash?: string;
}

export async function resolveMarketApi(
  marketId: number,
  payload: ResolveMarketPayload
): Promise<Market> {
  return apiRequest<Market>(`/api/markets/${marketId}/resolve`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface ClaimPositionPayload {
  user: string;
  tx_hash?: string;
}

export interface ClaimPositionResponse {
  market_id: number;
  user: string;
  claimed_bets: number;
  claim_tx_hash?: string;
  already_synced: boolean;
}

export async function claimPositionApi(
  marketId: number,
  payload: ClaimPositionPayload
): Promise<ClaimPositionResponse> {
  return apiRequest<ClaimPositionResponse>(`/api/markets/${marketId}/claim`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchUserPositions(userAddress: string): Promise<UserPosition[]> {
  const data = await apiRequest<UserPosition[]>(
    `/api/positions?user=${encodeURIComponent(userAddress)}`
  );
  return Array.isArray(data) ? data : [];
}
