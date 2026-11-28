import "server-only";

/** Public Roblox thumbnails API (no key). Returns userId -> headshot URL. */
export async function fetchHeadshots(userIds: number[]): Promise<Record<number, string>> {
  const ids = Array.from(new Set(userIds.filter((n) => Number.isFinite(n) && n > 0))).slice(0, 100);
  if (!ids.length) return {};
  try {
    const res = await fetch(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${ids.join(",")}&size=150x150&format=Png&isCircular=false`,
      { next: { revalidate: 3600 } },
    );
    if (!res.ok) return {};
    const json = (await res.json()) as { data: { targetId: number; state: string; imageUrl: string | null }[] };
    return Object.fromEntries(json.data.filter((d) => d.state === "Completed" && d.imageUrl).map((d) => [d.targetId, d.imageUrl!]));
  } catch {
    return {};
  }
}
