"use server";

import { revalidatePath } from "next/cache";
import { currentUser, supabaseServer } from "@/lib/supabase/server";

/** Deletes one of the customer's own projects and all its versions. Used free generations stay counted. */
export async function deleteProject(f: FormData) {
  const user = await currentUser();
  if (!user) return;
  const id = String(f.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const db = await supabaseServer();
  await db.from("studio_projects").delete().eq("id", id).eq("user_id", user.id);
  revalidatePath("/account/projects");
  revalidatePath("/account");
}
