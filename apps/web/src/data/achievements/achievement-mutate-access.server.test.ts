import { describe, expect, it, vi } from "vitest";
import { ACADEMIC_YEAR_STATUS, ACCOUNT_STATUS, MUTATION_ERROR_CODES, USER_ROLE } from "@sunschool/domain";
import { assertAwardManuallyAccess } from "./achievement-mutate-access.server";

type Link = { gradeId: string; academicYearId: string };
type AssignmentWhere = {
  userId: string;
  academicYearId: string;
  grade: { enrollments: { some: { pupilId: string; academicYearId: string } } };
};

const ACTIVE_YEAR = "year-active";
const PAST_YEAR = "year-past";

const buildTx = (opts: { assignments: Link[]; enrollments: Link[]; role?: string }) => ({
  appUser: {
    findUnique: vi.fn().mockResolvedValue({
      id: "actor",
      status: ACCOUNT_STATUS.ACTIVE,
      roles: [{ role: opts.role ?? USER_ROLE.TEACHER }],
    }),
  },
  userRoleAssignment: {
    findFirst: vi.fn().mockResolvedValue(opts.role === USER_ROLE.ADMIN ? { id: "role" } : null),
  },
  enrollment: { findMany: vi.fn().mockResolvedValue(opts.enrollments) },
  pupil: { findFirst: vi.fn().mockResolvedValue({ id: "pupil" }) },
  academicYear: {
    findFirst: vi.fn(async ({ where }: { where: { status: string } }) =>
      where.status === ACADEMIC_YEAR_STATUS.ACTIVE ? { id: ACTIVE_YEAR } : null,
    ),
  },
  teacherAssignment: {
    findFirst: vi.fn(async ({ where }: { where: AssignmentWhere & { gradeId?: string } }) => {
      // Flat lookup used by the analytics rule: any year, matched by grade.
      if (where.gradeId) {
        const flat = opts.assignments.some(
          (a) => a.gradeId === where.gradeId && a.academicYearId === where.academicYearId,
        );
        return flat ? { id: "assignment" } : null;
      }
      const { some } = where.grade.enrollments;
      const match = opts.assignments.find(
        (assignment) =>
          assignment.academicYearId === where.academicYearId &&
          opts.enrollments.some(
            (enrollment) =>
              enrollment.gradeId === assignment.gradeId &&
              enrollment.academicYearId === some.academicYearId,
          ),
      );
      return match ? { id: "assignment" } : null;
    }),
  },
});

const check = (tx: ReturnType<typeof buildTx>, academicYearId?: string) =>
  assertAwardManuallyAccess(tx as never, "actor", "org", "pupil", academicYearId);

const enrollments = [
  { gradeId: "g-old", academicYearId: PAST_YEAR },
  { gradeId: "g-now", academicYearId: ACTIVE_YEAR },
];

describe("assertAwardManuallyAccess (AZ-53, AZ-D4)", () => {
  it("allows the teacher of the pupil's group in the active year", async () => {
    const tx = buildTx({ assignments: [{ gradeId: "g-now", academicYearId: ACTIVE_YEAR }], enrollments });
    expect(await check(tx)).toBeNull();
  });

  it("hides the pupil from a teacher who taught them only in a past year", async () => {
    const tx = buildTx({ assignments: [{ gradeId: "g-old", academicYearId: PAST_YEAR }], enrollments });
    expect(await check(tx)).toMatchObject({ ok: false, code: MUTATION_ERROR_CODES.NOT_FOUND });
  });

  it("checks the given year, so a past-year penalty reaches the year-closed rule", async () => {
    const tx = buildTx({ assignments: [{ gradeId: "g-old", academicYearId: PAST_YEAR }], enrollments });
    expect(await check(tx, PAST_YEAR)).toBeNull();
  });

  it("allows admin without an assignment", async () => {
    const tx = buildTx({ assignments: [], enrollments, role: USER_ROLE.ADMIN });
    expect(await check(tx)).toBeNull();
  });
});
