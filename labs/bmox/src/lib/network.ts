/** Transport for Supabase. Only read requests may be replayed automatically. */
export type FailureKind = 'offline' | 'timeout' | 'session' | 'permission' | 'setup' | 'rate-limit' | 'unavailable' | 'unknown';

export function failureKind(error: unknown): FailureKind {
  const value = error as { message?: string; code?: string; status?: number; name?: string } | null;
  const message = (typeof error === 'string' ? error : value?.message ?? '').toLowerCase();
  const code = value?.code ?? '';
  if (value?.name === 'TimeoutError' || /timed? out|timeout/.test(message)) return 'timeout';
  if (/failed to fetch|network request failed|networkerror|load failed|network connection|offline/.test(message)) return 'offline';
  if (value?.status === 401 || /jwt expired|refresh token|invalid jwt/.test(message)) return 'session';
  if (value?.status === 429 || /rate limit|too many requests/.test(message)) return 'rate-limit';
  if (['42P01', '42883', '42703', 'PGRST202', 'PGRST204', 'PGRST205'].includes(code) || /schema cache|does not exist/.test(message)) return 'setup';
  if (value?.status === 403 || code === '42501' || /row.level security|permission denied/.test(message)) return 'permission';
  if ((value?.status ?? 0) >= 500 || /service unavailable|project.*paused/.test(message)) return 'unavailable';
  return 'unknown';
}

export const failureMessages: Partial<Record<FailureKind, string>> = {
  offline: 'Connection interrupted. Check your internet and try again. Your input is still here.',
  timeout: 'The server took too long to respond. Please try again.',
  session: 'Your session needs to be renewed. Sign in again to continue.',
  permission: 'This action is not allowed for your account or this conversation.',
  setup: 'This feature needs a server update. Please contact BMOX support.',
  'rate-limit': 'Too many requests. Wait a moment, then try again.',
  unavailable: 'BMOX services are temporarily unavailable. Please try again shortly.',
};

export function isTransientFailure(error: unknown) {
  return ['offline', 'timeout', 'rate-limit', 'unavailable'].includes(failureKind(error));
}

export function createReliableFetch(fetcher: typeof fetch, options: { timeoutMs?: number; retryDelayMs?: number } = {}): typeof fetch {
  return async (input, init) => {
    const request = typeof Request !== 'undefined' && input instanceof Request ? input : null;
    const method = (init?.method ?? request?.method ?? 'GET').toUpperCase();
    const canRetry = method === 'GET' || method === 'HEAD';
    const signal = init?.signal ?? request?.signal;
    const url = typeof input === 'string' ? input : request?.url ?? String(input);
    const timeoutMs = options.timeoutMs ?? (url.includes('/storage/') ? 60000 : 15000);
    for (let attempt = 0; ; attempt += 1) {
      if (signal?.aborted) throw signal.reason ?? new Error('Request cancelled');
      const controller = new AbortController();
      let timedOut = false;
      const abort = () => controller.abort(signal?.reason);
      signal?.addEventListener('abort', abort, { once: true });
      const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
      let retry = false;
      const startedAt=Date.now(); let failed=true;
      try {
        const response = await fetcher(input, { ...init, signal: controller.signal });
        failed=!response.ok;
        retry = canRetry && attempt === 0 && [502, 503, 504].includes(response.status);
        if (!retry) return response;
        // Release the unused response body before starting the next GET.
        void response.body?.cancel().catch(() => undefined);
      } catch (caught) {
        if (signal?.aborted) throw caught;
        const error = timedOut ? Object.assign(new Error('Request timed out'), { name: 'TimeoutError' }) : caught;
        retry = canRetry && attempt === 0 && (timedOut || isTransientFailure(error) || error instanceof TypeError);
        if (!retry) throw error;
      } finally {
        recordRequest(Date.now()-startedAt,failed);
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
      }
      if (retry) await new Promise<void>((resolve) => setTimeout(resolve, options.retryDelayMs ?? 450));
    }
  };
}

const requestSamples: { ms: number; failed: boolean }[] = [];
function recordRequest(ms:number,failed:boolean){requestSamples.push({ms,failed});if(requestSamples.length>100)requestSamples.shift();}
export function networkMetrics(){const times=requestSamples.map(s=>s.ms).sort((a,b)=>a-b);return {requests:times.length,failures:requestSamples.filter(s=>s.failed).length,medianMs:times.length?times[Math.floor((times.length-1)*0.5)]:0,p95Ms:times.length?times[Math.ceil(times.length*0.95)-1]:0};}
