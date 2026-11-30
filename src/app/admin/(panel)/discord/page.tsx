import { RolePicker } from "@/components/admin/role-picker";
import { PageTitle, Panel } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth";
import { fetchGuildRoles, guildConfigured, probeMemberList } from "@/lib/discord";
import { getShownRoleIds } from "@/lib/viewer";

export default async function DiscordSettingsPage() {
  await requirePage("staff.manage");
  const configured = guildConfigured();
  const [roles, selected, probe] = await Promise.all([configured ? fetchGuildRoles() : [], getShownRoleIds(), configured ? probeMemberList() : null]);

  return (
    <>
      <PageTitle title="Discord roles" sub="Pick the customer roles from your Discord server that show on customer profiles." />
      {!configured ? (
        <Panel>
          <p className="text-[14px] text-silver">Discord isn&apos;t connected yet. Add these in your hosting environment, then redeploy:</p>
          <ul className="mt-3 space-y-1.5 font-mono text-[12.5px] text-silver-dim">
            <li>DISCORD_BOT_TOKEN — from the Discord developer portal → Bot</li>
            <li>DISCORD_GUILD_ID — right-click your server → Copy Server ID</li>
          </ul>
          <p className="mt-3 text-[13px] text-silver-dim">The bot also has to be added to your server. See the README for the invite link.</p>
        </Panel>
      ) : roles.length === 0 ? (
        <Panel>
          <p className="text-[14px] text-silver">Couldn&apos;t load roles from Discord. Make sure the bot has been added to the server and DISCORD_GUILD_ID is your server&apos;s ID.</p>
        </Panel>
      ) : (
        <Panel>
          {probe && (
            <div
              className={
                probe.ok
                  ? "mb-5 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-[13px] text-emerald-100"
                  : "mb-5 rounded-xl border border-amber-300/25 bg-amber-300/[0.07] px-4 py-3 text-[13px] leading-relaxed text-amber-100"
              }
            >
              {probe.ok ? (
                "Member list is working — the Members section on the Community page will show everyone with these roles."
              ) : (
                <>
                  <strong>The Members list on the Community page can&apos;t load{probe.status ? ` (Discord error ${probe.status})` : ""}.</strong> Turn on <strong>Server Members Intent</strong>: in the Discord developer portal, open your app, go to <strong>Bot → Privileged Gateway Intents</strong>, switch it on and click <strong>Save Changes</strong>. Profiles still work without it.
                </>
              )}
            </div>
          )}
          <RolePicker roles={roles} selected={selected} />
          <p className="mt-4 text-[12px] leading-relaxed text-silver-dim">
            Roles named exactly <span className="text-silver">Customer</span>, <span className="text-silver">Returning Customer</span>, <span className="text-silver">Loyal Customer</span> or{" "}
            <span className="text-silver">VIP Customer</span> also give that rank&apos;s discount, even before the customer has orders on the site. If someone qualifies both ways, the higher discount
            wins. Profiles show role changes straight away.
          </p>
        </Panel>
      )}
    </>
  );
}
