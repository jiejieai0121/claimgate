#!/usr/bin/env node
// ClaimGate MCP server — zero-dependency JSON-RPC over stdio.
// Exposes verify_claim and gate_claims to any MCP-capable agent.
import { createInterface } from "node:readline";
import { verifyClaim, gateClaims } from "./claimGate.js";

const TOOLS = [
  { name: "verify_claim",
    description: "Verify one agent-drafted claim against source documents. Returns supported/contradicted/unsupported with a cited span. Only publish supported claims.",
    inputSchema: { type: "object", required: ["claim", "sources"], properties: {
      claim: { type: "string" },
      sources: { type: "array", items: { type: "object", required: ["id", "title", "text"],
        properties: { id: { type: "string" }, title: { type: "string" }, text: { type: "string" } } } } } } },
  { name: "gate_claims",
    description: "Gate a batch of claims before an agent publishes. Returns passed/blocked lists and publishable flag.",
    inputSchema: { type: "object", required: ["claims", "sources"], properties: {
      claims: { type: "array", items: { type: "string" } },
      sources: { type: "array", items: { type: "object" } } } } },
];

const rl = createInterface({ input: process.stdin });
rl.on("line", line => {
  let msg; try { msg = JSON.parse(line); } catch { return; }
  const reply = result => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result }) + "\n");
  if (msg.method === "initialize") {
    reply({ protocolVersion: "2024-11-05", capabilities: { tools: {} },
      serverInfo: { name: "claimgate", version: "1.0.0" } });
  } else if (msg.method === "tools/list") {
    reply({ tools: TOOLS });
  } else if (msg.method === "tools/call") {
    const { name, arguments: a } = msg.params;
    const out = name === "verify_claim" ? verifyClaim(a.claim, a.sources)
              : name === "gate_claims" ? gateClaims(a.claims, a.sources)
              : { error: `unknown tool ${name}` };
    reply({ content: [{ type: "text", text: JSON.stringify(out, null, 2) }] });
  }
});
