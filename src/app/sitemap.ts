import type { MetadataRoute } from "next";
import { SITE } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/marketplace", "/rewards", "/leaderboard", "/team", "/info"].map((p) => ({ url: `${SITE.url}${p}` }));
}
