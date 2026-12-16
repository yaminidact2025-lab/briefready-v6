import { describe, it, expect } from "vitest";
import { audit } from "@/lib/brief";
import { accuracy } from "@/lib/eval/accuracy";
import { LABELLED } from "../fixtures/labelled";
import { HOLDOUT } from "../fixtures/holdout";

const toCases = (set: typeof LABELLED) => set.map((l) => ({ message: l.text, expected: l.expect }));

describe("accuracy: tuning set", () => {
  it("measures tuning accuracy (regexes were developed against this set)", () => {
    const r = accuracy(toCases(LABELLED), (t) => audit(t).requirements);
    console.log(`\nTUNING accuracy: ${r.correct}/${r.total} = ${r.percent}% over ${LABELLED.length} messages`);
    console.log(JSON.stringify(r.byCategory));
    expect(r.correct / r.total).toBeGreaterThanOrEqual(0.7);
  });
});

describe("accuracy: holdout set", () => {
  it("reports holdout accuracy (never used for tuning)", () => {
    const r = accuracy(toCases(HOLDOUT), (t) => audit(t).requirements);
    console.log(`\nHOLDOUT accuracy: ${r.correct}/${r.total} = ${r.percent}% over ${HOLDOUT.length} messages`);
    console.log(JSON.stringify(r.byCategory));
    console.log(r.failures.join("\n"));
    expect(r.correct / r.total).toBeGreaterThanOrEqual(0.5);
  });
});
