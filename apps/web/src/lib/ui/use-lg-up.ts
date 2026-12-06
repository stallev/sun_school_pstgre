"use client";

import { useEffect, useState } from "react";

const LG_UP_QUERY = "(min-width: 1024px)";

/** Tailwind `lg` breakpoint — false until mounted (mobile-first). Tables from `lg`, cards below (ADR-022). */
export const useLgUp = () => {
  const [lgUp, setLgUp] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(LG_UP_QUERY);
    const sync = () => setLgUp(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return lgUp;
};
