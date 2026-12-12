import { z } from 'zod';
import { ApiError, type ApiErrorCode } from './errors';
import { ApiErrorBodySchema } from './schemas';
import { mockRequest } from './mock';

const BASE = import.meta.env.VITE_API_URL ?? '';
const MOCK = import.meta.env.VITE_MOCK === '1';
const TIMEOUT_MS = 10_000;

/** JWT живёт только в памяти (не localStorage). */
let token: string | null = null;
let refresher: (() => Promise<void>) | null = null;
export const setToken = (t: string | null) => { token = t; };
/** Функция повторного входа по свежему initData, подключается в auth-store. */
export const setRefresher = (fn: () => Promise<void>) => { refresher = fn; };

const KNOWN: ApiErrorCode[] = [
  'insufficient_balance', 'case_inactive', 'rate_limited', 'duplicate_request',
  'limit_exceeded', 'account_frozen', 'not_eligible', 'validation_error',
];

async function raw(method: string, path: string, body?: unknown): Promise<unknown> {
  if (MOCK) return mockRequest(method, path, body);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.status === 401) throw new ApiError('unauthorized', undefined, 401);
    const data: unknown = await res.json().catch(() => ({}));
    if (!res.ok) {
      const parsed = ApiErrorBodySchema.safeParse(data);
      const code = parsed.success && KNOWN.includes(parsed.data.code as ApiErrorCode)
        ? (parsed.data.code as ApiErrorCode) : 'unknown';
      throw new ApiError(code, parsed.success ? parsed.data.message : undefined, res.status);
    }
    return data;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (e instanceof DOMException && e.name === 'AbortError') throw new ApiError('timeout');
    throw new ApiError('network');
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Запрос с валидацией ответа через zod.
 * При 401 один раз обновляет вход по свежему initData и повторяет запрос.
 * Денежные запросы должны передавать request_id в body: при повторе используйте тот же.
 */
export async function api<T>(method: string, path: string, schema: z.ZodType<T, z.ZodTypeDef, unknown>, body?: unknown): Promise<T> {
  const run = async () => schema.parse(await raw(method, path, body));
  try {
    return await run();
  } catch (e) {
    if (e instanceof ApiError && e.code === 'unauthorized' && refresher && path !== '/auth/telegram') {
      await refresher();
      return run();
    }
    throw e;
  }
}

export const getToken = () => token;
