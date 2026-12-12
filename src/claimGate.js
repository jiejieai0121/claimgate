// ClaimGate core — deterministic claim verification for AI agents.
// No LLM, no network: every verdict is traceable to a cited source span.

const STOP = new Set("the a an and or of to in on for with is are was were be been it its this that as at by from".split(" "));
const NUM_RE = /(?<![a-z0-9])-?\d[\d,]*\.?\d*\s*(%|usd|dollars?|million|billion|k|m|bn)?/gi;

export function tokens(s) {
  return (s.toLowerCase().match(/[a-z][a-z0-9-]*/g) || []).filter(t => !STOP.has(t) && t.length > 2);
}
export function numbers(s) {
  return [...s.matchAll(NUM_RE)].map(m => m[0].replace(/,/g, "").trim().toLowerCase()).filter(Boolean);
}

function sentences(text) {
  return text.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length > 8);
}

/**
 * verifyClaim(claim, sources)
 * sources: [{id, title, text}]
 * Returns verdict: supported | contradicted | unsupported, with cited spans.
 */
export function verifyClaim(claim, sources) {
  const ct = new Set(tokens(claim));
  const cn = numbers(claim);
  let best = null;
  for (const src of sources) {
    for (const sent of sentences(src.text)) {
      const st = new Set(tokens(sent));
      const overlap = [...ct].filter(t => st.has(t)).length;
      const coverage = ct.size ? overlap / ct.size : 0;
      const sn = numbers(sent);
      const numMatch = cn.length === 0 || cn.some(n => sn.includes(n));
      const numConflict = cn.length > 0 && sn.length > 0 && !numMatch && coverage > 0.3;
      const score = coverage + (numMatch && cn.length ? 0.25 : 0);
      if (!best || score > best.score) {
        best = { score, coverage, numMatch, numConflict, sourceId: src.id, title: src.title, span: sent };
      }
    }
  }
  if (!best || best.coverage < 0.3) {
    return { verdict: "unsupported", confidence: 0.15, reason: "No source span covers this claim.", citation: null };
  }
  if (best.numConflict) {
    return { verdict: "contradicted", confidence: round(0.55 + best.coverage / 2),
      reason: "Closest source discusses the same topic but with different numbers.",
      citation: cite(best) };
  }
  if (best.coverage >= 0.55 && best.numMatch) {
    return { verdict: "supported", confidence: round(0.6 + best.coverage / 2.5),
      reason: "Source span covers the claim's key terms" + (cn.length ? " and its numbers." : "."),
      citation: cite(best) };
  }
  return { verdict: "unsupported", confidence: round(0.3 + best.coverage / 2),
    reason: "Only partial overlap with the closest source; not enough to publish.",
    citation: cite(best) };
}
function cite(b) { return { sourceId: b.sourceId, title: b.title, span: b.span, coverage: round(b.coverage) }; }
function round(x) { return Math.round(x * 100) / 100; }

/** Gate a batch of agent-drafted claims. Only `supported` may pass. */
export function gateClaims(claims, sources) {
  const results = claims.map(c => ({ claim: c, ...verifyClaim(c, sources) }));
  return {
    passed: results.filter(r => r.verdict === "supported"),
    blocked: results.filter(r => r.verdict !== "supported"),
    results,
    publishable: results.every(r => r.verdict === "supported"),
  };
}
