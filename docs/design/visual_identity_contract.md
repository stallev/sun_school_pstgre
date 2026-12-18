# Visual identity contract (UX-03) — Sunday School

**Тип:** UX Contract  
**Статус:** Canonical  
**Версия:** 2.6  
**Дата:** 2026-11-13  
**Волна:** W2-03 (v2.0 — W12, P14; v2.1 — P24, ADR-017)  
**Зависит от:** [`sunday_school_prototype.html`](../prototypes/sunday_school_prototype.html) (token dump и `@theme static` в `<head>`), [`typography_text_guidelines.md`](../guidelines/typography_text_guidelines.md), [`ai_semantics_a11y_guidelines.md`](../guidelines/react/ai_semantics_a11y_guidelines.md), [`canonical_routes.md`](./canonical_routes.md), [`adr_014_app_redesign_v2.md`](../prds/07_governance/adr_014_app_redesign_v2.md), [`adr_017_shell_container_toast_buttons.md`](../prds/07_governance/adr_017_shell_container_toast_buttons.md), [`adr_022_responsive_shell_spacing_and_density.md`](../prds/07_governance/adr_022_responsive_shell_spacing_and_density.md)  
**Связанные документы:** [`responsive_navigation_contract.md`](./responsive_navigation_contract.md), [`prototype_route_mapping.md`](./prototype_route_mapping.md), [`redesign_v2_ui_spec.md`](./redesign_v2_ui_spec.md), [`prototype_class_parity_spec.md`](../implementation/mvp/specs/prototype_class_parity_spec.md), [`architecture_master_index.md`](../prds/architecture_master_index.md)  
**Проверено по:** Tailwind CSS v4.3 (`@theme`, `@theme inline`, `@theme static`) — tailwindcss.com/docs/theme через WebFetch, 2026-10-10; shadcn/ui theming (CSS-переменные `:root` / `.dark`, `@theme inline`, имена токенов) — ui.shadcn.com/docs/theming, 2026-10-10. Контраст рассчитан по формуле WCAG 2.1 (относительная яркость sRGB), 2026-10-10; v2.0 пары цветов не меняет. Source Sans 3 — fonts.google.com/specimen/Source+Sans+3 (variable, latin + cyrillic), 2026-10-24. Context7 недоступен.

---

## 1. Purpose

Единый визуальный канон: токены, типографика, формы, рецепты компонентов и правила доступности. Источник токенов — прототип (visual reference); этот контракт переводит их в нормы для `globals.css`, Design System Lab (P6) и review UI-кода. Читают: исполнитель P6, авторы UI-задач, reviewer.

## 2. Scope / Out of scope

**В scope:** цвет, типографика, радиусы, глубина, движение, рецепты базовых компонентов, shadcn-mapping, контраст.  
**Вне scope:** раскладка и навигация — [UX-02](./responsive_navigation_contract.md); состояния экранов и формы — UX-05 / UX-06 (W7); тёмная тема (вне MVP).

## 3. Decisions

| # | Решение | Причина |
|---|---------|---------|
| D-1 | Палитра — **Slate Cobalt**: слэйтовые нейтрали + кобальт | Прототип владельца; действующее приложение |
| D-2 | ~~Шрифты: Alegreya (display) и Alegreya Sans (body)~~ — **superseded v2.0 (ADR-014 R-1)**: **Alegreya** (display: заголовки, крупные числа, тексты стихов) и **Source Sans 3** (body) | Alegreya Sans имеет низкий x-height — основной текст читался мелко; Source Sans 3 поддерживает кириллицу, веса 400–700, тон близок к Alegreya Sans. Максимум два семейства |
| D-3 | В `globals.css` токены задаются как CSS-переменные и мапятся через `@theme inline` (схема shadcn); прототипная запись `@theme static` — временная | Контракт P1; shadcn-компоненты ожидают семантические имена |
| D-4 | Тёмной темы нет — **вне MVP**; `.dark` не создаётся | Решение владельца (P1) |
| D-5 | ~~Базовый кегль 17 px (`html { font-size: 106.25% }`)~~ — **superseded v2.0 (ADR-014 R-2)**: **18 px** (`html { font-size: 112.5% }`), размеры — в `rem`; пол метаданных `text-sm` = 15.75 px | Читаемость; аудит 2026-10-24: 70% текста стояло на 12.75–15.9 px |
| D-6 | Основная кнопка — заливка `cobalt-ink` (6.70:1), hover — новый токен `cobalt-deep` | Решение владельца 2026-10-10; AA для текста кнопки |
| D-7 | Границы полей и чипов выбора — `muted` (4.76:1) | Решение владельца: нетекстовый контраст ≥ 3:1 |
| D-8 | Баннер ошибки: иконка `danger`, жирный заголовок, текст `ink` на `danger-soft` | Решение владельца; контраст текста 14.61:1 |
| D-9 | Шкала высот контролов (**v2.6, ADR-022 §4.3**): поле `Input` / `Select` / `DateField` — `h-9` (40,5 px), компактное — `h-8` (36 px, фильтры и таблицы), `touch` `h-11` (49,5 px; цель касания ≥ 44 px, только основное действие и нижняя панель на < `md`); токены `--control-h`, `--control-h-compact`, `--control-h-touch`. Прежний `default` `h-10` (45 px) упразднён. Минимум интерактивного элемента — 36 px (`h-8`); ссылка внутри текста исключена. Кнопка рядом с полем наследует высоту поля | Аудит 2026-11-13 (D-28): поля 45 px раздувают формы, кнопка и поле на одной линии расходятся |
| D-10 | Выбранный чип и сегмент — `border-cobalt-ink bg-cobalt-soft font-bold text-cobalt-ink`; solid `ink` как «выбрано» запрещён (ADR-014 R-5) | Аудит: два вида выбранного на разных экранах |
| D-11 | Бюджет акцента: `cobalt-ink` — основная кнопка, текущий пункт, ссылки в прозе, главная цифра экрана; имена в таблицах и числа календаря — `ink` (ADR-014 R-10) | Аудит: акцент размазан по именам рейтинга и числам календаря |
| D-12 | Программный фокус `main#main` без рамки; `:focus-visible` на интерактиве сохраняется (ADR-014 R-9) | Аудит: 2 px cobalt-рамка вокруг страницы после каждой навигации |
| D-13 | Нативные `select`, `checkbox`, `date` в продуктовом UI запрещены (ADR-014 R-7) | Аудит: системный вид, `mm/dd/yyyy` при русском интерфейсе |
| D-14 | **Единый компактный размер кнопок** (P24, ADR-017): `Button` (`default`, `outline`, `ghost`, `destructive`), чипы, сегменты `SegmentedControl` и кнопки `ScorePad` / `ScoreSelector` — `h-9 px-3 text-base rounded-lg`, ширина по содержимому (`w-auto`), как кнопка «Выдать» в списке выдачи кирпичиков. Крупнее — только `touch` (`h-11`, ≥ 44 px) на < `md` для главного действия формы и кнопок нижней панели. Кнопка в одной строке с полем ввода **наследует высоту поля** (`h-9` или `h-8` в компактном ряду; `size="field"` `h-10` упразднён, ADR-022 §4.3, F14 UX-06). Иконка — `size="icon"` `size-9` | Аудит P24: кнопки 40–50 px и сегменты на всю ширину карточки занимали экран проверки ДЗ; одна кнопка «Выдать» читалась лучше |
| D-15 | **Toast** (P24, ADR-017): success — `bg-ok-soft border border-ok text-ink` + иконка `CircleCheck` `text-ok`; error — `bg-danger-soft border border-danger text-ink` + иконка `CircleAlert` `text-danger`; нейтральный — `bg-surface border-line`; 2000 мс; ≥ `lg` справа снизу, < `lg` сверху | Пользователь не отличал успех от ошибки; тёмный toast по центру снизу перекрывал полосу действий |
| D-16 | **Лидер урока** (P24): ученик(и) с наибольшим итогом за урок — строка/элемент списка `bg-gold-soft`, иконка `Trophy` `text-gold-ink`, левая граница `border-l-4 border-gold`, `sr-only` «Лучший результат урока»; цвет никогда не единственный признак; `ink`/`ink-2` на `gold-soft` ≥ 6.6, а `ok` / `danger` / `muted` / `amber-ink` на `gold-soft` дают 4.15–4.38 (< 4.5), поэтому внутри строки лидера не используются; применяется на проверке, сводной таблице и ведомости | Учителю нужно сразу видеть лучший результат урока, не сравнивая числа |
| D-17 | **Подсказка термина `TermHint`** (P25, ADR-018): иконка `CircleHelp` `size-4` `text-muted` в кнопке `h-9 w-9` (область касания ≥ 44 px на < `md` через `after:`), `aria-label` = «Что значит «термин»?» (P26); по клику / Enter — popover (у правого края окна раскрывается влево — `align="end"`, P26) `bg-surface border border-line shadow-float rounded-lg p-3 text-base`, ширина `min(20rem, 100vw - 2rem)`, 1–2 предложения (≤ 200 знаков), Esc и клик вне закрывают; фокус возвращается на кнопку; без анимации при `motion-reduce`. Не заменяет подпись и не несёт единственный смысл. На экранах используется только через `TermLabel` / `TermHeader` (P27, ADR-020): слово (`term`) всегда видно рядом со значком; прямой импорт `TermHint` запрещён |
| D-18 | **Форматы** (P25, ADR-018): процент — целое с `%`; дробные — запятая по локали (`@/lib/i18n/format`); баллы — «значение из максимума»; дата — «4 окт. 2026»; сравнение — «+1% к прошлому году» и «+0,1 к прошлому году» (один шаблон для всех метрик, P26); прогресс — «10 из 30»; ISO-даты и `toFixed` в UI запрещены |
| D-19 | **Правила размещения «?»** (P27, ADR-020 §4 п. 2–3): (а) слово, которое учитель или администратор не употребляет в обычной речи, получает «?»; (б) у вычисляемой цифры подсказка отвечает «что считаем, по кому, за какой период»; (в) у необратимой или массовой кнопки подсказка объясняет последствия рядом с кнопкой (диалог подтверждения остаётся); (г) у неактивного элемента причина — по нажатию (вариант `reason`), `title` — только дополнение; (д) текст ≤ 3 строк (определение · «Как считается» · пример или «Подробнее»), ≤ 200 знаков, не повторяет подпись; (е) в таблицах и заголовках колонок popover открывается вверх (`TermHeader`), в абзацах — вниз, у правого края — влево; **(ж, v2.6 ADR-022 §4.7)** один смысл — один раз на экран: в таблицах значок только в шапке, в списках карточек — у первой карточки, не в каждой строке; **(з)** значок стоит после слова, не после значения, кнопки или двоеточия, `TermLabel` двоеточий не добавляет, значок не меняет высоту строки (`inline`, `1em`, `align-middle`) и не стоит внутри кнопки; **(и)** нет дубля подписи и кнопки («Закрыть год ?» + «Закрыть год»); `aria-label` и словарь не содержат `{` `}` (тест) |

## 4. Токены цвета

Имена `--color-*` — прототипные; целевое семантическое имя — для `globals.css` (shadcn).

| Токен | Hex | Семантическая роль (целевая) | Назначение |
|-------|-----|------------------------------|------------|
| `paper` | `#F8FAFC` | `background` | Фон страницы |
| `surface` | `#FFFFFF` | `card`, `popover`, `primary-foreground` | Карточки, поля, текст на `primary` |
| `ink` | `#0F172A` | `foreground` | Основной текст |
| `ink-2` | `#475569` | `secondary-foreground` | Второстепенный текст |
| `muted` | `#64748B` | `muted-foreground` | Подписи, метаданные |
| `line` | `#E2E8F0` | `border` | Разделители, границы карточек |
| `line-strong` | `#CBD5E1` | `input` | Границы полей и контурных кнопок |
| `cobalt` | `#3370FF` | `ring` | Фокус, декоративные акценты, графики; **не текст** |
| `cobalt-ink` | `#1D4ED8` | `primary`, `accent-foreground` | Заливка основной кнопки, ссылки, текст на `cobalt-soft` |
| `cobalt-deep` | `#1E40AF` | `primary` (hover) | Hover основной кнопки |
| `cobalt-soft` | `#EBF1FF` | `accent` | Активный пункт, выделение |
| `ruby`, `ruby-soft` | `#0F172A`, `#F1F5F9` | — (совпадает с `ink` / фоном) | В прототипе не обязательны; не переносить |
| `amber`, `amber-ink`, `amber-soft` | `#F59E0B`, `#B45309`, `#FEF3C7` | `warning` (custom) | Внимание, правка |
| `edit` | `#F97316` | — | Маркер «исправлено» (только не-текст) |
| `ok`, `ok-soft` | `#15803D`, `#DCFCE7` | `success` (custom) | Успех |
| `warn`, `warn-soft` | `#B45309`, `#FEF9C3` | `warning` (custom) | Предупреждение |
| `danger`, `danger-soft` | `#DC2626`, `#FEE2E2` | `destructive` | Ошибка, удаление |
| `penalty`, `penalty-soft` | `#1E3A8A`, `#E0E7FF` | `penalty` (custom, post-MVP) | Штрафы (тёмно-синий, не красный) |
| `bronze`, `silver`, `gold` | `#EA580C`, `#94A3B8`, `#EAB308` | `tier-1..3` (custom, post-MVP) | Уровни достижений; `gold` с P24 также акцент лидера урока (D-16) |
| `gold-soft`, `gold-ink` | `#FDF0B8`, `#854D0E` | `gold-soft`, `gold-ink` (custom, P24) | Фон строки и текст/иконка лидера урока (D-16); не путать с `amber-soft` («правка», «позже») |
| `series-1..3` | `#3370FF`, `#EA580C`, `#0D9488` | `chart-1..3` | Графики |

**MUST:** цвет в компонентах задаётся только токеном; hex и `rgb()` в коде компонентов запрещены. Красный — только ошибки и удаление (штрафы — `penalty`).

## 5. Контраст (WCAG 2.1 AA)

Порог: 4.5:1 для обычного текста, 3:1 для крупного (≥ 24 px или ≥ 18.66 px bold) и для границ/иконок интерфейса (1.4.11).

| Пара (текст / фон) | Отношение | Вердикт |
|--------------------|----------:|---------|
| `ink` / `paper` | 17.06 | ✔ |
| `ink` / `surface` | 17.85 | ✔ |
| `ink-2` / `surface` | 7.58 | ✔ |
| `ink-2` / `paper` | 7.24 | ✔ |
| `muted` / `surface` | 4.76 | ✔ (запас мал) |
| `muted` / `paper` | 4.55 | ✔ (запас мал) |
| `cobalt-ink` / `cobalt-soft` | 5.92 | ✔ |
| `ok` / `surface` | 5.02 | ✔ |
| `ok` / `ok-soft` | 4.57 | ✔ (запас мал) |
| `warn` / `warn-soft` | 4.68 | ✔ |
| `amber-ink` / `amber-soft` | 4.51 | ✔ (запас мал) |
| `ink` / `gold-soft` (D-16) | 15.59 | ✔ |
| `ink-2` / `gold-soft` (D-16) | 6.62 | ✔ |
| `gold-ink` / `gold-soft` (D-16) | 5.98 | ✔ |
| `cobalt-ink` / `gold-soft` (ссылка в строке лидера) | 5.85 | ✔ |
| `gold` / `surface` (только декор: граница строки лидера) | 1.92 | ✘ не текст — рядом иконка и текст |
| `danger` / `surface` | 4.83 | ✔ |
| `penalty` / `penalty-soft` | 8.41 | ✔ |
| `surface` / `penalty` | 10.36 | ✔ |
| `surface` / `cobalt-ink` | 6.70 | ✔ |
| `surface` / `cobalt-ink` (кнопка `B_PRIMARY`, D-6) | 6.70 | ✔ |
| `surface` / `cobalt-deep` (hover) | 8.72 | ✔ |
| `muted` / `surface` (граница поля, D-7) | 4.76 | ✔ нетекстовый ≥ 3 |
| `ink` / `danger-soft` (текст баннера, D-8) | 14.61 | ✔ |
| `surface` / `cobalt` | **4.28** | ✘ обычный текст — **не использовать** как фон с текстом |
| `cobalt` / `surface` (ссылка, текст) | **4.28** | ✘ — использовать `cobalt-ink` |
| `cobalt` / `paper` | **4.09** | ✘ — использовать `cobalt-ink` |
| `danger` / `danger-soft` | **3.95** | ✘ текст; ✔ только иконка и крупный жирный заголовок |
| `surface` / `bronze` | **3.56** | ✘ обычный текст — подпись уровня текстом `ink` |
| `line-strong` / `surface` | **1.48** | ✘ как граница поля — **не использовать**; допустим для контурной кнопки с текстом и разделителей |
| `edit` / `surface` (маркер) | **2.80** | ✘ нетекстовый — только вместе с текстовой меткой |

**Правила (решения владельца 2026-10-10):**
1. `cobalt` как цвет **текста** запрещён; ссылки и акценты — `cobalt-ink`.
2. Основная кнопка — `bg-cobalt-ink text-surface hover:bg-cobalt-deep` (D-6); `bg-cobalt` с белым текстом запрещён.
3. Баннер ошибки: иконка `danger`, заголовок жирный, текст сообщения `ink` на `danger-soft` (D-8); сообщение `danger` на `surface` допустимо.
4. Граница поля, текстовой области и чипа выбора — `muted` (D-7); `line-strong` — только контурные кнопки с текстом и разделители.
5. Маркер `edit` — только вместе с текстовой меткой; сам по себе информацию не несёт.

Прототип приведён к этим правилам (кнопка, граница полей, токен `cobalt-deep`).

## 6. Типографика

База — 18 px (`html { font-size: 112.5% }`, D-5 v2.0). Размеры — в `rem`; px ниже — при базе 18.

| Роль | Класс | Размер | Примечание |
|------|-------|--------|------------|
| Заголовок страницы (`h1`) | `font-display text-[1.75rem] sm:text-[2.125rem] font-medium leading-[1.1] tracking-[-0.01em]` | 31.5 → 38.25 px | Один на экран |
| Заголовок секции (`h2`) | `font-display text-[1.25rem] font-medium leading-snug` | 22.5 px | `H2` |
| Крупное число | `font-display text-3xl tabular-nums` | 33.75 px | Счётчики, баллы |
| Основной текст, подписи полей, ячейки таблиц, пункты меню | `text-base` (`font-body`), `leading-normal` (1.5) | 18 px | Всё содержимое `<main>` по умолчанию |
| Подпись под значением, подсказка, метаданные | `text-sm text-muted` | 15.75 px | **Пол кегля.** `muted` / `ink-2` |
| Кнопка, чип, сегмент | `text-base font-medium` | 18 px | Было `text-[0.9375rem]` |
| Бейдж, счётчик | `text-xs font-medium` | 13.5 px | **Единственное** место `text-xs` (`Badge`, `CountBadge`) |
| Текст стиха | `font-display italic text-base` | 18 px | Alegreya курсив |

**MUST:**
- числа в таблицах и счётчиках — `tabular-nums`; русские и английские тексты — запас +30 % по ширине (ЛК-8); заголовки — через атом `Heading`, не сырой `h1` с классами;
- в содержимом `<main>` нет `text-xs` и произвольных `text-[…rem]` меньше `0.875rem`; `text-sm` — только подпись под значением, подсказка, метаданные строки (ADR-014 R-3);
- интерактивные элементы и ячейки таблиц — не меньше `text-base`.

**Контраст и размер.** Порог «крупного текста» WCAG (≥ 24 px либо ≥ 18.66 px жирным) не достигается ни одним размером тела; для всего текста действует 4.5:1 (§5). Пары цветов v2.0 не менялись.

## 7. Форма и глубина

| Элемент | Правило |
|---------|---------|
| Поля, `Select`, `DateField` | `rounded-lg`; высота — шкала D-9 (v2.6): `h-9` по умолчанию (40,5 px), `h-8` компактное (36 px, фильтры и таблицы), `h-11` на мобильном рядом с `touch`-кнопкой. Соседние контролы одного ряда одной высоты, верхние края совпадают ±1 px |
| Кнопки, чипы, сегменты, кнопки шкалы | `rounded-lg h-9 px-3`, ширина по содержимому (D-14, P24); `touch` `h-11` — только главное действие и нижняя панель на < `md`; рядом с полем — высота поля (`h-9` / `h-8`), отдельного размера нет |
| Контейнер страницы | `max-w-[1600px] mx-auto` (**по центру** области `main`), боковой отступ `--space-page-x` (16,2 / 24,3 / 32,4 px; v2.6, прежние `px-4 sm:px-6 lg:px-8` = 18 / 27 / 36 px заменены); тот же контейнер у правой части шапки (ADR-017, отменяет «влево» ADR-014 R-4). Узкая страница — `PageSection width="form"` (`max-w-3xl`, 48rem) или `"wide"` (`max-w-5xl`, 64rem) внутри контейнера, по его левому краю; экраны `(auth)` используют свою рамку `AuthScreen` |
| Сайдбар | **v2.6 (ADR-022 §4.1):** `< lg` — drawer; `lg` (1024–1279) — rail по умолчанию; `xl+` (≥ 1280) — развёрнут по умолчанию; cookie `sidebar_collapsed` приоритетнее умолчания. Развёрнут `w-64` (16rem = 288 px при базе 18), свёрнут (rail) `w-16` (4rem) — только иконки `size-5` в строке `h-10 w-10`, tooltip и `aria-label` (P24, ADR-017); `border-r border-line bg-surface`, высота `100dvh` минус шапка, прокрутка внутри; строка пункта развёрнутого сайдбара `min-h-10 rounded-lg px-3 py-1.5 text-base leading-tight` (длинная подпись переносится на вторую строку, не усекается) |
| Карточки | `rounded-xl border border-line bg-surface`; без тени |
| Bottom-sheet | `rounded-t-2xl`, `max-h-[92dvh]`, нижний отступ `env(safe-area-inset-bottom)` |
| Выпадающие панели | `rounded-xl border border-line` + одна тень `shadow-[0_10px_30px_rgba(15,23,42,0.12)]` |
| Иконки | `size-4` / `size-5`, `stroke-width 1.75`, декоративные — `aria-hidden` |

Глубина — границами, не тенями; тень только у плавающих панелей (dropdown, toast).

## 7а. Spacing scale (v2.6, ADR-022 §4.2)

Токены в `:root` (в `rem` = px/18), маппинг в `@theme inline` как `--spacing-*` (утилиты `gap-hint`, `gap-chip`, `p-card`, `py-section`, `px-page`).

| Токен | rem | px при корне 18 | Где |
|-------|-----|-----------------|-----|
| `--space-hint` | 0.45rem | 8,1 | слово → значок «?», иконка → текст в кнопке |
| `--space-label` | 0.35rem | 6,3 | подпись → поле |
| `--space-chip` | 0.45rem | 8,1 | цепочка чипов, табов, кнопок (обе оси) |
| `--space-stack` | 0.9rem | 16,2 | блоки внутри карточки, поля формы, цепочка → цепочка |
| `--space-card` | 0.9rem / 1.35rem (`md+`) | 16,2 / 24,3 | карточка → карточка, `padding` карточки |
| `--space-card-sm` | 0.65rem | 11,7 | `padding` компактной карточки записи в мобильных списках (кирпичики, таблица урока) |
| `--space-section` | 1.8rem / 2.2rem (`md+`) | 32,4 / 39,6 | секция → секция |
| `--space-page-x` | 0.9 / 1.35 / 1.8rem | 16,2 / 24,3 / 32,4 | боковой отступ контейнера (mobile / `md` / `lg+`) |

**Правила.** (1) В product-коде запрещены сырые `gap-*`, `space-x/y-*`, `p*-*` из шкалы Tailwind — только токены (ESLint, исключения `components/ui/**` и `design-lab/**`). (2) Форма — 12-колоночная сетка `gap-x-stack gap-y-stack`; подпись `min-h-5`, значок «?» не меняет её высоту. (3) Сетки карточек — `items-start`; чекбоксы и чипы — в строку с переносом, шаг ≤ 36 px; вторичные кнопки по ширине содержимого; пустое состояние `p` ≤ 24 px. (4) Широкое содержимое (таблицы, шкалы, графики, `pre`) — в обёртке `overflow-x-auto min-w-0`, страница не растягивается; списки и журнал до `lg` — карточки. (5) Заголовок страницы не сжимается панелью действий: панель переносится под заголовок, пока ширина контента < 960 px.

## 8. Рецепты компонентов

| Компонент | Рецепт (прототип) | shadcn |
|-----------|-------------------|--------|
| Кнопка основная | `BTN` (`h-9 px-3 text-base font-medium rounded-lg`, ширина по содержимому, D-14) + `bg-cobalt-ink text-surface hover:bg-cobalt-deep` (D-6); на < `md` главное действие — `touch` `h-11` | `Button` `default` (размеры `default` = `h-9`, `compact` = `h-8`, `touch`, `icon`; `field` упразднён в v2.6) |
| Кнопка контурная | `border border-line-strong bg-surface text-ink hover:bg-paper` | `Button` `outline` |
| Кнопка текстовая | `text-ink hover:bg-line/60` | `Button` `ghost` |
| Кнопка опасная | `border border-danger/60 text-danger hover:bg-danger-soft`; заливка `bg-danger text-surface` — только в `ConfirmDialog` (R-11) | `Button` `destructive` / `destructive-solid` |
| Кнопка штрафа (post-MVP) | `bg-penalty text-surface` | custom |
| Поле | `h-9 w-full rounded-lg border border-muted bg-surface px-3 text-base focus:border-cobalt-ink` + `label` над полем (`min-h-5 mb-label text-base font-medium`; значок «?» в подписи `inline`, не раздувает строку); компактное — `h-8` | `Input`, `Label` |
| Select | Триггер как поле: `h-9 w-full rounded-lg border border-muted bg-surface px-3 text-base`, справа шеврон `size-4 text-muted`; панель `DD_PANEL`, пункт `h-9 rounded-lg px-2.5 text-base`, выбранный `bg-cobalt-soft text-cobalt-ink` (D-13) | `Select` |
| Checkbox | `size-5 rounded border border-muted bg-surface`; выбран `border-cobalt-ink bg-cobalt-ink`, галочка `text-surface`; подпись `text-base` рядом, область касания ≥ 44 px | `Checkbox` |
| DateField | Как поле, `inputmode="numeric"`, ввод `ДД.ММ.ГГГГ` / ISO по локали из `lib/i18n/format.ts`, справа кнопка-иконка календаря `size-10`; панель календаря `DD_PANEL` | `DateField` (+ `Popover`) |
| Чип / сегмент | Невыбранный `h-9` (в компактном ряду `h-8`) `rounded-lg border border-input bg-surface px-3 text-base hover:border-ink-2` (D-14; зазор в цепочке `gap-chip`; сегменты по ширине содержимого, не на ширину карточки — режим `fit`); выбранный `border-cobalt-ink bg-cobalt-soft font-bold text-cobalt-ink` (D-10); `role="radio"` / `aria-pressed` | `SegmentedControl` (режимы `radio`, `toggle`) |
| Карточка | `rounded-xl border border-line bg-surface p-card` (16,2 / 24,3 px, v2.6); пустое состояние `p` ≤ 24 px | `Card` |
| Пункт сайдбара | `min-h-10 rounded-lg px-3 py-1.5 text-base leading-tight text-ink hover:bg-line/60`; текущий `bg-cobalt-soft font-bold text-cobalt-ink` + `aria-current="page"`; заголовок группы `px-3 pt-4 pb-1 text-sm font-medium text-muted`. Rail (P24): `h-10 w-10 justify-center`, только иконка, `aria-label` + tooltip; бейдж — точка `size-2 bg-cobalt-ink` на иконке | `SidebarNav` |
| Меню (drawer) | панель слева `w-[min(20rem,86vw)]`, `bg-surface`, затемнение `bg-ink/40` | `Sheet` |
| Диалог | bottom-sheet `bg-surface`, затемнение `bg-ink/45`, `role="dialog" aria-modal` | `Dialog` / `Drawer` |
| Toast | D-15: success `bg-ok-soft border-ok text-ink` + `CircleCheck`; error `bg-danger-soft border-danger text-ink` + `CircleAlert`; нейтральный `bg-surface border-line`; `rounded-lg shadow-float`; **2000 мс** (`PRODUCT_TOAST_DURATION_MS`; прежнее «2.8 с» было дрейфом); ≥ `lg` справа снизу, < `lg` сверху; `role="status"`, ошибки `aria-live="assertive"` | `Sonner` (`ProductToaster`) |
| Бейдж-ссылка на стих | `rounded-md bg-paper px-1.5 ring-1 ring-line text-sm font-medium` | `Badge` |
| Метр прогресса | трек `bg-line`, заливка `bg-cobalt`, подпись числом | `Progress` |
| Выпадающее меню | `DD_PANEL`, пункты `rounded-lg px-2.5 py-2`, активный `bg-cobalt-soft text-cobalt-ink` | `DropdownMenu` |

Состояния кнопок: `hover`, `active:scale-[0.97]` (не при `motion-reduce`), `focus-visible:outline-2 outline-offset-2 outline-cobalt`, `disabled:opacity-45`.

## 9. Движение и доступность

1. Длительности 100–300 мс, кривая `ease-out-soft` (`cubic-bezier(0.22,1,0.36,1)`).
2. `motion-reduce:` отключает масштабирование и переходы панелей; `reduce-transparency:` убирает размытие шапки.
3. Фокус всегда виден (`focus-visible`), контур `cobalt` 2 px со смещением.
4. Цель касания: на < `md` (сенсорный ввод) — ≥ 44 px: главное действие и нижняя панель — `touch` `h-11`; компактные кнопки `h-9` (40,5 px) и `h-8` (36 px) получают увеличенную область касания (псевдоэлемент `after:-inset-y-1`). На ≥ `md` компактный размер `h-9` допустим для всех кнопок (D-14; WCAG 2.2 SC 2.5.8 — ≥ 24 px).
5. Информация не передаётся только цветом: у статуса есть текст или иконка.
6. Текущий пункт меню — `aria-current="page"`, раскрываемое — `aria-expanded`.

## 10. Rules / anti-patterns

| Принцип | Правило | Anti-pattern |
|---------|---------|--------------|
| Токены | Только токены темы | `bg-[#3370FF]`, `style=""` |
| Утилиты | Только Tailwind-утилиты в разметке | Доменные классы `.lesson-card` |
| Шрифт | `font-display` (Alegreya) для заголовков, чисел-акцентов и текстов стихов, `font-body` (Source Sans 3) для остального | Третий шрифт; Alegreya Sans |
| Кегль | В `<main>` — `text-base`; `text-sm` только метаданные; `text-xs` только `Badge` / `CountBadge` | `text-xs` и `text-[0.75rem]` в таблицах и подписях полей |
| Контролы | `Select`, `Checkbox`, `DateField`, `SegmentedControl` из каталога | Нативные `<select>`, `type="checkbox"`, `type="date"`; ручные кнопки-чипы с `bg-ink` как «выбрано» |
| Контейнер | Один контейнер оболочки `max-w-[1600px] mx-auto` (ADR-017), узкие — `PageSection` | `max-w-*` и `mx-auto` на странице; контейнер, прижатый влево |
| Кнопки | Компактный размер D-14, ширина по содержимому | `w-full` у кнопок на `md+`; кнопки разной высоты в одном ряду; сегменты на ширину карточки |
| Акцент | `cobalt-ink` на действиях, текущем пункте, ссылках в прозе | Cobalt на именах в таблицах и числах календаря |
| Красный | Ошибки и удаление | Штраф или «минус» красным |
| Декор | Без градиентов и эмодзи в интерфейсе | Эмодзи в кнопках |
| Интервалы | Токены §7а (`gap-chip`, `p-card`) | `gap-1/1.5/2/3`, `space-y-*`, `p-4` вне `components/ui/**` |
| Широкое | Таблица, шкала, график, `pre` внутри обёртки `overflow-x-auto min-w-0` | Страница шире окна; `truncate` на имени ученика в заголовке |
| Воздух | `items-start` у сеток карточек, чекбоксы в строку с переносом | Карточка на высоту соседа; вертикальный список чекбоксов с шагом ≥ 40 px |
| Прототип | Эталон внешнего вида, не кода | Копирование JS-шаблонов в приложение |

Реализация каталога компонентов и страницы `/design-system` — [`design_system_lab_spec.md`](../implementation/mvp/specs/design_system_lab_spec.md) (W15).

## 11. Paths (H / N / S)

| Путь | Описание | Исход |
|------|----------|-------|
| **H** | Рецепты §8 воспроизводят экраны прототипа на 390 px и `md` | Сравнение со скриншотом/DOM прототипа без видимых расхождений |
| **N** | Состояния `disabled`, ошибка поля, загрузка | Визуально различимы по тексту/иконке и контрасту ≥ AA |
| **a11y** | Клавиатура и фокус | Все интерактивные элементы достижимы и видимы |
| **S** | — | N/A — контракт визуальный, данные и доступ не затрагивает |
| **Rollback** | Optimistic UI | N/A — правила в UX-04 (W7, не требуется на lean) |

## 12. Acceptance criteria

- [ ] Каждый токен §4 присутствует в token dump прототипа — исход: нет «лишних» и пропущенных значений.
- [ ] В `globals.css` (P6) все токены §4 заданы переменными и доступны как utility (`bg-primary`, `text-muted-foreground`) — исход: `/design-system` показывает палитру.
- [ ] Для каждой используемой пары текст/фон есть значение в §5 — исход: нет пары без числа.
- [ ] Пары со статусом ✘ запрещены правилом §5 — исход: в прототипе и коде нет таких пар (grep `bg-cobalt text-surface`, `border-line-strong` у полей).
- [ ] В коде нет hex и `style=""` — исход: grep и lint пусты.
- [ ] v2.0: `html` 112.5%, `font-body` — Source Sans 3, Alegreya Sans нет в `layout.tsx` и `globals.css` — исход: grep `Alegreya_Sans|Alegreya Sans` пуст вне Change log.
- [ ] v2.0: в содержимом `<main>` computed `font-size` любого текстового узла ≥ 15.75 px, у кнопок, чипов, пунктов меню, ячеек таблиц — 18 px — исход: проверка `getComputedStyle` по 13 экранам (P14 UI-verify).
- [ ] v2.0: нет нативных `<select>`, `type="checkbox"`, `type="date"` в `apps/web/src` — исход: grep пуст (исключения — только Design Lab-витрина «нативный антипример», если есть).
- [ ] v2.0: у соседних контролов одной строки высоты равны; значения только из D-9 — исход: замер `getBoundingClientRect().height`.
- [ ] v2.0: выбранный чип везде D-10 — исход: grep `bg-ink` в компонентах чипов пуст.
- [ ] v2.0: `getComputedStyle(main).outlineStyle === "none"` после навигации; `:focus-visible` на кнопке виден (D-12).
- [ ] v2.0: сверка классов прототипа и компонентов по [`prototype_class_parity_spec.md`](../implementation/mvp/specs/prototype_class_parity_spec.md) — исход: трасса `Parity: N строк, расхождений 0`.
- [ ] v2.1 (P24): `Button` `default` — `h-9 px-3`, без `w-full` на `md+`; сегменты и чипы — `h-9`; toast success / error различаются фоном и иконкой, длительность 2000 мс; контейнер `max-w-[1600px] mx-auto` — исход: тесты `button`, `segmented-control`, `product-toaster` + parity.

- [ ] v2.6 (P29, ADR-022): поле `h-9` (40,5 ±1 px), компактное `h-8` (36 ±1 px), кнопка рядом с полем той же высоты; зазор в цепочке чипов ≥ 8 px; верхние края полей в ряду ±1 px; на 1024 px под контентом ≥ 900 px; `scrollWidth` страницы == `innerWidth` на 360 / 768 / 1024 / 1440; в `aria-label` и словаре нет `{` `}` — исход: замер + тесты.

## 13. Open questions

| ID | Вопрос | Владелец | Блокирует |
|----|--------|----------|-----------|
| — | Вопросы Q-01…Q-03 (кнопка, границы полей, баннер) закрыты решениями владельца 2026-10-10: D-6, D-7, D-8 | — | — |

## 14. Related documents

| Document | Relationship |
|----------|--------------|
| [`responsive_navigation_contract.md`](./responsive_navigation_contract.md) | Оболочка и навигация |
| [`prototype_route_mapping.md`](./prototype_route_mapping.md) | Экран прототипа → маршрут |
| [`typography_text_guidelines.md`](../guidelines/typography_text_guidelines.md) | Enforcement слой для текста |
| [`design_system_lab_spec.md`](../implementation/mvp/specs/design_system_lab_spec.md) | Витрина компонентов (W15) |
| [`adr_014_app_redesign_v2.md`](../prds/07_governance/adr_014_app_redesign_v2.md) | Решения v2.0 (R-1…R-12) |
| [`redesign_v2_ui_spec.md`](./redesign_v2_ui_spec.md) | Что и в каком компоненте менять |
| [`prototype_class_parity_spec.md`](../implementation/mvp/specs/prototype_class_parity_spec.md) | Сопоставление классов прототипа и компонентов |

**Registry:** [`documentation_creation_registry.md`](../meta/documentation_creation_registry.md) — wave W2-03

## 15. Agent notes

- Не «исправлять» значения из прототипа молча: расхождения с AA — через Q-01…Q-03.
- Не вводить `.dark` и тёмные токены.
- Не использовать `cobalt` как цвет текста; ссылки — `cobalt-ink`.
- Нестандартный размер — только из таблицы §6; новый — сначала правка контракта.
- v2.0: не писать `text-xs` и `text-[0.9375rem]` в содержимом экрана; не создавать нативные `select` / `checkbox` / `date`; не вводить собственный контейнер ширины на странице (§7).
- v2.0: старые D-2 и D-5 не применять — действуют версии из таблицы §3.
- v2.1: не возвращать `h-10` как размер кнопки по умолчанию и тёмный toast `bg-ink`; не прижимать контейнер влево.
- v2.6: не возвращать поле 45 px, `size="field"` и раскрытый сайдбар на `lg` по умолчанию; не писать сырые `gap-*` / `space-y-*` / `p-N` в product-коде; значок «?» — не в кнопке, не после значения, не в каждой строке.

## Change log

| Date | Change |
|------|--------|
| 2026-10-10 | v1.0 — Canonical (W2-03); контраст рассчитан; шрифты Alegreya |
| 2026-10-10 | v1.1 — решения владельца: D-6 (primary = cobalt-ink, hover cobalt-deep), D-7 (границы полей muted), D-8 (баннер ошибки); прототип приведён |
| 2026-10-24 | v2.0 — ADR-014 (P14): D-2 → Source Sans 3, D-5 → 18 px; D-9…D-13 (высоты контролов, выбранный чип, бюджет акцента, фокус `main`, запрет нативных контролов); §6 шкала на 18 px с полом 15.75 px; §7 контейнер и сайдбар; §8 рецепты Select / Checkbox / DateField / Chip / SidebarNav; §10 и §12 дополнены. Палитра §4 и пары §5 не менялись |
| 2026-11-03 | v2.2 — P24: D-16 лидер урока (токены `gold-soft`, `gold-ink`, контраст §5) |
| 2026-11-03 | v2.1 — ADR-017 (P24): D-14 единый компактный размер кнопок, чипов и сегментов (`h-9 px-3`, ширина по содержимому, `touch` только на мобильном); D-15 toast с цветами `ok` / `danger` и иконкой, 2000 мс (исправлен дрейф «2.8 с»), справа снизу на `lg`; §7 контейнер `max-w-[1600px] mx-auto` и rail-сайдбар `w-16`; §8 Button, Chip, Toast, пункт сайдбара; §9 п. 4; §10, §12 |
| 2026-11-03 | v2.3 — P25 (ADR-018): D-17 `TermHint`, D-18 форматы процентов, чисел и дат |
| 2026-11-04 | v2.4 — P26 (ADR-019): D-17 `aria-label` «Что значит «…»?», выравнивание у правого края; D-18 один шаблон сравнения, «10 из 30», запрет ISO-дат и `toFixed` |
| 2026-11-04 | v2.5 — P27 (ADR-020): D-17 видимая подпись (`TermLabel` / `TermHeader`); D-19 правила размещения «?», позиция в таблицах |
| 2026-11-13 | v2.6 — P29 (ADR-022): D-9 поле `h-9` / `h-8` (поправка 45 px), D-14 без `size="field"`, D-19 п. (ж)–(и); §7 граница сайдбара `xl`, `--space-page-x`; новый §7а Spacing scale; §8 поле, Select, чип, карточка; §10, §12 |
