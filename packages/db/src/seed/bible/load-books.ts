import { BIBLE_BOOKS } from "../reference/bible-books";
import { BIBLE_EXPECTED } from "./constants";
import type { SeedTx } from "./types";

export type LoadBooksReport = { upserted: number };

/** Only the shared catalog defines database order and bilingual metadata. */
export async function loadBooks(tx: SeedTx): Promise<LoadBooksReport> {
  const { count } = await tx.bibleBook.createMany({ data: [...BIBLE_BOOKS], skipDuplicates: true });
  const books = await tx.bibleBook.findMany({ orderBy: { sortOrder: "asc" } });
  if (books.length !== BIBLE_EXPECTED.books) throw new Error("Invalid database book count");
  for (const [index, book] of books.entries()) {
    const expected = BIBLE_BOOKS[index];
    if (!expected || book.sortOrder !== expected.sortOrder ||
        book.shortRu !== expected.shortRu || book.shortEn !== expected.shortEn ||
        book.chaptersCount !== expected.chaptersCount || book.testament !== expected.testament) {
      throw new Error(`Invalid database book at position ${book.sortOrder}`);
    }
  }
  return { upserted: count };
}
