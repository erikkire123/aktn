import { Skeleton } from "@/components/ui/primitives";

export default function Loading() {
  return (
    <div className="pt-6">
      <Skeleton className="h-14 w-72" />
      <Skeleton className="mt-4 h-5 w-96 max-w-full" />
      <Skeleton className="mt-10 h-14 w-full !rounded-2xl" />
      <div className="mt-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-64 !rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
