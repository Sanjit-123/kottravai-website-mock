import { TriggerOrderPayload } from '../types';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const STOREFRONT_KEY = import.meta.env.VITE_STOREFRONT_KEY || 'kottravai-storefront-dev-key';

async function storefrontFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}/storefront${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-storefront-key': STOREFRONT_KEY,
      ...(init.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `ERP Sync failed (${res.status})`);
  }
  return data as T;
}

export function checkErpBridgeHealth() {
  return storefrontFetch<{ status: string; integration: string }>('/health');
}

export function triggerOrderToErp(payload: TriggerOrderPayload) {
  return storefrontFetch<{
    deduplicated: boolean;
    order: any;
    customer: any;
    product: any;
    quotation: any;
    erpUrl: string;
  }>('/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchRecentSyncedOrders() {
  return storefrontFetch<{ organizationName: string; orders: any[] }>('/orders/recent');
}
