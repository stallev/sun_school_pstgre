import { describe, expect, it } from "vitest";
import { MUTATION_ERROR_CODES } from "@sunschool/domain";
import { pickPointsFieldError } from "./pick-points-field-error";

const dictionaries = { teacher: { achievements: { points_exceed: "Points exceed the maximum" } } };

describe("pickPointsFieldError", () => {
  it("resolves the points field key of a failed result", () => {
    const state = {
      ok: false as const,
      code: MUTATION_ERROR_CODES.ACHIEVEMENT_POINTS_EXCEED,
      message: "teacher.achievements.points_exceed",
      fields: { points: "teacher.achievements.points_exceed" },
    };
    expect(pickPointsFieldError(state, dictionaries)).toBe("Points exceed the maximum");
  });

  it("returns null for success, no state, or a failure without a points field", () => {
    expect(pickPointsFieldError(null, dictionaries)).toBeNull();
    expect(pickPointsFieldError({ ok: true }, dictionaries)).toBeNull();
    expect(
      pickPointsFieldError(
        { ok: false, code: MUTATION_ERROR_CODES.NOT_FOUND, message: "common.errors.not_found" },
        dictionaries,
      ),
    ).toBeNull();
  });
});
