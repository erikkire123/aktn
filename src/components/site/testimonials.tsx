import { Star } from "lucide-react";
import type { Testimonial } from "@/lib/types";
import { EmptyState } from "../ui/primitives";

export function Testimonials({ items }: { items: Testimonial[] }) {
  if (!items.length) return <EmptyState title="No reviews published yet" body="Customer feedback shared in our Discord will appear here." />;
  return (
    <div className="columns-1 gap-3 sm:columns-2 lg:columns-3 [&>*]:mb-3">
      {items.map((t) => (
        <figure key={t.id} className="glass break-inside-avoid rounded-2xl p-5">
          {t.rating && (
            <div className="mb-2.5 flex gap-0.5" aria-label={`${t.rating} out of 5`}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className={i < t.rating! ? "size-3.5 fill-crimson text-crimson" : "size-3.5 text-white/15"} />
              ))}
            </div>
          )}
          <blockquote className="text-[14px] leading-relaxed text-silver">“{t.content}”</blockquote>
          <figcaption className="mt-3 text-[13px] font-medium text-paper">{t.author_name}</figcaption>
        </figure>
      ))}
    </div>
  );
}
