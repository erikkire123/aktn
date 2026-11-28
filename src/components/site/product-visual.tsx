import { Box, Gem, JapaneseYen } from "lucide-react";
import { cn } from "@/lib/format";

/** Category glyph used when a product has no uploaded image. */
export function ProductVisual({ slug, image, name, className }: { slug: string; image: string | null; name: string; className?: string }) {
  if (image)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt={name} className={cn("size-full object-cover", className)} loading="lazy" />
    );
  const Icon = slug === "yen" ? JapaneseYen : slug === "exclusive-items" ? Gem : Box;
  return (
    <div className={cn("relative flex size-full items-center justify-center overflow-hidden bg-[radial-gradient(120%_90%_at_50%_0%,#2a0a0e_0%,#0d0405_70%)]", className)}>
      <div className="absolute inset-x-8 bottom-0 h-px bg-gradient-to-r from-transparent via-crimson/40 to-transparent" />
      <Icon className="size-10 text-white/[0.16]" strokeWidth={1.25} />
    </div>
  );
}
