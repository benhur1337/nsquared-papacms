"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/session";
import { settingsTable } from "@/src/db/schema";
import { db } from "@/src/index";

export async function getSiteSettings() {
  const [settings] = await db.select().from(settingsTable).limit(1);
  return settings ?? null;
}

export async function updateBrandLogo(
  url: string,
): Promise<{ success: true } | { success: false; error: string }> {
  if (!(await verifySession())) {
    return { success: false, error: "Unauthorized. Please log in again." };
  }

  const brandLogoUrl = url.trim() || null;
  const [existing] = await db.select({ id: settingsTable.id }).from(settingsTable).limit(1);

  if (existing) {
    await db
      .update(settingsTable)
      .set({ brandLogoUrl, updatedAt: new Date() })
      .where(eq(settingsTable.id, existing.id));
  } else {
    await db.insert(settingsTable).values({ brandLogoUrl });
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/dashboard");

  return { success: true };
}
