import type { ReactNode } from "react";

export interface VisuallyHiddenProps {
  children: ReactNode;
}

/** Content announced by assistive technology but not rendered visually. */
export function VisuallyHidden({ children }: VisuallyHiddenProps) {
  return <span className="sr-only">{children}</span>;
}
