import { NextRequest, NextResponse } from "next/server";
import { normalizeTestList, normalizeTestRecord, StoredTestRecord } from "@/lib/tests-store";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://bwieermnbwiwbyavpmeb.supabase.co";
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ3aWVlcm1uYndpd2J5YXZwbWViIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MzM0NTE4OCwiZXhwIjoyMTA4OTIxMTg4fQ.qjj_1xG3bDEYYk4aAsFE7pmEB0QeP7q-YFvvQVW26jo";

const BUCKET = "resources";
const OBJECT_PATH = "platform/tests.json";

function storageHeaders(extra?: Record<string, string>) {
  return {
    apikey: supabaseServiceKey,
    Authorization: `Bearer ${supabaseServiceKey}`,
    ...extra,
  };
}

async function readTestsFromStorage(): Promise<StoredTestRecord[]> {
  try {
    const res = await fetch(`${supabaseUrl}/storage/v1/object/${BUCKET}/${OBJECT_PATH}`, {
      method: "GET",
      headers: storageHeaders(),
      cache: "no-store",
    });

    if (!res.ok) {
      return [];
    }

    const parsed = await res.json();
    if (Array.isArray(parsed)) {
      return normalizeTestList(parsed) as StoredTestRecord[];
    }
    return [];
  } catch {
    return [];
  }
}

async function writeTestsToStorage(tests: StoredTestRecord[]): Promise<StoredTestRecord[]> {
  const normalized = normalizeTestList(tests) as StoredTestRecord[];
  const payload = JSON.stringify(normalized);

  const res = await fetch(`${supabaseUrl}/storage/v1/object/${BUCKET}/${OBJECT_PATH}`, {
    method: "POST",
    headers: storageHeaders({
      "Content-Type": "application/json",
      "x-upsert": "true",
      "cache-control": "0",
    }),
    body: payload,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "Unknown storage error");
    throw new Error(`Failed to persist tests (${res.status}): ${errText}`);
  }

  return normalized;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const grade = searchParams.get("grade");
    const includeDrafts = searchParams.get("includeDrafts") === "true";

    const allTests = await readTestsFromStorage();

    if (id) {
      const match =
        allTests.find(
          (t) =>
            t.id === id ||
            t.title?.toLowerCase().replace(/\s+/g, "-") === id
        ) || null;
      return NextResponse.json(
        { success: true, test: match },
        {
          status: 200,
          headers: { "Cache-Control": "no-store, max-age=0" },
        }
      );
    }

    let filtered = includeDrafts
      ? allTests
      : allTests.filter((t) => (t.status || "Published") === "Published");

    if (grade && grade !== "All" && grade !== "All Classes") {
      filtered = filtered.filter((t) => (t.grade || "Class 2") === grade);
    }

    return NextResponse.json(
      { success: true, tests: filtered, total: allTests.length },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (error: any) {
    console.error("[API TESTS GET ERROR]", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to load tests", tests: [] },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (Array.isArray(body?.tests)) {
      const saved = await writeTestsToStorage(body.tests);
      return NextResponse.json(
        { success: true, tests: saved },
        { status: 200 }
      );
    }

    if (body?.test && typeof body.test === "object") {
      const existing = await readTestsFromStorage();
      const incoming = normalizeTestRecord(body.test) as StoredTestRecord;
      const idx = existing.findIndex((t) => t.id === incoming.id);
      const updated =
        idx >= 0
          ? existing.map((t, i) => (i === idx ? incoming : t))
          : [incoming, ...existing];
      const saved = await writeTestsToStorage(updated);
      return NextResponse.json(
        { success: true, test: incoming, tests: saved },
        { status: 200 }
      );
    }

    if (body?.deleteId) {
      const existing = await readTestsFromStorage();
      const filtered = existing.filter((t) => t.id !== body.deleteId);
      const saved = await writeTestsToStorage(filtered);
      return NextResponse.json(
        { success: true, tests: saved },
        { status: 200 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Invalid request payload" },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("[API TESTS POST ERROR]", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to save tests" },
      { status: 500 }
    );
  }
}
