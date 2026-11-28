"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { action } from "@/lib/action";
import { diff, logActivity } from "@/lib/audit";
import { requireAction } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/admin";

const empty = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

const StaffInput = z.object({
  display_name: z.string().trim().min(1, "Display name is required").max(40),
  position: z.string().trim().min(1).max(40),
  is_owner: z.boolean().default(false),
  discord_id: z.preprocess(empty, z.string().trim().regex(/^\d{15,21}$/, "Discord IDs are 15–21 digits").nullable()),
  discord_username: z.preprocess(empty, z.string().trim().max(40).nullable()),
  avatar_url: z.preprocess(empty, z.string().url().nullable()),
  description: z.string().trim().max(280).default(""),
  sort_order: z.coerce.number().int().default(0),
  is_visible: z.boolean().default(true),
});
export type StaffInput = z.input<typeof StaffInput>;

export async function saveStaff(id: string | null, raw: StaffInput) {
  return action(async () => {
    const admin = await requireAction("staff.manage");
    const input = StaffInput.parse(raw);
    const db = createServiceClient();
    if (!id) {
      const { data, error } = await db.from("staff_members").insert(input).select("id").single();
      if (error) throw new Error(error.message);
      await logActivity(admin, { action: "staff.created", entityType: "staff", entityId: data.id, entityLabel: input.display_name, after: input });
    } else {
      const { data: before } = await db.from("staff_members").select("*").eq("id", z.string().uuid().parse(id)).maybeSingle();
      if (!before) return { ok: false, error: "Staff member not found." };
      const d = diff(before, input);
      if (!d.changed) return { ok: true, message: "No changes" };
      const { error } = await db.from("staff_members").update(input).eq("id", id);
      if (error) throw new Error(error.message);
      await logActivity(admin, { action: "staff.updated", entityType: "staff", entityId: id, entityLabel: input.display_name, before: d.before, after: d.after });
    }
    revalidatePath("/", "layout");
    return { ok: true, message: "Team updated" };
  });
}

export async function deleteStaff(id: string) {
  return action(async () => {
    const admin = await requireAction("staff.manage");
    const db = createServiceClient();
    const { data: before } = await db.from("staff_members").select("*").eq("id", z.string().uuid().parse(id)).maybeSingle();
    if (!before) return { ok: false, error: "Staff member not found." };
    const { error } = await db.from("staff_members").delete().eq("id", id);
    if (error) throw new Error(error.message);
    await logActivity(admin, { action: "staff.deleted", entityType: "staff", entityId: id, entityLabel: before.display_name, before });
    revalidatePath("/", "layout");
    return { ok: true, message: `${before.display_name} removed from the team page` };
  });
}

const TestimonialInput = z.object({
  author_name: z.string().trim().min(1, "Author is required").max(40),
  customer_id: z.preprocess(empty, z.string().uuid().nullable()),
  content: z.string().trim().min(1, "Write the testimonial").max(400),
  rating: z.preprocess((v) => (v === "" || v === null || v === undefined ? null : v), z.coerce.number().int().min(1).max(5).nullable()),
  is_published: z.boolean().default(false),
});
export type TestimonialInput = z.input<typeof TestimonialInput>;

export async function saveTestimonial(id: string | null, raw: TestimonialInput) {
  return action(async () => {
    const admin = await requireAction("testimonials.manage");
    const input = TestimonialInput.parse(raw);
    const db = createServiceClient();
    if (!id) {
      const { data, error } = await db.from("testimonials").insert(input).select("id").single();
      if (error) throw new Error(error.message);
      await logActivity(admin, { action: "testimonial.created", entityType: "testimonial", entityId: data.id, entityLabel: input.author_name, after: input });
    } else {
      const { data: before } = await db.from("testimonials").select("*").eq("id", z.string().uuid().parse(id)).maybeSingle();
      if (!before) return { ok: false, error: "Testimonial not found." };
      const d = diff(before, input);
      if (!d.changed) return { ok: true, message: "No changes" };
      const { error } = await db.from("testimonials").update(input).eq("id", id);
      if (error) throw new Error(error.message);
      await logActivity(admin, { action: "testimonial.updated", entityType: "testimonial", entityId: id, entityLabel: input.author_name, before: d.before, after: d.after });
    }
    revalidatePath("/", "layout");
    return { ok: true, message: "Testimonial saved" };
  });
}

export async function deleteTestimonial(id: string) {
  return action(async () => {
    const admin = await requireAction("testimonials.manage");
    const db = createServiceClient();
    const { data: before } = await db.from("testimonials").select("*").eq("id", z.string().uuid().parse(id)).maybeSingle();
    if (!before) return { ok: false, error: "Testimonial not found." };
    const { error } = await db.from("testimonials").delete().eq("id", id);
    if (error) throw new Error(error.message);
    await logActivity(admin, { action: "testimonial.deleted", entityType: "testimonial", entityId: id, entityLabel: before.author_name, before });
    revalidatePath("/", "layout");
    return { ok: true, message: "Testimonial deleted" };
  });
}
