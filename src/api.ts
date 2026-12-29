export const DEFAULT_BASE_URL = "https://hooks.fanoutrelay.com";

export class FanoutRelayApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(status: number, message: string, body: unknown) {
    super(message);
    this.name = "FanoutRelayApiError";
    this.status = status;
    this.body = body;
  }
}

export type RequestFn = typeof fetch;

export class FanoutRelayApi {
  constructor(
    private readonly apiKey: string,
    private readonly baseUrl = DEFAULT_BASE_URL,
    private readonly fetchImpl: RequestFn = fetch,
  ) {}

  async request(
    method: string,
    path: string,
    body?: unknown,
    query?: Record<string, string | number | undefined>,
    extraHeaders?: Record<string, string>,
    auth = true,
  ): Promise<unknown> {
    const base = this.baseUrl.endsWith("/") ? this.baseUrl : `${this.baseUrl}/`;
    const url = new URL(path.replace(/^\//, ""), base);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === "") continue;
        url.searchParams.set(key, String(value));
      }
    }
    const headers: Record<string, string> = { ...(extraHeaders ?? {}) };
    if (auth) headers.Authorization = `Bearer ${this.apiKey}`;
    let payload: string | undefined;
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
    const response = await this.fetchImpl(url, { method, headers, body: payload });
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/pdf")) {
      if (!response.ok) {
        throw new FanoutRelayApiError(response.status, `PDF download failed with status ${response.status}`, null);
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      return { content_type: "application/pdf", size_bytes: bytes.length, base64: bytes.toString("base64") };
    }
    const text = await response.text();
    let parsed: unknown = text;
    if (text) {
      try {
        parsed = JSON.parse(text) as unknown;
      } catch {
        parsed = text;
      }
    }
    if (!response.ok) {
      throw new FanoutRelayApiError(response.status, `Request failed with status ${response.status}`, parsed);
    }
    return parsed;
  }
}

export function requireApiKey(env: NodeJS.ProcessEnv = process.env): string {
  const key = env.FANOUTRELAY_API_KEY;
  if (!key) {
    throw new Error("FANOUTRELAY_API_KEY is required");
  }
  return key;
}
