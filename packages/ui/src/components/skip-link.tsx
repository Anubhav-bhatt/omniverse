import type { ReactNode } from "react";

export interface SkipLinkProps {
  /** Id of the element that receives focus, usually the `<main>` landmark. */
  targetId: string;
  children: ReactNode;
}

/** First focusable element on every page; lets keyboard users bypass repeated navigation. */
export function SkipLink({ targetId, children }: SkipLinkProps) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only rounded-md bg-surface px-4 py-2 text-fg focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50"
    >
      {children}
    </a>
  );
}
