"use client";

import { useEffect } from "react";

/** Opens a conversation at its newest message, like a mail or chat app. */
export function ScrollToEnd({ targetId }: { targetId: string }) {
  useEffect(() => {
    const el = document.getElementById(targetId);
    if (el) el.scrollTop = el.scrollHeight;
  }, [targetId]);
  return null;
}
