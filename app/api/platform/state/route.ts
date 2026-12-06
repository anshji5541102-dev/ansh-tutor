import { NextRequest, NextResponse } from "next/server";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://bwieermnbwiwbyavpmeb.supabase.co";
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ3aWVlcm1uYndpd2J5YXZwbWViIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MzM0NTE4OCwiZXhwIjoyMTA4OTIxMTg4fQ.qjj_1xG3bDEYYk4aAsFE7pmEB0QeP7q-YFvvQVW26jo";

const BUCKET = "resources";
const OBJECT_PATH = "platform/state.json";

const DEFAULT_STATE = {
  batches: [] as any[],
  live: [] as any[],
  lectures: [] as any[],
  dpps: [] as any[],
  notes: [] as any[],
  library: [] as any[],
  announcements: [] as any[],
};

function storageHeaders(extra?: Record<string, string>) {
  return {
    apikey: supabaseServiceKey,
    Authorization: `Bearer ${supabaseServiceKey}`,
    ...extra,
  };
}

async function readState() {
  try {
    const res = await fetch(`${supabaseUrl}/storage/v1/object/${BUCKET}/${OBJECT_PATH}`, {
      method: "GET",
      headers: storageHeaders(),
      cache: "no-store",
    });
    if (!res.ok) return { ...DEFAULT_STATE };
    const parsed = await res.json();
    return {
      batches: Array.isArray(parsed?.batches) ? parsed.batches : [],
      live: Array.isArray(parsed?.live) ? parsed.live : [],
      lectures: Array.isArray(parsed?.lectures) ? parsed.lectures : [],
      dpps: Array.isArray(parsed?.dpps) ? parsed.dpps : [],
      notes: Array.isArray(parsed?.notes) ? parsed.notes : [],
      library: Array.isArray(parsed?.library) ? parsed.library : [],
      announcements: Array.isArray(parsed?.announcements) ? parsed.announcements : [],
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export async function GET() {
  const state = await readState();
  return NextResponse.json(
    { success: true, state },
    { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const current = await readState();

    const nextState = {
      batches: Array.isArray(body?.batches) ? body.batches : current.batches,
      live: Array.isArray(body?.live) ? body.live : current.live,
      lectures: Array.isArray(body?.lectures) ? body.lectures : current.lectures,
      dpps: Array.isArray(body?.dpps) ? body.dpps : current.dpps,
      notes: Array.isArray(body?.notes) ? body.notes : current.notes,
      library: Array.isArray(body?.library) ? body.library : current.library,
      announcements: Array.isArray(body?.announcements) ? body.announcements : current.announcements,
    };

    const res = await fetch(`${supabaseUrl}/storage/v1/object/${BUCKET}/${OBJECT_PATH}`, {
      method: "POST",
      headers: storageHeaders({
        "Content-Type": "application/json",
        "x-upsert": "true",
        "cache-control": "0",
      }),
      body: JSON.stringify(nextState),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "Failed to save state");
      throw new Error(errText);
    }

    return NextResponse.json({ success: true, state: nextState }, { status: 200 });
  } catch (error: any) {
    console.error("[API PLATFORM STATE POST ERROR]", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to save platform state" },
      { status: 500 }
    );
  }
}
