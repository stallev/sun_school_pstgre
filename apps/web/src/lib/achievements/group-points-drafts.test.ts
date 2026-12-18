import { describe, expect, it } from "vitest";
import type { GroupPointsTableRowDto } from "@/data/achievements/load-group-points-page.server";
import {
  buildDraftsFromRows,
  collectGroupPointsSaveItems,
} from "@/lib/achievements/group-points-drafts";

const baseRow = (overrides: Partial<GroupPointsTableRowDto> = {}): GroupPointsTableRowDto => ({
  rowKey: "ach-1:1",
  achievementId: "ach-1",
  tier: 1,
  achievementName: "Test",
  tierLabel: "I",
  conditionLabel: "5",
  ruleType: "SERIES",
  tierLength: 5,
  description: null,
  isActive: true,
  maxManualPoints: null,
  globalPoints: 10,
  overridePoints: null,
  isPenalty: false,
  readOnly: false,
  ...overrides,
});

describe("collectGroupPointsSaveItems event range", () => {
  const eventRow = (max: number | null) => baseRow({ maxManualPoints: max, globalPoints: 5 });
  const run = (row: GroupPointsTableRowDto, draft: string) =>
    collectGroupPointsSaveItems([row], { [row.rowKey]: draft }, "form", "range");

  it("accepts values within 1..max", () => {
    expect(run(eventRow(10), "1").fieldErrors).toEqual({});
    const atMax = run(eventRow(10), "10");
    expect(atMax.fieldErrors).toEqual({});
    expect(atMax.items).toEqual([{ achievementId: "ach-1", tier: 1, points: 10 }]);
  });

  it("rejects 0 and max+1 with a field error", () => {
    expect(run(eventRow(10), "0").fieldErrors).toEqual({ "ach-1:1": "range" });
    expect(run(eventRow(10), "11")).toEqual({
      items: [],
      fieldErrors: { "ach-1:1": "range" },
    });
  });

  it("does not bound a row without max or a non-event row", () => {
    const free = run(eventRow(null), "500");
    expect(free.fieldErrors).toEqual({});
    expect(free.items).toHaveLength(1);
    expect(run(eventRow(null), "0").fieldErrors).toEqual({});
  });
});

describe("group-points-drafts after server copy", () => {
  it("does not clear overrides when stale empty drafts are synced from copied rows", () => {
    const copiedRow = baseRow({ overridePoints: 7 });
    const staleDrafts = { "ach-1:1": "" };

    const staleSave = collectGroupPointsSaveItems([copiedRow], staleDrafts, "err");
    expect(staleSave.items).toEqual([
      { achievementId: "ach-1", tier: 1, points: null },
    ]);

    const syncedDrafts = buildDraftsFromRows([copiedRow]);
    const saveAfterSync = collectGroupPointsSaveItems([copiedRow], syncedDrafts, "err");
    expect(saveAfterSync.items).toEqual([]);
  });
});
