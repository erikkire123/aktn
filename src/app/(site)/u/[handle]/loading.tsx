import { Skeleton } from "@/components/ui/primitives";

/** Shown instantly while a profile loads. */
export default function Loading() {
  return (
    <div className="pt-4" aria-busy="true" aria-label="Loading profile">
      <div className="glass rounded-[28px] p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Skeleton className="size-[104px] !rounded-full" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-4 w-40" />
            <div className="flex gap-2">
              <Skeleton className="h-7 w-24 !rounded-full" />
              <Skeleton className="h-7 w-28 !rounded-full" />
            </div>
          </div>
        </div>
        <div className="mt-6 flex gap-2">
          <Skeleton className="h-8 w-28 !rounded-xl" />
          <Skeleton className="h-8 w-24 !rounded-xl" />
        </div>
      </div>
      <Skeleton className="mt-3 h-[84px] !rounded-2xl" />
      <div className="mt-10 space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-14 !rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
