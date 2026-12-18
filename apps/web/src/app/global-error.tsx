"use client";

import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { useEffect } from "react";
import { pickGlobalErrorCopy } from "@/lib/messages/global-error-copy";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

const GlobalError = ({ error, reset }: GlobalErrorProps) => {
  const copy = pickGlobalErrorCopy();

  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="ru">
      <body>
        <main className="mx-auto max-w-xl p-8 text-center">
          <h1 className="font-display text-xl font-semibold text-ink">{copy.title}</h1>
          <p className="mt-2 text-sm text-muted">{copy.description}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              className="rounded-lg border border-line bg-surface px-4 py-2 text-ink"
              onClick={reset}
            >
              {copy.retry}
            </button>
            <Link
              href="/"
              className="rounded-lg border border-line bg-surface px-4 py-2 text-ink"
            >
              {copy.home}
            </Link>
          </div>
          {error.digest ? (
            <p className="mt-4 text-sm text-muted">
              {copy.digestLabel}: {error.digest}
            </p>
          ) : null}
        </main>
      </body>
    </html>
  );
};

export default GlobalError;
