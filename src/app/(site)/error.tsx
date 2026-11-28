"use client";
import { Button } from "@/components/ui/button";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="glass mx-auto mt-16 max-w-md rounded-2xl p-8 text-center">
      <h1 className="display text-xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-[13px] text-silver-dim">This page didn&apos;t load. Try again, or reach us on Discord.</p>
      <Button className="mt-5" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
