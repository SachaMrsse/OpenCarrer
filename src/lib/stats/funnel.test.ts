import { describe, expect, it } from "vitest";
import { applicationPath, buildFlow, computeStats, type FunnelApplication } from "./funnel";

const app = (p: Partial<FunnelApplication>): FunnelApplication => ({
  id: Math.random().toString(36).slice(2),
  kind: "job",
  status: "applied",
  reached: ["applied"],
  ...p,
});

describe("applicationPath", () => {
  it("ignores applications that were never sent", () => {
    expect(applicationPath(app({ status: "saved", reached: ["saved"] }))).toEqual([]);
  });

  it("does not count an application withdrawn before sending", () => {
    expect(applicationPath(app({ status: "withdrawn", reached: ["saved", "withdrawn"] }))).toEqual([]);
  });

  it("routes an unanswered application to no_response", () => {
    expect(applicationPath(app({ status: "no_response", reached: ["applied", "no_response"] }))).toEqual([
      "applications",
      "no_response",
    ]);
  });

  it("follows the full interview path to an accepted offer", () => {
    const a = app({
      status: "accepted",
      reached: ["applied", "interview", "technical_interview", "final_interview", "offer", "accepted"],
    });
    expect(applicationPath(a)).toEqual(["applications", "interviews", "technical", "final", "offers", "accepted"]);
  });

  it("distinguishes a rejection before and after interviews", () => {
    expect(applicationPath(app({ status: "rejected", reached: ["applied", "rejected"] }))).toEqual([
      "applications",
      "rejected_early",
    ]);
    expect(applicationPath(app({ status: "rejected", reached: ["applied", "interview", "rejected"] }))).toEqual([
      "applications",
      "interviews",
      "rejected_late",
    ]);
  });
});

describe("buildFlow", () => {
  it("conserves volume: each node equals the sum of its outgoing links (unless terminal)", () => {
    const apps = [
      app({ status: "no_response", reached: ["applied", "no_response"] }),
      app({ status: "rejected", reached: ["applied", "interview", "rejected"] }),
      app({ status: "offer", reached: ["applied", "interview", "offer"] }),
    ];
    const g = buildFlow(apps);
    const node = (id: string) => g.nodes.find((n) => n.id === id)!.value;
    expect(node("applications")).toBe(3);
    expect(node("interviews")).toBe(2);
    const out = g.links.filter((l) => l.source === "applications").reduce((s, l) => s + l.value, 0);
    expect(out).toBe(3);
  });

  it("returns an empty graph when there is no data (never invents numbers)", () => {
    expect(buildFlow([])).toEqual({ nodes: [], links: [], members: {} });
  });
});

describe("computeStats", () => {
  it("computes rates only on sent applications", () => {
    const s = computeStats([
      app({ status: "saved", reached: ["saved"] }),
      app({ status: "rejected", reached: ["applied", "rejected"] }),
      app({ kind: "spontaneous", status: "interview", reached: ["applied", "interview"] }),
      app({ status: "applied" }),
      app({ status: "no_response", reached: ["applied", "no_response"] }),
    ]);
    expect(s.sent).toBe(4);
    expect(s.opportunities).toBe(1);
    expect(s.spontaneous).toBe(1);
    expect(s.responseRate).toBe(0.5);
    expect(s.interviewRate).toBe(0.25);
  });

  it("returns null rates when nothing was sent", () => {
    expect(computeStats([]).responseRate).toBeNull();
  });
});
