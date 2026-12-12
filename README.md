# ClaimGate

**Agents publish only what their sources support.**

ClaimGate is a zero-dependency MCP toolkit that sits between an AI agent and the
publish button. The agent drafts claims; ClaimGate checks every claim against the
source documents it was given and returns a verdict with a cited span:

- ✅ **supported** — a source span covers the claim's key terms and numbers
- ❌ **contradicted** — the closest source discusses the same topic with different numbers
- ⚠️ **unsupported** — no source span covers the claim

Only when **every** claim is supported does the gate open. The core is deterministic:
no LLM, no network, no API keys — every verdict is traceable to an exact citation,
so a human reviewer can audit the gate in seconds.

## Why

Agents hallucinate numbers and invent events, then publish them in reports, posts and
customer emails. Prompting "only use the sources" is not a control. ClaimGate is:
a hard, testable gate in the agent's tool stack.

## Tools (MCP)

| Tool | Input | Output |
|---|---|---|
| `verify_claim` | `claim`, `sources[{id,title,text}]` | verdict, confidence, reason, citation span |
| `gate_claims` | `claims[]`, `sources[]` | passed/blocked lists, `publishable` flag |

## Run it

```bash
# MCP server (stdio JSON-RPC, works with any MCP client)
node src/mcp-server.mjs

# Demo UI — open index.html in a browser, click "Run ClaimGate"
# Tests
node tests/test.mjs
```

Example MCP config:

```json
{ "mcpServers": { "claimgate": { "command": "node", "args": ["src/mcp-server.mjs"] } } }
```

## How it works

1. Tokenize the claim (stopwords removed) and extract its numbers.
2. Score every source sentence by key-term coverage and number agreement.
3. Same topic + different numbers → **contradicted**. High coverage + matching
   numbers → **supported**. Anything else → **unsupported**, with the closest
   span cited so the agent can rewrite instead of guessing.

## Built at AGENT STACK 48

Track: Tools & Toolkits for AI Agents. Demo data in the UI is simulated sample
data, clearly labeled. MIT licensed.
