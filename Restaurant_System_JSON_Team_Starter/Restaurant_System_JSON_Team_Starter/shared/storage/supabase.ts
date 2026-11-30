import 'server-only';
import type { CollectionName, DataStore, RowFilter, RowOf } from './types.ts';

async function request<K extends CollectionName>(
  collection: K,
  query: URLSearchParams,
  method = 'GET',
  body?: unknown,
): Promise<RowOf<K>[]> {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    throw new Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local.');
  }

  const url = new URL(`/rest/v1/${collection}`, SUPABASE_URL);
  url.search = query.toString();
  const response = await fetch(url, {
    method,
    cache: 'no-store',
    headers: {
      apikey: SUPABASE_SECRET_KEY,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Supabase ${method} on ${collection} failed (HTTP ${response.status}).`);
  }
  return await response.json() as RowOf<K>[];
}

// Keep the existing storage methods so the member modules need no import changes.
export const supabaseStore: DataStore = {
  async list<K extends CollectionName>(collection: K, filter: RowFilter<K> = {}) {
    const query = new URLSearchParams({ order: 'id.asc', limit: '100' });
    for (const [field, value] of Object.entries(filter)) {
      if (value === undefined) continue;
      if (value !== null && typeof value === 'object') {
        throw new Error(`Unsupported storage filter: ${field}`);
      }
      query.set(field, value === null ? 'is.null' : `eq.${value}`);
    }

    const rows: RowOf<K>[] = [];
    for (;;) {
      query.set('offset', String(rows.length));
      const page = await request(collection, query);
      if (page.length === 0) return rows;
      rows.push(...page);
    }
  },

  async get<K extends CollectionName>(collection: K, id: string) {
    const [row] = await request(collection, new URLSearchParams({ id: `eq.${id}` }));
    return row ?? null;
  },

  async create<K extends CollectionName>(collection: K, row: RowOf<K>) {
    const [created] = await request(collection, new URLSearchParams(), 'POST', row);
    if (!created) throw new Error('Supabase did not return the created row.');
    return created;
  },

  async createMany<K extends CollectionName>(collection: K, rows: RowOf<K>[]) {
    if (rows.length === 0) return [];
    return request(collection, new URLSearchParams(), 'POST', rows);
  },

  async update<K extends CollectionName>(
    collection: K,
    id: string,
    patch: Partial<Omit<RowOf<K>, 'id'>>,
  ) {
    const [updated] = await request(collection, new URLSearchParams({ id: `eq.${id}` }), 'PATCH', patch);
    if (!updated) throw new Error('Row not found.');
    return updated;
  },

  async remove<K extends CollectionName>(collection: K, id: string) {
    const rows = await request(collection, new URLSearchParams({ id: `eq.${id}` }), 'DELETE');
    return rows.length > 0;
  },
};
