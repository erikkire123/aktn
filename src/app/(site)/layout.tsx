import { Footer } from "@/components/site/footer";
import { Navbar, TabBar } from "@/components/site/navbar";
import { MeProvider } from "@/components/site/me";
import { OrderSlipProvider } from "@/components/site/order-slip";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <MeProvider>
    <OrderSlipProvider>
      <div className="ambient grain has-tabbar relative min-h-dvh overflow-x-clip">
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 pt-24 sm:px-5">{children}</main>
        <Footer />
        <TabBar />
      </div>
    </OrderSlipProvider>
    </MeProvider>
  );
}
