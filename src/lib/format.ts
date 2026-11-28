const nf = new Intl.NumberFormat("en-US");

export const fmt = (n: number | bigint | null | undefined) => nf.format(Number(n ?? 0));
export const robux = (n: number | bigint | null | undefined) => `${fmt(n)} R$`;

export function compactYen(n: number | bigint | null | undefined) {
  const v = Number(n ?? 0);
  if (v >= 1_000_000_000) return `${trim(v / 1_000_000_000)}b ¥`;
  if (v >= 1_000_000) return `${trim(v / 1_000_000)}m ¥`;
  if (v >= 1_000) return `${trim(v / 1_000)}k ¥`;
  return `${v} ¥`;
}
export function compact(n: number | bigint | null | undefined) {
  const v = Number(n ?? 0);
  if (v >= 1_000_000) return `${trim(v / 1_000_000)}M`;
  if (v >= 10_000) return `${trim(v / 1_000)}K`;
  return fmt(v);
}
const trim = (v: number) => (Math.round(v * 100) / 100).toString();

export function date(d: string | Date | null | undefined, withTime = false) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function timeAgo(d: string | Date) {
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days}d ago`;
  return date(d);
}

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}
