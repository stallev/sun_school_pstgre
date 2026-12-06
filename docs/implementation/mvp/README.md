# Implementation MVP — навигатор

**Тип:** Index  
**Статус:** Canonical  
**Версия:** 1.11  
**Дата:** 2026-11-03  
**Волна:** W14-06  
**Зависит от:** [`architecture_master_index.md`](../../prds/architecture_master_index.md), [`documentation_creation_registry.md`](../../meta/documentation_creation_registry.md)

---

Список документов реализации Sunday School. Каноническая карта проекта — [`architecture_master_index.md`](../../prds/architecture_master_index.md); этот файл — быстрый вход для исполнителя фазы.

**P30 (2026-12-05)** — баллы событий по выбору учителя и отзыв своей выдачи: [`P30_tasks.md`](./tasks/P30_tasks.md); документы готовы, реализация не начата.  
**P29 (2026-11-13)** — адаптивность, интервалы, поля 40,5 / 36 px, «воздух» и понятность (четвёртый аудит): [`P29_tasks.md`](./tasks/P29_tasks.md); документы и прототип готовы, реализация не начата. Номер P28 в навигаторе не используется.  
**P27 (2026-11-04)** — подсказки «?» и остатки третьего аудита: [`P27_tasks.md`](./tasks/P27_tasks.md); документы и прототип готовы, реализация не начата.  
**P26 (2026-11-04)** — по повторному аудиту и Sentry: [`P26_tasks.md`](./tasks/P26_tasks.md); реализована (CU1–CU10).  
**P25 (2026-11-03)** — понятный интерфейс по аудиту юзабилити: [`P25_tasks.md`](./tasks/P25_tasks.md); реализована (CU1–CU9 в `dev`, `d8bfab0`, 2026-11-04).  
**Статус (2026-10-23):** фазы P01…P08 реализованы; P09 (фиксы соответствия прототипу) — закрыт. **P10** — проход 3 визуального дрейфа по матрице экранов: [`P10_tasks.md`](./tasks/P10_tasks.md), журнал [`ui_prototype_fidelity_2026-10-21.md`](./audits/ui_prototype_fidelity_2026-10-21.md). **P11** — панель оценок сводной таблицы и тип карточки аналитики: [`P11_tasks.md`](./tasks/P11_tasks.md). **P12** — волна 1, достижения и штрафы: реализована за флагом `features.achievements` ([`P12_tasks.md`](./tasks/P12_tasks.md)); включение флага в prod — действие владельца. **P13** — волна 2, семьи и родители: реализована за флагом `features.parents` ([`P13_tasks.md`](./tasks/P13_tasks.md)); дайджест без почты; включение флага в prod — действие владельца. **P14** — редизайн v2: Source Sans 3, база 18 px, левый сайдбар, `Select` / `Checkbox` / `DateField` вместо нативных ([`P14_tasks.md`](./tasks/P14_tasks.md), [ADR-014](../../prds/07_governance/adr_014_app_redesign_v2.md)): реализована (2026-10-24), повторный замер — [`ui_redesign_audit_2026-10-24.md`](./audits/ui_redesign_audit_2026-10-24.md) §5. **P15** — баллы достижений и штрафов по группам ([`P15_tasks.md`](./tasks/P15_tasks.md), [ADR-015](../../prds/07_governance/adr_015_group_achievement_points.md)): реализована (2026-10-24), флаг `features.achievements`; smoke — [`P15_tasks.md`](./tasks/P15_tasks.md) (CU7). **P23** — подтверждаемые достижения и разовые события ([`P23_tasks.md`](./tasks/P23_tasks.md), [ADR-016](../../prds/07_governance/adr_016_confirmable_achievements_and_events.md)): реализована (2026-11-02), флаг `features.achievements`. **P24** — UX-правки проверки ДЗ (сброс ошибки присутствия, Enter, модальный диалог несохранённых изменений, плотная раскладка), компактные кнопки, toast справа снизу, сворачиваемый сайдбар и контейнер 1600 по центру, дата рождения у учителя и дни рождения в календаре ([`P24_tasks.md`](./tasks/P24_tasks.md), [ADR-017](../../prds/07_governance/adr_017_shell_container_toast_buttons.md)): документы и прототип готовы, реализация не начата. Номера P23 и P24 совпадают с рабочими ветками; фаз P16…P22 в документах нет. Импорт данных из старого приложения — вне проекта (владелец).

## Порядок чтения для фазы

1. [`P{N}_tasks.md`](./tasks/) — чек-лист и commit units.
2. [`P{N}_phase_description.md`](./phases_tasks_descriptions/) — DoD, smoke, бюджет контекста (≤ 8 документов).
3. Контракты и specs, на которые ссылаются задачи (`§`).
4. Правила `.cursor/rules/*.mdc` затрагиваемой области.

## Фазы реализации

| Фаза | Тема | Описание | Задачи |
|------|------|----------|--------|
| P01 | Фундамент: данные, вход, оболочка, регистрация и доступ | [P01](./phases_tasks_descriptions/P01_phase_description.md) | [P01](./tasks/P01_tasks.md) |
| P02 | Учебный год, группы, ученики, настройки | [P02](./phases_tasks_descriptions/P02_phase_description.md) | [P02](./tasks/P02_tasks.md) |
| P03 | Уроки, золотые стихи, календарь | [P03](./phases_tasks_descriptions/P03_phase_description.md) | [P03](./tasks/P03_tasks.md) |
| P04 | Проверка домашних заданий | [P04](./phases_tasks_descriptions/P04_phase_description.md) | [P04](./tasks/P04_tasks.md) |
| P05 | Кирпичики, рейтинг, аналитика | [P05](./phases_tasks_descriptions/P05_phase_description.md) | [P05](./tasks/P05_tasks.md) |
| P06 | Журнал, запросы на удаление, локализация | [P06](./phases_tasks_descriptions/P06_phase_description.md) | [P06](./tasks/P06_tasks.md) |
| P07 | Переходный период согласий и prod-готовность | [P07](./phases_tasks_descriptions/P07_phase_description.md) | [P07](./tasks/P07_tasks.md) |
| P08 | Аналитика по учебным годам | [P08](./phases_tasks_descriptions/P08_phase_description.md) | [P08](./tasks/P08_tasks.md) |
| P09 | Фиксы соответствия UI прототипу | [P09](./phases_tasks_descriptions/P09_phase_description.md) | [P09](./tasks/P09_tasks.md) |
| P10 | Визуальный дрейф UI (замеры по матрице) | — (см. [P10_tasks](./tasks/P10_tasks.md) Purpose) | [P10](./tasks/P10_tasks.md) |
| P11 | Панель оценок сводной таблицы и тип карточки аналитики | [P11](./phases_tasks_descriptions/P11_phase_description.md) | [P11](./tasks/P11_tasks.md) |
| P12 | Достижения и штрафы (волна 1, флаг `features.achievements`) | [P12](./phases_tasks_descriptions/P12_phase_description.md) | [P12](./tasks/P12_tasks.md) |
| P13 | Семьи и родители (волна 2, флаг `features.parents`) | [P13](./phases_tasks_descriptions/P13_phase_description.md) | [P13](./tasks/P13_tasks.md) |
| P14 | Редизайн v2: шрифт, шкала, оболочка, контролы | [P14](./phases_tasks_descriptions/P14_phase_description.md) | [P14](./tasks/P14_tasks.md) |
| P15 | Баллы достижений и штрафов по группам ([ADR-015](../../prds/07_governance/adr_015_group_achievement_points.md)) | [P15](./phases_tasks_descriptions/P15_phase_description.md) | [P15](./tasks/P15_tasks.md) |
| P23 | Подтверждаемые достижения и разовые события ([ADR-016](../../prds/07_governance/adr_016_confirmable_achievements_and_events.md)) | [P23](./phases_tasks_descriptions/P23_phase_description.md) | [P23](./tasks/P23_tasks.md) |
| P24 | UX-правки проверки ДЗ, оболочка, кнопки, toast, дни рождения ([ADR-017](../../prds/07_governance/adr_017_shell_container_toast_buttons.md)) | [P24](./phases_tasks_descriptions/P24_phase_description.md) | [P24](./tasks/P24_tasks.md) |
| P25 | Понятный интерфейс: термины, подсказки, форматы, устойчивые страницы, «Смотреть как» ([ADR-018](../../prds/07_governance/adr_018_ui_terminology_and_term_hints.md)) | [P25](./phases_tasks_descriptions/P25_phase_description.md) | [P25](./tasks/P25_tasks.md) |
| P26 | Меню предпросмотра, журнал на языке пользователя, единые форматы, остатки экранов, пул БД ([ADR-019](../../prds/07_governance/adr_019_view_as_menu_and_db_pool.md)) | [P26](./phases_tasks_descriptions/P26_phase_description.md) | [P26](./tasks/P26_tasks.md) |
| P27 | Подсказки «?» везде, журнал без UUID и дублей, русские пояса, склонения ([ADR-020](../../prds/07_governance/adr_020_term_hints_everywhere_and_audit_polish.md)) | [P27](./phases_tasks_descriptions/P27_phase_description.md) | [P27](./tasks/P27_tasks.md) |
| P29 | Адаптивность оболочки (сайдбар с `xl`), шкала интервалов, поля 40,5 / 36 px, таблицы в обёртке, «воздух», правила «?» ([ADR-022](../../prds/07_governance/adr_022_responsive_shell_spacing_and_density.md)) | [P29](./phases_tasks_descriptions/P29_phase_description.md) | [P29](./tasks/P29_tasks.md) |
| P30 | Баллы событий по выбору учителя, два новых события, отзыв своей выдачи ([ADR-023](../../prds/07_governance/adr_023_event_points_range_and_teacher_revoke.md)) | [P30](./phases_tasks_descriptions/P30_phase_description.md) | [P30](./tasks/P30_tasks.md) |

Нумерация фаз реализации (P01…P15, P23…P27, P29, P30) не совпадает с промптами bootstrap (P0…P6).

## Контракты

| Контракт | Назначение |
|----------|------------|
| [`monorepo_boundaries_contract.md`](./contracts/monorepo_boundaries_contract.md) | Пакеты, слои, `MutationResult`, коды отказов |
| [`access_requests_and_roles_contract.md`](./contracts/access_requests_and_roles_contract.md) | Регистрация, заявки, роли |
| [`school_year_and_groups_contract.md`](./contracts/school_year_and_groups_contract.md) | Год, группы, ученики, зачисление, согласия; дата рождения и дни рождения в календаре (P24) |
| [`homework_check_contract.md`](./contracts/homework_check_contract.md) | Уроки, проверка ДЗ, баллы |
| [`bricks_ledger_contract.md`](./contracts/bricks_ledger_contract.md) | Кирпичики |
| [`change_log_contract.md`](./contracts/change_log_contract.md) | Журнал изменений, action-коды |
| [`deletion_requests_contract.md`](./contracts/deletion_requests_contract.md) | Запросы на удаление |
| [`bible_seed_contract.md`](./contracts/bible_seed_contract.md) | Загрузка Библии, нумерация |
| [`analytics_year_snapshots_contract.md`](./contracts/analytics_year_snapshots_contract.md) | Снимки итогов учебного года, пороги, год по умолчанию (P08) |
| [`achievements_and_penalties_contract.md`](./contracts/achievements_and_penalties_contract.md) | Достижения и штрафы, пересчёт, флаг (P12) |
| [`achievement_group_points_contract.md`](./contracts/achievement_group_points_contract.md) | Баллы достижений и штрафов по группам (P15) |
| [`achievement_suggestions_contract.md`](./contracts/achievement_suggestions_contract.md) | Предложения достижений, подтверждение учителем, карточка родителя (P23) |
| [`families_and_parents_contract.md`](./contracts/families_and_parents_contract.md) | Семьи, роль родителя, согласие, дайджест без почты (P13) |

## Specs

| Spec | Назначение |
|------|------------|
| [`global_shell_spec.md`](./specs/global_shell_spec.md) | Оболочка и навигация |
| [`access_and_registration_spec.md`](./specs/access_and_registration_spec.md) | Вход, регистрация, профиль |
| [`homework_check_flow_spec.md`](./specs/homework_check_flow_spec.md) | Экраны проверки и сводной таблицы |
| [`analytics_screens_spec.md`](./specs/analytics_screens_spec.md) | Аналитика группы, ученика, школа (W9-07); v1.2 — по учебным годам (P08) |
| [`design_system_lab_spec.md`](./specs/design_system_lab_spec.md) | Каталог компонентов `/design-system` |
| [`achievements_screens_spec.md`](./specs/achievements_screens_spec.md) | Экраны достижений и штрафов; сверка с прототипом (P12) |
| [`families_and_parents_screens_spec.md`](./specs/families_and_parents_screens_spec.md) | Экраны семьи и родителя; сверка с прототипом (P13) |
| [`prototype_class_parity_spec.md`](./specs/prototype_class_parity_spec.md) | Сопоставление классов прототипа и UI-компонентов; протокол и скрипт сверки (P14) |

Остальные specs W9 на lean **не создаются** (W9-03, W9-05, W9-06, W9-08): требования тех экранов — в контрактах и описаниях фаз. Созданы W9-09 (P12) и W9-10 (P13).

## Guides

| Guide | Назначение |
|-------|------------|
| [`local_dev_setup.md`](./guides/local_dev_setup.md) | Локальная разработка |
| [`neon_prisma_migrations_guide.md`](./guides/neon_prisma_migrations_guide.md) | Neon и Prisma |
| [`vercel_deploy_guide.md`](./guides/vercel_deploy_guide.md) | Деплой |
| [`migration_runbook.md`](../../prds/06_operations/migration_runbook.md) | Миграции схемы и откат |

## Что вне проекта

Перенос данных из действующего приложения реализует владелец (решение 2026-10-11); требования совместимости — [`P07_phase_description.md`](./phases_tasks_descriptions/P07_phase_description.md) §Совместимость.
