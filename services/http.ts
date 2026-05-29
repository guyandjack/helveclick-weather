import { AppError } from '@/types/errors';

type FetchJsonOptions = {
  timeoutMs?: number;
  headers?: Record<string, string>;
  maxAttempts?: number;
};

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getHostLabel(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return 'serveur';
  }
}

function shouldRetry(error: AppError): boolean {
  if (error.code === 'NETWORK' || error.code === 'TIMEOUT') return true;
  if (error.code !== 'API_ERROR') return false;
  const status = (error.cause as { status?: number } | undefined)?.status;
  if (typeof status !== 'number') return false;
  return status === 429 || status >= 500;
}

export async function fetchJson<T>(url: string, options: FetchJsonOptions = {}): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 12_000;
  const maxAttempts = Math.max(1, Math.floor(options.maxAttempts ?? 2));

  let lastError: AppError | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          ...options.headers,
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new AppError('API_ERROR', `HTTP ${response.status} sur ${getHostLabel(url)}`, {
          status: response.status,
        });
      }

      try {
        return (await response.json()) as T;
      } catch (cause) {
        throw new AppError('INVALID_RESPONSE', 'Réponse JSON invalide', cause);
      }
    } catch (cause) {
      if (cause instanceof AppError) {
        lastError = cause;
      } else if (cause instanceof Error && cause.name === 'AbortError') {
        lastError = new AppError('TIMEOUT', 'Délai dépassé', cause);
      } else {
        lastError = new AppError('NETWORK', 'Erreur réseau', cause);
      }

      const canRetry = attempt < maxAttempts && shouldRetry(lastError);
      if (!canRetry) throw lastError;

      const base = 250 * Math.pow(2, attempt - 1);
      const jitter = Math.floor(Math.random() * 120);
      await sleepMs(Math.min(1200, base + jitter));
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError ?? new AppError('UNKNOWN', 'Erreur inconnue');
}
