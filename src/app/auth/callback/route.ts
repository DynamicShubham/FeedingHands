import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const requestedRole = searchParams.get("role");
  const next = searchParams.get("next");

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
    }

    const user = data.user;
    const displayName =
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined) ||
      user.email?.split("@")[0] ||
      "User";

    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id, role, verification_status")
      .eq("id", user.id)
      .single();

    let resolvedRole = existingProfile?.role || "claimer";

    // Allow selecting donor or claimer on initial signup (never admin)
    if (
      (requestedRole === "donor" || requestedRole === "claimer") &&
      resolvedRole !== "admin"
    ) {
      resolvedRole = requestedRole;
    }

    if (!existingProfile) {
      await supabase.from("profiles").insert({
        id: user.id,
        name: displayName,
        role: resolvedRole,
        verification_status: "contact_verified",
      });
    } else if (
      existingProfile.role !== "admin" &&
      (requestedRole === "donor" || requestedRole === "claimer") &&
      existingProfile.role !== requestedRole
    ) {
      await supabase
        .from("profiles")
        .update({ role: requestedRole })
        .eq("id", user.id);
    }

    if (resolvedRole === "donor") {
      await supabase
        .from("donor_profiles")
        .upsert({ user_id: user.id }, { onConflict: "user_id" });
    } else if (resolvedRole === "claimer") {
      await supabase
        .from("claimer_profiles")
        .upsert({ user_id: user.id }, { onConflict: "user_id" });
    }

    if (next && next.startsWith("/")) {
      return NextResponse.redirect(`${origin}${next}`);
    }
    const dest =
      resolvedRole === "admin"
        ? "/admin"
        : resolvedRole === "donor"
        ? "/donor"
        : "/claimer";
    return NextResponse.redirect(`${origin}${dest}`);
  } catch {
    return NextResponse.redirect(`${origin}/login?error=verification_failed`);
  }
}
