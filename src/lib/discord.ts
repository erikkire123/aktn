import "server-only";

/**
 * Optional real Discord integration: if DISCORD_BOT_TOKEN is set, staff
 * avatars/usernames are resolved from the Discord API (cached for a day).
 * Without it, the site uses manually uploaded avatars or initials.
 */
export async function fetchDiscordUser(id: string): Promise<{ avatarUrl: string | null; username: string | null } | null> {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token || !/^\d{15,21}$/.test(id)) return null;
  try {
    const res = await fetch(`https://discord.com/api/v10/users/${id}`, {
      headers: { Authorization: `Bot ${token}` },
      next: { revalidate: 86400, tags: [`discord-user-${id}`] },
    });
    if (!res.ok) return null;
    const u = (await res.json()) as { avatar: string | null; username: string; global_name?: string | null };
    const avatarUrl = u.avatar
      ? `https://cdn.discordapp.com/avatars/${id}/${u.avatar}.${u.avatar.startsWith("a_") ? "gif" : "png"}?size=256`
      : null;
    return { avatarUrl, username: u.username };
  } catch {
    return null;
  }
}

export const discordIntegrationEnabled = () => Boolean(process.env.DISCORD_BOT_TOKEN);
