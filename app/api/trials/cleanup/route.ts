import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { cleanUpExpiredTrials } from "@/lib/trial/cleanup";
import { isAuthorizedCronRequest } from "@/lib/trial/schedule";

export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return NextResponse.json({ error: "Trial cleanup is not configured" }, { status: 503 });
  }

  const activeTrials = await cleanUpExpiredTrials(admin, new Date());
  if (activeTrials === null) {
    return NextResponse.json({ error: "Trial cleanup failed" }, { status: 503 });
  }
  return NextResponse.json({ activeTrials, checkedAt: new Date().toISOString() });
}
