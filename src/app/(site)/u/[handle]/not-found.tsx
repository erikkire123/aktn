import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function ProfileNotFound() {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center text-center">
      <h1 className="display text-silver-gradient text-[40px] font-semibold">No profile found</h1>
      <p className="mt-3 text-[15px] text-silver">There&apos;s no public profile with that name. Try their Roblox or Discord username, or check the leaderboard.</p>
      <Link href="/leaderboard" className={buttonClass("secondary", "md", "mt-6")}>
        Open the leaderboard
      </Link>
    </div>
  );
}
