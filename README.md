# FanoutRelay MCP server

Stdio MCP server for [FanoutRelay](https://fanoutrelay.com): webhook router, audit logs API, and HTML-to-PDF API.

- Docs: [https://fanoutrelay.com/docs](https://fanoutrelay.com/docs)
- Pricing: [https://fanoutrelay.com/pricing](https://fanoutrelay.com/pricing)
- Support: [https://fanoutrelay.com/contact](https://fanoutrelay.com/contact)

## Install and run

Set `FANOUTRELAY_API_KEY` to an `rk_live_` or `rk_test_` key from [https://fanoutrelay.com/app/keys](https://fanoutrelay.com/app/keys).

```bash
export FANOUTRELAY_API_KEY="rk_live_xxx"
npx -y @fanoutrelay/mcp
```

Example MCP client config:

```json
{
  "mcpServers": {
    "fanoutrelay": {
      "command": "npx",
      "args": ["-y", "@fanoutrelay/mcp"],
      "env": {
        "FANOUTRELAY_API_KEY": "rk_live_xxx"
      }
    }
  }
}
```

## Tools

- `send_event` — `POST /v1/events`, or ingest when `source_public_id` is set
- `list_events` — `GET /v1/events`
- `list_deliveries` — `GET /v1/events/{id}/attempts`
- `replay_event` — `POST /v1/events/{id}/replay`
- `create_endpoint` — `POST /v1/endpoints`
- `write_audit_log` — `POST /v1/audit/events`
- `query_audit_log` — `GET /v1/audit/events`
- `render_pdf` — enqueue, wait, and return a PDF

## Español

Servidor MCP de FanoutRelay por stdio. Define `FANOUTRELAY_API_KEY` y ejecuta `npx -y @fanoutrelay/mcp`. Documentación: [https://fanoutrelay.com/docs](https://fanoutrelay.com/docs). Precios: [https://fanoutrelay.com/pricing](https://fanoutrelay.com/pricing).

## License

MIT © FanoutRelay
