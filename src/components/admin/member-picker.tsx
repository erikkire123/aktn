"use client";
import { ChevronsUpDown } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import type { MemberLite } from "@/lib/data/invites";
import { cn } from "@/lib/format";
import { Avatar } from "../ui/primitives";

/** Pick a Discord member (searchable). You can also paste a raw Discord ID for people who left. */
export function MemberPicker({
  members,
  value,
  onChange,
  placeholder = "Choose a member…",
  exclude,
}: {
  members: MemberLite[];
  value: string;
  onChange: (id: string, name: string) => void;
  placeholder?: string;
  exclude?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const selected = members.find((m) => m.id === value);
  const term = q.trim().toLowerCase().replace(/^@/, "");
  const list = useMemo(
    () => members.filter((m) => m.id !== exclude && (!term || m.name.toLowerCase().includes(term) || m.username.toLowerCase().includes(term) || m.id.startsWith(term))).slice(0, 60),
    [members, term, exclude],
  );
  const rawId = /^\d{15,21}$/.test(q.trim()) && !members.some((m) => m.id === q.trim()) ? q.trim() : null;

  const choose = (id: string, name: string) => {
    onChange(id, name);
    setOpen(false);
    setQ("");
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          setTimeout(() => input.current?.focus(), 10);
        }}
        className="field flex items-center gap-2 text-left"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {selected ? (
          <>
            <Avatar src={selected.avatar} name={selected.name} size={22} />
            <span className="truncate">{selected.name}</span>
            <span className="truncate text-[12px] text-silver-dim">@{selected.username}</span>
          </>
        ) : value ? (
          <span className="font-mono text-[13px]">{value}</span>
        ) : (
          <span className="text-white/35">{placeholder}</span>
        )}
        <ChevronsUpDown className="ml-auto size-4 shrink-0 text-silver-dim" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="glass-strong absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl">
            <input
              ref={input}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setHi(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") setHi((h) => Math.min(list.length - 1, h + 1));
                else if (e.key === "ArrowUp") setHi((h) => Math.max(0, h - 1));
                else if (e.key === "Enter") {
                  e.preventDefault();
                  if (rawId) choose(rawId, "");
                  else if (list[hi]) choose(list[hi].id, list[hi].name);
                } else if (e.key === "Escape") setOpen(false);
              }}
              placeholder="Search name, @username or paste a Discord ID"
              className="w-full border-b border-white/[0.06] bg-transparent px-3 py-2.5 text-[13px] outline-none"
            />
            <ul role="listbox" className="max-h-72 overflow-y-auto py-1">
              {rawId && (
                <li>
                  <button type="button" onClick={() => choose(rawId, "")} className="w-full px-3 py-2 text-left text-[13px] hover:bg-white/[0.06]">
                    Use ID <span className="font-mono">{rawId}</span> <span className="text-silver-dim">(not in the server)</span>
                  </button>
                </li>
              )}
              {list.map((m, i) => (
                <li key={m.id} role="option" aria-selected={m.id === value}>
                  <button type="button" onMouseEnter={() => setHi(i)} onClick={() => choose(m.id, m.name)} className={cn("flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px]", i === hi && "bg-white/[0.06]")}>
                    <Avatar src={m.avatar} name={m.name} size={24} />
                    <span className="truncate">{m.name}</span>
                    <span className="truncate text-[11.5px] text-silver-dim">@{m.username}</span>
                  </button>
                </li>
              ))}
              {!list.length && !rawId && <li className="px-3 py-3 text-[13px] text-silver-dim">{members.length ? "No members match. Paste a Discord ID instead." : "Member list unavailable — paste a Discord ID."}</li>}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
