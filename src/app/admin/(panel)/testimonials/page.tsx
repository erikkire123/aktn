import { TestimonialsManager } from "@/components/admin/testimonials-manager";
import { PageTitle } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth";
import { listCustomers, listTestimonials } from "@/lib/data/admin";

export default async function TestimonialsPage() {
  await requirePage("testimonials.manage");
  const [items, customers] = await Promise.all([listTestimonials(), listCustomers()]);
  return (
    <>
      <PageTitle title="Testimonials" sub="Shown on the homepage when published." />
      <TestimonialsManager items={items} customers={customers.map((c) => ({ id: c.id, roblox_username: c.roblox_username }))} />
    </>
  );
}
