import { isAuthorizedCron } from "@/jobs/automation/cron-auth";
import {
  officialReviewTargets,
  runOfficialReviewTarget,
} from "@/jobs/automation/official-review-ingestion";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(
  request: Request,
  context: { params: Promise<{ source: string }> },
) {
  if (!isAuthorizedCron(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (process.env.VERCEL_ENV !== "production") {
    return Response.json({ error: "Production-only scheduled import" }, { status: 403 });
  }
  const { source } = await context.params;
  if (!officialReviewTargets.includes(source)) {
    return Response.json({ error: "Unknown source" }, { status: 404 });
  }
  try {
    return Response.json(await runOfficialReviewTarget(source));
  } catch {
    return Response.json({ error: "Review ingestion failed" }, { status: 502 });
  }
}
