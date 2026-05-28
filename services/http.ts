import { AppError } from '@/types/errors';

type FetchJsonOptions = {
  timeoutMs?: number;
  headers?: Record<string, string>;
};

export async function fetchJson<T>(url: string, options: FetchJsonOptions = {}): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 12_000;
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
      throw new AppError(
        'API_ERROR',
        `HTTP ${response.status} sur ${new URL(url).hostname}`,
        { status: response.status }
      );
    }

    try {
      return (await response.json()) as T;
    } catch (cause) {
      throw new AppError('INVALID_RESPONSE', 'Réponse JSON invalide', cause);
    }
  } catch (cause) {
    if (cause instanceof AppError) throw cause;
    if (cause instanceof Error && cause.name === 'AbortError') {
      throw new AppError('TIMEOUT', 'Délai dépassé', cause);
    }
    throw new AppError('NETWORK', 'Erreur réseau', cause);
  } finally {
    clearTimeout(timeout);
  }
}
