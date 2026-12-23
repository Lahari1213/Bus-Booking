export interface SafeFetchResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
}

/**
 * Safely fetches JSON from BusGo API routes without crashing on HTML/text 404 responses
 * (for example, when a static host serves an HTML error page instead of JSON).
 */
export async function safeFetchJson<T = Record<string, unknown>>(
  url: string,
  init?: RequestInit
): Promise<SafeFetchResult<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.headers || {}),
      },
    });
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error:
        err instanceof Error
          ? `Network error while contacting server: ${err.message}`
          : 'Unable to reach the payment server. Please check your internet connection.',
    };
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (!isJson) {
    const rawText = await res.text().catch(() => '');
    const snippet = rawText.trim().slice(0, 80);
    return {
      ok: false,
      status: res.status,
      data: null,
      error:
        res.status === 404
          ? `API endpoint (${url}) was not found (HTTP 404). Please ensure the backend/serverless functions are deployed.`
          : `Server returned an unexpected non-JSON response (HTTP ${res.status})${snippet ? `: ${snippet}` : ''}`,
    };
  }

  let parsed: T | null = null;
  try {
    parsed = (await res.json()) as T;
  } catch {
    return {
      ok: false,
      status: res.status,
      data: null,
      error: 'Server returned invalid JSON data. Please try again.',
    };
  }

  if (!res.ok) {
    const errMsg =
      parsed && typeof parsed === 'object' && 'error' in parsed && typeof (parsed as { error?: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : `Request failed (HTTP ${res.status}).`;
    return {
      ok: false,
      status: res.status,
      data: parsed,
      error: errMsg,
    };
  }

  return {
    ok: true,
    status: res.status,
    data: parsed,
  };
}
