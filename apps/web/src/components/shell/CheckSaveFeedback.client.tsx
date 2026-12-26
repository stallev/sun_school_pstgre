"use client";

import { CircleCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CHECK_SAVE_FEEDBACK_EVENT } from "@/lib/ui/check-save-feedback";
import { PRODUCT_TOAST_DURATION_MS } from "@/lib/ui/product-toast";

/** A single confirmation for rapid saves in the check table. */
export const CheckSaveFeedback = () => {
  const [label, setLabel] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onSaved = (event: Event) => {
      setLabel((event as CustomEvent<string>).detail);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setLabel(""), PRODUCT_TOAST_DURATION_MS);
    };
    window.addEventListener(CHECK_SAVE_FEEDBACK_EVENT, onSaved);
    return () => {
      window.removeEventListener(CHECK_SAVE_FEEDBACK_EVENT, onSaved);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed right-6 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-50"
    >
      {label && (
        <span className="flex size-11 items-center justify-center rounded-full border border-ok bg-ok-soft shadow-float">
          <CircleCheck className="size-6 text-ok" aria-hidden />
          <span className="sr-only">{label}</span>
        </span>
      )}
    </div>
  );
};
