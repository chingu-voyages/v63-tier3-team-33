import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { homePathFor, isRole } from "@/lib/auth/rules";
import { claimInvite } from "@/lib/events/invite";
import { invitePath, inviteToken } from "@/lib/qr/rules";

/**
 * Where an organizer's event invite QR code leads. The invite token is
 * multi-use: every guest who scans it and signs in claims one spot, once per
 * confirmed email. Signed-out visitors sign in first and come back here.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/invite/[token]">) {
  const go = (path: string) => NextResponse.redirect(new URL(path, request.nextUrl.origin));

  const token = inviteToken(invitePath((await ctx.params).token));
  if (!token) return go("/dashboard?invite=invalid");

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) return go(`/sign-in?next=${encodeURIComponent(invitePath(token))}`);

  const { data: profile } = await supabase.from("profiles").select("role")
    .eq("id", userId).maybeSingle<{ role: string }>();
  if (!profile || !isRole(profile.role)) return go("/sign-in");
  // Only guests claim spots; organizers and admins go to their own home page.
  if (profile.role !== "guest") return go(homePathFor(profile.role));

  const registrationId = await claimInvite(token).catch((error: unknown) => {
    console.error("[invite]", error);
    return null;
  });
  if (!registrationId) return go("/dashboard?invite=failed");

  revalidatePath("/dashboard");
  revalidatePath("/events");
  return go("/dashboard?invite=claimed");
}
