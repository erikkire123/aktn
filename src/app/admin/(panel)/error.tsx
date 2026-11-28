"use client";
import { Button } from "@/components/ui/button";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="glass mx-auto mt-16 max-w-md rounded-2xl p-8 text-center">
      <h1 className="display text-xl font-semibold">This page couldn&apos;t load</h1>
      <p className="mt-2 text-[13px] text-silver-dim">The database didn&apos;t respond as expected. {error.digest && <span className="font-mono">Ref {error.digest}</span>}</p>
      <Button className="mt-5" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
