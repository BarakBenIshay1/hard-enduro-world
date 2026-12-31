"use server";
import { getAuthSession, hasPermission } from "@/lib/auth";
import {
  officialReviewTargets,
  runOfficialReviewTarget,
} from "@/jobs/automation/official-review-ingestion";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function runOfficialSource(formData: FormData) {
  const session = await getAuthSession();
  if (!hasPermission(session, "automation:manage"))
    redirect("/admin/automation?error=permission");
  if (process.env.VERCEL_ENV !== "production")
    redirect("/admin/automation?error=production-only");
  const target = String(formData.get("target") ?? "");
  if (!officialReviewTargets.includes(target))
    redirect("/admin/automation?error=unknown-source");
  try {
    await runOfficialReviewTarget(target);
  } catch {
    redirect("/admin/automation?error=failed");
  }
  revalidatePath("/admin/automation");
  revalidatePath("/admin/review");
  redirect("/admin/automation?ran=1");
}
