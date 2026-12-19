import { BIBLE_BOOKS } from "../reference/bible-books";
import type { VersificationFile } from "./build-verse-map";
import type { RstBookRow } from "./types";

// The two relational exports and versification.json share this order, independent of UI order.
const exportCodes = (
  "Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov " +
  "Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal " +
  "Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus " +
  "Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev"
).split(" ");
const byCode = new Map(BIBLE_BOOKS.map((book) => [book.shortEn, book]));
const aliases = new Map([["Прит", "Притч"], ["Ион", "Иона"], ["Jon", "Jonah"]]);

export function catalogBook(order: number) {
  const book = byCode.get(exportCodes[order - 1] ?? "");
  if (!book) throw new Error(`Unknown export book number ${order}`);
  return book;
}

export function validateExportBooks(rows: readonly RstBookRow[], edition: "RST" | "NIV") {
  const seen = new Set<number>();
  for (const row of rows) {
    const book = catalogBook(row.sort_order);
    const expected = edition === "RST" ? book.shortRu : book.shortEn;
    if (
      row.edition_code !== edition ||
      (aliases.get(row.short_title) ?? row.short_title) !== expected ||
      row.chapters_count !== book.chaptersCount ||
      row.testament !== book.testament ||
      seen.has(book.sortOrder)
    ) throw new Error(`Invalid ${edition} book at export position ${row.sort_order}`);
    seen.add(book.sortOrder);
  }
  if (seen.size !== BIBLE_BOOKS.length) throw new Error("Incomplete Bible catalog");
}

export function inCatalogOrder<T extends { book_sort_order: number }>(rows: readonly T[]): T[] {
  return rows.map((row) => ({ ...row, book_sort_order: catalogBook(row.book_sort_order).sortOrder }));
}

export function mapVersification(file: VersificationFile): VersificationFile {
  return {
    ...file,
    exceptions: file.exceptions.map((entry) => ({
      ...entry,
      bookSortOrder: catalogBook(entry.bookSortOrder).sortOrder,
    })),
  };
}
