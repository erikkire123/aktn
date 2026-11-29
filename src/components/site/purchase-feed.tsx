import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import type { FeedItem } from "@/lib/data/community";
import { timeAgo } from "@/lib/format";
import { Avatar } from "../ui/primitives";

export function PurchaseFeed({ items, compact }: { items: FeedItem[]; compact?: boolean }) {
  if (!items.length)
    return (
      <div className="glass flex flex-col items-center rounded-2xl px-6 py-10 text-center">
        <ShoppingBag className="mb-2 size-6 text-white/20" />
        <p className="text-[14px] text-silver-dim">Purchases show up here as orders are completed.</p>
      </div>
    );
  return (
    <ul className="glass divide-y divide-white/[0.05] rounded-2xl">
      {items.map((o) => (
        <li key={o.id}>
          <Link href={`/u/${encodeURIComponent(o.who)}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.025]">
            <Avatar name={o.who} size={compact ? 30 : 34} />
            <p className="min-w-0 flex-1 truncate text-[13.5px]">
              <span className="font-semibold text-paper">{o.who}</span> <span className="text-silver-dim">bought</span>{" "}
              <span className="text-silver">{o.items.map((i) => (i.quantity > 1 ? `${i.product_name} × ${i.quantity}` : i.product_name)).join(", ")}</span>
            </p>
            {o.at && <span className="shrink-0 text-[12px] text-white/35">{timeAgo(o.at)}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
