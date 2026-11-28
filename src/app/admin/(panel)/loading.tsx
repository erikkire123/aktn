import { Skeleton } from "@/components/ui/primitives";

export default function Loading() {
  return (
    <div>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-2 h-4 w-80" />
      <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 !rounded-2xl" />
        ))}
      </div>
      <Skeleton className="mt-4 h-72 !rounded-2xl" />
    </div>
  );
}
