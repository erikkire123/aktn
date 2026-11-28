"use client";
import { ImagePlus, Loader2, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { uploadImage } from "@/app/admin/_actions/catalogue";

export function ImageUpload({ value, onChange, kind }: { value: string; onChange: (url: string) => void; kind: "products" | "staff" }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const upload = async (file: File) => {
    setBusy(true);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("kind", kind);
    try {
      const r = await uploadImage(fd);
      if (r.ok && r.data) {
        onChange(r.data.url);
        toast.success("Image uploaded");
      } else if (!r.ok) toast.error(r.error);
    } catch {
      toast.error("Upload failed — check your connection.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/15 bg-white/[0.02] text-silver-dim transition hover:border-white/30 hover:text-paper"
        aria-label="Upload image"
      >
        {busy ? (
          <Loader2 className="size-5 animate-spin" />
        ) : value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="size-full object-cover" />
        ) : (
          <ImagePlus className="size-5" />
        )}
      </button>
      <div className="min-w-0 flex-1 space-y-1.5">
        <input className="field !py-2 text-[12px]" placeholder="…or paste an image URL" value={value} onChange={(e) => onChange(e.target.value)} />
        <div className="flex items-center gap-3 text-[11.5px] text-silver-dim">
          <span>PNG, JPG, WebP or GIF · max 4 MB</span>
          {value && (
            <button type="button" onClick={() => onChange("")} className="inline-flex items-center gap-1 hover:text-paper">
              <X className="size-3" /> Remove
            </button>
          )}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
