export interface Row {
  id: string;
  title: string;
  city: string;
  full_name: string;
  category: string;
  review_required?: boolean;
  status: string;
  submitted_at: string;
  reference: string;
  photo: string;
}
export interface Rate {
  period: string;
  owner_paise: number | null;
  commission_type: string;
  commission_value: string;
  customer_paise: number | null;
  quote_required: boolean;
  needs_recheck: boolean;
}
export interface Detail {
  defaults?: Record<string, string>;
  editToken?: string;
  hasDocuments: boolean;
  listing: Row & { revision: number; summary: string; description: string };
  owner: Record<string, string>;
  matches: Record<string, string>[];
  files: {
    id: string;
    kind: string;
    cover: boolean;
    display_name: string;
    approved_by: string;
    document_type: string;
    expiry: string;
  }[];
  history: { time: string; admin_id: string; action: string; note: string }[];
  notes: { note: string; admin_id: string }[];
  rates: Rate[];
  transitions: string[];
}
export async function admin<T>(path: string, data?: unknown): Promise<T> {
  const r = await fetch(path === 'login' ? '/api/local-login' : '/api/admin/' + path, {
    method: data ? 'POST' : 'GET',
    body: JSON.stringify(data),
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
  });
  if (!r.headers.get('Content-Type')?.includes('json'))
    throw Error('Start the local API with npm run dev:local.');
  const v = await r.json();
  if (!r.ok) {
    if (r.status === 401 && path !== 'login') window.dispatchEvent(new Event('admin-expired'));
    throw Error(v.message);
  }
  return v;
}
export const human = (s: string) => s.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase());
export const money = (v: number | null) =>
  v == null ? 'Quote' : '₹' + (Number(v) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
