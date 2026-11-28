export const SITE = {
  name: "AKTN STORE",
  tagline: "Your trusted Revengers X marketplace.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

export const DISCORD = {
  primary: process.env.NEXT_PUBLIC_DISCORD_INVITE || "https://discord.gg/aktn",
  fallback: process.env.NEXT_PUBLIC_DISCORD_INVITE_FALLBACK || "https://discord.gg/73s3yCFrQZ",
  ownerId: "1224620984678613043",
};

export const discordUserUrl = (id: string) => `https://discord.com/users/${id}`;
