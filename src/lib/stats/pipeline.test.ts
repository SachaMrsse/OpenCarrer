import { describe, expect, it } from "vitest";
import { LANES, pipelineCounts } from "./pipeline";
import { STATUS_ORDER } from "./labels";

describe("pipeline", () => {
  it("puts every status in exactly one lane", () => {
    const all = LANES.flatMap((l) => l.statuses);
    expect(new Set(all).size).toBe(all.length);
    expect([...all].sort()).toEqual([...STATUS_ORDER].sort());
  });

  it("counts sent, waiting and answered applications", () => {
    const c = pipelineCounts(
      (["saved", "applied", "applied", "interview", "rejected", "no_response", "withdrawn"] as const).map((status) => ({
        status,
      })),
    );
    expect(c).toMatchObject({ total: 7, toSend: 1, sent: 6, waiting: 2, answered: 2, positive: 1 });
    expect(c.responseRate).toBeCloseTo(2 / 5);
    expect(pipelineCounts([{ status: "saved" }]).responseRate).toBeNull();
  });
});
