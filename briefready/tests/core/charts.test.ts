import { describe, it, expect } from "vitest";
import { arcDash, ARC_LENGTH, radarPoints, sparkline, yFor } from "@/components/dashboard/charts";
import { historyPoint } from "@/lib/scoring/history";
import { audit } from "@/lib/brief";

describe("dashboard geometry", () => {
  it("gauge dash length scales with score", () => {
    expect(parseFloat(arcDash(0).split(" ")[0])).toBe(0);
    expect(parseFloat(arcDash(100).split(" ")[0])).toBeCloseTo(ARC_LENGTH, 5);
    expect(parseFloat(arcDash(50).split(" ")[0])).toBeCloseTo(ARC_LENGTH / 2, 5);
  });
  it("clamps out-of-range scores", () => {
    expect(parseFloat(arcDash(150).split(" ")[0])).toBeCloseTo(ARC_LENGTH, 5);
    expect(parseFloat(arcDash(-5).split(" ")[0])).toBe(0);
  });
  it("radar has one point per axis", () => {
    expect(radarPoints([10, 20, 30, 40, 50]).split(" ")).toHaveLength(5);
  });
  it("sparkline: one value gives one point and no line", () => {
    const s = sparkline([40]);
    expect(s.points).toHaveLength(1);
    expect(s.line.startsWith("M")).toBe(true);
  });
  it("sparkline: higher score sits higher on the chart", () => {
    const s = sparkline([20, 80]);
    expect(s.points[1].y).toBeLessThan(s.points[0].y);
    expect(yFor(100, 100, 8)).toBe(8);
    expect(yFor(0, 100, 8)).toBe(92);
  });
});

describe("history", () => {
  it("snapshot has overall score, five dimensions and budget", () => {
    const p = historyPoint("Original message", audit("Need an app like Uber. Make it pop. Need it by Friday. Budget is around 5k."));
    expect(p.score).toBe(20);
    expect(Object.keys(p.dims).sort()).toEqual(["acceptance_criteria", "budget", "content_ownership", "deliverables", "tech_stack", "timeline"]);
    expect(p.dims.budget).toBe(100);
  });
});
