import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";

/** Expires cached public data now (after reviews, admin changes, the daily cron, scripts). */
export function revalidateAll() {
  revalidateTag("content", { expire: 0 });
  revalidatePath("/", "layout");
}
