import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FanoutRelayApi } from "../dist/api.js";
import { createServer } from "../dist/server.js";

describe("FanoutRelay MCP", () => {
  it("registers the public tools", () => {
    const api = new FanoutRelayApi("rk_test_xxx", "https://hooks.example.test", async () => new Response("{}"));
    const server = createServer(api);
    assert.equal(typeof server.registerTool, "function");
  });

  it("sends authenticated requests from the API helper", async () => {
    const calls = [];
    const api = new FanoutRelayApi("rk_test_xxx", "https://hooks.example.test", async (url, init) => {
      calls.push({ url: String(url), init });
      return new Response(JSON.stringify({ data: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    const result = await api.request("GET", "/v1/events", undefined, { status: "dlq" });
    assert.deepEqual(result, { data: [] });
    assert.equal(calls[0].url, "https://hooks.example.test/v1/events?status=dlq");
    assert.equal(calls[0].init.headers.Authorization, "Bearer rk_test_xxx");
  });

  it("returns PDF bytes as base64", async () => {
    const api = new FanoutRelayApi("rk_test_xxx", "https://hooks.example.test", async () => {
      return new Response(Buffer.from("%PDF"), {
        status: 200,
        headers: { "Content-Type": "application/pdf" },
      });
    });
    const result = await api.request("GET", "/v1/pdf/pdf1/file");
    assert.equal(result.content_type, "application/pdf");
    assert.equal(result.base64, Buffer.from("%PDF").toString("base64"));
  });
});
