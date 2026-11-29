import "server-only";

export interface DiscordProfile {
  avatarUrl: string | null;
  username: string;
  displayName: string | null;
  bannerColor: string | null;
}

/**
 * Real Discord integration (optional): with DISCORD_BOT_TOKEN set, staff avatars,
 * display names and @usernames come straight from Discord's API by user ID,
 * cached for an hour. The bot needs no permissions and doesn't have to be in a server.
 */
export async function fetchDiscordUser(id: string): Promise<DiscordProfile | null> {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token || !/^\d{15,21}$/.test(id)) return null;
  try {
    const res = await fetch(`https://discord.com/api/v10/users/${id}`, {
      headers: { Authorization: `Bot ${token}` },
      next: { revalidate: 3600, tags: ["discord-users"] },
    });
    if (!res.ok) {
      if (res.status === 401) console.error("[discord] DISCORD_BOT_TOKEN was rejected — reset the bot token and update it in your environment.");
      return null;
    }
    const u = (await res.json()) as { avatar: string | null; username: string; global_name?: string | null; banner_color?: string | null; discriminator?: string };
    const avatarUrl = u.avatar
      ? `https://cdn.discordapp.com/avatars/${id}/${u.avatar}.${u.avatar.startsWith("a_") ? "gif" : "png"}?size=256`
      : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(id) >> 22n) % 6n)}.png`;
    return { avatarUrl, username: u.username, displayName: u.global_name ?? null, bannerColor: u.banner_color ?? null };
  } catch {
    return null;
  }
}

export const discordIntegrationEnabled = () => Boolean(process.env.DISCORD_BOT_TOKEN);
