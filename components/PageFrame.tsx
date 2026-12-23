import type { ReactNode } from "react";

export function PageFrame({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <main className="page-shell">
      <div className={wide ? "page-content page-content-wide" : "page-content"}>{children}</div>
    </main>
  );
}
