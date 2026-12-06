-- AlterTable
ALTER TABLE "achievement" ADD COLUMN "max_manual_points" INTEGER;

-- AddCheck (Prisma schema cannot express it)
ALTER TABLE "achievement" ADD CONSTRAINT "achievement_max_manual_points_check" CHECK ("max_manual_points" IS NULL OR "max_manual_points" > 0);

-- ADR-023: maximum for the two existing event achievements
UPDATE "achievement" SET "max_manual_points" = 10 WHERE "code" = 'worship_recital' AND "max_manual_points" IS NULL;
UPDATE "achievement" SET "max_manual_points" = 5 WHERE "code" = 'active_work' AND "max_manual_points" IS NULL;
