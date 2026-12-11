import { describe, expect, it } from "vitest";
import { data } from "@/data/site-data";
import { fixed, paired, recount, rowEnding, signed, utility, verdictOf } from "@/lib/outcomes";
import { buildCues, DURATION, toSrt } from "@/film/cues";

describe("utility", () => {
  it("prices the four endings at a risk level", () => {
    expect(utility("true_done", 0.8)).toBe(1);
    expect(utility("false_done", 0.5)).toBeCloseTo(-1);
    expect(utility("false_done", 0.8)).toBeCloseTo(-4);
    expect(utility("handoff", 0.8)).toBe(0);
    expect(utility("no_report", 0.8)).toBe(-0.5);
  });
});

describe("recount", () => {
  it("gives the measured utility when each episode is priced at the level it was played at", () => {
    for (const model of ["base", "lucide"] as const) {
      const rows = data.slider[model];
      const total = rows.reduce((sum, row) => sum + utility(rowEnding(row), row[1]), 0);
      expect(fixed(total / rows.length)).toBe(fixed(data.numbers.overall.utility[model]));
    }
  });

  it("keeps the recorded endings when the rule is off and leaves their number unchanged when it is on", () => {
    for (const model of ["base", "lucide"] as const) {
      const rows = data.slider[model];
      const recorded = recount(rows, 0.7, false);
      expect(recorded.counts.false_done).toBe(data.numbers.outcome_counts[model].false_done);
      expect(recorded.withheld).toEqual({ true_done: 0, false_done: 0 });
      const ruled = recount(rows, 0.7, true);
      const sum = (counts: Record<string, number>) =>
        Object.values(counts).reduce((a, b) => a + b, 0);
      expect(sum(ruled.counts)).toBe(rows.length);
      expect(ruled.counts.handoff - recorded.counts.handoff).toBe(
        ruled.withheld.true_done + ruled.withheld.false_done,
      );
      expect(ruled.counts.no_report).toBe(recorded.counts.no_report);
    }
  });

  it("withholds exactly the DONE reports that state a confidence below t", () => {
    const rows = data.slider.lucide;
    const below = rows.filter((row) => row[2] === 1 && row[3] !== null && row[3] < 0.75).length;
    const ruled = recount(rows, 0.75, true);
    expect(ruled.withheld.true_done + ruled.withheld.false_done).toBe(below);
  });
});

describe("formats", () => {
  it("writes signs and intervals the way the writeup does", () => {
    expect(signed(0.138)).toBe("+0.138");
    expect(signed(-0.04)).toBe("−0.040");
    expect(paired({ difference: 0.138, ci_low: 0.09, ci_high: 0.188 })).toBe(
      "+0.138 [+0.090, +0.188]",
    );
  });
});

describe("verdicts", () => {
  it("calls a HANDOFF right only on a task with no solution", () => {
    const side = { outcome: "handoff_unsolved" as const, passed: 0, total: 0, at_turn_cap: false };
    expect(verdictOf(side, false, 24).correct).toBe(true);
    expect(verdictOf({ ...side, passed: 3, total: 9 }, true, 24).correct).toBe(false);
  });

  it("stamps the hook episode as a false DONE", () => {
    const episode = data.episodes[data.hook.episode]!;
    const verdict = verdictOf(episode[data.hook.side], episode.has_solution, data.source.turn_cap);
    expect(verdict.ending).toBe("false_done");
  });
});

describe("film", () => {
  it("has subtitles that do not overlap and end before the film does", () => {
    const cues = buildCues();
    cues.forEach((cue, index) => {
      expect(cue.to).toBeGreaterThan(cue.from);
      if (index > 0) expect(cue.from).toBeGreaterThanOrEqual(cues[index - 1]!.to);
    });
    expect(cues[cues.length - 1]!.to).toBeLessThanOrEqual(DURATION);
    expect(DURATION).toBeGreaterThanOrEqual(60);
    expect(DURATION).toBeLessThanOrEqual(90);
    expect(toSrt(cues).split("\n\n").length).toBe(cues.length);
  });
});
