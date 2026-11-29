import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";

/** After any admin change: refresh every public page and cached profile/settings data. */
export function refreshPublic() {
  revalidatePath("/", "layout");
  revalidateTag("profiles");
  revalidateTag("settings");
}
