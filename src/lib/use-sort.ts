"use client";
import { useMemo, useState } from "react";

/** Click-to-sort for tables. */
export function useSort<T>(rows: T[], initial: { key: keyof T & string; dir: "asc" | "desc" }) {
  const [sort, setSort] = useState(initial);
  const sorted = useMemo(() => {
    const k = sort.key;
    return [...rows].sort((a, b) => {
      const x = a[k] as unknown;
      const y = b[k] as unknown;
      if (x === y) return 0;
      if (x === null || x === undefined || x === "") return 1;
      if (y === null || y === undefined || y === "") return -1;
      const r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: "base" });
      return sort.dir === "asc" ? r : -r;
    });
  }, [rows, sort]);
  const toggle = (key: keyof T & string) => setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "desc" }));
  return { sorted, sort, toggle };
}
