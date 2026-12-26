export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export class ProviderError extends Error {
  constructor(
    readonly provider: string,
    readonly status: number,
    message: string,
  ) {
    super(`${provider}: ${message}`);
    this.name = "ProviderError";
  }
}

/** fetch with a hard timeout; providers that hang must not hang our pages. */
export async function fetchJson<T>(
  fetcher: FetchLike,
  provider: string,
  url: string,
  init: RequestInit = {},
  timeoutMs = 4_000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(url, { ...init, signal: controller.signal, cache: "no-store" });
    if (!response.ok) throw new ProviderError(provider, response.status, `HTTP ${response.status}`);
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ProviderError) throw error;
    const reason = controller.signal.aborted ? "timeout" : error instanceof Error ? error.message : String(error);
    throw new ProviderError(provider, 0, reason);
  } finally {
    clearTimeout(timer);
  }
}
