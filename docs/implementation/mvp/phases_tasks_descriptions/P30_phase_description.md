# P30 — Баллы события по выбору учителя и отзыв своей выдачи

**Тип:** Phase Description  
**Статус:** Canonical  
**Прогресс фазы:** документы и прототип готовы, реализация не начата  
**Версия:** 1.0  
**Дата:** 2026-12-05  
**Волна:** P30  
**Зависит от:** [`adr_023_event_points_range_and_teacher_revoke.md`](../../../prds/07_governance/adr_023_event_points_range_and_teacher_revoke.md), [`achievements_and_penalties_contract.md`](../contracts/achievements_and_penalties_contract.md), [`achievement_group_points_contract.md`](../contracts/achievement_group_points_contract.md)  
**Связанные документы:** [`P30_tasks.md`](../tasks/P30_tasks.md), [`achievements_screens_spec.md`](../specs/achievements_screens_spec.md)

---

## Purpose

1. Учитель отмечает четыре события (отрывок и стихотворение на богослужении, доклад и активная работа на уроке) и сам назначает баллы в пределах максимума типа.
2. Учитель в течение 7 дней отзывает свою выдачу события, после чего ту же дату можно выдать заново.
3. Исправить дефекты выдачи из ADR-023 §3.

## Scope / Out of scope

**В scope:** ADR-023 §4 целиком.  
**Вне scope:** типы достижений, создаваемые учителем; несколько выдач одного типа в день; серии, `ONCE`, накопления, штрафы; перенос старых отозванных выдач; новые маршруты.

## Phase DoD

- [ ] Миграция добавляет `achievement.max_manual_points`; после migrate и seed есть четыре события с баллами ADR-023 §4 п. 1.
- [ ] Выдача вне 1…максимум, чужая группа на дату события и переопределение группы выше максимума отклоняются тестами.
- [ ] Отзыв своей выдачи работает по §4 п. 7–8; чужая, просроченная и закрытый год отклоняются тестами.
- [ ] Диалоги показывают «обычно N, максимум M» по баллам группы; пустое поле не даёт 0; отозванное не числится выданным.
- [ ] `canonical_routes.md` не получил новых путей.

## Риски

| Риск | Мера |
|------|------|
| Миграция живых данных | только добавление nullable-колонки и `UPDATE` двух строк по `code` |
| Читатели, ищущие событие по `award_key` | CU3 проверяет все чтения `awardKey` |
| Prod: seed новых строк не запускается сам | порядок выкладки — migrate, затем seed справочника; отметить в отчёте CU1 |

## Related documents

| Document | Relationship |
|----------|--------------|
| [`P30_tasks.md`](../tasks/P30_tasks.md) | Задачи и Commit plan |
| [`database_schema_v1.md`](../../../prds/03_data_model/database_schema_v1.md) | Колонка |
| [`authorization_matrix.md`](../../../prds/04_authorization_privacy/authorization_matrix.md) | AZ-53, AZ-54 |
