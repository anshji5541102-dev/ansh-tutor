import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://bwieermnbwiwbyavpmeb.supabase.co";
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ3aWVlcm1uYndpd2J5YXZwbWViIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MzM0NTE4OCwiZXhwIjoyMTA4OTIxMTg4fQ.qjj_1xG3bDEYYk4aAsFE7pmEB0QeP7q-YFvvQVW26jo";

function supabaseHeaders(extra?: Record<string, string>) {
  return {
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const profileId = cookieStore.get("user_profile_id")?.value;

    if (!profileId) {
      return NextResponse.json(
        { authenticated: false, profile: null },
        { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    // Support both UUID profile IDs and usr_<digits> fallback IDs
    let queryUrl = `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(profileId)}&select=*`;
    if (profileId.startsWith("usr_")) {
      const digits = profileId.replace("usr_", "");
      queryUrl = `${supabaseUrl}/rest/v1/profiles?phone=ilike.*${encodeURIComponent(digits)}&select=*`;
    }

    const res = await fetch(queryUrl, {
      method: "GET",
      headers: supabaseHeaders(),
      cache: "no-store",
    });

    if (res.ok) {
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        return NextResponse.json(
          { authenticated: true, profile: rows[0] },
          { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
        );
      }
    }

    return NextResponse.json(
      { authenticated: true, profile: null },
      { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error: any) {
    console.error("[API AUTH ME GET ERROR]", error);
    return NextResponse.json(
      { authenticated: false, profile: null, error: error?.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const cookieProfileId = cookieStore.get("user_profile_id")?.value;
    const body = await request.json();
    const targetId = body.id || cookieProfileId;

    if (!targetId) {
      return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
    }

    const updates: Record<string, any> = {};
    if (typeof body.name === "string" && body.name.trim()) updates.name = body.name.trim();
    if (typeof body.email === "string") updates.email = body.email.trim() || null;

    let updatedProfile: any = null;
    if (Object.keys(updates).length > 0 && !String(targetId).startsWith("local-")) {
      const filter = String(targetId).startsWith("usr_")
        ? `phone=ilike.*${encodeURIComponent(String(targetId).replace("usr_", ""))}`
        : `id=eq.${encodeURIComponent(String(targetId))}`;

      const res = await fetch(`${supabaseUrl}/rest/v1/profiles?${filter}`, {
        method: "PATCH",
        headers: supabaseHeaders({ Prefer: "return=representation" }),
        body: JSON.stringify(updates),
      });

      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length > 0) {
          updatedProfile = rows[0];
        }
      }
    }

    return NextResponse.json(
      { success: true, profile: updatedProfile },
      { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error: any) {
    console.error("[API AUTH ME PATCH ERROR]", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to update profile" },
      { status: 500 }
    );
  }
}
