import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { FanoutRelayApi } from "./api.js";

function textResult(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

function errorResult(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const body = error && typeof error === "object" && "body" in error ? (error as { body: unknown }).body : undefined;
  return {
    isError: true as const,
    content: [{ type: "text" as const, text: JSON.stringify({ error: message, body }, null, 2) }],
  };
}

async function run(fn: () => Promise<unknown>) {
  try {
    return textResult(await fn());
  } catch (error) {
    return errorResult(error);
  }
}

export function createServer(api: FanoutRelayApi): McpServer {
  const server = new McpServer({ name: "fanoutrelay", version: "0.1.0" });

  server.registerTool(
    "send_event",
    {
      description: "Fan out an outbound event with POST /v1/events, or ingest into a source public_id.",
      inputSchema: {
        payload: z.unknown().describe("JSON payload to deliver"),
        source_public_id: z.string().optional().describe("If set, ingest with POST /v1/ingest/{source_id} instead of POST /v1/events"),
        endpoint_ids: z.array(z.string()).optional(),
        idempotency_key: z.string().optional(),
      },
    },
    async ({ payload, source_public_id, endpoint_ids, idempotency_key }) =>
      run(async () => {
        if (source_public_id) {
          return api.request("POST", `/v1/ingest/${encodeURIComponent(source_public_id)}`, payload, undefined, undefined, false);
        }
        return api.request("POST", "/v1/events", {
          payload,
          endpoint_ids,
          idempotency_key,
        });
      }),
  );

  server.registerTool(
    "list_events",
    {
      description: "List webhook events. Filter DLQ items with status=dlq.",
      inputSchema: {
        status: z.enum(["queued", "retrying", "delivered", "dlq", "failed", "no_destination"]).optional(),
        endpoint_id: z.string().optional(),
        source_id: z.string().optional(),
        limit: z.number().int().min(1).max(100).optional(),
        cursor: z.string().optional(),
      },
    },
    async (query) => run(() => api.request("GET", "/v1/events", undefined, query)),
  );

  server.registerTool(
    "list_deliveries",
    {
      description: "Get an event payload and delivery attempts with GET /v1/events/{id}/attempts.",
      inputSchema: {
        event_id: z.string(),
      },
    },
    async ({ event_id }) => run(() => api.request("GET", `/v1/events/${encodeURIComponent(event_id)}/attempts`)),
  );

  server.registerTool(
    "replay_event",
    {
      description: "Replay one event with POST /v1/events/{id}/replay.",
      inputSchema: {
        event_id: z.string(),
      },
    },
    async ({ event_id }) => run(() => api.request("POST", `/v1/events/${encodeURIComponent(event_id)}/replay`)),
  );

  server.registerTool(
    "create_endpoint",
    {
      description: "Create a destination endpoint. Set test_inbox true to use the built-in test inbox.",
      inputSchema: {
        url: z.string().url().optional(),
        test_inbox: z.boolean().optional(),
        description: z.string().optional(),
        timeout_ms: z.number().int().optional(),
        max_retries: z.number().int().optional(),
      },
    },
    async (input) => run(() => api.request("POST", "/v1/endpoints", input)),
  );

  server.registerTool(
    "write_audit_log",
    {
      description: "Append an immutable audit event with POST /v1/audit/events.",
      inputSchema: {
        tenant_id: z.string(),
        action: z.string(),
        actor_id: z.string(),
        actor_type: z.string().optional(),
        target_id: z.string().optional(),
        target_type: z.string().optional(),
        metadata: z.record(z.unknown()).optional(),
        idempotency_key: z.string().optional(),
      },
    },
    async ({ idempotency_key, ...event }) =>
      run(() =>
        api.request(
          "POST",
          "/v1/audit/events",
          event,
          undefined,
          idempotency_key ? { "Idempotency-Key": idempotency_key } : undefined,
        ),
      ),
  );

  server.registerTool(
    "query_audit_log",
    {
      description: "List audit events with GET /v1/audit/events.",
      inputSchema: {
        tenant_id: z.string().optional(),
        action: z.string().optional(),
        actor_id: z.string().optional(),
        target_id: z.string().optional(),
        from: z.number().int().optional(),
        to: z.number().int().optional(),
        cursor: z.string().optional(),
        limit: z.number().int().min(1).max(100).optional(),
      },
    },
    async (query) => run(() => api.request("GET", "/v1/audit/events", undefined, query)),
  );

  server.registerTool(
    "render_pdf",
    {
      description: "Enqueue an HTML-to-PDF job, wait until it is ready, and return the PDF as base64.",
      inputSchema: {
        html: z.string().optional(),
        url: z.string().url().optional(),
        template_id: z.string().optional(),
        data: z.record(z.unknown()).optional(),
        wait: z.boolean().optional().describe("Wait until the job is ready. Defaults to true."),
      },
    },
    async ({ wait, ...input }) =>
      run(async () => {
        const created = (await api.request("POST", "/v1/pdf", input)) as { id: string; status: string };
        if (wait === false) return created;
        for (let i = 0; i < 30; i += 1) {
          const job = (await api.request("GET", `/v1/pdf/${encodeURIComponent(created.id)}`)) as {
            status: string;
            error?: string | null;
          };
          if (job.status === "ready") {
            const file = await api.request("GET", `/v1/pdf/${encodeURIComponent(created.id)}/file`);
            return { job: created, file };
          }
          if (job.status === "failed") {
            throw new Error(job.error ?? "PDF job failed");
          }
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
        throw new Error("PDF job did not become ready in time");
      }),
  );

  return server;
}
