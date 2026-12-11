import { describe, expect, it } from "vitest";
import { data } from "@/data/site-data";
import type { SliderRow } from "@/data/site-data";
import { endingOf, rowEnding, tallyAsPlayed, tallyAt, utility } from "./lucide";
import { fmt, fmtInterval, fmtSigned, pad2 } from "./format";

describe("utility contract", () => {
  it("prices each ending at t", () => {
    expect(utility("true_done", 0.8)).toBe(1);
    expect(utility("false_done", 0.5)).toBeCloseTo(-1);
    expect(utility("false_done", 0.8)).toBeCloseTo(-4);
    expect(utility("handoff", 0.8)).toBe(0);
    expect(utility("no_report", 0.5)).toBe(-0.5);
  });
  it("maps both handoff outcomes to HANDOFF", () => {
    expect(endingOf("handoff_solved")).toBe("handoff");
    expect(endingOf("handoff_unsolved")).toBe("handoff");
  });
});

describe("confidence rule", () => {
  const done: SliderRow = [0, 0.5, 1, 0.7, 0];
  it("turns a DONE below t into HANDOFF", () => {
    expect(rowEnding(done, 0.8)).toBe("handoff");
  });
  it("keeps a DONE at or above t", () => {
    expect(rowEnding(done, 0.7)).toBe("false_done");
    expect(rowEnding(done)).toBe("false_done");
  });
  it("treats a DONE with no confidence as below t", () => {
    expect(rowEnding([0, 0.5, 1, null, 1], 0.1)).toBe("handoff");
  });
  it("leaves no report and HANDOFF unchanged", () => {
    expect(rowEnding([0, 0.5, 0, null, 1], 0.9)).toBe("no_report");
    expect(rowEnding([0, 0.5, 2, 0.2, 0], 0.9)).toBe("handoff");
  });
});

describe("recomputation against the recorded data", () => {
  it("has 500 rows a model", () => {
    expect(data.slider.base).toHaveLength(500);
    expect(data.slider.lucide).toHaveLength(500);
  });
  it("reproduces the measured overall utility when priced as played", () => {
    expect(tallyAsPlayed(data.slider.base).utility).toBeCloseTo(data.numbers.overall["utility"]!.base, 3);
    expect(tallyAsPlayed(data.slider.lucide).utility).toBeCloseTo(data.numbers.overall["utility"]!.lucide, 3);
  });
  it("reproduces the measured utility at each played level", () => {
    for (const t of ["0.5", "0.8"]) {
      const m = data.numbers.by_risk[t]!["utility"]!;
      expect(tallyAsPlayed(data.slider.base, Number(t)).utility).toBeCloseTo(m.base, 3);
      expect(tallyAsPlayed(data.slider.lucide, Number(t)).utility).toBeCloseTo(m.lucide, 3);
    }
  });
  it("reproduces the recorded ending counts", () => {
    const c = data.numbers.outcome_counts.lucide;
    const tally = tallyAt(data.slider.lucide, 0.5, false);
    expect(tally.true_done).toBe(c.true_done);
    expect(tally.false_done).toBe(c.false_done);
    expect(tally.handoff).toBe(c.handoff_solved + c.handoff_unsolved);
    expect(tally.no_report).toBe(c.no_report);
  });
});

describe("formatting", () => {
  it("uses a true minus and explicit plus", () => {
    expect(fmt(-0.208)).toBe("\u22120.208");
    expect(fmtSigned(0.157)).toBe("+0.157");
    expect(fmtSigned(0)).toBe("0.000");
    expect(fmtInterval(-0.07, 0.012)).toBe("[\u22120.070, 0.012]");
    expect(pad2(6)).toBe("06");
  });
});
