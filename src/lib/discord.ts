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

type RawMember = {
  user: { id: string; username: string; global_name: string | null; avatar: string | null; bot?: boolean };
  nick: string | null;
  avatar: string | null;
  roles: string[];
  joined_at: string | null;
};

export interface GuildMemberProfile {
  id: string;
  username: string;
  displayName: string | null;
  nick: string | null;
  avatarUrl: string;
  roles: DiscordRole[];
  joinedAt: string | null;
}

/** When a Discord account was created, from its ID. */
export const discordCreatedAt = (id: string) => new Date(Number((BigInt(id) >> 22n) + 1420070400000n)).toISOString();

function toProfile(m: RawMember, guild: string, byId: Map<string, DiscordRole>): GuildMemberProfile {
  const id = m.user.id;
  const ext = (h: string) => (h.startsWith("a_") ? "gif" : "png");
  const avatarUrl = m.avatar
    ? `https://cdn.discordapp.com/guilds/${guild}/users/${id}/avatars/${m.avatar}.${ext(m.avatar)}?size=256`
    : m.user.avatar
      ? `https://cdn.discordapp.com/avatars/${id}/${m.user.avatar}.${ext(m.user.avatar)}?size=256`
      : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(id) >> 22n) % 6n)}.png`;
  return {
    id,
    username: m.user.username,
    displayName: m.user.global_name,
    nick: m.nick,
    avatarUrl,
    roles: m.roles
      .map((r) => byId.get(r))
      .filter((r): r is DiscordRole => !!r)
      .sort((a, b) => b.position - a.position),
    joinedAt: m.joined_at,
  };
}

/** A member of the store's Discord server by user ID (null if not a member / not configured). */
export async function fetchGuildMember(userId: string, opts: { fresh?: boolean } = {}): Promise<GuildMemberProfile | null> {
  const guild = process.env.DISCORD_GUILD_ID;
  if (!guild || !/^\d{15,21}$/.test(userId)) return null;
  const [member, roles] = await Promise.all([discordGet<RawMember>(`/guilds/${guild}/members/${userId}`, opts.fresh ? 0 : 20), fetchGuildRoles()]);
  if (!member) return null;
  return toProfile(member, guild, new Map(roles.map((r) => [r.id, r])));
}

/**
 * Finds a member by username, display name or server nickname (exact, case-insensitive).
 * Discord's member search matches by prefix; we then pick the exact match.
 */
export async function findGuildMemberByName(name: string): Promise<GuildMemberProfile | null> {
  const guild = process.env.DISCORD_GUILD_ID;
  const q = name.trim().replace(/^@/, "");
  if (!guild || q.length < 2 || q.length > 32) return null;
  const [found, roles] = await Promise.all([discordGet<RawMember[]>(`/guilds/${guild}/members/search?query=${encodeURIComponent(q)}&limit=25`, 60), fetchGuildRoles()]);
  if (!found?.length) return null;
  const lc = q.toLowerCase();
  const m = found.find((x) => x.user.username.toLowerCase() === lc) ?? found.find((x) => x.user.global_name?.toLowerCase() === lc) ?? found.find((x) => x.nick?.toLowerCase() === lc);
  return m ? toProfile(m, guild, new Map(roles.map((r) => [r.id, r]))) : null;
}

/**
 * Every (non-bot) member of the server, cached for 2 minutes.
 * Needs "Server Members Intent" switched on for the bot. Capped at 5,000 members.
 */
export async function listGuildMembers(): Promise<GuildMemberProfile[]> {
  const guild = process.env.DISCORD_GUILD_ID;
  if (!guild) return [];
  const roles = await fetchGuildRoles();
  const byId = new Map(roles.map((r) => [r.id, r]));
  const out: GuildMemberProfile[] = [];
  let after = "0";
  for (let page = 0; page < 5; page++) {
    const batch = await discordGet<RawMember[]>(`/guilds/${guild}/members?limit=1000&after=${after}`, 120);
    if (!batch?.length) break;
    for (const m of batch) if (!m.user.bot) out.push(toProfile(m, guild, byId));
    if (batch.length < 1000) break;
    after = batch[batch.length - 1].user.id;
  }
  return out;
}
