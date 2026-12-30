"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { TrailRow } from "@/modules/khawater/application/use-cases/trail";
import { REPORT_REASONS, type ReportReason } from "@/modules/khawater/domain/report";
import styles from "./sijill.module.css";

const when = new Intl.DateTimeFormat("ar-EG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Cairo",
});

type Filter = "all" | "khatera" | "report";

/** Who posted and who reported, newest first, with a filter and a search. */
export function SijillTable({ rows }: { rows: TrailRow[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const text = query.trim();
    return rows.filter(
      (row) =>
        (filter === "all" || row.kind === filter) &&
        (!text || [row.name, row.ip, row.device, row.person, row.label].some((value) => value?.includes(text))),
    );
  }, [rows, filter, query]);

  return (
    <section className={styles.panel} aria-label="السجل">
      <div className={styles.tools}>
        <div className={styles.tabs} role="radiogroup" aria-label="النوع">
          {(
            [
              ["all", "الكل"],
              ["khatera", "خواطر"],
              ["report", "بلاغات"],
            ] as const
          ).map(([value, label]) => (
            <button key={value} type="button" role="radio" aria-checked={filter === value} onClick={() => setFilter(value)}>
              {label}
            </button>
          ))}
        </div>
        <input
          className={styles.input}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="بحث بالاسم أو العنوان أو الجهاز"
          aria-label="بحث"
        />
      </div>

      {shown.length === 0 ? (
        <p className={styles.note}>لا توجد سجلات.</p>
      ) : (
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>الوقت</th>
                <th>النوع</th>
                <th>الخاطرة</th>
                <th>الاسم</th>
                <th>الشخص</th>
                <th>الجهاز</th>
                <th>عنوان IP</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.id}>
                  <td>
                    <time dateTime={row.createdAt}>{when.format(new Date(row.createdAt))}</time>
                  </td>
                  <td>
                    <span className={styles.kind} data-kind={row.kind}>
                      {row.kind === "khatera" ? "خاطرة" : `بلاغ · ${REPORT_REASONS[row.reason as ReportReason] ?? row.reason ?? ""}`}
                    </span>
                  </td>
                  <td>
                    <Link href={`/k/${row.shortId}`} target="_blank" className={styles.link}>
                      {row.label} ↗
                    </Link>
                  </td>
                  <td>{row.name ?? "بدون اسم"}</td>
                  <td>
                    {row.person ? (
                      <button type="button" className={styles.tag} onClick={() => setQuery(row.person ?? "")} title="عرض كل سجلات هذا الجهاز">
                        {row.person}
                        {row.sameDevice > 1 && <small> ×{row.sameDevice}</small>}
                      </button>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{row.device || "—"}</td>
                  <td dir="ltr">{row.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
