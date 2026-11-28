import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="ambient flex min-h-dvh flex-col items-center justify-center p-6 text-center">
      <p className="display text-silver-gradient text-[80px] font-semibold leading-none">404</p>
      <p className="mt-3 text-silver">This page doesn&apos;t exist.</p>
      <Link href="/" className={buttonClass("secondary", "md", "mt-6")}>
        Back to the store
      </Link>
    </div>
  );
}
