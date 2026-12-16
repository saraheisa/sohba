import type { ReactNode } from "react";

export function PageFrame({ children }: { children: ReactNode }) {
  return (
    <main className="page-shell">
      <div className="page-content">{children}</div>
    </main>
  );
}
