import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { catalogBook, inCatalogOrder, validateExportBooks } from "./book-order";
import { NIV_FILES, RST_FILES } from "./paths";
import type { RstBookRow } from "./types";

function books(path: string): RstBookRow[] {
  return JSON.parse(readFileSync(path, "utf8"));
}

describe("Bible export positions", () => {
  it("maps all RST books by identity and preserves chapter coordinates", () => {
    validateExportBooks(books(RST_FILES.books), "RST");
    expect([44, 45, 48, 52, 59, 62, 65, 66].map((n) => catalogBook(n).shortRu))
      .toEqual(["Деян", "Рим", "Гал", "1Фес", "Иак", "1Ин", "Иуд", "Откр"]);
    expect(inCatalogOrder([{ book_sort_order: 45, chapter_number: 14, verse_number: 7 }]))
      .toEqual([{ book_sort_order: 52, chapter_number: 14, verse_number: 7 }]);
  });

  it.skipIf(!existsSync(NIV_FILES.books))("checks the local NIV catalog", () => {
    validateExportBooks(books(NIV_FILES.books), "NIV");
  });

  it("rejects swapped titles even with identical chapter counts, duplicates and gaps", () => {
    const rows = books(RST_FILES.books);
    const changed = rows.map((row) => row.sort_order === 45 ? { ...row, short_title: "1Кор" } : row);
    expect(() => validateExportBooks(changed, "RST")).toThrow();
    expect(() => validateExportBooks([...rows, ...rows], "RST")).toThrow();
    expect(() => validateExportBooks(rows.slice(1), "RST")).toThrow();
    expect(() => catalogBook(67)).toThrow();
  });
});
