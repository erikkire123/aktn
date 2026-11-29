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

/* ------------------------------------------------------------------ */
/* Server roles. Needs DISCORD_BOT_TOKEN + DISCORD_GUILD_ID, and the   */
/* bot must be added to the server (no permissions required).          */
/* ------------------------------------------------------------------ */

export interface DiscordRole {
  id: string;
  name: string;
  color: string | null; // hex, null when the role has no colour
  position: number;
  managed: boolean;
}

export const guildConfigured = () => Boolean(process.env.DISCORD_BOT_TOKEN && process.env.DISCORD_GUILD_ID);

async function discordGet<T>(path: string, revalidate: number): Promise<T | null> {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(`https://discord.com/api/v10${path}`, {
      headers: { Authorization: `Bot ${token}` },
      ...(revalidate <= 0 ? { cache: "no-store" as const } : { next: { revalidate, tags: ["discord-guild"] } }),
    });
    if (!res.ok) {
      if (res.status === 403 || res.status === 401) console.error(`[discord] ${res.status} on ${path} — is the bot in the server and the token current?`);
      return null;
    }
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchGuildRoles(): Promise<DiscordRole[]> {
  const guild = process.env.DISCORD_GUILD_ID;
  if (!guild) return [];
  const roles = await discordGet<{ id: string; name: string; color: number; position: number; managed: boolean }[]>(`/guilds/${guild}/roles`, 60);
  return (roles ?? [])
    .filter((r) => r.id !== guild) // @everyone
    .map((r) => ({ id: r.id, name: r.name, color: r.color ? `#${r.color.toString(16).padStart(6, "0")}` : null, position: r.position, managed: r.managed }))
    .sort((a, b) => b.position - a.position);
}

/** A member's roles in the store's Discord server (null if not a member / not configured). */
export async function fetchGuildMember(userId: string, opts: { fresh?: boolean } = {}): Promise<{ roles: DiscordRole[]; nick: string | null } | null> {
  const guild = process.env.DISCORD_GUILD_ID;
  if (!guild || !/^\d{15,21}$/.test(userId)) return null;
  const [member, roles] = await Promise.all([discordGet<{ roles: string[]; nick: string | null }>(`/guilds/${guild}/members/${userId}`, opts.fresh ? 0 : 20), fetchGuildRoles()]);
  if (!member) return null;
  const byId = new Map(roles.map((r) => [r.id, r]));
  return { roles: member.roles.map((id) => byId.get(id)).filter((r): r is DiscordRole => !!r), nick: member.nick };
}
