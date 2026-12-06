# P30 Tasks — баллы события по выбору учителя и отзыв своей выдачи

**Тип:** Tasks  
**Статус:** Canonical  
**Версия:** 1.0  
**Дата:** 2026-12-05  
**Волна:** P30  
**Зависит от:** [`P30_phase_description.md`](../phases_tasks_descriptions/P30_phase_description.md), [`adr_023_event_points_range_and_teacher_revoke.md`](../../../prds/07_governance/adr_023_event_points_range_and_teacher_revoke.md), [`achievements_and_penalties_contract.md`](../contracts/achievements_and_penalties_contract.md)  
**Связанные документы:** [`achievement_group_points_contract.md`](../contracts/achievement_group_points_contract.md), [`achievements_screens_spec.md`](../specs/achievements_screens_spec.md)

---

## Purpose

Доставить ADR-023. DoD — [`P30_phase_description.md`](../phases_tasks_descriptions/P30_phase_description.md). Пять CU, порядок CU1 → CU5.

## Phase DoR audit

- [x] Выполнен перед первой задачей фазы — 2026-12-06 (`architect` spec-gap): порядок проверок отзыва, `canRevoke`/`revokeUntil`, код неверного максимума (контракт v1.4.1); §5.4 спеки экранов; новые ключи словаря и точные пути назначены задачам T1, T3–T5, T8.
- [x] Open questions ADR-023 пусты — 2026-12-05

## Commit plan

### P30-CU1 — feat(db): add max manual points and two event achievements · Review: reviewer · Commit: auto

- [x] P30-T1 · T3 · ADR: [ADR-023 §4 п. 1–2, 13](../../../prds/07_governance/adr_023_event_points_range_and_teacher_revoke.md) · Contract: [§6.1](../contracts/achievements_and_penalties_contract.md)
      Files: `packages/db/prisma/schema.prisma`, новая миграция в `packages/db/prisma/migrations/`, `packages/db/src/seed/reference/achievement-catalog.ts` (+ тесты seed)
      Acceptance: колонка `max_manual_points int null` с CHECK `> 0` (CHECK — вручную в SQL миграции, Prisma schema его не выражает; как в `20261024120000_grade_achievement_points`); `database_schema_v1.md` уже описывает колонку; миграция ставит 10 `worship_recital` и 5 `active_work`; seed создаёт `scripture_recital` (6/15) и `lesson_talk` (5/10); повторный seed не меняет баллы и максимум
      Paths: H [§6.1] · N [повторный seed; база без строк событий] · S [миграция только добавляет]
- [x] P30-T2 · T1 · ADR: [ADR-023 §4 п. 3–4, 7](../../../prds/07_governance/adr_023_event_points_range_and_teacher_revoke.md) · Contract: [group points §6.2](../contracts/achievement_group_points_contract.md)
      Files: `packages/domain/src/achievements/{constants,effective-points,group-points-schema}.ts`, `packages/domain/src/constants/mutation-error-codes.ts`
      Acceptance: чистая функция «обычно / максимум» (`max ?? обычно`, обычно = `min`); константа окна 7 суток; коды `ACHIEVEMENT_REVOKE_NOT_ALLOWED`, `ACHIEVEMENT_REVOKE_WINDOW_EXPIRED`; unit-тесты
      Paths: H [п. 3] · N [максимум пуст; максимум ниже значения группы] · S n/a — чистые функции

**CU DoD:** `node scripts/cu-verify.mjs --full` · migrate на dev-базе · тесты seed и domain

### P30-CU2 — feat(policy): bound event points and require the group on the event date · Review: reviewer · Commit: auto

- [x] P30-T3 · T3 · Contract: [§5, §6.4, §7](../contracts/achievements_and_penalties_contract.md) · AZ-53
      Files: `apps/web/src/data/achievements/{award-manually,achievement-award-snapshot.server,achievement-mutate-access.server}.ts` (+ тесты), `packages/policy/server/src/achievements-mutate.ts`, `apps/web/src/lib/messages/{ru,en}/teacher.json`
      Acceptance: новый ключ `teacher.achievements.points_required` (ru/en), текст `points_exceed` — «больше максимума», не «каталога»; `EVENT` — 1…максимум (15 проходит, 16 — `ACHIEVEMENT_POINTS_EXCEED`, 0 — `VALIDATION`); teacher без назначения на группу даты события — `NOT_FOUND`, admin проходит; снимок содержит `maxPoints`, `eventOn`; журнал — `points`, `usualPoints`, `maxPoints`; прочие правила не изменились
      Paths: H [§6.4] · N [§7: границы, пустой максимум, повтор даты] · S [перевод ученика; чужая группа]
- [x] P30-T4 · T3 · Contract: [group points §4–§7](../contracts/achievement_group_points_contract.md) · AZ-52, AZ-65
      Files: `apps/web/src/data/achievements/{set-group-achievement-points,copy-group-achievement-points,group-achievement-points.server,upsert-achievement}.ts` (+ тесты), `apps/web/src/lib/messages/{ru,en}/admin.json`
      Acceptance: переопределение `EVENT` вне 1…максимум — `ACHIEVEMENT_GROUP_POINTS_INVALID`, пакет атомарен; `maxManualPoints` пишет только admin, только для `EVENT`, баллы уровня не больше него — иначе `VALIDATION` `fields.maxManualPoints`, ключ `admin.achievements.max_points_invalid` (контракт §5, §7); пустое поле — `NULL`
      Paths: H [§6.1] · N [§7] · S [teacher не меняет максимум]

**CU DoD:** `node scripts/cu-verify.mjs --full` · тесты DAL и policy

### P30-CU3 — feat(policy): let a teacher revoke their own recent event award · Review: reviewer · Commit: auto

- [x] P30-T5 · T3 · ADR: [ADR-023 §4 п. 7–10](../../../prds/07_governance/adr_023_event_points_range_and_teacher_revoke.md) · Contract: [§6.4, §7, §9](../contracts/achievements_and_penalties_contract.md) · AZ-54
      Files: `packages/policy/server/src/achievements-mutate.ts`, `apps/web/src/data/achievements/{revoke-award,achievement-mutate-access.server,load-pupil-achievement-panel.server}.ts` (+ тесты), `apps/web/src/actions/teacher-achievements.ts`, `apps/web/src/lib/messages/{ru,en}/teacher.json`
      Acceptance: teacher — только своя `MANUAL` `EVENT` в окне, активный год, свой ученик; коды отказа §7 в порядке §6.4 «Порядок проверок отзыва»; ключи `teacher.achievements.{revoke_not_allowed,revoke_window_expired,year_closed}` (ru/en); `updateMany where revoked_at IS NULL`; у `EVENT` `award_key = NULL`, ту же дату можно выдать заново; у правил ключ и доказательства остаются; панель возвращает `canRevoke` и срок, посчитанные сервером; проверены все чтения `awardKey`
      Paths: H [§6.4] · N [7 суток ровно и позже; повторный отзыв; закрытый год] · S [чужая выдача; чужой ученик → `NOT_FOUND`; прямой вызов action]

**CU DoD:** `node scripts/cu-verify.mjs --full` · тесты policy, `revoke-award`, `teacher-achievements`

### P30-CU4 — feat(web): choose event points in award dialogs and show own revoke · Review: reviewer · Commit: auto

Крупнее ориентира ~400 строк: объединено из-за предела в пять CU.

- [ ] P30-T6 · T1 · Spec: [экраны §5.4, §6](../specs/achievements_screens_spec.md) · Prototype: `awardDialog`, `awardList`, `revokeDialog`
      Files: `apps/web/src/components/achievements/{ManualAwardDialog,ManualAwardDialogForm,PupilAchievementPanelContent,RevokeAwardDialog}.client.tsx`, `apps/web/src/data/achievements/load-manual-award-form.server.ts`, `apps/web/src/lib/achievements/manual-award-types.ts`, `apps/web/src/lib/messages/**`
      Acceptance: подставлены баллы группы, подсказка «Обычно N, максимум M»; пустое поле — ошибка, не 0; «Отозвать» только при `canRevoke`; тексты отзыва события; ru и en
      Paths: H [§5.4] · N [§6: пусто, выше максимума, окно прошло] · S n/a — право проверяет CU3
- [ ] P30-T7 · T1 · Spec: [экраны §5.9](../specs/achievements_screens_spec.md) · Prototype: `checkAwardDialog`
      Files: `apps/web/src/components/teacher/CheckAwardDialog.client.tsx` (+ тест), `apps/web/src/data/checks/load-check-lesson-marks.server.ts`, `apps/web/src/lib/achievements/{catalog-display,check-lesson-marks-types}.ts`
      Acceptance: четыре события; дата только у двух выступлений; отозванные выдачи не в подписях
      Paths: H [§5.9] · N [повтор даты; отозванное] · S n/a — presentational и чтение своей группы
- [ ] P30-T8 · T1 · Spec: [экраны §5.7](../specs/achievements_screens_spec.md)
      Files: `apps/web/src/components/achievements/{RewardCatalogDialog.client,GroupPointsRow}.tsx` (+ `GroupPointsRow.test.tsx`), `apps/web/src/data/achievements/{load-achievements-catalog-page,load-group-points-page}.server.ts`, `apps/web/src/lib/messages/**`
      Acceptance: admin задаёт максимум у `EVENT` (поле «Максимум баллов учителя» только при правиле `EVENT`, имя поля формы `maxManualPoints`); редактор группы показывает «максимум M» и ошибку у поля
      Paths: H [§5.7] · N [пусто = без максимума; значение выше максимума] · S n/a — право проверяет CU2

**CU DoD:** `node scripts/cu-verify.mjs --full` · тесты диалогов · экраны на 390 px и `md`

### P30-CU5 — docs(docs): record P30 implementation status · Review: diff-only · Commit: auto

- [ ] P30-T9 · T0
      Files: `AGENTS.md`, `docs/implementation/mvp/README.md`, `docs/prds/architecture_master_index.md`, `P30_phase_description.md`, расхождения документов с кодом CU1–CU4
      Acceptance: статус фазы отражает факт; ссылки открываются
      Paths: n/a — docs-only

## Verification (phase)

- [ ] Все CU закоммичены; у каждого trace `Review: …`
- [ ] Phase DoD из `P30_phase_description.md`
