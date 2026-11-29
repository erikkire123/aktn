import { Sidebar } from "@/components/admin/sidebar";
import { requirePage } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: { absolute: "AKTN Store Panel" }, robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requirePage();
  return (
    <div className="min-h-dvh bg-[radial-gradient(70rem_30rem_at_70%_-10rem,rgb(229_22_43/0.07),transparent_70%)] lg:flex">
      <Sidebar name={admin.name} avatar={admin.avatarUrl} role={admin.role} permissions={admin.permissions} />
      <div className="min-w-0 flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-10 lg:pt-8">
        <div className="mx-auto max-w-[1200px]">{children}</div>
      </div>
    </div>
  );
}
