export const TEST_CLASS_OPTIONS = [
  "Class 1",
  "Class 2",
  "Class 3",
  "Class 4",
  "Class 5",
  "Class 6",
  "Class 7",
  "Class 8",
] as const;

export const DEFAULT_MIGRATED_TEST_GRADE = "Class 2";

export interface StoredTestRecord {
  id: string;
  title: string;
  type: "FULL_MOCK" | "CHAPTER_TEST" | "DPP_QUIZ";
  subject: string;
  grade?: string;
  durationMins: number;
  totalMarks: number;
  totalQuestions: number;
  status: "Published" | "Draft";
  scheduledDate: string;
  positiveMarks?: number;
  negativeMarks?: number;
  batchId?: string;
  syllabus?: string;
  examMode?: "Online CBT" | "Offline Centre";
  questions?: any[];
}

/**
 * Normalizes test records, assigning Grade 2 ("Class 2") to any legacy test
 * that does not yet carry an explicit `grade` value.
 */
export function normalizeTestRecord<T extends Partial<StoredTestRecord>>(test: T): T & { grade: string } {
  const rawGrade = typeof test.grade === "string" ? test.grade.trim() : "";
  const validGrade = rawGrade ? rawGrade : DEFAULT_MIGRATED_TEST_GRADE;
  return {
    ...test,
    grade: validGrade,
    status: (test.status as "Published" | "Draft") || "Published",
  };
}

export function normalizeTestList<T extends Partial<StoredTestRecord>>(list: T[]): (T & { grade: string })[] {
  if (!Array.isArray(list)) return [];
  return list.map((item) => normalizeTestRecord(item));
}

export function mergeTestLists<T extends { id: string; grade?: string }>(
  primary: T[],
  secondary: T[]
): (T & { grade: string })[] {
  const map = new Map<string, T & { grade: string }>();
  for (const item of normalizeTestList(secondary)) {
    if (item && item.id) map.set(item.id, item);
  }
  for (const item of normalizeTestList(primary)) {
    if (item && item.id) map.set(item.id, item);
  }
  return Array.from(map.values());
}
