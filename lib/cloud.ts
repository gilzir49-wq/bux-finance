// ── Cloud sync over Firebase Realtime Database (REST) ──────────────────────
// Lets Gal enter data on any device and see the same books everywhere, and
// lets me (or any helper) push a batch via REST so it appears live.
//
// Privacy: data lives under bux-finance/<code>/. The RTDB rules make the
// parent NON-enumerable — you must know the exact <code> to read or write a
// book, and nobody can list all books. The code acts like a password and is
// NOT in the public bundle (Gal types it; it's cached locally per device).

import { AppData } from './types';

const DB =
  'https://command-center-gal-default-rtdb.europe-west1.firebasedatabase.app';
const CODE_KEY = 'bux_finance_code_v1';
const SKIP_KEY = 'bux_finance_cloud_skip_v1';

function isBrowser() {
  return typeof window !== 'undefined' && !!window.localStorage;
}

export function getCode(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(CODE_KEY);
}
export function setCode(code: string) {
  if (!isBrowser()) return;
  window.localStorage.setItem(CODE_KEY, code.trim());
  window.localStorage.removeItem(SKIP_KEY);
}
export function clearCode() {
  if (!isBrowser()) return;
  window.localStorage.removeItem(CODE_KEY);
}
export function isCloudSkipped(): boolean {
  if (!isBrowser()) return false;
  return window.localStorage.getItem(SKIP_KEY) === '1';
}
export function skipCloud() {
  if (!isBrowser()) return;
  window.localStorage.setItem(SKIP_KEY, '1');
}

// A book code may contain letters/digits/dashes; keep it URL-safe.
export function normalizeCode(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9֐-׿_-]/g, '');
}

function urlFor(code: string): string {
  return `${DB}/bux-finance/${encodeURIComponent(code)}.json`;
}

export interface CloudDoc {
  data: AppData;
  updatedAt: number;
}

// Pull the book; returns null if it doesn't exist yet or on error.
export async function cloudPull(code: string): Promise<CloudDoc | null> {
  try {
    const res = await fetch(urlFor(code), { cache: 'no-store' });
    if (!res.ok) return null;
    const j = await res.json();
    if (!j) return null;
    // Support both wrapped {data,updatedAt} and a bare AppData.
    if (j.data && Array.isArray(j.data.expenses)) return j as CloudDoc;
    if (Array.isArray(j.expenses)) return { data: j as AppData, updatedAt: 0 };
    return null;
  } catch {
    return null;
  }
}

// Push the whole book (overwrites). Returns the updatedAt stamp used.
export async function cloudPush(code: string, data: AppData): Promise<number> {
  const updatedAt = Date.now();
  try {
    await fetch(urlFor(code), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data, updatedAt }),
    });
  } catch {
    /* offline — local cache still holds the data; next change retries */
  }
  return updatedAt;
}

// Debounced push so rapid edits collapse into one network write.
let timer: ReturnType<typeof setTimeout> | null = null;
let pending: { code: string; data: AppData; resolve: (n: number) => void } | null = null;
export function cloudPushDebounced(code: string, data: AppData): Promise<number> {
  return new Promise((resolve) => {
    pending = { code, data, resolve };
    if (timer) clearTimeout(timer);
    timer = setTimeout(async () => {
      if (!pending) return;
      const { code: c, data: d, resolve: r } = pending;
      pending = null;
      r(await cloudPush(c, d));
    }, 700);
  });
}
