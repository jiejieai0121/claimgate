import { verifyClaim, gateClaims } from "../src/claimGate.js";
import assert from "node:assert";

const sources = [
  { id: "s1", title: "Q3 report", text: "Revenue grew 18% in Q3 to 4.2 million dollars. The team shipped the new onboarding flow in September." },
  { id: "s2", title: "Press release", text: "The company announced a partnership with Northwind Traders to expand distribution in Europe." },
];

assert.equal(verifyClaim("Revenue grew 18% in Q3", sources).verdict, "supported");
assert.equal(verifyClaim("Revenue grew 42% in Q3", sources).verdict, "contradicted");
assert.equal(verifyClaim("The CEO resigned on Tuesday", sources).verdict, "unsupported");
const g = gateClaims(["Revenue grew 18% in Q3", "The CEO resigned on Tuesday"], sources);
assert.equal(g.passed.length, 1); assert.equal(g.blocked.length, 1); assert.equal(g.publishable, false);
console.log("all tests passed");
