"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminSidebar, { AdminTab } from "@/components/admin/AdminSidebar";
import { isBatchValid, getDaysRemaining } from "@/lib/batchValidity";
import { QuestionItem } from "@/lib/test-data";
import {
  TEST_CLASS_OPTIONS,
  DEFAULT_MIGRATED_TEST_GRADE,
  normalizeTestList,
  mergeTestLists,
} from "@/lib/tests-store";
import DateGridPicker, { formatDateLong } from "@/components/ui/DateGridPicker";
import {
  LayoutDashboard,
  ShieldAlert,
  GraduationCap,
  FolderPlus,
  Radio,
  FileCheck,
  BookOpen,
  Users,
  Bell,
  Headphones,
  Plus,
  Lock,
  Unlock,
  CheckCircle2,
  Trash2,
  MessageCircle,
  Phone,
  Mail,
  MapPin,
  Check,
  AlertTriangle,
  Play,
  Copy,
  Send,
  Search,
  Eye,
  Download,
  Video,
  FileText,
  ExternalLink,
  Layers,
  Clock,
  ArrowRight,
  X,
  Sparkles,
  UploadCloud,
  ImageIcon,
  Sliders,
  CheckSquare,
  Settings,
  Edit3,
  Loader2,
} from "lucide-react";

// ==========================================
// TYPE DEFINITIONS
// ==========================================
interface PayLaterRecord {
  id: string;
  orderId: string;
  orderDate: string;
  dueDate: string;
  studentName: string;
  phone: string;
  email: string;
  address: string;
  batchTitle: string;
  amount: number;
  daysRemaining: number;
  isBlocked: boolean;
  isPaid: boolean;
}

interface BatchRecord {
  id: string;
  title: string;
  grade: string;
  faculty: string;
  targetYear: string;
  validityDate?: string;
  status: "Active" | "Upcoming";
  bannerBg: string;
  bannerTextColor: string;
  bannerLabel: string;
  bannerImg?: string;
  price?: number;
}

// BATCH CONTENT: Recorded Videos, Notes, DPPs
interface LectureRecord {
  id: string;
  batchId: string;
  subject: string;
  chapter: string;
  lectureNumber: string;
  title: string;
  educator: string;
  duration: string;
  videoUrl: string;
  date: string;
  thumbnail?: string;
}

interface NotesRecord {
  id: string;
  batchId: string;
  subject: string;
  chapter: string;
  title: string;
  fileName: string;
  pages: number;
  date: string;
  thumbnail?: string;
}

interface DppRecord {
  id: string;
  batchId: string;
  subject: string;
  chapter: string;
  dppNumber: string;
  title: string;
  questionsCount: number;
  totalMarks: number;
  dppFile: string;
  solutionFile: string;
  date: string;
  durationMins?: number;
  positiveMarks?: number;
  negativeMarks?: number;
  questions?: QuestionItem[];
}

// TEST SERIES & CBT
interface TestSeriesRecord {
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
  questions?: QuestionItem[];
}

// DIGITAL LIBRARY
interface LibraryResourceRecord {
  id: string;
  title: string;
  subject: string;
  category: "Question Bank" | "Formula Sheet" | "NCERT Exemplar" | "PYQs";
  classGrade: string;
  questionsCount: number;
  fileName: string;
  topics: string[];
  coverBg: string;
  coverAccent: string;
  thumbnail?: string;
}

interface LiveClassRecord {
  id: string;
  title: string;
  subject: string;
  faculty: string;
  batchId?: string;
  batch: string;
  time: string;
  date: string;
  isLive: boolean;
  thumbnail?: string;
}

interface StudentDirectoryItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  cls: string;
  enrolledBatch: string;
  status: "Active" | "Grace Period" | "Blocked (Unpaid)";
}

interface AnnouncementItem {
  id: string;
  title: string;
  target: string;
  date: string;
  priority: "High" | "Normal";
  content: string;
}

interface SupportTicketItem {
  id: string;
  studentName: string;
  phone: string;
  category: "Academic Doubt" | "Pay Later Issue" | "Batch Access" | "Technical";
  message: string;
  date: string;
  status: "Open" | "Resolved";
}

// Reusable Direct Thumbnail / Image Upload Component
function ThumbnailUploadField({
  label,
  value,
  onChange,
  aspectRatio = "16:9",
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  aspectRatio?: string;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file (PNG, JPG, WebP).");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const res = event.target?.result as string;
      if (res) onChange(res);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="font-bold text-gray-700 block text-xs">{label}</label>
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
            className="text-[11px] font-bold text-red-600 hover:text-red-700 cursor-pointer"
          >
            Remove Image
          </button>
        )}
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFile}
        accept="image/png, image/jpeg, image/jpg, image/webp"
        className="hidden"
      />

      {value ? (
        <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-gray-200 group bg-gray-100 flex items-center justify-center">
          <img src={value} alt="Preview" className="w-full h-full object-cover" />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute inset-0 bg-black/45 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 font-bold text-xs cursor-pointer"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Change Image (16:9)</span>
          </button>
        </div>
      ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-gray-300 hover:border-[#5A4BDA] rounded-xl p-4 flex flex-col items-center justify-center gap-1 cursor-pointer bg-gray-50/60 hover:bg-indigo-50/30 transition-all text-center aspect-video max-h-40 w-full"
        >
          <UploadCloud className="w-5 h-5 text-[#5A4BDA]" />
          <span className="font-bold text-xs text-gray-700">Click to upload 16:9 thumbnail</span>
          <span className="text-[10px] text-gray-400">PNG, JPG, WebP (16:9 Aspect Ratio)</span>
        </div>
      )}
    </div>
  );
}

function AdminPortalContent() {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // ==========================================
  // 1. PAY LATER QUEUE (Clean dynamic state)
  // ==========================================
  const [payLaterList, setPayLaterList] = useState<PayLaterRecord[]>([]);

  // ==========================================
  // 2. BATCHES (Dynamic State, Stored in LocalStorage)
  // ==========================================
  const [batchesList, setBatchesList] = useState<BatchRecord[]>([]);

  // ==========================================
  // 3. BATCH CONTENT (Recorded Videos, Notes, DPPs)
  // ==========================================
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [contentSubTab, setContentSubTab] = useState<"Lectures" | "Notes" | "DPPs">("Lectures");

  const [lecturesList, setLecturesList] = useState<LectureRecord[]>([]);
  const [notesList, setNotesList] = useState<NotesRecord[]>([]);
  const [dppsList, setDppsList] = useState<DppRecord[]>([]);

  // ==========================================
  // 4. TEST SERIES & CBT TESTS
  // ==========================================
  const [testSeriesList, setTestSeriesList] = useState<TestSeriesRecord[]>([]);

  // ==========================================
  // 5. DIGITAL LIBRARY (Question Banks & Books)
  // ==========================================
  const [libraryList, setLibraryList] = useState<LibraryResourceRecord[]>([]);

  // ==========================================
  // 6. LIVE CLASSES
  // ==========================================
  const [liveList, setLiveList] = useState<LiveClassRecord[]>([]);

  // ==========================================
  // 7. STUDENTS & ANNOUNCEMENTS & TICKETS
  // ==========================================
  const [studentsList, setStudentsList] = useState<StudentDirectoryItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicketItem[]>([]);

  // ==========================================
  // ==========================================
  // REAL EDTECH ASSESSMENT & QUESTION STUDIO STATE (PW / NextToppers Model)
  // ==========================================
  const [questionStudioOpen, setQuestionStudioOpen] = useState(false);
  const [activeAssessment, setActiveAssessment] = useState<{
    type: "test" | "dpp";
    item: any;
  } | null>(null);
  const [isQuestionFormOpen, setIsQuestionFormOpen] = useState(false);
  const [editingQuestionIndex, setEditingQuestionIndex] = useState<number | null>(null);

  // Question Form Fields
  const [qText, setQText] = useState("");
  const [qOpt1, setQOpt1] = useState("");
  const [qOpt2, setQOpt2] = useState("");
  const [qOpt3, setQOpt3] = useState("");
  const [qOpt4, setQOpt4] = useState("");
  const [qCorrectKey, setQCorrectKey] = useState("1");
  const [qExplanation, setQExplanation] = useState("");
  const [qConcept, setQConcept] = useState("");

  // Assessment Settings & Marking Scheme Modal State
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [editingAssessment, setEditingAssessment] = useState<{
    type: "test" | "dpp";
    item: any;
  } | null>(null);
  const [setModalTitle, setSetModalTitle] = useState("");
  const [setModalSubject, setSetModalSubject] = useState("Mathematics");
  const [setModalGrade, setSetModalGrade] = useState(DEFAULT_MIGRATED_TEST_GRADE);
  const [setModalChapter, setSetModalChapter] = useState("Chapter 01");
  const [setModalDuration, setSetModalDuration] = useState<number>(20);
  const [setModalPositiveMarks, setSetModalPositiveMarks] = useState<number>(4);
  const [setModalNegativeMarks, setSetModalNegativeMarks] = useState<number>(1);
  const [setModalStatus, setSetModalStatus] = useState<"Published" | "Draft">("Published");

  const syncTestsToServer = async (list: TestSeriesRecord[]) => {
    try {
      await fetch("/api/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tests: list }),
      });
    } catch (err) {
      console.error("Failed to sync tests to server:", err);
    }
  };

  // Create Modal Extra Fields for Marking Scheme
  const [newDppDuration, setNewDppDuration] = useState("20");
  const [newDppPositiveMarks, setNewDppPositiveMarks] = useState("4");
  const [newDppNegativeMarks, setNewDppNegativeMarks] = useState("1");

  const [newTestPositiveMarks, setNewTestPositiveMarks] = useState("4");
  const [newTestNegativeMarks, setNewTestNegativeMarks] = useState("1");

  // Handler: Open Question Studio
  const handleOpenQuestionStudio = (type: "test" | "dpp", item: any) => {
    const questions = Array.isArray(item.questions) ? item.questions : [];

    const updatedItem = {
      ...item,
      positiveMarks: item.positiveMarks || 4,
      negativeMarks: item.negativeMarks !== undefined ? item.negativeMarks : 1,
      durationMins: item.durationMins || (type === "dpp" ? 20 : 180),
      questions,
      questionsCount: questions.length,
      totalQuestions: questions.length,
      totalMarks: questions.length * (item.positiveMarks || 4),
    };

    setActiveAssessment({ type, item: updatedItem });
    setIsQuestionFormOpen(false);
    setEditingQuestionIndex(null);
    setQuestionStudioOpen(true);
  };

  // Handler: Open Question Form (Add New)
  const handleOpenAddQuestion = () => {
    setQText("");
    setQOpt1("");
    setQOpt2("");
    setQOpt3("");
    setQOpt4("");
    setQCorrectKey("1");
    setQExplanation("");
    setQConcept("");
    setEditingQuestionIndex(null);
    setIsQuestionFormOpen(true);
  };

  // Handler: Open Question Form (Edit Existing)
  const handleOpenEditQuestion = (index: number) => {
    if (!activeAssessment) return;
    const q = activeAssessment.item.questions[index];
    if (!q) return;

    setQText(q.text || "");
    setQOpt1(q.options?.[0]?.text || "");
    setQOpt2(q.options?.[1]?.text || "");
    setQOpt3(q.options?.[2]?.text || "");
    setQOpt4(q.options?.[3]?.text || "");
    setQCorrectKey(q.correctOptionKey || "1");
    setQExplanation(
      Array.isArray(q.explanation?.steps)
        ? q.explanation.steps.join("\n")
        : typeof q.explanation === "string"
        ? q.explanation
        : ""
    );
    setQConcept(q.explanation?.concept || "");
    setEditingQuestionIndex(index);
    setIsQuestionFormOpen(true);
  };

  // Handler: Save Question (Add or Update)
  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssessment || !qText.trim()) return;

    const currentQuestions: QuestionItem[] = activeAssessment.item.questions || [];
    const questionId =
      editingQuestionIndex !== null && currentQuestions[editingQuestionIndex]
        ? currentQuestions[editingQuestionIndex].id
        : Date.now();

    const qNumber =
      editingQuestionIndex !== null
        ? editingQuestionIndex + 1
        : currentQuestions.length + 1;

    const newQ: QuestionItem = {
      id: questionId,
      subject: activeAssessment.item.subject || "Mathematics",
      questionNumber: qNumber,
      text: qText.trim(),
      options: [
        { key: "1", text: qOpt1.trim() || "Option 1" },
        { key: "2", text: qOpt2.trim() || "Option 2" },
        { key: "3", text: qOpt3.trim() || "Option 3" },
        { key: "4", text: qOpt4.trim() || "Option 4" },
      ],
      correctOptionKey: qCorrectKey,
      explanation: {
        steps: qExplanation.trim().split("\n").filter(Boolean),
        concept: qConcept.trim() || "Core Curriculum Concept",
        conclusion: `Therefore, Option ${qCorrectKey} is correct.`,
      },
    };

    let updatedQuestions: QuestionItem[];
    if (editingQuestionIndex !== null) {
      updatedQuestions = [...currentQuestions];
      updatedQuestions[editingQuestionIndex] = newQ;
    } else {
      updatedQuestions = [...currentQuestions, newQ];
    }

    const updatedItem = {
      ...activeAssessment.item,
      questions: updatedQuestions,
      questionsCount: updatedQuestions.length,
      totalQuestions: updatedQuestions.length,
      totalMarks: updatedQuestions.length * (activeAssessment.item.positiveMarks || 4),
    };

    setActiveAssessment({ type: activeAssessment.type, item: updatedItem });

    if (activeAssessment.type === "test") {
      setTestSeriesList((prev) => {
        const next = prev.map((t) => (t.id === updatedItem.id ? updatedItem : t));
        void syncTestsToServer(next);
        return next;
      });
    } else {
      setDppsList((prev) => prev.map((d) => (d.id === updatedItem.id ? updatedItem : d)));
    }

    setIsQuestionFormOpen(false);
    setEditingQuestionIndex(null);
    showToast(editingQuestionIndex !== null ? "Question updated successfully!" : "New question added to assessment!");
  };

  // Handler: Delete Question
  const handleDeleteQuestion = (index: number) => {
    if (!activeAssessment) return;
    const updatedQuestions = activeAssessment.item.questions
      .filter((_: any, i: number) => i !== index)
      .map((q: QuestionItem, i: number) => ({ ...q, questionNumber: i + 1 }));

    const updatedItem = {
      ...activeAssessment.item,
      questions: updatedQuestions,
      questionsCount: updatedQuestions.length,
      totalQuestions: updatedQuestions.length,
      totalMarks: updatedQuestions.length * (activeAssessment.item.positiveMarks || 4),
    };

    setActiveAssessment({ type: activeAssessment.type, item: updatedItem });

    if (activeAssessment.type === "test") {
      setTestSeriesList((prev) => {
        const next = prev.map((t) => (t.id === updatedItem.id ? updatedItem : t));
        void syncTestsToServer(next);
        return next;
      });
    } else {
      setDppsList((prev) => prev.map((d) => (d.id === updatedItem.id ? updatedItem : d)));
    }
    showToast("Question removed from test");
  };

  // Handler: Open Assessment Settings & Marking Scheme Modal
  const handleOpenSettings = (type: "test" | "dpp", item: any) => {
    setEditingAssessment({ type, item });
    setSetModalTitle(item.title || item.dppNumber || "");
    setSetModalSubject(item.subject || "Mathematics");
    setSetModalGrade(item.grade || DEFAULT_MIGRATED_TEST_GRADE);
    setSetModalChapter(item.chapter || "Chapter 01");
    setSetModalDuration(item.durationMins || (type === "dpp" ? 20 : 180));
    setSetModalPositiveMarks(item.positiveMarks || 4);
    setSetModalNegativeMarks(item.negativeMarks !== undefined ? item.negativeMarks : 1);
    setSetModalStatus(item.status || "Published");
    setSettingsModalOpen(true);
  };

  // Handler: Save Assessment Settings & Marking Scheme
  const handleSaveAssessmentSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAssessment) return;

    const qCount = editingAssessment.item.questions?.length || editingAssessment.item.questionsCount || 10;
    const pos = Number(setModalPositiveMarks) || 4;
    const neg = Number(setModalNegativeMarks) || 0;
    const dur = Number(setModalDuration) || 20;

    const updated = {
      ...editingAssessment.item,
      title: setModalTitle.trim(),
      subject: setModalSubject,
      grade: setModalGrade || DEFAULT_MIGRATED_TEST_GRADE,
      chapter: setModalChapter,
      durationMins: dur,
      positiveMarks: pos,
      negativeMarks: neg,
      totalMarks: qCount * pos,
      status: setModalStatus,
    };

    if (editingAssessment.type === "test") {
      setTestSeriesList((prev) => {
        const next = prev.map((t) => (t.id === updated.id ? updated : t));
        void syncTestsToServer(next);
        return next;
      });
    } else {
      setDppsList((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    }

    setSettingsModalOpen(false);
    showToast(`Marking scheme & settings updated for "${updated.title}" (${updated.grade})!`);
  };

  // ==========================================
  // UNIFIED 3-STEP ASSESSMENT PUBLISHING WIZARD (PW & NextToppers Model)
  // Everything set (Questions, Marking Scheme, Solutions) BEFORE publish!
  // ==========================================
  const [assessmentWizardOpen, setAssessmentWizardOpen] = useState(false);
  const [wizardType, setWizardType] = useState<"dpp" | "test">("dpp");
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);

  // Step 1: Details & Marking Scheme
  const [wizTitle, setWizTitle] = useState("");
  const [wizCode, setWizCode] = useState("");
  const [wizCategory, setWizCategory] = useState<"FULL_MOCK" | "CHAPTER_TEST" | "DPP_QUIZ">("DPP_QUIZ");
  const [wizSubject, setWizSubject] = useState("Mathematics");
  const [wizGrade, setWizGrade] = useState<string>(DEFAULT_MIGRATED_TEST_GRADE);
  const [wizChapter, setWizChapter] = useState("");
  const [wizDuration, setWizDuration] = useState<number>(20);
  const [wizPositiveMarks, setWizPositiveMarks] = useState<number>(4);
  const [wizNegativeMarks, setWizNegativeMarks] = useState<number>(1);
  const [wizExamMode, setWizExamMode] = useState<"Online CBT" | "Offline Centre">("Online CBT");
  const [wizSyllabus, setWizSyllabus] = useState<string>("");
  const [wizScheduledDate, setWizScheduledDate] = useState<string>("");
  const [todayLabel, setTodayLabel] = useState<string>("Today");
  const [tomorrowLabel, setTomorrowLabel] = useState<string>("Tomorrow");

  // Step 2: Questions & Solutions Builder
  const [wizQuestions, setWizQuestions] = useState<QuestionItem[]>([]);
  const [wizIsAddingQ, setWizIsAddingQ] = useState(false);
  const [wizEditingIndex, setWizEditingIndex] = useState<number | null>(null);

  const [wizQText, setWizQText] = useState("");
  const [wizQOpt1, setWizQOpt1] = useState("");
  const [wizQOpt2, setWizQOpt2] = useState("");
  const [wizQOpt3, setWizQOpt3] = useState("");
  const [wizQOpt4, setWizQOpt4] = useState("");
  const [wizQCorrectKey, setWizQCorrectKey] = useState("1");
  const [wizQExplanation, setWizQExplanation] = useState("");
  const [wizQConcept, setWizQConcept] = useState("");

  // Open Wizard for DPP (Clean start - no demo questions)
  const handleOpenDppWizard = () => {
    const activeBatch = batchesList.find((b) => b.id === selectedBatchId);
    setWizardType("dpp");
    setWizCategory("DPP_QUIZ");
    setWizTitle("");
    setWizCode("");
    setWizSubject(selectedSubject || "Mathematics");
    setWizGrade(activeBatch?.grade || DEFAULT_MIGRATED_TEST_GRADE);
    setWizChapter("");
    setWizDuration(20);
    setWizPositiveMarks(4);
    setWizNegativeMarks(1);
    setWizExamMode("Online CBT");
    setWizSyllabus("");

    // Start with empty questions list - no demo content!
    setWizQuestions([]);
    setWizIsAddingQ(false);
    setWizEditingIndex(null);
    setWizardStep(1);
    setAssessmentWizardOpen(true);
  };

  // Open Wizard for CBT Test (Clean start - no demo questions)
  const handleOpenTestWizard = () => {
    const activeBatch = batchesList.find((b) => b.id === selectedBatchId);
    setWizardType("test");
    setWizCategory("FULL_MOCK");
    setWizTitle("");
    setWizCode("");
    setWizSubject(selectedSubject || "Mathematics");
    setWizGrade(activeBatch?.grade || DEFAULT_MIGRATED_TEST_GRADE);
    setWizChapter("");
    setWizDuration(180);
    setWizPositiveMarks(4);
    setWizNegativeMarks(1);
    setWizExamMode("Online CBT");
    setWizSyllabus("");

    // Start with empty questions list - no demo content!
    setWizQuestions([]);
    setWizIsAddingQ(false);
    setWizEditingIndex(null);
    setWizardStep(1);
    setAssessmentWizardOpen(true);
  };

  // Open Question Form in Wizard
  const handleWizOpenAddQ = () => {
    setWizQText("");
    setWizQOpt1("");
    setWizQOpt2("");
    setWizQOpt3("");
    setWizQOpt4("");
    setWizQCorrectKey("1");
    setWizQExplanation("");
    setWizQConcept("");
    setWizEditingIndex(null);
    setWizIsAddingQ(true);
  };

  const handleWizOpenEditQ = (idx: number) => {
    const q = wizQuestions[idx];
    if (!q) return;
    setWizQText(q.text || "");
    setWizQOpt1(q.options?.[0]?.text || "");
    setWizQOpt2(q.options?.[1]?.text || "");
    setWizQOpt3(q.options?.[2]?.text || "");
    setWizQOpt4(q.options?.[3]?.text || "");
    setWizQCorrectKey(q.correctOptionKey || "1");
    setWizQExplanation(
      Array.isArray(q.explanation?.steps)
        ? q.explanation.steps.join("\n")
        : typeof q.explanation === "string"
        ? q.explanation
        : ""
    );
    setWizQConcept(q.explanation?.concept || "");
    setWizEditingIndex(idx);
    setWizIsAddingQ(true);
  };

  // Save Question in Wizard
  const handleWizSaveQ = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wizQText.trim()) return;

    const qNum = wizEditingIndex !== null ? wizEditingIndex + 1 : wizQuestions.length + 1;
    const qId = wizEditingIndex !== null && wizQuestions[wizEditingIndex] ? wizQuestions[wizEditingIndex].id : Date.now();

    const newQ: QuestionItem = {
      id: qId,
      subject: wizSubject,
      questionNumber: qNum,
      text: wizQText.trim(),
      options: [
        { key: "1", text: wizQOpt1.trim() || "Option A" },
        { key: "2", text: wizQOpt2.trim() || "Option B" },
        { key: "3", text: wizQOpt3.trim() || "Option C" },
        { key: "4", text: wizQOpt4.trim() || "Option D" },
      ],
      correctOptionKey: wizQCorrectKey,
      explanation: {
        steps: wizQExplanation.trim().split("\n").filter(Boolean),
        concept: wizQConcept.trim() || "Standard Curriculum Concept",
        conclusion: `Therefore, Option ${wizQCorrectKey} is correct.`,
      },
      positiveMarks: wizPositiveMarks,
      negativeMarks: wizNegativeMarks,
    };

    let updated: QuestionItem[];
    if (wizEditingIndex !== null) {
      updated = [...wizQuestions];
      updated[wizEditingIndex] = newQ;
    } else {
      updated = [...wizQuestions, newQ];
    }

    setWizQuestions(updated);
    setWizIsAddingQ(false);
    setWizEditingIndex(null);
    showToast(wizEditingIndex !== null ? "Question updated in test!" : "New question added to test!");
  };

  // Delete Question in Wizard
  const handleWizDeleteQ = (idx: number) => {
    const updated = wizQuestions.filter((_, i) => i !== idx).map((q, i) => ({ ...q, questionNumber: i + 1 }));
    setWizQuestions(updated);
    showToast("Question removed from test");
  };

  // Auto-fill 5 more questions in Wizard
  // Final Publish Handler
  const handleFinalPublishAssessment = () => {
    if (!wizTitle.trim()) {
      showToast("Please enter an assessment title");
      return;
    }
    if (wizQuestions.length === 0) {
      showToast("Please add at least 1 question before publishing!");
      return;
    }

    const totalMarks = wizQuestions.length * wizPositiveMarks;

    if (wizardType === "dpp") {
      const newDpp: DppRecord = {
        id: `dpp-${Date.now()}`,
        batchId: selectedBatchId || batchesList[0]?.id || "batch-class-8",
        subject: wizSubject,
        chapter: wizChapter || "General Chapter",
        dppNumber: wizCode.trim() || `DPP ${dppsList.length + 1}`,
        title: wizTitle.trim(),
        questionsCount: wizQuestions.length,
        durationMins: Number(wizDuration) || 20,
        positiveMarks: Number(wizPositiveMarks) || 4,
        negativeMarks: Number(wizNegativeMarks) || 0,
        totalMarks: totalMarks,
        dppFile: `${(wizCode || "DPP").replace(/\s+/g, "_")}_Questions.pdf`,
        solutionFile: `${(wizCode || "DPP").replace(/\s+/g, "_")}_Solutions.pdf`,
        date: wizScheduledDate || "Today",
        questions: wizQuestions,
      };

      setDppsList((prev) => [newDpp, ...prev]);
      setAssessmentWizardOpen(false);
      showToast(`🚀 DPP "${newDpp.dppNumber}: ${newDpp.title}" PUBLISHED with ${wizQuestions.length} Questions, ${wizPositiveMarks}/-${wizNegativeMarks} Scheme & Solutions!`);
    } else {
      const newTest: TestSeriesRecord = {
        id: `test-${Date.now()}`,
        title: wizTitle.trim(),
        type: wizCategory,
        subject: wizSubject,
        grade: wizGrade || DEFAULT_MIGRATED_TEST_GRADE,
        durationMins: Number(wizDuration) || 180,
        positiveMarks: Number(wizPositiveMarks) || 4,
        negativeMarks: Number.isFinite(Number(wizNegativeMarks)) ? Number(wizNegativeMarks) : 1,
        totalQuestions: wizQuestions.length,
        totalMarks: totalMarks,
        status: "Published",
        scheduledDate: wizScheduledDate || formatDateLong(new Date()),
        batchId: selectedBatchId || batchesList[0]?.id || "batch-class-8",
        syllabus: wizSyllabus.trim() || wizChapter.trim() || undefined,
        examMode: wizExamMode,
        questions: wizQuestions,
      };

      setTestSeriesList((prev) => {
        const next = [newTest, ...prev];
        void syncTestsToServer(next);
        return next;
      });
      setAssessmentWizardOpen(false);
      showToast(`🚀 CBT Mock "${newTest.title}" (${newTest.grade}) PUBLISHED with ${wizQuestions.length} Questions!`);
    }
  };

  // MODALS STATE
  // ==========================================
  const [addBatchModalOpen, setAddBatchModalOpen] = useState(false);
  const [addLiveModalOpen, setAddLiveModalOpen] = useState(false);
  const [addAnnouncementModalOpen, setAddAnnouncementModalOpen] = useState(false);
  const [selectedEmailNotice, setSelectedEmailNotice] = useState<PayLaterRecord | null>(null);

  // Content Upload Modals
  const [uploadLectureModalOpen, setUploadLectureModalOpen] = useState(false);
  const [uploadNotesModalOpen, setUploadNotesModalOpen] = useState(false);
  const [uploadDppModalOpen, setUploadDppModalOpen] = useState(false);
  const [createTestModalOpen, setCreateTestModalOpen] = useState(false);
  const [uploadLibraryModalOpen, setUploadLibraryModalOpen] = useState(false);

  // Filter & Search states
  const [payLaterFilter, setPayLaterFilter] = useState<"all" | "overdue" | "blocked" | "paid">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Form states for Content Upload
  const [newLecTitle, setNewLecTitle] = useState("");
  const [newLecChapter, setNewLecChapter] = useState("");
  const [newLecNumber, setNewLecNumber] = useState("");
  const [newLecEducator, setNewLecEducator] = useState("");
  const [newLecDuration, setNewLecDuration] = useState("");
  const [newLecUrl, setNewLecUrl] = useState("");
  const [newLecThumbnail, setNewLecThumbnail] = useState("");

  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteChapter, setNewNoteChapter] = useState("");
  const [newNoteFileName, setNewNoteFileName] = useState("");
  const [newNotePages, setNewNotePages] = useState("");
  const [newNoteThumbnail, setNewNoteThumbnail] = useState("");

  const [newDppTitle, setNewDppTitle] = useState("");
  const [newDppChapter, setNewDppChapter] = useState("");
  const [newDppNumber, setNewDppNumber] = useState("");
  const [newDppQuestions, setNewDppQuestions] = useState("");
  const [newDppMarks, setNewDppMarks] = useState("");

  const [newTestTitle, setNewTestTitle] = useState("");
  const [newTestType, setNewTestType] = useState<"FULL_MOCK" | "CHAPTER_TEST" | "DPP_QUIZ">("FULL_MOCK");
  const [newTestGrade, setNewTestGrade] = useState<string>(DEFAULT_MIGRATED_TEST_GRADE);
  const [newTestDuration, setNewTestDuration] = useState("180");
  const [newTestMarks, setNewTestMarks] = useState("100");
  const [newTestQuestions, setNewTestQuestions] = useState("25");

  const [newLibTitle, setNewLibTitle] = useState("");
  const [newLibCategory, setNewLibCategory] = useState<"Question Bank" | "Formula Sheet" | "NCERT Exemplar" | "PYQs">("Question Bank");
  const [newLibSubject, setNewLibSubject] = useState("Mathematics");
  const [newLibQuestions, setNewLibQuestions] = useState("");
  const [newLibTopics, setNewLibTopics] = useState("");
  const [newLibThumbnail, setNewLibThumbnail] = useState("");

  const [newBatchTitle, setNewBatchTitle] = useState("");
  const [newBatchGrade, setNewBatchGrade] = useState("Class 8");
  const [newBatchFaculty, setNewBatchFaculty] = useState("");
  const [newBatchTargetYear, setNewBatchTargetYear] = useState("Session 2026-27");
  const [newBatchValidityDate, setNewBatchValidityDate] = useState("31 March 2027");
  const [newBatchBannerBg, setNewBatchBannerBg] = useState("bg-gradient-to-r from-[#5A4BDA] to-[#7B61FF]");
  const [newBatchBannerImg, setNewBatchBannerImg] = useState("");
  const [bannerUploadFileName, setBannerUploadFileName] = useState<string>("");
  const [bannerUploadFileSize, setBannerUploadFileSize] = useState<string>("");
  const [showBannerUrlInput, setShowBannerUrlInput] = useState(false);
  const [bannerUrlInputVal, setBannerUrlInputVal] = useState("");
  const bannerFileInputRef = useRef<HTMLInputElement>(null);

  const handleBannerFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please select a valid image file (PNG, JPG, WebP).");
      return;
    }

    if (file.size > 3.5 * 1024 * 1024) {
      showToast("Image is larger than 3.5MB. Please choose an image under 3.5MB.");
      return;
    }

    setBannerUploadFileName(file.name);
    setBannerUploadFileSize((file.size / 1024).toFixed(0) + " KB");

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setNewBatchBannerImg(result);
        showToast(`Banner "${file.name}" uploaded successfully!`);
      }
    };
    reader.onerror = () => {
      showToast("Failed to read image file.");
    };
    reader.readAsDataURL(file);
  };

  const handleClearBanner = () => {
    setNewBatchBannerImg("");
    setBannerUploadFileName("");
    setBannerUploadFileSize("");
    if (bannerFileInputRef.current) bannerFileInputRef.current.value = "";
    showToast("Banner removed. You can upload a new one.");
  };
  const [batchesFilter, setBatchesFilter] = useState<"all" | "active" | "expired">("all");
  const [counselingBookings, setCounselingBookings] = useState<any[]>([]);

  // Reusable 2-Stage Confirmation Modal State with Safety Delays
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    step: 1 | 2;
    title: string;
    description: string;
    itemName?: string;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
    countdown: number;
    isProcessing: boolean;
    onConfirm: () => void | Promise<void>;
  }>({
    isOpen: false,
    step: 1,
    title: "",
    description: "",
    itemName: "",
    confirmText: "Confirm",
    cancelText: "Cancel",
    isDanger: true,
    countdown: 3,
    isProcessing: false,
    onConfirm: () => {},
  });

  // Countdown timer for Warning Stage 2 (Deliberate safety lock before confirm is enabled)
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (confirmModal.isOpen && confirmModal.step === 2 && confirmModal.countdown > 0) {
      timer = setInterval(() => {
        setConfirmModal((prev) => ({
          ...prev,
          countdown: Math.max(0, prev.countdown - 1),
        }));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [confirmModal.isOpen, confirmModal.step, confirmModal.countdown]);

  // Support ESC key to safely dismiss confirmation modal (when not processing)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && confirmModal.isOpen && !confirmModal.isProcessing) {
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmModal.isOpen, confirmModal.isProcessing]);

  const askConfirmation = (opts: {
    title: string;
    description: string;
    itemName?: string;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
    onConfirm: () => void | Promise<void>;
  }) => {
    setConfirmModal({
      isOpen: true,
      step: 1,
      title: opts.title,
      description: opts.description,
      itemName: opts.itemName || "",
      confirmText: opts.confirmText || "Confirm",
      cancelText: opts.cancelText || "Cancel",
      isDanger: opts.isDanger !== false,
      countdown: 3,
      isProcessing: false,
      onConfirm: opts.onConfirm,
    });
  };

  const handleProceedToStep2 = () => {
    setConfirmModal((prev) => ({
      ...prev,
      step: 2,
      countdown: 3,
    }));
  };

  const handleFinalExecuteConfirm = async () => {
    setConfirmModal((prev) => ({ ...prev, isProcessing: true }));
    // Deliberate security execution delay so action does not execute in 0.01ms
    await new Promise((r) => setTimeout(r, 900));
    try {
      await confirmModal.onConfirm();
    } catch {}
    setConfirmModal((prev) => ({
      ...prev,
      isOpen: false,
      isProcessing: false,
      step: 1,
    }));
  };

  const [newLiveTitle, setNewLiveTitle] = useState("");
  const [newLiveSubject, setNewLiveSubject] = useState("Mathematics");
  const [newLiveFaculty, setNewLiveFaculty] = useState("");
  const [newLiveTime, setNewLiveTime] = useState("");
  const [newLiveDate, setNewLiveDate] = useState("");
  const [newLiveBatchId, setNewLiveBatchId] = useState("");
  const [newLiveBatchTitle, setNewLiveBatchTitle] = useState("");
  const [newLiveThumbnail, setNewLiveThumbnail] = useState("");

  const [newAnnTitle, setNewAnnTitle] = useState("");
  const [newAnnTarget, setNewAnnTarget] = useState("All Students");
  const [newAnnContent, setNewAnnContent] = useState("");

  // Sync Pay Later queue from localStorage if present
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const storedQueue = localStorage.getItem("ansh_pay_later_queue");
        if (storedQueue) {
          const parsed = JSON.parse(storedQueue);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const mapped: PayLaterRecord[] = parsed.map((item: any, i: number) => ({
              id: item.id || `pl-stored-${i}`,
              orderId: item.orderId || `PL-${100000 + i}`,
              orderDate: item.orderDate || "02 Nov 2026",
              dueDate: item.dueDate || "09 Nov 2026",
              studentName: item.studentName || "Registered Student",
              phone: item.phone || "+91 75250 09428",
              email: item.email || "student@anshtutor.com",
              address: item.address || "Lucknow, Uttar Pradesh",
              batchTitle: item.title || "Umang Term II 2027 (Class 8)",
              amount: parseInt(item.totalAmount?.replace(/\D/g, "") || "1799", 10),
              daysRemaining: 6,
              isBlocked: !!item.isBlocked,
              isPaid: !!item.isPaid,
            }));
            setPayLaterList((prev) => {
              const existingIds = new Set(prev.map((p) => p.orderId));
              const newItems = mapped.filter((m) => !existingIds.has(m.orderId));
              return [...newItems, ...prev];
            });
          }
        }
      } catch {}
    }
  }, []);

  const hasMounted = useRef(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const t = new Date();
      const tm = new Date(t.getTime() + 86400000);
      const tStr = formatDateLong(t);
      const tmStr = formatDateLong(tm);
      setTodayLabel(tStr);
      setTomorrowLabel(tmStr);
      setWizScheduledDate(tStr);
      setNewLiveDate(tStr);

      try {
        const storedBatches = localStorage.getItem("ansh_admin_batches");
        if (storedBatches !== null) {
          try {
            const parsed = JSON.parse(storedBatches);
            if (Array.isArray(parsed)) {
              setBatchesList(parsed);
              setSelectedBatchId(parsed[0]?.id || "");
            }
          } catch {
            setBatchesList([]);
            setSelectedBatchId("");
          }
        } else {
          setBatchesList([]);
          setSelectedBatchId("");
          localStorage.setItem("ansh_admin_batches", JSON.stringify([]));
        }

        const safeLoad = (key: string, setter: (val: any) => void) => {
          try {
            const raw = localStorage.getItem(key);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) setter(parsed);
            }
          } catch {}
        };

        // Load local tests and migrate any legacy tests without a grade to Class 2 ("Class 2")
        let localTests: TestSeriesRecord[] = [];
        try {
          const rawTests = localStorage.getItem("ansh_admin_tests");
          if (rawTests) {
            const parsedTests = JSON.parse(rawTests);
            if (Array.isArray(parsedTests)) {
              localTests = normalizeTestList(parsedTests) as TestSeriesRecord[];
              setTestSeriesList(localTests);
              localStorage.setItem("ansh_admin_tests", JSON.stringify(localTests));
            }
          }
        } catch {}

        // Hydrate & reconcile with shared Supabase backend so published tests reflect everywhere
        fetch("/api/tests?includeDrafts=true", { cache: "no-store" })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (!data || !Array.isArray(data.tests)) return;
            const serverTests = normalizeTestList(data.tests) as TestSeriesRecord[];
            const merged = mergeTestLists(localTests, serverTests) as TestSeriesRecord[];
            setTestSeriesList(merged);
            try {
              localStorage.setItem("ansh_admin_tests", JSON.stringify(merged));
            } catch {}

            // If local browser holds previously-published tests not yet on server (or just migrated to Grade 2), push them now
            const serverMap = new Map(serverTests.map((t) => [t.id, t]));
            const needsUpload = localTests.some((lt) => {
              const st = serverMap.get(lt.id);
              return !st || st.grade !== lt.grade;
            });
            if (needsUpload && merged.length > 0) {
              void syncTestsToServer(merged);
            }
          })
          .catch(() => {});

        safeLoad("ansh_admin_library", setLibraryList);
        safeLoad("ansh_admin_live", setLiveList);
        safeLoad("ansh_admin_announcements", setAnnouncements);
        safeLoad("ansh_admin_lectures", setLecturesList);
        safeLoad("ansh_admin_dpps", setDppsList);
        safeLoad("ansh_admin_notes", setNotesList);
        safeLoad("ansh_admin_students", setStudentsList);
        safeLoad("ansh_admin_tickets", setSupportTickets);
        safeLoad("ansh_counseling_bookings", setCounselingBookings);

        // Merge with Supabase shared platform state so Admin content stays synced across devices
        fetch("/api/platform/state", { cache: "no-store" })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            const s = data?.state;
            if (!s) return;
            const mergeById = (localArr: any[], serverArr: any[]) => {
              const map = new Map<string, any>();
              for (const item of Array.isArray(serverArr) ? serverArr : []) {
                if (item?.id) map.set(item.id, item);
              }
              for (const item of Array.isArray(localArr) ? localArr : []) {
                if (item?.id) map.set(item.id, item);
              }
              return Array.from(map.values());
            };
            const readLocalArr = (k: string) => {
              try {
                const p = JSON.parse(localStorage.getItem(k) || "[]");
                return Array.isArray(p) ? p : [];
              } catch {
                return [];
              }
            };

            const nextBatches = mergeById(readLocalArr("ansh_admin_batches"), s.batches);
            const nextLive = mergeById(readLocalArr("ansh_admin_live"), s.live);
            const nextLectures = mergeById(readLocalArr("ansh_admin_lectures"), s.lectures);
            const nextDpps = mergeById(readLocalArr("ansh_admin_dpps"), s.dpps);
            const nextNotes = mergeById(readLocalArr("ansh_admin_notes"), s.notes);
            const nextLibrary = mergeById(readLocalArr("ansh_admin_library"), s.library);
            const nextAnn = mergeById(readLocalArr("ansh_admin_announcements"), s.announcements);

            if (nextBatches.length > 0) {
              setBatchesList(nextBatches);
              setSelectedBatchId((prev) => prev || nextBatches[0]?.id || "");
            }
            if (nextLive.length > 0) setLiveList(nextLive);
            if (nextLectures.length > 0) setLecturesList(nextLectures);
            if (nextDpps.length > 0) setDppsList(nextDpps);
            if (nextNotes.length > 0) setNotesList(nextNotes);
            if (nextLibrary.length > 0) setLibraryList(nextLibrary);
            if (nextAnn.length > 0) setAnnouncements(nextAnn);
          })
          .catch(() => {});
      } catch {}
      hasMounted.current = true;
    }
  }, []);

  // Debounced sync of Admin-managed platform lists to Supabase storage
  useEffect(() => {
    if (!hasMounted.current || typeof window === "undefined") return;
    const timer = setTimeout(() => {
      fetch("/api/platform/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batches: batchesList,
          live: liveList,
          lectures: lecturesList,
          dpps: dppsList,
          notes: notesList,
          library: libraryList,
          announcements,
        }),
      }).catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, [batchesList, liveList, lecturesList, dppsList, notesList, libraryList, announcements]);

  useEffect(() => {
    if (hasMounted.current && typeof window !== "undefined") {
      localStorage.setItem("ansh_admin_batches", JSON.stringify(batchesList));
    }
  }, [batchesList]);

  useEffect(() => {
    if (hasMounted.current && typeof window !== "undefined") {
      localStorage.setItem("ansh_admin_tests", JSON.stringify(testSeriesList));
    }
  }, [testSeriesList]);

  useEffect(() => {
    if (hasMounted.current && typeof window !== "undefined") {
      localStorage.setItem("ansh_admin_library", JSON.stringify(libraryList));
    }
  }, [libraryList]);

  useEffect(() => {
    if (hasMounted.current && typeof window !== "undefined") {
      localStorage.setItem("ansh_admin_live", JSON.stringify(liveList));
    }
  }, [liveList]);

  useEffect(() => {
    if (hasMounted.current && typeof window !== "undefined") {
      localStorage.setItem("ansh_admin_announcements", JSON.stringify(announcements));
    }
  }, [announcements]);

  useEffect(() => {
    if (hasMounted.current && typeof window !== "undefined") {
      localStorage.setItem("ansh_admin_lectures", JSON.stringify(lecturesList));
    }
  }, [lecturesList]);

  useEffect(() => {
    if (hasMounted.current && typeof window !== "undefined") {
      localStorage.setItem("ansh_admin_dpps", JSON.stringify(dppsList));
    }
  }, [dppsList]);

  useEffect(() => {
    if (hasMounted.current && typeof window !== "undefined") {
      localStorage.setItem("ansh_admin_notes", JSON.stringify(notesList));
    }
  }, [notesList]);

  useEffect(() => {
    if (hasMounted.current && typeof window !== "undefined") {
      localStorage.setItem("ansh_admin_students", JSON.stringify(studentsList));
    }
  }, [studentsList]);

  useEffect(() => {
    if (hasMounted.current && typeof window !== "undefined") {
      localStorage.setItem("ansh_admin_tickets", JSON.stringify(supportTickets));
    }
  }, [supportTickets]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Actions
  const toggleBlockAccess = (orderId: string) => {
    setPayLaterList((prev) =>
      prev.map((item) => {
        if (item.orderId === orderId) {
          const updatedState = !item.isBlocked;
          showToast(
            updatedState
              ? `Batch Access BLOCKED for ${item.studentName}`
              : `Batch Access RESTORED for ${item.studentName}`
          );
          return { ...item, isBlocked: updatedState };
        }
        return item;
      })
    );
  };

  const markPayLaterPaid = (orderId: string) => {
    setPayLaterList((prev) =>
      prev.map((item) => {
        if (item.orderId === orderId) {
          showToast(`Marked ${orderId} as FULLY PAID!`);
          return { ...item, isPaid: true, isBlocked: false };
        }
        return item;
      })
    );
  };

  const handleExtendValidity = (batchId: string) => {
    setBatchesList((prev) =>
      prev.map((b) => {
        if (b.id === batchId) {
          const nextYear = new Date().getFullYear() + 1;
          const newDate = `31 March ${nextYear}`;
          showToast(`Validity extended for "${b.title}" till ${newDate}! Batch restored to student website.`);
          return { ...b, validityDate: newDate, status: "Active" };
        }
        return b;
      })
    );
  };

  // Upload Handlers
  const handleUploadLecture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLecTitle.trim()) return;

    const targetSubject = !selectedSubject || selectedSubject === "All" ? "Mathematics" : selectedSubject;
    const targetBatchId = selectedBatchId || batchesList[0]?.id || "batch-class-8";

    const newLec: LectureRecord = {
      id: `lec-${Date.now()}`,
      batchId: targetBatchId,
      subject: targetSubject,
      chapter: newLecChapter.trim() || "Chapter 01",
      lectureNumber: newLecNumber.trim() || "Lec 01",
      title: newLecTitle.trim(),
      educator: newLecEducator.trim() || "Faculty",
      duration: newLecDuration.trim() || "45 mins",
      videoUrl: newLecUrl.trim(),
      date: "Today",
      thumbnail: newLecThumbnail || undefined,
    };

    setLecturesList((prev) => [newLec, ...prev]);
    setNewLecTitle("");
    setNewLecChapter("");
    setNewLecNumber("");
    setNewLecEducator("");
    setNewLecDuration("");
    setNewLecUrl("");
    setNewLecThumbnail("");
    setUploadLectureModalOpen(false);
    showToast(`Recorded Lecture "${newLec.title}" uploaded!`);
  };

  const handleUploadNotes = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteTitle.trim()) return;

    const targetSubject = !selectedSubject || selectedSubject === "All" ? "Mathematics" : selectedSubject;
    const targetBatchId = selectedBatchId || batchesList[0]?.id || "batch-class-8";

    const newNote: NotesRecord = {
      id: `not-${Date.now()}`,
      batchId: targetBatchId,
      subject: targetSubject,
      chapter: newNoteChapter.trim() || "Chapter 01",
      title: newNoteTitle.trim(),
      fileName: newNoteFileName.trim() || `${newNoteTitle.trim().replace(/\s+/g, "_")}.pdf`,
      pages: parseInt(newNotePages, 10) || 1,
      date: "Today",
      thumbnail: newNoteThumbnail || undefined,
    };

    setNotesList((prev) => [newNote, ...prev]);
    setNewNoteTitle("");
    setNewNoteChapter("");
    setNewNoteFileName("");
    setNewNotePages("");
    setNewNoteThumbnail("");
    setUploadNotesModalOpen(false);
    showToast(`Lecture Notes PDF "${newNote.title}" uploaded!`);
  };

  const handleUploadDpp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDppTitle.trim()) return;

    const targetSubject = !selectedSubject || selectedSubject === "All" ? "Mathematics" : selectedSubject;
    const targetBatchId = selectedBatchId || batchesList[0]?.id || "batch-class-8";

    const pos = parseInt(newDppPositiveMarks, 10) || 4;
    const neg = parseInt(newDppNegativeMarks, 10) || 0;
    const dur = parseInt(newDppDuration, 10) || 20;

    const newDpp: DppRecord = {
      id: `dpp-${Date.now()}`,
      batchId: targetBatchId,
      subject: targetSubject,
      chapter: newDppChapter.trim() || "Chapter 01",
      dppNumber: newDppNumber.trim() || `DPP ${dppsList.length + 1}`,
      title: newDppTitle.trim(),
      questionsCount: 0,
      durationMins: dur,
      positiveMarks: pos,
      negativeMarks: neg,
      totalMarks: 0,
      dppFile: `${(newDppNumber || "DPP").replace(/\s+/g, "_")}_Questions.pdf`,
      solutionFile: `${(newDppNumber || "DPP").replace(/\s+/g, "_")}_Solutions.pdf`,
      date: "Today",
      questions: [],
    };

    setDppsList((prev) => [newDpp, ...prev]);
    setNewDppTitle("");
    setNewDppChapter("");
    setNewDppNumber("");
    setNewDppQuestions("");
    setNewDppMarks("");
    setUploadDppModalOpen(false);
    showToast(`DPP "${newDpp.dppNumber}" created! Click "Manage Questions" to add questions.`);
  };

  const handleCreateTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTestTitle.trim()) return;

    const pos = Number(newTestPositiveMarks) || 4;
    const neg =
      newTestNegativeMarks.trim() !== "" && Number.isFinite(Number(newTestNegativeMarks))
        ? Number(newTestNegativeMarks)
        : 1;
    const dur = parseInt(newTestDuration, 10) || 90;

    const newTest: TestSeriesRecord = {
      id: `test-${Date.now()}`,
      title: newTestTitle.trim(),
      type: newTestType,
      subject: selectedSubject,
      grade: newTestGrade || DEFAULT_MIGRATED_TEST_GRADE,
      durationMins: dur,
      positiveMarks: pos,
      negativeMarks: neg,
      totalQuestions: 0,
      totalMarks: 0,
      status: "Published",
      scheduledDate: "Active Now",
      examMode: "Online CBT",
      questions: [],
    };

    setTestSeriesList((prev) => {
      const next = [newTest, ...prev];
      void syncTestsToServer(next);
      return next;
    });
    setNewTestTitle("");
    setCreateTestModalOpen(false);
    showToast(`Test "${newTest.title}" (${newTest.grade}) published! Click "Manage Questions" to add questions.`);
  };

  const handleUploadLibrary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLibTitle.trim()) return;

    const newRes: LibraryResourceRecord = {
      id: `lib-${Date.now()}`,
      title: newLibTitle.trim(),
      subject: newLibSubject,
      category: newLibCategory,
      classGrade: "Class 8",
      questionsCount: parseInt(newLibQuestions, 10) || 100,
      fileName: `${newLibTitle.replace(/\s+/g, "_")}.pdf`,
      topics: newLibTopics ? newLibTopics.split(",").map((t) => t.trim()).filter(Boolean) : ["General"],
      coverBg: "from-[#1E1B4B] to-[#312E81]",
      coverAccent: "#818CF8",
      thumbnail: newLibThumbnail || undefined,
    };

    setLibraryList((prev) => [newRes, ...prev]);
    setNewLibTitle("");
    setNewLibQuestions("");
    setNewLibTopics("");
    setNewLibThumbnail("");
    setUploadLibraryModalOpen(false);
    showToast(`Library Resource "${newRes.title}" published!`);
  };

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBatchTitle.trim()) return;

    const newBatch: BatchRecord = {
      id: `batch-${Date.now()}`,
      title: newBatchTitle.trim(),
      grade: newBatchGrade,
      targetYear: newBatchTargetYear,
      faculty: newBatchFaculty.trim() || "Expert Faculty",
      validityDate: newBatchValidityDate.trim() || "31 March 2027",
      status: "Active",
      bannerBg: newBatchBannerBg || "bg-gradient-to-r from-[#5A4BDA] to-[#7B61FF]",
      bannerTextColor: "text-white",
      bannerLabel: `${newBatchGrade.toUpperCase()} • ${newBatchTitle.toUpperCase()}`,
      bannerImg: newBatchBannerImg || "",
    };

    setBatchesList((prev) => [newBatch, ...prev]);
    setNewBatchTitle("");
    setNewBatchFaculty("");
    setNewBatchBannerImg("");
    setBannerUploadFileName("");
    setBannerUploadFileSize("");
    setAddBatchModalOpen(false);
    showToast(`Batch "${newBatch.title}" published!`);
  };

  const handleCreateLiveClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLiveTitle.trim()) return;

    if (batchesList.length === 0) {
      showToast("Please create an Academic Batch first before scheduling a live class.");
      return;
    }

    const selectedBatch = batchesList.find((b) => b.id === newLiveBatchId) || batchesList[0];
    const targetBatchTitle = newLiveBatchTitle.trim() || selectedBatch?.title || "";
    const targetBatchId = newLiveBatchId || selectedBatch?.id || "";

    if (!targetBatchId) {
      showToast("Please select a target Academic Batch for this live class.");
      return;
    }

    const newClass: LiveClassRecord = {
      id: `live-${Date.now()}`,
      title: newLiveTitle.trim(),
      subject: newLiveSubject,
      faculty: newLiveFaculty.trim() || "Faculty Teacher",
      batchId: targetBatchId,
      batch: targetBatchTitle,
      time: newLiveTime.trim() || "06:00 PM - 07:30 PM",
      date: newLiveDate || formatDateLong(new Date()),
      isLive: true,
      thumbnail: newLiveThumbnail || undefined,
    };

    setLiveList((prev) => [newClass, ...prev]);
    setNewLiveTitle("");
    setNewLiveFaculty("");
    setNewLiveTime("");
    setNewLiveDate(formatDateLong(new Date()));
    setNewLiveBatchId("");
    setNewLiveBatchTitle("");
    setNewLiveThumbnail("");
    setAddLiveModalOpen(false);
    showToast(`Live Class scheduled exclusively for batch "${targetBatchTitle}"!`);
  };

  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnTitle.trim() || !newAnnContent.trim()) return;

    const newAnn: AnnouncementItem = {
      id: `ann-${Date.now()}`,
      title: newAnnTitle.trim(),
      target: newAnnTarget,
      date: "Today",
      priority: "High",
      content: newAnnContent.trim(),
    };

    setAnnouncements((prev) => [newAnn, ...prev]);
    setNewAnnTitle("");
    setNewAnnContent("");
    setAddAnnouncementModalOpen(false);
    showToast(`Announcement broadcasted!`);
  };

  const overdueCount = payLaterList.filter(
    (p) => !p.isPaid && (p.daysRemaining <= 0 || p.isBlocked)
  ).length;

  // Filtered Pay Later
  const filteredPayLater = payLaterList.filter((item) => {
    const matchesSearch =
      item.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.phone.includes(searchQuery) ||
      item.orderId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.batchTitle.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (payLaterFilter === "overdue") return !item.isPaid && item.daysRemaining <= 0;
    if (payLaterFilter === "blocked") return item.isBlocked;
    if (payLaterFilter === "paid") return item.isPaid;
    return true;
  });

  const activeBatchId = selectedBatchId || batchesList[0]?.id || "batch-class-8";

  // Filtered Batch Content (matches active batch and optional subject)
  const currentBatchLectures = lecturesList.filter(
    (l) =>
      (!activeBatchId || l.batchId === activeBatchId || !l.batchId) &&
      (!selectedSubject || selectedSubject === "All" || l.subject === selectedSubject)
  );
  const currentBatchNotes = notesList.filter(
    (n) =>
      (!activeBatchId || n.batchId === activeBatchId || !n.batchId) &&
      (!selectedSubject || selectedSubject === "All" || n.subject === selectedSubject)
  );
  const currentBatchDpps = dppsList.filter(
    (d) =>
      (!activeBatchId || d.batchId === activeBatchId || !d.batchId) &&
      (!selectedSubject || selectedSubject === "All" || d.subject === selectedSubject)
  );

  return (
    <div className="min-h-screen bg-[#F8F9FB] flex flex-col font-sans selection:bg-[#5A4BDA] selection:text-white antialiased">
      {/* 1. DEDICATED ADMIN HEADER */}
      <AdminHeader
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        overdueCount={overdueCount}
        onNavigateToPayLater={() => setActiveTab("paylater")}
      />

      {/* 2. BODY LAYOUT: PINNED ADMIN SIDEBAR + MAIN SCROLLABLE CONTENT */}
      <div className="flex flex-1 relative">
        <AdminSidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          overdueCount={overdueCount}
        />

        {/* MAIN SCROLLABLE CONTENT */}
        <main className="flex-1 overflow-y-auto px-3.5 sm:px-8 lg:px-12 py-4 sm:py-8 bg-[#F8F9FB]">
          {/* Animated Interactive Toast Notification */}
          {toastMessage && (
            <div className="fixed top-18 right-4 sm:right-8 z-50 bg-[#1B212D]/95 text-white text-xs sm:text-sm font-semibold px-4 py-3 rounded-2xl shadow-2xl border border-indigo-500/30 backdrop-blur-md flex items-center gap-2.5 animate-in fade-in slide-in-from-top-3 duration-200">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 1: OVERVIEW & DASHBOARD                              */}
          {/* ======================================================== */}
          {activeTab === "overview" && (
            <div className="space-y-6 max-w-6xl pb-12 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1B212D] tracking-tight">
                    Admin Control Console
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Central authority to upload recorded videos, notes, DPPs, test series, library books, and manage Pay Later access.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    All Academic Services Online
                  </span>
                </div>
              </div>

              {/* Spacious Premium EdTech Stat Cards (PhysicsWallah Model) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* 1. Batches Card */}
                <div
                  onClick={() => setActiveTab("batches")}
                  className="bg-white rounded-3xl border border-gray-200/90 p-6 shadow-sm hover:shadow-xl hover:border-[#5A4BDA] hover:-translate-y-1 transition-all duration-300 cursor-pointer group flex flex-col justify-between min-h-[140px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-gray-500 group-hover:text-[#5A4BDA] transition-colors">
                      Running Batches
                    </span>
                    <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-[#5A4BDA] flex items-center justify-center group-hover:scale-110 group-hover:bg-[#5A4BDA] group-hover:text-white transition-all shadow-xs">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                  </div>
                  <div>
                    <div className="text-3xl sm:text-4xl font-black text-gray-950 tracking-tight">
                      {batchesList.length}
                    </div>
                    <div className="text-xs text-gray-500 mt-1 flex items-center justify-between">
                      <span>Classes 1st to 8th Curriculums</span>
                      <span className="text-[#5A4BDA] font-bold">&rarr;</span>
                    </div>
                  </div>
                </div>

                {/* 2. DPPs & Lectures */}
                <div
                  onClick={() => setActiveTab("batch-content")}
                  className="bg-white rounded-3xl border border-gray-200/90 p-6 shadow-sm hover:shadow-xl hover:border-indigo-400 hover:-translate-y-1 transition-all duration-300 cursor-pointer group flex flex-col justify-between min-h-[140px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-gray-500 group-hover:text-indigo-600 transition-colors">
                      DPPs &amp; Lectures
                    </span>
                    <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-xs">
                      <FolderPlus className="w-6 h-6" />
                    </div>
                  </div>
                  <div>
                    <div className="text-3xl sm:text-4xl font-black text-gray-950 tracking-tight">
                      {dppsList.length + lecturesList.length}
                    </div>
                    <div className="text-xs text-gray-500 mt-1 flex items-center justify-between">
                      <span>{dppsList.length} CBT DPPs • {lecturesList.length} Lectures</span>
                      <span className="text-indigo-600 font-bold">&rarr;</span>
                    </div>
                  </div>
                </div>

                {/* 3. CBT Test Series */}
                <div
                  onClick={() => setActiveTab("tests")}
                  className="bg-white rounded-3xl border border-gray-200/90 p-6 shadow-sm hover:shadow-xl hover:border-emerald-400 hover:-translate-y-1 transition-all duration-300 cursor-pointer group flex flex-col justify-between min-h-[140px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-gray-500 group-hover:text-emerald-700 transition-colors">
                      CBT Examination Series
                    </span>
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white transition-all shadow-xs">
                      <FileCheck className="w-6 h-6" />
                    </div>
                  </div>
                  <div>
                    <div className="text-3xl sm:text-4xl font-black text-gray-950 tracking-tight">
                      {testSeriesList.length}
                    </div>
                    <div className="text-xs text-emerald-700 font-semibold mt-1 flex items-center justify-between">
                      <span>Scheduled CBT Mock Exams</span>
                      <span className="font-bold">&rarr;</span>
                    </div>
                  </div>
                </div>

                {/* 4. Pay Later Overdue */}
                <div
                  onClick={() => setActiveTab("paylater")}
                  className={`bg-white rounded-3xl border p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer group flex flex-col justify-between min-h-[140px] ${
                    overdueCount > 0 ? "border-red-300 bg-red-50/20 hover:border-red-500" : "border-gray-200/90 hover:border-gray-400"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-red-600">
                      Overdue Fee Queue
                    </span>
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all shadow-xs ${
                      overdueCount > 0 ? "bg-red-100 text-red-600 group-hover:bg-red-600 group-hover:text-white" : "bg-gray-100 text-gray-500"
                    }`}>
                      <Lock className="w-6 h-6" />
                    </div>
                  </div>
                  <div>
                    <div className="text-3xl sm:text-4xl font-black text-red-700 tracking-tight">
                      {overdueCount}
                    </div>
                    <div className="text-xs text-red-600 font-bold mt-1 flex items-center justify-between">
                      <span>{overdueCount > 0 ? "Defaulters Need Notice" : "Zero Fee Overdue"}</span>
                      <span>&rarr;</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Action Hub: Direct upload shortcuts */}
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-4">
                <h2 className="text-base font-bold text-[#1B212D]">
                  Curriculum Upload &amp; Fast Actions
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <button
                    onClick={() => {
                      setActiveTab("batch-content");
                      setContentSubTab("Lectures");
                      setUploadLectureModalOpen(true);
                    }}
                    className="p-4 rounded-xl border border-gray-200 hover:border-[#5A4BDA] hover:bg-[#F0EEFF]/40 text-left transition-all cursor-pointer group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-purple-50 text-[#5A4BDA] flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                      <Video className="w-5 h-5" />
                    </div>
                    <div className="font-bold text-sm text-[#1B212D]">Upload Video Lecture</div>
                    <div className="text-xs text-gray-500 mt-0.5">Add recorded lecture to batch</div>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab("batch-content");
                      setContentSubTab("DPPs");
                      handleOpenDppWizard();
                    }}
                    className="p-4 rounded-xl border border-gray-200 hover:border-emerald-500 hover:bg-emerald-50/30 text-left transition-all cursor-pointer group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                      <FileCheck className="w-5 h-5" />
                    </div>
                    <div className="font-bold text-sm text-[#1B212D]">Upload New DPP</div>
                    <div className="text-xs text-gray-500 mt-0.5">Attach practice problems &amp; solutions</div>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab("batch-content");
                      setContentSubTab("Notes");
                      setUploadNotesModalOpen(true);
                    }}
                    className="p-4 rounded-xl border border-gray-200 hover:border-blue-500 hover:bg-blue-50/30 text-left transition-all cursor-pointer group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="font-bold text-sm text-[#1B212D]">Upload Notes PDF</div>
                    <div className="text-xs text-gray-500 mt-0.5">Upload classroom PDF notes</div>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab("tests");
                      handleOpenTestWizard();
                    }}
                    className="p-4 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 text-left transition-all cursor-pointer group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="font-bold text-sm text-[#1B212D]">Create CBT Test</div>
                    <div className="text-xs text-gray-500 mt-0.5">Publish mock test with timer &amp; marks</div>
                  </button>
                </div>
              </div>

              {/* Pay Later Overdue Quick Alert */}
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-red-600" />
                    <h2 className="text-base font-bold text-[#1B212D]">
                      Pay Later 7-Day Fee Defaulters Requiring Action
                    </h2>
                  </div>
                  <button
                    onClick={() => setActiveTab("paylater")}
                    className="text-xs font-bold text-[#5A4BDA] hover:underline cursor-pointer"
                  >
                    Full Pay Later Console ({payLaterList.length}) &rarr;
                  </button>
                </div>

                <div className="divide-y divide-gray-100">
                  {payLaterList.slice(0, 3).map((item) => (
                    <div key={item.orderId} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-bold text-sm text-[#1B212D]">{item.studentName}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.isBlocked ? 'bg-red-100 text-red-700' : item.isPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {item.isBlocked ? 'ACCESS BLOCKED' : item.isPaid ? 'PAID' : `${item.daysRemaining} days remaining`}
                          </span>
                        </div>
                        <div className="text-gray-500">
                          {item.batchTitle} • {item.phone} • Pending: <strong className="text-gray-800">₹ {item.amount}</strong>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedEmailNotice(item)}
                          className="px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5 text-[#5A4BDA]" />
                          <span>Email Notice</span>
                        </button>

                        <button
                          onClick={() => toggleBlockAccess(item.orderId)}
                          className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                            item.isBlocked
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}
                        >
                          {item.isBlocked ? 'Unblock' : 'Block Access'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: BATCH CONTENT MANAGER (VIDEOS, NOTES, DPPS)       */}
          {/* ======================================================== */}
          {activeTab === "batch-content" && (
            <div className="space-y-6 max-w-6xl pb-12 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1B212D] tracking-tight">
                    Batch Content Manager
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Upload and manage recorded video lectures, lecture notes PDFs, and Daily Practice Problems (DPPs).
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (contentSubTab === "Lectures") setUploadLectureModalOpen(true);
                      else if (contentSubTab === "Notes") setUploadNotesModalOpen(true);
                      else handleOpenDppWizard();
                    }}
                    className="px-5 py-2.5 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Upload {contentSubTab === "Lectures" ? "Recorded Lecture" : contentSubTab === "Notes" ? "Notes PDF" : "DPP Sheet"}</span>
                  </button>
                </div>
              </div>

              {/* Batch & Subject Selector Bar */}
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* Select Batch */}
                <div className="flex items-center gap-3">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider shrink-0">
                    Selected Batch:
                  </label>
                  <select
                    value={selectedBatchId}
                    onChange={(e) => setSelectedBatchId(e.target.value)}
                    className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:outline-none focus:border-[#5A4BDA]"
                  >
                    {batchesList.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Select Subject Pills */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {["All", "Mathematics", "Science", "Social Science", "Computer", "English"].map((subj) => (
                    <button
                      key={subj}
                      onClick={() => setSelectedSubject(subj)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        selectedSubject === subj
                          ? "bg-[#5A4BDA] text-white shadow-2xs"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {subj}
                    </button>
                  ))}
                </div>
              </div>

              {/* Content Type Sub-Tabs (Lectures | Notes | DPPs) */}
              <div className="bg-[#EAEFF5] p-1 rounded-2xl inline-flex items-center gap-1">
                {(["Lectures", "Notes", "DPPs"] as const).map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setContentSubTab(sub)}
                    className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      contentSubTab === sub
                        ? "bg-white text-[#1B212D] shadow-2xs"
                        : "text-gray-500 hover:text-gray-900"
                    }`}
                  >
                    {sub === "Lectures"
                      ? `Recorded Lectures (${currentBatchLectures.length})`
                      : sub === "Notes"
                      ? `Lecture Notes (${currentBatchNotes.length})`
                      : `DPPs & Sheets (${currentBatchDpps.length})`}
                  </button>
                ))}
              </div>

              {/* 1. LECTURES SUB-TAB */}
              {contentSubTab === "Lectures" && (
                <div className="space-y-4">
                  {currentBatchLectures.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 text-xs">
                      No recorded video lectures uploaded for {selectedSubject} yet.
                      <div className="mt-3">
                        <button
                          onClick={() => setUploadLectureModalOpen(true)}
                          className="px-4 py-2 bg-[#5A4BDA] text-white font-bold rounded-xl"
                        >
                          Upload First Lecture
                        </button>
                      </div>
                    </div>
                  ) : (
                    currentBatchLectures.map((lec) => (
                      <div
                        key={lec.id}
                        className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          {lec.thumbnail && (
                            <div className="w-32 aspect-video rounded-xl overflow-hidden border border-gray-200 shrink-0 bg-gray-100">
                              <img src={lec.thumbnail} alt={lec.title} className="w-full h-full object-cover" />
                            </div>
                          )}
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-purple-50 text-[#5A4BDA] text-[10px] font-bold">
                                {lec.lectureNumber}
                              </span>
                              <span className="text-xs font-semibold text-gray-400">•</span>
                              <span className="text-xs font-bold text-gray-600">{lec.chapter}</span>
                            </div>

                            <h3 className="text-base font-bold text-[#1B212D] truncate">
                              {lec.title}
                            </h3>

                            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                              <span>Educator: <strong className="text-gray-700">{lec.educator}</strong></span>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-gray-400" />
                                {lec.duration}
                              </span>
                              <span>•</span>
                              <span>Uploaded: {lec.date}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <a
                            href={lec.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2 bg-[#F0EEFF] text-[#5A4BDA] hover:bg-[#E5E0FF] font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Preview Video</span>
                          </a>

                          <button
                            onClick={() => {
                              askConfirmation({
                                title: "Delete Recorded Video Lecture?",
                                itemName: lec.title,
                                description: `Are you sure you want to delete lecture "${lec.title}" (${lec.chapter})?`,
                                confirmText: "Yes, Delete Lecture",
                                isDanger: true,
                                onConfirm: () => {
                                  setLecturesList((prev) => prev.filter((l) => l.id !== lec.id));
                                  showToast(`Lecture "${lec.title}" removed`);
                                },
                              });
                            }}
                            className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                            title="Delete Lecture"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* 2. NOTES SUB-TAB */}
              {contentSubTab === "Notes" && (
                <div className="space-y-4">
                  {currentBatchNotes.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 text-xs">
                      No lecture notes PDF uploaded for {selectedSubject} yet.
                      <div className="mt-3">
                        <button
                          onClick={() => setUploadNotesModalOpen(true)}
                          className="px-4 py-2 bg-[#5A4BDA] text-white font-bold rounded-xl"
                        >
                          Upload First Notes PDF
                        </button>
                      </div>
                    </div>
                  ) : (
                    currentBatchNotes.map((note) => (
                      <div
                        key={note.id}
                        className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          {note.thumbnail && (
                            <div className="w-32 aspect-video rounded-xl overflow-hidden border border-gray-200 shrink-0 bg-gray-100">
                              <img src={note.thumbnail} alt={note.title} className="w-full h-full object-cover" />
                            </div>
                          )}
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">
                                PDF NOTES
                              </span>
                              <span className="text-xs font-semibold text-gray-400">•</span>
                              <span className="text-xs font-bold text-gray-600">{note.chapter}</span>
                            </div>

                            <h3 className="text-base font-bold text-[#1B212D] truncate">
                              {note.title}
                            </h3>

                            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                              <span>File: <strong className="text-gray-700 font-mono">{note.fileName}</strong></span>
                              <span>•</span>
                              <span>{note.pages} Pages</span>
                              <span>•</span>
                              <span>Uploaded: {note.date}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => showToast("PDF Document Verified (Admin View)")}
                            className="px-4 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Preview Document</span>
                          </button>

                          <button
                            onClick={() => {
                              askConfirmation({
                                title: "Delete Lecture Notes PDF?",
                                itemName: note.title,
                                description: `Are you sure you want to delete notes PDF "${note.title}"?`,
                                confirmText: "Yes, Delete Notes",
                                isDanger: true,
                                onConfirm: () => {
                                  setNotesList((prev) => prev.filter((n) => n.id !== note.id));
                                  showToast(`Notes "${note.title}" removed`);
                                },
                              });
                            }}
                            className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                            title="Delete Notes"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* 3. DPPS SUB-TAB */}
              {contentSubTab === "DPPs" && (
                <div className="space-y-4">
                  {currentBatchDpps.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 text-xs">
                      No DPP practice tests uploaded for {selectedSubject} yet.
                      <div className="mt-3">
                        <button
                          onClick={() => handleOpenDppWizard()}
                          className="px-5 py-2.5 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold rounded-xl transition-all cursor-pointer shadow-md shadow-[#5A4BDA]/20"
                        >
                          + Create First DPP Test
                        </button>
                      </div>
                    </div>
                  ) : (
                    currentBatchDpps.map((dpp) => {
                      const qCount = dpp.questions?.length || dpp.questionsCount || 0;
                      const posMarks = dpp.positiveMarks || 4;
                      const negMarks = dpp.negativeMarks !== undefined ? dpp.negativeMarks : 1;
                      const duration = dpp.durationMins || 20;

                      return (
                        <div
                          key={dpp.id}
                          className="bg-white rounded-2xl border border-[#E5E7EB] hover:border-indigo-300 p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-lg transition-all duration-200 flex flex-col md:flex-row md:items-center justify-between gap-4 group"
                        >
                          <div className="space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-md bg-[#5A4BDA]/10 text-[#5A4BDA] text-[11px] font-black tracking-wide uppercase">
                                {dpp.dppNumber}
                              </span>
                              <span className="text-xs font-semibold text-gray-300">•</span>
                              <span className="text-xs font-bold text-gray-700 bg-gray-50 px-2 py-0.5 rounded border border-gray-200">
                                {dpp.chapter}
                              </span>
                              <span className="text-xs font-semibold text-gray-300">•</span>
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                                <span>+{posMarks} / -{negMarks} Scheme</span>
                              </span>
                            </div>

                            <h3 className="text-base font-bold text-[#1B212D] group-hover:text-[#5A4BDA] transition-colors">
                              {dpp.title}
                            </h3>

                            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                              <span className="font-semibold text-gray-700">{qCount} Questions</span>
                              <span>•</span>
                              <span>{qCount * posMarks} Total Marks</span>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-gray-400" />
                                <span>{duration} Mins CBT Test</span>
                              </span>
                              <span>•</span>
                              <span className="text-emerald-700 font-bold bg-emerald-50/80 px-1.5 py-0.5 rounded">
                                Interactive CBT Active
                              </span>
                            </div>
                          </div>

                          {/* Action Buttons: Manage Questions, Scheme, Preview, Delete */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100">
                            {/* Manage Questions Button */}
                            <button
                              onClick={() => handleOpenQuestionStudio("dpp", dpp)}
                              className="px-3.5 py-2 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-sm shadow-[#5A4BDA]/20 active:scale-95"
                              title="Add, Edit & Modify Questions"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Manage Questions ({qCount})</span>
                            </button>

                            {/* Edit Marking Scheme & Settings Button */}
                            <button
                              onClick={() => handleOpenSettings("dpp", dpp)}
                              className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-[#5A4BDA] font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                              title="Edit Marking Scheme & Duration"
                            >
                              <Sliders className="w-3.5 h-3.5" />
                              <span>Scheme &amp; Time</span>
                            </button>

                            {/* Attempt CBT Preview */}
                            <a
                              onClick={() => handleOpenQuestionStudio("dpp", dpp)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors"
                              title="Preview student CBT player"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>Attempt CBT</span>
                            </a>

                            <button
                              onClick={() => {
                                askConfirmation({
                                  title: "Delete Daily Practice Problem?",
                                  itemName: `${dpp.dppNumber}: ${dpp.title}`,
                                  description: `Are you sure you want to delete DPP "${dpp.dppNumber}: ${dpp.title}"?`,
                                  confirmText: "Yes, Delete DPP",
                                  isDanger: true,
                                  onConfirm: () => {
                                    setDppsList((prev) => prev.filter((d) => d.id !== dpp.id));
                                    showToast(`DPP "${dpp.dppNumber}" removed`);
                                  },
                                });
                              }}
                              className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete DPP"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 3: TEST SERIES & CBT EXAMINATION MANAGER             */}
          {/* ======================================================== */}
          {activeTab === "tests" && (
            <div className="space-y-6 max-w-6xl pb-12 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1B212D] tracking-tight">
                    Test Series &amp; CBT Examination Console
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Create mock tests, configure marking scheme, inspect answer keys, and monitor student test submissions.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenTestWizard()}
                    className="px-5 py-2.5 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create New Test</span>
                  </button>
                </div>
              </div>

              {/* Test Series Cards with Real EdTech Question Studio Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {testSeriesList.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 text-xs col-span-3">
                    <FileCheck className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <div className="font-bold text-gray-700 text-sm">No Tests Scheduled Yet</div>
                    <p className="text-gray-400 mt-1">Click &quot;Create New Test&quot; above to publish your first CBT Mock Test or DPP Quiz.</p>
                  </div>
                ) : (
                  testSeriesList.map((test) => {
                    const qCount = test.questions?.length || test.totalQuestions || 0;
                    const posMarks = test.positiveMarks || 4;
                    const negMarks = test.negativeMarks !== undefined ? test.negativeMarks : 1;
                    const totalMarks = qCount * posMarks;

                    return (
                      <div
                        key={test.id}
                        className="bg-white rounded-2xl border border-[#E5E7EB] hover:border-indigo-300 p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-lg transition-all duration-200 flex flex-col justify-between space-y-4 group"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`px-2.5 py-0.5 rounded-[6px] text-[10px] font-black uppercase tracking-wider ${
                                test.type === "FULL_MOCK"
                                  ? "bg-red-50 text-red-700 border border-red-200"
                                  : "bg-purple-50 text-[#5A4BDA] border border-purple-200"
                              }`}>
                                {test.type.replace("_", " ")}
                              </span>
                              <span className="px-2 py-0.5 rounded-[6px] text-[10px] font-bold bg-indigo-50 text-[#5A4BDA] border border-indigo-200">
                                {test.grade || DEFAULT_MIGRATED_TEST_GRADE}
                              </span>
                            </div>
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1 shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              <span>{test.status}</span>
                            </span>
                          </div>

                          <h3 className="text-base font-bold text-[#1B212D] group-hover:text-[#5A4BDA] transition-colors leading-snug">
                            {test.title}
                          </h3>
                          {test.syllabus && (
                            <p className="text-[11px] text-gray-500 mt-1 line-clamp-1">
                              {test.syllabus}
                            </p>
                          )}

                          <div className="mt-3 text-xs text-gray-600 space-y-1.5 bg-gray-50/70 p-3 rounded-xl border border-gray-100">
                            <div className="flex items-center justify-between">
                              <span className="text-gray-500">Target Class:</span>
                              <select
                                value={test.grade || DEFAULT_MIGRATED_TEST_GRADE}
                                onChange={(e) => {
                                  const nextGrade = e.target.value;
                                  setTestSeriesList((prev) => {
                                    const next = prev.map((t) =>
                                      t.id === test.id ? { ...t, grade: nextGrade } : t
                                    );
                                    void syncTestsToServer(next);
                                    return next;
                                  });
                                  showToast(`Moved "${test.title}" to ${nextGrade}`);
                                }}
                                aria-label="Change test class"
                                className="px-2 py-0.5 bg-white border border-gray-200 rounded-lg font-bold text-xs text-[#5A4BDA] cursor-pointer focus:outline-none focus:border-[#5A4BDA]"
                              >
                                {TEST_CLASS_OPTIONS.map((cls) => (
                                  <option key={cls} value={cls}>
                                    {cls}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-gray-500">Subject &amp; Mode:</span>
                              <strong className="text-gray-900">{test.subject} • {test.examMode || "Online CBT"}</strong>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-gray-500">Schedule &amp; Time:</span>
                              <strong className="text-gray-900">{test.scheduledDate} • {test.durationMins} Mins</strong>
                            </div>
                            <div className="flex items-center justify-between pt-1 border-t border-gray-200/60">
                              <span className="text-gray-500">Marking ({qCount} Qs):</span>
                              <span className="font-black text-[#5A4BDA] bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                                +{posMarks} / -{negMarks} ({totalMarks} Marks)
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Interactive Action Hub */}
                        <div className="pt-3 border-t border-gray-100 space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            {/* Manage Questions Button */}
                            <button
                              onClick={() => handleOpenQuestionStudio("test", test)}
                              className="col-span-2 py-2.5 px-3 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm shadow-[#5A4BDA]/20 active:scale-95"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Manage Questions ({qCount} Qs)</span>
                            </button>

                            {/* Marking Scheme & Settings */}
                            <button
                              onClick={() => handleOpenSettings("test", test)}
                              className="py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-[#5A4BDA] font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Sliders className="w-3.5 h-3.5" />
                              <span>Marking Scheme</span>
                            </button>

                            {/* CBT Player Preview */}
                            <Link
                              href={`/study_v2/test/${test.id}/instructions`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>Preview CBT</span>
                            </Link>
                          </div>

                          <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
                            <div className="flex items-center gap-3">
                              <Link
                                href={`/study_v2/test/${test.id}/solutions`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold text-gray-600 hover:text-[#5A4BDA] hover:underline"
                              >
                                Solutions Key
                              </Link>
                              <span>•</span>
                              <Link
                                href={`/study_v2/test/${test.id}/result`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold text-[#5A4BDA] hover:underline"
                              >
                                Student Results
                              </Link>
                            </div>

                            <button
                              onClick={() => {
                                askConfirmation({
                                  title: "Delete Mock Test?",
                                  itemName: test.title,
                                  description: `Are you sure you want to delete test "${test.title}"?`,
                                  confirmText: "Yes, Delete Test",
                                  isDanger: true,
                                  onConfirm: () => {
                                    setTestSeriesList((prev) => {
                                      const next = prev.filter((t) => t.id !== test.id);
                                      void syncTestsToServer(next);
                                      return next;
                                    });
                                    showToast(`Test "${test.title}" removed`);
                                  },
                                });
                              }}
                              className="text-gray-400 hover:text-red-600 p-1 cursor-pointer"
                              title="Delete Test"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 4: DIGITAL LIBRARY & QUESTION BANKS                  */}
          {/* ======================================================== */}
          {activeTab === "library" && (
            <div className="space-y-6 max-w-6xl pb-12 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1B212D] tracking-tight">
                    Digital Library &amp; Question Bank
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Upload chapter-wise Question Banks, NCERT Exemplars, and Formula Sheets to student Library.
                  </p>
                </div>

                <button
                  onClick={() => setUploadLibraryModalOpen(true)}
                  className="px-5 py-2.5 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Upload Library Book / PDF</span>
                </button>
              </div>

              {/* Library Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {libraryList.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 text-xs col-span-4">
                    <BookOpen className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <div className="font-bold text-gray-700 text-sm">No Library Resources Uploaded</div>
                    <p className="text-gray-400 mt-1">Click &quot;Upload Library Book / PDF&quot; to add Question Banks, Formula Sheets, or Exemplars.</p>
                  </div>
                ) : (
                  libraryList.map((book) => (
                  <div
                    key={book.id}
                    className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between"
                  >
                    <div>
                      {/* Book Cover Banner (16:9) */}
                      {book.thumbnail ? (
                        <div className="w-full aspect-video rounded-xl overflow-hidden border border-gray-100 mb-3 shadow-2xs relative bg-gray-900">
                          <img src={book.thumbnail} alt={book.title} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-3 flex flex-col justify-between text-white">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider">{book.category}</span>
                            <span className="text-[10px] font-mono text-gray-200">{book.questionsCount} Questions</span>
                          </div>
                        </div>
                      ) : (
                        <div className={`w-full aspect-video rounded-xl bg-gradient-to-br ${book.coverBg} p-3 text-white flex flex-col justify-between mb-3 shadow-2xs`}>
                          <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-80">
                            {book.category}
                          </div>
                          <div className="font-extrabold text-sm leading-tight">
                            {book.subject}
                          </div>
                          <div className="text-[10px] font-mono text-gray-200">
                            {book.questionsCount} Questions
                          </div>
                        </div>
                      )}

                      <h3 className="text-sm font-bold text-[#1B212D] line-clamp-2 mb-1">
                        {book.title}
                      </h3>

                      <div className="text-[11px] text-gray-400 mb-2 truncate font-mono">
                        {book.fileName}
                      </div>

                      <div className="flex flex-wrap gap-1 mb-3">
                        {book.topics.slice(0, 2).map((top, i) => (
                          <span key={i} className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px]">
                            {top}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => showToast(`Resource "${book.title}" verified in digital library.`)}
                        className="text-xs font-bold text-[#5A4BDA] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect Book</span>
                      </button>

                      <button
                        onClick={() => {
                          askConfirmation({
                            title: "Delete Library Resource?",
                            itemName: book.title,
                            description: `Are you sure you want to remove "${book.title}" from the digital library?`,
                            confirmText: "Yes, Delete Resource",
                            isDanger: true,
                            onConfirm: () => {
                              setLibraryList((prev) => prev.filter((b) => b.id !== book.id));
                              showToast(`Book "${book.title}" removed`);
                            },
                          });
                        }}
                        className="text-gray-400 hover:text-red-600 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )))}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 5: PAY LATER AUTHORITY                               */}
          {/* ======================================================== */}
          {activeTab === "paylater" && (
            <div className="space-y-5 max-w-6xl pb-12">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1B212D] tracking-tight">
                    Pay Later Authority &amp; Access Control
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Enforce the official 7-Day Fee Policy. Block batch access for defaulters or send readymade clearance notices.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 bg-purple-50 text-[#5A4BDA] rounded-xl border border-purple-100 text-xs font-bold">
                    Total Enrolled Queue: {payLaterList.length}
                  </span>
                </div>
              </div>

              {/* Policy Container */}
              <div className="bg-[#F8F9FB] rounded-xl p-4 border border-gray-200 flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-gray-700 leading-relaxed">
                  <strong className="text-gray-900">7-Day Pay Later Policy:</strong> Students who opt for Pay Later on the payment checkout receive instant, full batch access. If payment is not cleared within <strong>7 days</strong>, you have full authority to block their batch access below. Blocked students cannot view classes until marked paid.
                </div>
              </div>

              {/* Search & Status Filters */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by student name, phone, order ID, or batch..."
                    className="w-full pl-9 pr-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#5A4BDA]"
                  />
                </div>

                <div className="bg-[#EAEFF5] p-1 rounded-xl inline-flex items-center gap-1 self-start sm:self-auto overflow-x-auto max-w-full">
                  {[
                    { id: "all" as const, label: `All (${payLaterList.length})` },
                    { id: "overdue" as const, label: `Overdue (${overdueCount})` },
                    { id: "blocked" as const, label: `Blocked (${payLaterList.filter(p => p.isBlocked).length})` },
                    { id: "paid" as const, label: `Paid (${payLaterList.filter(p => p.isPaid).length})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setPayLaterFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        payLaterFilter === f.id
                          ? "bg-white text-[#1B212D] shadow-2xs"
                          : "text-gray-600 hover:text-black"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pay Later Cards List */}
              <div className="space-y-4">
                {filteredPayLater.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 text-xs">
                    <ShieldAlert className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <div className="font-bold text-gray-700 text-sm">No Pay Later records currently</div>
                    <p className="text-gray-400 mt-1">When students opt for the 7-day Pay Later scheme at checkout, their authority records will appear here.</p>
                  </div>
                ) : (
                  filteredPayLater.map((item) => {
                  const isOverdue = !item.isPaid && item.daysRemaining <= 0;
                  return (
                    <div
                      key={item.orderId}
                      className={`bg-white rounded-2xl border p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all ${
                        item.isBlocked
                          ? "border-red-300 bg-red-50/10"
                          : isOverdue
                          ? "border-amber-300"
                          : "border-[#E5E7EB]"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className={`px-2.5 py-0.5 rounded-[4px] text-[11px] font-bold uppercase tracking-wider ${
                                item.isBlocked
                                  ? "bg-red-100 text-red-700"
                                  : item.isPaid
                                  ? "bg-[#ECFDF5] text-[#059669]"
                                  : isOverdue
                                  ? "bg-red-50 text-red-600"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {item.isBlocked
                                ? "BATCH ACCESS BLOCKED"
                                : item.isPaid
                                ? "PAID & VERIFIED"
                                : isOverdue
                                ? `OVERDUE BY ${Math.abs(item.daysRemaining)} DAYS`
                                : `7-DAY GRACE (${item.daysRemaining} DAYS LEFT)`}
                            </span>
                            <span className="text-xs text-gray-400 font-mono">
                              {item.orderId}
                            </span>
                          </div>

                          <h3 className="text-base sm:text-lg font-bold text-[#1B212D]">
                            {item.studentName}
                          </h3>
                        </div>

                        <div className="text-left sm:text-right">
                          <div className="text-sm font-bold text-gray-700">
                            Pending Fee: ₹ {item.amount}
                          </div>
                          <div className="text-xs text-gray-500 font-medium">
                            Enrolled: {item.orderDate} • Due:{" "}
                            <strong className="text-gray-800">{item.dueDate}</strong>
                          </div>
                        </div>
                      </div>

                      <div className="py-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs border-b border-gray-100">
                        <div className="flex items-center gap-2 text-gray-700">
                          <GraduationCap className="w-4 h-4 text-[#5A4BDA] shrink-0" />
                          <span>Batch: <strong>{item.batchTitle}</strong></span>
                        </div>

                        <div className="flex items-center gap-2 text-gray-700">
                          <Phone className="w-4 h-4 text-[#5A4BDA] shrink-0" />
                          <span>Phone: <strong>{item.phone}</strong></span>
                        </div>

                        <div className="flex items-center gap-2 text-gray-700">
                          <MapPin className="w-4 h-4 text-[#5A4BDA] shrink-0" />
                          <span className="truncate">Address: <strong>{item.address}</strong></span>
                        </div>
                      </div>

                      <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs text-gray-500">
                          Email: <strong className="text-gray-800">{item.email}</strong>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          {!item.isPaid && (
                            <button
                              onClick={() => {
                                askConfirmation({
                                  title: item.isBlocked ? "Unblock Student Batch Access?" : "Block Student Batch Access?",
                                  itemName: `${item.studentName} (${item.batchTitle})`,
                                  description: item.isBlocked
                                    ? `Restore full study access for ${item.studentName}?`
                                    : `Block ${item.studentName} from accessing live lectures and batch study materials due to pending fees?`,
                                  confirmText: item.isBlocked ? "Yes, Unblock Access" : "Yes, Block Access",
                                  isDanger: !item.isBlocked,
                                  onConfirm: () => toggleBlockAccess(item.orderId),
                                });
                              }}
                              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                                item.isBlocked
                                  ? "bg-[#ECFDF5] text-[#059669] hover:bg-emerald-100"
                                  : "bg-[#FEE2E2] text-[#DC2626] hover:bg-red-100"
                              }`}
                            >
                              {item.isBlocked ? (
                                <>
                                  <Unlock className="w-3.5 h-3.5" />
                                  <span>Unblock Batch Access</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3.5 h-3.5" />
                                  <span>Block Batch Access</span>
                                </>
                              )}
                            </button>
                          )}

                          {!item.isPaid && (
                            <button
                              onClick={() => {
                                askConfirmation({
                                  title: "Confirm Fee Payment?",
                                  itemName: `${item.studentName} (₹${item.amount})`,
                                  description: `Mark fee of ₹${item.amount} as FULLY PAID for ${item.studentName} (${item.orderId})?`,
                                  confirmText: "Yes, Mark as Paid",
                                  isDanger: false,
                                  onConfirm: () => markPayLaterPaid(item.orderId),
                                });
                              }}
                              className="px-4 py-2.5 bg-[#F0EEFF] text-[#5A4BDA] hover:bg-[#E5E0FF] font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                            >
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                              <span>Mark As Paid</span>
                            </button>
                          )}

                          <a
                            href={`https://wa.me/${item.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                              `Hello ${item.studentName}, This is an official notice from Ansh Tutor regarding your enrollment in "${item.batchTitle}". Your 7-day payment window expires on ${item.dueDate}. Please clear pending dues of ₹${item.amount} to continue accessing your live classes.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2.5 bg-white border border-[#D1D5DB] hover:bg-gray-50 text-gray-700 font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                            <span>WhatsApp Notice</span>
                          </a>

                          <button
                            onClick={() => setSelectedEmailNotice(item)}
                            className="px-4 py-2.5 bg-white border border-[#D1D5DB] hover:bg-gray-50 text-gray-700 font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                          >
                            <Mail className="w-3.5 h-3.5 text-[#5A4BDA]" />
                            <span>Email Notice</span>
                          </button>

                          <button
                            onClick={() => {
                              askConfirmation({
                                title: "Delete Pay Later Record?",
                                itemName: `${item.studentName} (${item.orderId})`,
                                description: `Are you sure you want to permanently delete the pay later admission record for ${item.studentName} (${item.orderId})?`,
                                confirmText: "Yes, Delete Record",
                                isDanger: true,
                                onConfirm: () => {
                                  setPayLaterList((prev) => prev.filter((p) => p.orderId !== item.orderId));
                                  showToast(`Pay Later record "${item.orderId}" deleted`);
                                },
                              });
                            }}
                            className="p-2.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                            title="Delete Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 6: BATCHES                                           */}
          {/* ======================================================== */}
          {activeTab === "batches" && (
            <div className="space-y-6 max-w-6xl pb-12 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1B212D] tracking-tight">
                    Academic Batches &amp; Class Cohorts (Classes 1 - 8)
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Batches automatically hide from the student website once their validity date expires.
                  </p>
                </div>

                <button
                  onClick={() => setAddBatchModalOpen(true)}
                  className="px-5 py-2.5 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold text-xs sm:text-sm rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-md shadow-[#5A4BDA]/20 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create New Batch</span>
                </button>
              </div>

              {/* Status Filters */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  onClick={() => setBatchesFilter("all")}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    batchesFilter === "all"
                      ? "bg-[#1B212D] text-white shadow-xs"
                      : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  All Batches ({batchesList.length})
                </button>
                <button
                  onClick={() => setBatchesFilter("active")}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    batchesFilter === "active"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Active on Website ({batchesList.filter((b) => isBatchValid(b.validityDate)).length})</span>
                </button>
                <button
                  onClick={() => setBatchesFilter("expired")}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    batchesFilter === "expired"
                      ? "bg-red-600 text-white shadow-xs"
                      : "bg-red-50 text-red-800 border border-red-200 hover:bg-red-100"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                  <span>Expired / Auto-Hidden ({batchesList.filter((b) => !isBatchValid(b.validityDate)).length})</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {batchesList.filter((b) => {
                  if (batchesFilter === "active") return isBatchValid(b.validityDate);
                  if (batchesFilter === "expired") return !isBatchValid(b.validityDate);
                  return true;
                }).length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 text-xs col-span-3">
                    <GraduationCap className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <div className="font-bold text-gray-700 text-sm">No Batches Found for this filter</div>
                    <p className="text-gray-400 mt-1">Switch filters above or click &quot;Create New Batch&quot;.</p>
                  </div>
                ) : (
                  batchesList
                    .filter((b) => {
                      if (batchesFilter === "active") return isBatchValid(b.validityDate);
                      if (batchesFilter === "expired") return !isBatchValid(b.validityDate);
                      return true;
                    })
                    .map((batch) => {
                      const isValid = isBatchValid(batch.validityDate);
                      const daysLeft = getDaysRemaining(batch.validityDate);

                      return (
                        <div
                          key={batch.id}
                          className={`bg-white rounded-2xl border p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-lg transition-all duration-200 flex flex-col justify-between ${
                            isValid ? "border-[#E5E7EB] hover:border-indigo-300" : "border-red-200 bg-red-50/20"
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-3 min-h-[40px]">
                              <h3 className="text-sm sm:text-base font-bold text-[#1B212D] leading-snug line-clamp-2">
                                {batch.title}
                              </h3>
                              {isValid ? (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold shrink-0 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  <span>Active</span>
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200 text-[10px] font-bold shrink-0 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                                  <span>Hidden (Expired)</span>
                                </span>
                              )}
                            </div>

                            {/* Banner Display with Custom Upload Graphic */}
                            <div className="w-full aspect-video rounded-xl relative overflow-hidden flex flex-col justify-between p-3 select-none mb-3 shadow-2xs bg-gray-900 border border-gray-100 group">
                              {batch.bannerImg ? (
                                <Image
                                  src={batch.bannerImg}
                                  alt={batch.title}
                                  fill
                                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                                  unoptimized={Boolean(typeof batch.bannerImg === "string" && batch.bannerImg.startsWith("data:"))}
                                />
                              ) : (
                                <div className={`absolute inset-0 ${batch.bannerBg || "bg-[#5A4BDA]"}`} />
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />

                              <div className="relative z-10 flex items-center justify-between text-[10px] font-black text-white">
                                <span className="px-2 py-0.5 bg-black/50 backdrop-blur-xs rounded uppercase tracking-wider border border-white/20">
                                  {batch.grade}
                                </span>
                                <span className="px-2 py-0.5 bg-white/20 backdrop-blur-xs rounded font-bold border border-white/10">
                                  {batch.targetYear}
                                </span>
                              </div>

                              <div className="relative z-10">
                                <div className="text-xs font-black text-white line-clamp-1 drop-shadow-sm">
                                  {batch.bannerLabel || batch.title}
                                </div>
                                <div className="text-[10px] text-white/90">
                                  Faculty: {batch.faculty}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-xs text-gray-600 mb-2 py-1.5 px-2 bg-gray-50 rounded-lg">
                              <span className="font-bold text-[#5A4BDA]">
                                {batch.grade}
                              </span>
                              <span className="text-gray-500 font-medium">
                                {batch.targetYear}
                              </span>
                            </div>

                            <div className="space-y-1.5 text-xs text-gray-600 mb-3 px-1">
                              <div className="flex items-center justify-between">
                                <span>Faculty:</span>
                                <strong className="text-gray-800">{batch.faculty}</strong>
                              </div>
                              <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                                <span>Course Validity:</span>
                                <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${
                                  isValid
                                    ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                                    : "text-red-700 bg-red-50 border-red-200"
                                }`}>
                                  {batch.validityDate || "31 Mar 2027"}
                                  {daysLeft !== null && isValid && ` (${daysLeft}d left)`}
                                </span>
                              </div>
                            </div>

                            {!isValid && (
                              <button
                                onClick={() => handleExtendValidity(batch.id)}
                                className="w-full mb-3 py-1.5 px-3 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                              >
                                <Sparkles className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                                <span>Extend Validity (+1 Year &amp; Unhide)</span>
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                            <button
                              onClick={() => {
                                setSelectedBatchId(batch.id);
                                setActiveTab("batch-content");
                              }}
                              className="flex-1 py-2 bg-[#F0EEFF] text-[#5A4BDA] hover:bg-[#E5E0FF] text-xs font-bold rounded-xl text-center transition-colors cursor-pointer"
                            >
                              Manage Content
                            </button>
                            <button
                              onClick={() => {
                                askConfirmation({
                                  title: "Delete Academic Batch?",
                                  itemName: batch.title,
                                  description: `Are you sure you want to permanently delete "${batch.title}"? This batch will disappear from all student portals and all uploaded lectures/notes for it will be cleared.`,
                                  confirmText: "Yes, Delete Batch",
                                  isDanger: true,
                                  onConfirm: () => {
                                    setBatchesList((prev) => prev.filter((b) => b.id !== batch.id));
                                    showToast(`Batch "${batch.title}" removed`);
                                  },
                                });
                              }}
                              className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete Batch"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 7: LIVE CLASSES STUDIO                               */}
          {/* ======================================================== */}
          {activeTab === "live" && (
            <div className="space-y-6 max-w-6xl pb-12 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1B212D] tracking-tight">
                    Live Streaming Studio
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Schedule live streaming lectures, enter studio as moderator, and toggle live status.
                  </p>
                </div>

                <button
                  onClick={() => setAddLiveModalOpen(true)}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <Radio className="w-4 h-4 animate-pulse" />
                  <span>Schedule Live Class</span>
                </button>
              </div>

              <div className="space-y-4">
                {liveList.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 text-xs">
                    <Radio className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <div className="font-bold text-gray-700 text-sm">No Live Classes Scheduled</div>
                    <p className="text-gray-400 mt-1">Click &quot;Schedule Live Class&quot; above to setup a live stream session.</p>
                  </div>
                ) : (
                  liveList.map((cls) => (
                  <div
                    key={cls.id}
                    className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      {cls.thumbnail && (
                        <div className="w-32 aspect-video rounded-xl overflow-hidden border border-gray-200 shrink-0 bg-gray-100">
                          <img src={cls.thumbnail} alt={cls.title} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {cls.isLive ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 text-[11px] font-bold flex items-center gap-1.5 border border-red-200 animate-pulse">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                              LIVE NOW
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold border border-amber-200">
                              UPCOMING
                            </span>
                          )}
                          <span className="text-xs font-bold text-[#5A4BDA]">
                            {cls.subject}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-bold flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" />
                            <span>Batch-Only: {cls.batch}</span>
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-[#1B212D] truncate">
                          {cls.title}
                        </h3>

                        <p className="text-xs text-gray-500">
                          Educator: <strong className="text-gray-800">{cls.faculty}</strong> | Date: <strong>{cls.date}</strong> | Slot: <strong>{cls.time}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => {
                          showToast(`Studio Moderator Mode Active for "${cls.title}". Broadcast restricted to ${cls.batch} enrolled students.`);
                        }}
                        className="px-4 py-2.5 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold text-xs sm:text-sm rounded-xl transition-colors shadow-xs cursor-pointer"
                      >
                        Studio Moderator
                      </button>

                      <button
                        onClick={() => {
                          setLiveList((prev) =>
                            prev.map((l) => (l.id === cls.id ? { ...l, isLive: !l.isLive } : l))
                          );
                          showToast(`Live status toggled`);
                        }}
                        className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                      >
                        {cls.isLive ? "End Stream" : "Go Live"}
                      </button>

                      <button
                        onClick={() => {
                          askConfirmation({
                            title: "Delete Scheduled Live Class?",
                            itemName: cls.title,
                            description: `Remove scheduled live stream "${cls.title}" (${cls.batch})?`,
                            confirmText: "Yes, Delete Live Class",
                            isDanger: true,
                            onConfirm: () => {
                              setLiveList((prev) => prev.filter((l) => l.id !== cls.id));
                              showToast(`Live class "${cls.title}" removed`);
                            },
                          });
                        }}
                        className="p-2.5 text-gray-400 hover:text-red-600 rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
                        title="Delete Live Class"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )))}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 8: STUDENTS DIRECTORY                                */}
          {/* ======================================================== */}
          {activeTab === "students" && (
            <div className="space-y-6 max-w-6xl pb-12 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1B212D] tracking-tight">
                    Student Enrollment Directory
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Verified registered students across all batches with direct access suspension control.
                  </p>
                </div>

                <div className="text-xs font-bold text-gray-500">
                  Total Students: {studentsList.length}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-x-auto shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-[#F8F9FB] text-gray-500 font-bold uppercase tracking-wider border-b border-gray-200">
                      <th className="py-3 px-4">Student Name</th>
                      <th className="py-3 px-4">Phone</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Class</th>
                      <th className="py-3 px-4">Enrolled Course</th>
                      <th className="py-3 px-4 text-right">Access Status</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {studentsList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-gray-400 text-xs">
                          No registered student records in directory yet. Enrolled students will appear here automatically.
                        </td>
                      </tr>
                    ) : (
                      studentsList.map((st) => (
                      <tr key={st.id} className="hover:bg-gray-50">
                        <td className="py-3 px-4 font-bold text-gray-900">
                          {st.name}
                        </td>
                        <td className="py-3 px-4 text-gray-600 font-mono">{st.phone}</td>
                        <td className="py-3 px-4 text-gray-600">{st.email}</td>
                        <td className="py-3 px-4 text-gray-700">{st.cls}</td>
                        <td className="py-3 px-4 font-medium text-gray-800">{st.enrolledBatch}</td>
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold ${
                              st.status === "Active"
                                ? "bg-[#ECFDF5] text-[#059669]"
                                : st.status.includes("Blocked")
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {st.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => {
                              askConfirmation({
                                title: "Remove Student from Directory?",
                                itemName: `${st.name} (${st.phone})`,
                                description: `Are you sure you want to remove student "${st.name}" (${st.phone})?`,
                                confirmText: "Yes, Remove Student",
                                isDanger: true,
                                onConfirm: () => {
                                  setStudentsList((prev) => prev.filter((s) => s.id !== st.id));
                                  showToast(`Student "${st.name}" removed from directory`);
                                },
                              });
                            }}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center"
                            title="Delete Student"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    )))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 9: ANNOUNCEMENTS BROADCAST                           */}
          {/* ======================================================== */}
          {activeTab === "announcements" && (
            <div className="space-y-6 max-w-6xl pb-12 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1B212D] tracking-tight">
                    Student Broadcasts &amp; Notices
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Publish urgent alerts and schedule updates directly onto student dashboards.
                  </p>
                </div>

                <button
                  onClick={() => setAddAnnouncementModalOpen(true)}
                  className="px-5 py-2.5 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Broadcast Notice</span>
                </button>
              </div>

              <div className="space-y-4">
                {announcements.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 text-xs">
                    <Bell className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <div className="font-bold text-gray-700 text-sm">No Active Announcements</div>
                    <p className="text-gray-400 mt-1">Click &quot;Broadcast Notice&quot; above to send an announcement to students.</p>
                  </div>
                ) : (
                  announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          ann.priority === "High" ? "bg-red-100 text-red-700" : "bg-blue-50 text-blue-700"
                        }`}>
                          {ann.priority} Priority
                        </span>
                        <span className="text-xs font-semibold text-gray-400">•</span>
                        <span className="text-xs font-bold text-[#5A4BDA]">{ann.target}</span>
                      </div>
                      <span className="text-xs text-gray-400 font-medium">{ann.date}</span>
                    </div>

                    <h3 className="text-base font-bold text-[#1B212D]">
                      {ann.title}
                    </h3>

                    <p className="text-xs text-gray-600 leading-relaxed">
                      {ann.content}
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
                      <span className="text-gray-400">Audience: {ann.target}</span>
                      <button
                        onClick={() => {
                          askConfirmation({
                            title: "Delete Announcement?",
                            itemName: ann.title,
                            description: `Remove announcement "${ann.title}" from student dashboards?`,
                            confirmText: "Yes, Delete",
                            isDanger: true,
                            onConfirm: () => {
                              setAnnouncements((prev) => prev.filter((a) => a.id !== ann.id));
                              showToast(`Announcement removed`);
                            },
                          });
                        }}
                        className="text-gray-400 hover:text-red-600 p-1 cursor-pointer flex items-center gap-1 text-[11px]"
                        title="Delete Announcement"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                )))}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 10: HELPDESK & SUPPORT TICKETS                       */}
          {/* ======================================================== */}
          {activeTab === "helpdesk" && (
            <div className="space-y-6 max-w-6xl pb-12 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#1B212D] tracking-tight">
                    Student Helpdesk &amp; Inquiry Tickets
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Resolve queries submitted by students from the Help &amp; Support portal.
                  </p>
                </div>

                <div className="text-xs font-bold text-gray-500">
                  Total Queries: {supportTickets.length}
                </div>
              </div>

              <div className="space-y-4">
                {supportTickets.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 text-xs">
                    <Headphones className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <div className="font-bold text-gray-700 text-sm">No Inquiries or Support Tickets</div>
                    <p className="text-gray-400 mt-1">Inquiries submitted via the student Help &amp; Support page will appear here.</p>
                  </div>
                ) : (
                  supportTickets.map((tkt) => (
                  <div
                    key={tkt.id}
                    className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded bg-purple-50 text-[#5A4BDA] text-[10px] font-bold">
                          {tkt.category}
                        </span>
                        <span className="font-bold text-sm text-[#1B212D]">{tkt.studentName}</span>
                        <span className="text-xs text-gray-400 font-mono">({tkt.phone})</span>
                      </div>

                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                        tkt.status === "Open" ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700"
                      }`}>
                        {tkt.status}
                      </span>
                    </div>

                    <p className="text-xs text-gray-700 leading-relaxed bg-gray-50 p-3 rounded-xl">
                      &ldquo;{tkt.message}&rdquo;
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
                      <span className="text-gray-400">Received on: {tkt.date}</span>

                      <div className="flex items-center gap-2">
                        <a
                          href={`https://wa.me/${tkt.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                            `Hello ${tkt.studentName}, We have received your query regarding "${tkt.category}". Here is the update from Ansh Tutor academic desk:`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold rounded-lg flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp Reply</span>
                        </a>

                        <button
                          onClick={() => {
                            setSupportTickets((prev) =>
                              prev.map((t) => (t.id === tkt.id ? { ...t, status: t.status === "Open" ? "Resolved" : "Open" } : t))
                            );
                            showToast(`Ticket status updated!`);
                          }}
                          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg cursor-pointer"
                        >
                          {tkt.status === "Open" ? "Mark Resolved" : "Reopen Ticket"}
                        </button>
                      </div>
                    </div>
                  </div>
                )))}
              </div>

              {/* SECTION: 1-on-1 Academic Counseling & Offline Campus Bookings */}
              <div id="counseling-bookings-section" className="pt-8 border-t border-gray-200 scroll-mt-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#5A4BDA]" />
                      <span>Academic Counseling &amp; Offline Campus Bookings</span>
                    </h2>
                    <p className="text-xs text-gray-500">
                      Slots booked by parents/students via the online booking portal (/book).
                    </p>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 bg-purple-50 text-[#5A4BDA] rounded-lg border border-purple-100">
                    Total: {counselingBookings.length}
                  </span>
                </div>

                {counselingBookings.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-8 text-center text-gray-400 text-xs">
                    No counseling slots booked yet. New bookings submitted on /book will appear here automatically.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {counselingBookings.map((b) => (
                      <div key={b.id} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-2xs space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-[#5A4BDA]">
                            {b.sessionMode === 'offline' ? '🏛️ Offline Campus Visit' : '💻 1:1 Video Call'}
                          </span>
                          <span className="text-xs font-mono text-gray-400">{b.id}</span>
                        </div>
                        <div>
                          <div className="font-bold text-sm text-gray-900">{b.studentName} ({b.studentClass})</div>
                          <div className="text-xs text-gray-500">Parent: {b.parentName} • Phone: {b.phone}</div>
                        </div>
                        <div className="text-xs bg-gray-50 p-2.5 rounded-lg text-gray-700">
                          <div><strong>Date &amp; Slot:</strong> {b.bookingDate} • {b.timeSlot}</div>
                          <div><strong>Focus:</strong> {b.subjectConcern}</div>
                          {b.notes && <div className="mt-1 text-gray-500 italic">&ldquo;{b.notes}&rdquo;</div>}
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <a
                            href={`https://wa.me/91${b.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                              `Hello ${b.parentName}, this is regarding your 1:1 counseling booking for ${b.studentName} (${b.studentClass}) at Ansh Tutor on ${b.bookingDate} (${b.timeSlot}).`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-xs rounded-lg flex items-center gap-1.5"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp Parent</span>
                          </a>
                          <button
                            onClick={() => {
                              askConfirmation({
                                title: "Delete Counseling Booking?",
                                itemName: `${b.studentName} (${b.studentClass})`,
                                description: `Remove booking ${b.id} for ${b.studentName} (${b.studentClass}, Parent: ${b.parentName})?`,
                                confirmText: "Yes, Delete Booking",
                                isDanger: true,
                                onConfirm: () => {
                                  const updated = counselingBookings.filter((item) => item.id !== b.id);
                                  setCounselingBookings(updated);
                                  localStorage.setItem('ansh_counseling_bookings', JSON.stringify(updated));
                                  showToast('Booking record cleared');
                                },
                              });
                            }}
                            className="text-xs text-gray-400 hover:text-red-600 p-1 cursor-pointer"
                            title="Remove Booking"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ======================================================== */}
      {/* MODALS SECTION                                           */}
      {/* ======================================================== */}

      {/* 1. UPLOAD RECORDED VIDEO LECTURE MODAL */}
      {uploadLectureModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 w-full max-w-md shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">
                Upload Recorded Video Lecture
              </h3>
              <button onClick={() => setUploadLectureModalOpen(false)} className="text-gray-400 hover:text-gray-700 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleUploadLecture} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-gray-700 block mb-1">Lecture Title</label>
                <input
                  type="text"
                  value={newLecTitle}
                  onChange={(e) => setNewLecTitle(e.target.value)}
                  placeholder="e.g. Introduction to Rational Numbers"
                  className="w-full px-3.5 py-2 border rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Chapter / Unit</label>
                  <input
                    type="text"
                    value={newLecChapter}
                    onChange={(e) => setNewLecChapter(e.target.value)}
                    placeholder="CH - 01 Rational Numbers"
                    className="w-full px-3.5 py-2 border rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Lecture Code / No.</label>
                  <input
                    type="text"
                    value={newLecNumber}
                    onChange={(e) => setNewLecNumber(e.target.value)}
                    placeholder="Lec 01"
                    className="w-full px-3.5 py-2 border rounded-xl"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Educator / Faculty</label>
                  <input
                    type="text"
                    value={newLecEducator}
                    onChange={(e) => setNewLecEducator(e.target.value)}
                    placeholder="e.g. Rajwant Singh Sir"
                    className="w-full px-3.5 py-2 border rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Video Duration</label>
                  <input
                    type="text"
                    value={newLecDuration}
                    onChange={(e) => setNewLecDuration(e.target.value)}
                    placeholder="e.g. 52 mins"
                    className="w-full px-3.5 py-2 border rounded-xl"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Video Embed / Storage URL</label>
                <input
                  type="text"
                  value={newLecUrl}
                  onChange={(e) => setNewLecUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2 border rounded-xl font-mono"
                  required
                />
              </div>

              <ThumbnailUploadField
                label="Lecture Video Thumbnail (Optional)"
                value={newLecThumbnail}
                onChange={setNewLecThumbnail}
              />

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUploadLectureModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 hover:bg-gray-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#5A4BDA] hover:bg-[#4939C8] text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Upload Lecture
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. UPLOAD NOTES PDF MODAL */}
      {uploadNotesModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 w-full max-w-md shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">
                Upload Lecture Notes PDF
              </h3>
              <button onClick={() => setUploadNotesModalOpen(false)} className="text-gray-400 hover:text-gray-700 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleUploadNotes} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-gray-700 block mb-1">Notes Document Title</label>
                <input
                  type="text"
                  value={newNoteTitle}
                  onChange={(e) => setNewNoteTitle(e.target.value)}
                  placeholder="e.g. Rational Numbers Classroom Notes"
                  className="w-full px-3.5 py-2 border rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Chapter</label>
                  <input
                    type="text"
                    value={newNoteChapter}
                    onChange={(e) => setNewNoteChapter(e.target.value)}
                    placeholder="CH - 01 Rational Numbers"
                    className="w-full px-3.5 py-2 border rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Page Count</label>
                  <input
                    type="number"
                    value={newNotePages}
                    onChange={(e) => setNewNotePages(e.target.value)}
                    className="w-full px-3.5 py-2 border rounded-xl"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">PDF File Name / Path</label>
                <input
                  type="text"
                  value={newNoteFileName}
                  onChange={(e) => setNewNoteFileName(e.target.value)}
                  placeholder="e.g. Chapter_01_Notes.pdf"
                  className="w-full px-3.5 py-2 border rounded-xl font-mono"
                  required
                />
              </div>

              <ThumbnailUploadField
                label="Notes Cover Thumbnail (Optional)"
                value={newNoteThumbnail}
                onChange={setNewNoteThumbnail}
              />

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUploadNotesModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 hover:bg-gray-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#5A4BDA] hover:bg-[#4939C8] text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Publish Notes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. UPLOAD DPP MODAL */}
      {uploadDppModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 w-full max-w-md shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">
                Upload Daily Practice Problem (DPP)
              </h3>
              <button onClick={() => setUploadDppModalOpen(false)} className="text-gray-400 hover:text-gray-700 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleUploadDpp} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-gray-700 block mb-1">DPP Title</label>
                <input
                  type="text"
                  value={newDppTitle}
                  onChange={(e) => setNewDppTitle(e.target.value)}
                  placeholder="e.g. Daily Practice Problem 02 - Laws of Rational Numbers"
                  className="w-full px-3.5 py-2 border rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">DPP Number / Code</label>
                  <input
                    type="text"
                    value={newDppNumber}
                    onChange={(e) => setNewDppNumber(e.target.value)}
                    placeholder="e.g. DPP 02"
                    className="w-full px-3.5 py-2 border rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Chapter</label>
                  <input
                    type="text"
                    value={newDppChapter}
                    onChange={(e) => setNewDppChapter(e.target.value)}
                    placeholder="CH - 01 Rational Numbers"
                    className="w-full px-3.5 py-2 border rounded-xl"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Test Duration (Mins) *</label>
                <input
                  type="number"
                  value={newDppDuration}
                  onChange={(e) => setNewDppDuration(e.target.value)}
                  placeholder="e.g. 20"
                  className="w-full px-3.5 py-2 border rounded-xl"
                  required
                />
              </div>

              {/* Marking Scheme Setup */}
              <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-2">
                <div className="font-bold text-gray-900 text-xs flex items-center justify-between">
                  <span>Marking Scheme</span>
                  <span className="text-[10px] text-indigo-700 font-semibold">Configurable per question</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-gray-700 block mb-1">Marks for Correct (+)</label>
                    <input
                      type="number"
                      value={newDppPositiveMarks}
                      onChange={(e) => setNewDppPositiveMarks(e.target.value)}
                      className="w-full px-3 py-1.5 border rounded-lg bg-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-gray-700 block mb-1">Penalty for Wrong (-)</label>
                    <input
                      type="number"
                      value={newDppNegativeMarks}
                      onChange={(e) => setNewDppNegativeMarks(e.target.value)}
                      className="w-full px-3 py-1.5 border rounded-lg bg-white"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUploadDppModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 hover:bg-gray-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#5A4BDA] hover:bg-[#4939C8] text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Publish DPP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. CREATE CBT TEST MODAL */}
      {createTestModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 w-full max-w-md shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">
                Create CBT Test / Mock Exam
              </h3>
              <button onClick={() => setCreateTestModalOpen(false)} className="text-gray-400 hover:text-gray-700 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTest} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-gray-700 block mb-1">Test Title</label>
                <input
                  type="text"
                  value={newTestTitle}
                  onChange={(e) => setNewTestTitle(e.target.value)}
                  placeholder="e.g. Class 8 Annual Mock Test"
                  className="w-full px-3.5 py-2 border rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Test Type</label>
                  <select
                    value={newTestType}
                    onChange={(e) => setNewTestType(e.target.value as any)}
                    className="w-full px-3.5 py-2 border rounded-xl bg-white"
                  >
                    <option value="FULL_MOCK">Full Mock Test</option>
                    <option value="CHAPTER_TEST">Chapter Test</option>
                    <option value="DPP_QUIZ">DPP Quiz</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Duration (Mins)</label>
                  <input
                    type="number"
                    value={newTestDuration}
                    onChange={(e) => setNewTestDuration(e.target.value)}
                    className="w-full px-3.5 py-2 border rounded-xl"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Class / Grade *</label>
                  <select
                    value={newTestGrade}
                    onChange={(e) => setNewTestGrade(e.target.value)}
                    className="w-full px-3.5 py-2 border rounded-xl bg-white font-semibold text-gray-800"
                    required
                  >
                    {TEST_CLASS_OPTIONS.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Test Subject *</label>
                  <input
                    type="text"
                    value={selectedSubject}
                    readOnly
                    className="w-full px-3.5 py-2 border rounded-xl bg-gray-50 text-gray-700"
                  />
                </div>
              </div>

              {/* Marking Scheme Setup */}
              <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-2">
                <div className="font-bold text-gray-900 text-xs flex items-center justify-between">
                  <span>Marking Scheme Configuration</span>
                  <span className="text-[10px] text-indigo-700 font-semibold">Standard +4 / -1</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-gray-700 block mb-1">Marks per Correct (+)</label>
                    <input
                      type="number"
                      value={newTestPositiveMarks}
                      onChange={(e) => setNewTestPositiveMarks(e.target.value)}
                      className="w-full px-3 py-1.5 border rounded-lg bg-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-gray-700 block mb-1">Negative Penalty (-)</label>
                    <input
                      type="number"
                      value={newTestNegativeMarks}
                      onChange={(e) => setNewTestNegativeMarks(e.target.value)}
                      className="w-full px-3 py-1.5 border rounded-lg bg-white"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateTestModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 hover:bg-gray-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#5A4BDA] hover:bg-[#4939C8] text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Publish to Test Series
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. UPLOAD LIBRARY BOOK MODAL */}
      {uploadLibraryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 w-full max-w-md shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">
                Upload Digital Library Resource
              </h3>
              <button onClick={() => setUploadLibraryModalOpen(false)} className="text-gray-400 hover:text-gray-700 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleUploadLibrary} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-gray-700 block mb-1">Book / Resource Title</label>
                <input
                  type="text"
                  value={newLibTitle}
                  onChange={(e) => setNewLibTitle(e.target.value)}
                  placeholder="e.g. Science Exemplar & Question Bank"
                  className="w-full px-3.5 py-2 border rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Category</label>
                  <select
                    value={newLibCategory}
                    onChange={(e) => setNewLibCategory(e.target.value as any)}
                    className="w-full px-3.5 py-2 border rounded-xl bg-white"
                  >
                    <option value="Question Bank">Question Bank</option>
                    <option value="Formula Sheet">Formula Sheet</option>
                    <option value="NCERT Exemplar">NCERT Exemplar</option>
                    <option value="PYQs">PYQs</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Subject</label>
                  <select
                    value={newLibSubject}
                    onChange={(e) => setNewLibSubject(e.target.value)}
                    className="w-full px-3.5 py-2 border rounded-xl bg-white"
                  >
                    <option>Mathematics</option>
                    <option>Science</option>
                    <option>Social Science</option>
                    <option>Computer</option>
                    <option>English</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Questions Count</label>
                  <input
                    type="number"
                    value={newLibQuestions}
                    onChange={(e) => setNewLibQuestions(e.target.value)}
                    className="w-full px-3.5 py-2 border rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Topics (comma-separated)</label>
                  <input
                    type="text"
                    value={newLibTopics}
                    onChange={(e) => setNewLibTopics(e.target.value)}
                    placeholder="e.g. Algebra, Mensuration"
                    className="w-full px-3.5 py-2 border rounded-xl"
                    required
                  />
                </div>
              </div>

              <ThumbnailUploadField
                label="Library PDF Thumbnail (Optional)"
                value={newLibThumbnail}
                onChange={setNewLibThumbnail}
                aspectRatio="16:9"
              />

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUploadLibraryModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 hover:bg-gray-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#5A4BDA] hover:bg-[#4939C8] text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Publish to Library
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. CREATE BATCH MODAL */}
      {addBatchModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-7 w-full max-w-lg shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-[#5A4BDA] flex items-center justify-center font-bold">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-950">
                    Create New Academic Batch
                  </h3>
                  <p className="text-[11px] text-gray-400">Classes 1st to 8th Curriculum &amp; Validity Setup</p>
                </div>
              </div>
              <button
                onClick={() => setAddBatchModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-700 transition-colors font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Live Interactive Card Preview */}
            <div className="rounded-2xl border border-indigo-100 p-3.5 bg-gradient-to-b from-indigo-50/50 to-white space-y-2.5">
              <div className="text-[10px] font-black uppercase tracking-wider text-gray-500 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-[#5A4BDA]" />
                  <span>Live Student Card Preview</span>
                </span>
                <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Visible on Website</span>
                </span>
              </div>

              {/* Banner Card Graphic with Custom Upload Preview */}
              <div className="w-full aspect-video rounded-xl relative overflow-hidden shadow-md flex flex-col justify-between p-3.5 text-white bg-gray-900 border border-gray-200 group">
                {newBatchBannerImg ? (
                  <Image
                    src={newBatchBannerImg}
                    alt="Uploaded Custom Banner"
                    fill
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    unoptimized={Boolean(typeof newBatchBannerImg === "string" && newBatchBannerImg.startsWith("data:"))}
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-r from-[#5A4BDA] to-[#7B61FF]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />

                <div className="relative z-10 flex items-center justify-between text-[10px] font-black">
                  <span className="px-2.5 py-0.5 bg-black/50 backdrop-blur-md rounded-md uppercase tracking-wider border border-white/20">
                    {newBatchGrade}
                  </span>
                  <span className="px-2.5 py-0.5 bg-white/20 backdrop-blur-md rounded-md font-semibold border border-white/10">
                    {newBatchTargetYear || "Session 2026-27"}
                  </span>
                </div>
                <div className="relative z-10">
                  <div className="text-sm font-black tracking-tight line-clamp-1 drop-shadow-md">
                    {newBatchTitle || "Batch Title Preview"}
                  </div>
                  <div className="text-[11px] text-white/90 mt-0.5 drop-shadow-xs">
                    Faculty: {newBatchFaculty || "Expert Faculty"}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-gray-600 px-1">
                <span>Validity: <strong className="text-gray-900">{newBatchValidityDate || "31 March 2027"}</strong></span>
                <span className="text-amber-700 text-[10px] bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  Auto-Hides On Expiry
                </span>
              </div>
            </div>

            <form onSubmit={handleCreateBatch} className="space-y-4 text-xs">
              {/* Batch Title */}
              <div>
                <label className="font-bold text-gray-800 block mb-1">Batch Title *</label>
                <input
                  type="text"
                  value={newBatchTitle}
                  onChange={(e) => setNewBatchTitle(e.target.value)}
                  placeholder="e.g. Class 8th (Umang Batch)"
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-[#5A4BDA] font-medium"
                  required
                />
              </div>

              {/* Individual Classes 1 to 8 Selector */}
              <div>
                <label className="font-bold text-gray-800 block mb-1.5">
                  Select Class (Individual Classes 1 - 8) *
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    "Class 1",
                    "Class 2",
                    "Class 3",
                    "Class 4",
                    "Class 5",
                    "Class 6",
                    "Class 7",
                    "Class 8",
                  ].map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setNewBatchGrade(cls)}
                      className={`py-2 px-1 text-center font-bold text-xs rounded-xl border transition-all cursor-pointer ${
                        newBatchGrade === cls
                          ? "bg-[#5A4BDA] text-white border-[#5A4BDA] shadow-xs scale-[1.02]"
                          : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Banner Upload Option (Designed by You) */}
              <div className="space-y-2 p-3.5 bg-indigo-50/40 rounded-2xl border border-indigo-100">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-gray-900 flex items-center gap-1.5 text-xs">
                    <ImageIcon className="w-4 h-4 text-[#5A4BDA]" />
                    <span>Upload Custom Batch Banner (Designed by You) *</span>
                  </label>
                  {newBatchBannerImg && (
                    <button
                      type="button"
                      onClick={handleClearBanner}
                      className="text-[11px] text-red-600 hover:text-red-700 font-bold hover:underline cursor-pointer flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <input
                  type="file"
                  ref={bannerFileInputRef}
                  onChange={handleBannerFileUpload}
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  className="hidden"
                />

                <div
                  onClick={() => bannerFileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
                    newBatchBannerImg
                      ? "border-emerald-300 bg-emerald-50/30 hover:bg-emerald-50/50"
                      : "border-indigo-300 bg-white hover:bg-indigo-50/50 hover:border-[#5A4BDA]"
                  }`}
                >
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <div className="w-10 h-10 rounded-full bg-indigo-100/80 text-[#5A4BDA] flex items-center justify-center">
                      <UploadCloud className="w-5 h-5" />
                    </div>
                    {bannerUploadFileName ? (
                      <div className="space-y-0.5">
                        <div className="font-bold text-xs text-gray-900 truncate max-w-xs">
                          {bannerUploadFileName}
                        </div>
                        <div className="text-[10px] text-emerald-700 font-semibold">
                          Custom Banner Loaded ({bannerUploadFileSize}) &bull; Click to change
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <div className="font-bold text-xs text-gray-800">
                          Click here to browse &amp; upload your banner graphic
                        </div>
                        <div className="text-[10px] text-gray-500">
                          PNG, JPG, WebP supported &bull; Recommended ratio 16:9 or 2:1
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Optional URL quick paste */}
                <div className="pt-1 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-gray-500">
                    <span>Banner designed by you will be shown on student batch cards.</span>
                    <button
                      type="button"
                      onClick={() => setShowBannerUrlInput((prev) => !prev)}
                      className="text-[#5A4BDA] hover:underline font-bold cursor-pointer"
                    >
                      {showBannerUrlInput ? "Hide URL Field" : "Paste URL instead"}
                    </button>
                  </div>
                  {showBannerUrlInput && (
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={bannerUrlInputVal}
                        onChange={(e) => setBannerUrlInputVal(e.target.value)}
                        placeholder="https://example.com/batch-banner.png"
                        className="flex-1 px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (bannerUrlInputVal.trim()) {
                            setNewBatchBannerImg(bannerUrlInputVal.trim());
                            setBannerUploadFileName("Custom URL Asset");
                            setBannerUploadFileSize("Remote");
                            setShowBannerUrlInput(false);
                            showToast("Banner image URL updated!");
                          }
                        }}
                        className="px-3 py-1.5 bg-[#5A4BDA] text-white rounded-lg text-xs font-bold cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-800 block mb-1">Faculty / Teacher Name *</label>
                  <input
                    type="text"
                    value={newBatchFaculty}
                    onChange={(e) => setNewBatchFaculty(e.target.value)}
                    placeholder="e.g. Ritik Mishra Sir"
                    className="w-full px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-[#5A4BDA]"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-800 block mb-1">Academic Session *</label>
                  <input
                    type="text"
                    value={newBatchTargetYear}
                    onChange={(e) => setNewBatchTargetYear(e.target.value)}
                    placeholder="e.g. Session 2026-27"
                    className="w-full px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-[#5A4BDA]"
                    required
                  />
                </div>
              </div>

              {/* Course Validity Date Grid with Auto-Hide Warning */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200/80">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-amber-950 block">
                    Course Validity Date *
                  </label>
                  <span className="text-[10px] text-amber-800 font-semibold">
                    Auto-Hides When Expired
                  </span>
                </div>
                <DateGridPicker
                  value={newBatchValidityDate}
                  onChange={setNewBatchValidityDate}
                  accentColor="amber"
                  compact={true}
                  presets={[
                    { label: "31 March 2027", value: "31 March 2027" },
                    { label: "30 September 2027", value: "30 September 2027" },
                    { label: "31 December 2027", value: "31 December 2027" },
                    { label: "31 March 2028", value: "31 March 2028" },
                  ]}
                />
                <p className="text-[10px] text-amber-800 pt-1 leading-normal">
                  ⚠ <strong>Automatic Protection:</strong> Once this validity date passes, the batch is automatically hidden from the student study portal and website. Administrators can renew it at any time.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setAddBatchModalOpen(false)}
                  className="px-4 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#5A4BDA] hover:bg-[#4939C8] text-white rounded-xl font-bold shadow-md shadow-[#5A4BDA]/25 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                >
                  Publish Batch to Website
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. SCHEDULE LIVE CLASS MODAL */}
      {addLiveModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 w-full max-w-md shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">
                Schedule Live Class
              </h3>
              <button onClick={() => setAddLiveModalOpen(false)} className="text-gray-400 hover:text-gray-700 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateLiveClass} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-gray-700 block mb-1">
                  Target Academic Batch (Enrolled Students Only) *
                </label>
                {batchesList.length === 0 ? (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium">
                    No active batches created yet. Please create an academic batch first so this live class stays restricted to enrolled students.
                  </div>
                ) : (
                  <select
                    value={newLiveBatchId || batchesList[0]?.id || ""}
                    onChange={(e) => {
                      const bId = e.target.value;
                      setNewLiveBatchId(bId);
                      const found = batchesList.find((b) => b.id === bId);
                      if (found) setNewLiveBatchTitle(found.title);
                    }}
                    className="w-full px-3.5 py-2 border rounded-xl bg-white font-semibold text-gray-800"
                    required
                  >
                    {batchesList.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title} ({b.grade})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Topic / Title *</label>
                <input
                  type="text"
                  value={newLiveTitle}
                  onChange={(e) => setNewLiveTitle(e.target.value)}
                  placeholder="Enter live class topic title"
                  className="w-full px-3.5 py-2 border rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Subject</label>
                  <select
                    value={newLiveSubject}
                    onChange={(e) => setNewLiveSubject(e.target.value)}
                    className="w-full px-3.5 py-2 border rounded-xl bg-white"
                  >
                    <option>Mathematics</option>
                    <option>Science</option>
                    <option>Social Science</option>
                    <option>Computer</option>
                    <option>English</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Faculty *</label>
                  <input
                    type="text"
                    value={newLiveFaculty}
                    onChange={(e) => setNewLiveFaculty(e.target.value)}
                    placeholder="Faculty name"
                    className="w-full px-3.5 py-2 border rounded-xl"
                    required
                  />
                </div>
              </div>

              <DateGridPicker
                label="Live Class Date *"
                value={newLiveDate}
                onChange={setNewLiveDate}
                accentColor="red"
                compact={true}
                presets={[
                  { label: "Today", value: todayLabel },
                  { label: "Tomorrow", value: tomorrowLabel },
                ]}
              />

              <div>
                <label className="font-bold text-gray-700 block mb-1">Time Slot *</label>
                <input
                  type="text"
                  value={newLiveTime}
                  onChange={(e) => setNewLiveTime(e.target.value)}
                  placeholder="05:00 PM - 06:30 PM"
                  className="w-full px-3.5 py-2 border rounded-xl"
                  required
                />
              </div>

              <ThumbnailUploadField
                label="Live Stream Thumbnail (Optional)"
                value={newLiveThumbnail}
                onChange={setNewLiveThumbnail}
              />

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddLiveModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 hover:bg-gray-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Schedule Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. BROADCAST ANNOUNCEMENT MODAL */}
      {addAnnouncementModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 w-full max-w-md shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">
                Broadcast Student Announcement
              </h3>
              <button onClick={() => setAddAnnouncementModalOpen(false)} className="text-gray-400 hover:text-gray-700 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAnnouncement} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-gray-700 block mb-1">Announcement Title</label>
                <input
                  type="text"
                  value={newAnnTitle}
                  onChange={(e) => setNewAnnTitle(e.target.value)}
                  placeholder="e.g. Schedule Change for Science Class"
                  className="w-full px-3.5 py-2 border rounded-xl"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Target Audience</label>
                <select
                  value={newAnnTarget}
                  onChange={(e) => setNewAnnTarget(e.target.value)}
                  className="w-full px-3.5 py-2 border rounded-xl bg-white"
                >
                  <option>All Students</option>
                  {batchesList.map((b) => (
                    <option key={b.id} value={b.title}>
                      {b.title} ({b.grade})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Notice Content</label>
                <textarea
                  rows={4}
                  value={newAnnContent}
                  onChange={(e) => setNewAnnContent(e.target.value)}
                  placeholder="Type official notification text here..."
                  className="w-full px-3.5 py-2 border rounded-xl resize-none"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddAnnouncementModalOpen(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 hover:bg-gray-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#5A4BDA] hover:bg-[#4939C8] text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Broadcast Notice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9. READYMADE EMAIL NOTICE MODAL (PAY LATER FEE CLEARANCE) */}
      {selectedEmailNotice && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-[#F8F9FB]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center text-[#5A4BDA]">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1B212D]">
                    Official Fee Clearance Notice (Pay Later)
                  </h3>
                  <p className="text-xs text-gray-500">
                    Pre-filled official notice for {selectedEmailNotice.studentName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedEmailNotice(null)}
                className="w-8 h-8 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 flex items-center justify-center font-bold text-base cursor-pointer transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="bg-[#F8F9FB] border border-[#E5E7EB] rounded-xl p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-gray-700">
                <div>
                  <div className="text-[10px] uppercase font-bold text-gray-400">Recipient</div>
                  <div className="font-bold text-[#1B212D] truncate">{selectedEmailNotice.studentName}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-gray-400">Order ID</div>
                  <div className="font-mono font-bold text-gray-700">{selectedEmailNotice.orderId}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-gray-400">Due Date</div>
                  <div className="font-bold text-red-600">{selectedEmailNotice.dueDate}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-gray-400">Pending Dues</div>
                  <div className="font-bold text-[#1B212D]">₹ {selectedEmailNotice.amount}</div>
                </div>
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Subject Line</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`Urgent: 7-Day Fee Payment Clearance Notice for ${selectedEmailNotice.batchTitle} - Ansh Tutor`}
                    className="flex-1 px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 font-medium select-all"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `Urgent: 7-Day Fee Payment Clearance Notice for ${selectedEmailNotice.batchTitle} - Ansh Tutor`
                      );
                      showToast("Subject copied to clipboard!");
                    }}
                    className="px-3 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-gray-700">Readymade Email Body</label>
                  <span className="text-[11px] text-gray-400">Official format pre-configured</span>
                </div>
                <div className="w-full bg-white border border-gray-200 rounded-xl p-4 font-sans text-gray-800 leading-relaxed max-h-64 overflow-y-auto whitespace-pre-wrap select-all border-dashed shadow-2xs">
{`Dear ${selectedEmailNotice.studentName},

Greetings from Ansh Tutor!

This is an official administrative notice regarding your admission and enrollment in "${selectedEmailNotice.batchTitle}" under the 7-Day Pay Later scheme (Reference ID: ${selectedEmailNotice.orderId}).

As per Ansh Tutor's enrollment policy, you were granted immediate, unrestricted access to all live classes, recorded lectures, daily practice problems (DPPs), and test series upon opting for Pay Later on ${selectedEmailNotice.orderDate}.

Your 7-day fee clearance window is scheduled to conclude on:
>> Final Due Date: ${selectedEmailNotice.dueDate}
>> Pending Course Fee: ₹${selectedEmailNotice.amount}

Please ensure your course fee is settled prior to the due date. In accordance with academic guidelines, accounts with outstanding dues beyond the 7-day grace period will be subject to temporary batch access suspension until payment verification is completed.

Payment Modes Available:
1. UPI QR / Official UPI ID
2. Online Net Banking / Cards
(For any payment assistance or account verification, please reach out to our accounts desk).

Official Support & Accounts Desk:
• WhatsApp / Helpline: +91 75250 09428
• Official Email: support@anshtutor.gleeze.com
• Website: https://anshtutor.gleeze.com

Warm regards,
Academic Administration & Student Accounts
Ansh Tutor`}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#F8F9FB] border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <div className="text-[11px] text-gray-500 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>Notice includes student ID, due date, and suspension authority clause.</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedEmailNotice(null)}
                  className="px-4 py-2 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-100 font-bold transition-colors cursor-pointer"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const subject = `Urgent: 7-Day Fee Payment Clearance Notice for ${selectedEmailNotice.batchTitle} - Ansh Tutor`;
                    const body = `Dear ${selectedEmailNotice.studentName},

Greetings from Ansh Tutor!

This is an official administrative notice regarding your admission and enrollment in "${selectedEmailNotice.batchTitle}" under the 7-Day Pay Later scheme (Reference ID: ${selectedEmailNotice.orderId}).

As per Ansh Tutor's enrollment policy, you were granted immediate, unrestricted access to all live classes, recorded lectures, daily practice problems (DPPs), and test series upon opting for Pay Later on ${selectedEmailNotice.orderDate}.

Your 7-day fee clearance window is scheduled to conclude on:
>> Final Due Date: ${selectedEmailNotice.dueDate}
>> Pending Course Fee: ₹${selectedEmailNotice.amount}

Please ensure your course fee is settled prior to the due date. In accordance with academic guidelines, accounts with outstanding dues beyond the 7-day grace period will be subject to temporary batch access suspension until payment verification is completed.

Payment Modes Available:
1. UPI QR / Official UPI ID
2. Online Net Banking / Cards
(For any payment assistance or account verification, please reach out to our accounts desk).

Official Support & Accounts Desk:
• WhatsApp / Helpline: +91 75250 09428
• Official Email: support@anshtutor.gleeze.com
• Website: https://anshtutor.gleeze.com

Warm regards,
Academic Administration & Student Accounts
Ansh Tutor`;
                    navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
                    showToast("Complete notice copied to clipboard!");
                  }}
                  className="px-4 py-2 bg-white border border-[#D1D5DB] hover:bg-gray-50 text-gray-800 font-bold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                >
                  <Copy className="w-3.5 h-3.5 text-[#5A4BDA]" />
                  <span>Copy Notice Text</span>
                </button>

                <a
                  href={`mailto:${selectedEmailNotice.email}?subject=${encodeURIComponent(
                    `Urgent: 7-Day Fee Payment Clearance Notice for ${selectedEmailNotice.batchTitle} - Ansh Tutor`
                  )}&body=${encodeURIComponent(
                    `Dear ${selectedEmailNotice.studentName},\n\nGreetings from Ansh Tutor!\n\nThis is an official administrative notice regarding your admission and enrollment in "${selectedEmailNotice.batchTitle}" under the 7-Day Pay Later scheme (Reference ID: ${selectedEmailNotice.orderId}).\n\nAs per Ansh Tutor's enrollment policy, you were granted immediate, unrestricted access to all live classes, recorded lectures, daily practice problems (DPPs), and test series upon opting for Pay Later on ${selectedEmailNotice.orderDate}.\n\nYour 7-day fee clearance window is scheduled to conclude on:\n>> Final Due Date: ${selectedEmailNotice.dueDate}\n>> Pending Course Fee: ₹${selectedEmailNotice.amount}\n\nPlease ensure your course fee is settled prior to the due date. In accordance with academic guidelines, accounts with outstanding dues beyond the 7-day grace period will be subject to temporary batch access suspension until payment verification is completed.\n\nPayment Modes Available:\n1. UPI QR / Official UPI ID\n2. Online Net Banking / Cards\n\nOfficial Support & Accounts Desk:\n• WhatsApp / Helpline: +91 75250 09428\n• Official Email: support@anshtutor.gleeze.com\n• Website: https://anshtutor.gleeze.com\n\nWarm regards,\nAcademic Administration & Student Accounts\nAnsh Tutor`
                  )}`}
                  className="px-5 py-2 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send via Email</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 11. REAL EDTECH QUESTION STUDIO MODAL (PW / NextToppers Model) */}
      {/* ======================================================== */}
      {questionStudioOpen && activeAssessment && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-5 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-gray-200 w-full max-w-5xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-5 sm:px-7 py-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-gray-50 to-white">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-[#5A4BDA] text-white">
                    {activeAssessment.type === "dpp" ? "DPP Question Studio" : "CBT Test Studio"}
                  </span>
                  <span className="text-xs font-bold text-gray-500">•</span>
                  <span className="text-xs font-bold text-gray-800">{activeAssessment.item.subject}</span>
                  {activeAssessment.item.chapter && (
                    <>
                      <span className="text-xs font-bold text-gray-300">•</span>
                      <span className="text-xs text-gray-600 font-medium">{activeAssessment.item.chapter}</span>
                    </>
                  )}
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    +{activeAssessment.item.positiveMarks || 4} / -{activeAssessment.item.negativeMarks !== undefined ? activeAssessment.item.negativeMarks : 1} Scheme
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                    ⏱ {activeAssessment.item.durationMins || 20} Mins
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-bold text-gray-950">
                  {activeAssessment.item.title || activeAssessment.item.dppNumber}
                </h2>
              </div>

              {/* Action Buttons in Header */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenAddQuestion}
                  className="px-4 py-2 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm shadow-[#5A4BDA]/25 cursor-pointer active:scale-95 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Question</span>
                </button>

                <a
                  onClick={() => showToast("Previewing inside Admin Studio")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs rounded-xl flex items-center gap-1 transition-colors"
                  title="Preview in Student CBT Mode"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Preview CBT</span>
                </a>

                <button
                  type="button"
                  onClick={() => setQuestionStudioOpen(false)}
                  className="w-8 h-8 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 flex items-center justify-center font-bold text-sm transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal Body: Scrollable Question Manager */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
              {/* Question Editor Drawer (if adding or editing a question) */}
              {isQuestionFormOpen && (
                <div className="bg-gradient-to-br from-indigo-50/70 to-purple-50/40 rounded-2xl border-2 border-[#5A4BDA]/30 p-5 sm:p-6 shadow-md space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center justify-between pb-3 border-b border-indigo-100">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-[#5A4BDA] text-white flex items-center justify-center font-bold text-xs">
                        {editingQuestionIndex !== null ? editingQuestionIndex + 1 : (activeAssessment.item.questions?.length || 0) + 1}
                      </span>
                      <h3 className="font-bold text-sm text-gray-900">
                        {editingQuestionIndex !== null ? "Edit Question & Marking Scheme" : "Add New Question to Assessment"}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsQuestionFormOpen(false)}
                      className="text-xs text-gray-500 hover:text-gray-900 font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <form onSubmit={handleSaveQuestion} className="space-y-4 text-xs">
                    {/* Question Statement */}
                    <div>
                      <label className="font-bold text-gray-800 block mb-1">
                        Question Statement / Problem Text *
                      </label>
                      <textarea
                        value={qText}
                        onChange={(e) => setQText(e.target.value)}
                        placeholder="Type question statement here (Math symbols, LaTeX, equations supported)..."
                        rows={3}
                        className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#5A4BDA] font-medium"
                        required
                      />
                    </div>

                    {/* 4 Options Grid with Correct Option Radio Toggle */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="font-bold text-gray-800">
                          Options &amp; Correct Answer Key *
                        </label>
                        <span className="text-[11px] text-[#5A4BDA] font-bold">
                          Click radio circle to mark which option is correct
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Option 1 */}
                        <div
                          className={`p-3 rounded-xl border transition-all flex items-start gap-2.5 bg-white ${
                            qCorrectKey === "1" ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20" : "border-gray-200"
                          }`}
                        >
                          <input
                            type="radio"
                            name="correctOption"
                            id="opt1"
                            checked={qCorrectKey === "1"}
                            onChange={() => setQCorrectKey("1")}
                            className="mt-1.5 w-4 h-4 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <div className="flex-1 space-y-1">
                            <label htmlFor="opt1" className="font-bold text-xs text-gray-700 block cursor-pointer">
                              Option A (1) {qCorrectKey === "1" && <span className="text-emerald-700 font-black ml-1">✓ Correct Answer</span>}
                            </label>
                            <input
                              type="text"
                              value={qOpt1}
                              onChange={(e) => setQOpt1(e.target.value)}
                              placeholder="Text for Option A"
                              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs"
                              required
                            />
                          </div>
                        </div>

                        {/* Option 2 */}
                        <div
                          className={`p-3 rounded-xl border transition-all flex items-start gap-2.5 bg-white ${
                            qCorrectKey === "2" ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20" : "border-gray-200"
                          }`}
                        >
                          <input
                            type="radio"
                            name="correctOption"
                            id="opt2"
                            checked={qCorrectKey === "2"}
                            onChange={() => setQCorrectKey("2")}
                            className="mt-1.5 w-4 h-4 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <div className="flex-1 space-y-1">
                            <label htmlFor="opt2" className="font-bold text-xs text-gray-700 block cursor-pointer">
                              Option B (2) {qCorrectKey === "2" && <span className="text-emerald-700 font-black ml-1">✓ Correct Answer</span>}
                            </label>
                            <input
                              type="text"
                              value={qOpt2}
                              onChange={(e) => setQOpt2(e.target.value)}
                              placeholder="Text for Option B"
                              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs"
                              required
                            />
                          </div>
                        </div>

                        {/* Option 3 */}
                        <div
                          className={`p-3 rounded-xl border transition-all flex items-start gap-2.5 bg-white ${
                            qCorrectKey === "3" ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20" : "border-gray-200"
                          }`}
                        >
                          <input
                            type="radio"
                            name="correctOption"
                            id="opt3"
                            checked={qCorrectKey === "3"}
                            onChange={() => setQCorrectKey("3")}
                            className="mt-1.5 w-4 h-4 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <div className="flex-1 space-y-1">
                            <label htmlFor="opt3" className="font-bold text-xs text-gray-700 block cursor-pointer">
                              Option C (3) {qCorrectKey === "3" && <span className="text-emerald-700 font-black ml-1">✓ Correct Answer</span>}
                            </label>
                            <input
                              type="text"
                              value={qOpt3}
                              onChange={(e) => setQOpt3(e.target.value)}
                              placeholder="Text for Option C"
                              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs"
                              required
                            />
                          </div>
                        </div>

                        {/* Option 4 */}
                        <div
                          className={`p-3 rounded-xl border transition-all flex items-start gap-2.5 bg-white ${
                            qCorrectKey === "4" ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20" : "border-gray-200"
                          }`}
                        >
                          <input
                            type="radio"
                            name="correctOption"
                            id="opt4"
                            checked={qCorrectKey === "4"}
                            onChange={() => setQCorrectKey("4")}
                            className="mt-1.5 w-4 h-4 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <div className="flex-1 space-y-1">
                            <label htmlFor="opt4" className="font-bold text-xs text-gray-700 block cursor-pointer">
                              Option D (4) {qCorrectKey === "4" && <span className="text-emerald-700 font-black ml-1">✓ Correct Answer</span>}
                            </label>
                            <input
                              type="text"
                              value={qOpt4}
                              onChange={(e) => setQOpt4(e.target.value)}
                              placeholder="Text for Option D"
                              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs"
                              required
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Step by step Solution & Concept */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-gray-800 block mb-1">
                          Step-by-step Solution Explanation
                        </label>
                        <textarea
                          value={qExplanation}
                          onChange={(e) => setQExplanation(e.target.value)}
                          placeholder="Step 1: Write formula...&#10;Step 2: Substitute values...&#10;Step 3: Arrive at final answer..."
                          rows={3}
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-gray-800 block mb-1">
                          Applied Core Concept / Chapter Rule
                        </label>
                        <input
                          type="text"
                          value={qConcept}
                          onChange={(e) => setQConcept(e.target.value)}
                          placeholder="e.g. Rational Numbers Closure Property"
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs"
                        />
                        <div className="mt-3 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setIsQuestionFormOpen(false)}
                            className="px-4 py-2 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-100 font-bold transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 bg-[#5A4BDA] hover:bg-[#4939C8] text-white rounded-xl font-bold transition-all shadow-md shadow-[#5A4BDA]/20 cursor-pointer"
                          >
                            Save Question
                          </button>
                        </div>
                      </div>
                    </div>
                  </form>
                </div>
              )}

              {/* Questions List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs font-bold text-gray-700 pb-2 border-b border-gray-100">
                  <span>Questions in this assessment ({activeAssessment.item.questions?.length || 0})</span>
                  <span className="text-gray-400 font-normal">
                    Drag/edit or re-configure questions anytime
                  </span>
                </div>

                {!activeAssessment.item.questions || activeAssessment.item.questions.length === 0 ? (
                  <div className="p-12 text-center border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50/50 space-y-3">
                    <FileCheck className="w-10 h-10 text-gray-300 mx-auto" />
                    <div>
                      <div className="font-bold text-sm text-gray-800">No Questions Added Yet</div>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Click &quot;Add Question&quot; above to author your own questions, options, and solutions.
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={handleOpenAddQuestion}
                        className="px-4 py-2 bg-[#5A4BDA] text-white font-bold text-xs rounded-xl shadow-sm cursor-pointer"
                      >
                        + Add Custom Question
                      </button>
                    </div>
                  </div>
                ) : (
                  activeAssessment.item.questions.map((q: QuestionItem, idx: number) => {
                    const pos = q.positiveMarks || activeAssessment.item.positiveMarks || 4;
                    const neg = q.negativeMarks !== undefined ? q.negativeMarks : (activeAssessment.item.negativeMarks !== undefined ? activeAssessment.item.negativeMarks : 1);

                    return (
                      <div
                        key={q.id || idx}
                        className="bg-white rounded-2xl border border-gray-200/90 hover:border-indigo-300 p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all duration-200 space-y-3 group"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5">
                            <span className="w-6 h-6 rounded-lg bg-gray-100 text-gray-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-[#5A4BDA] group-hover:text-white transition-colors">
                              {idx + 1}
                            </span>
                            <div className="space-y-1">
                              <div className="text-sm font-bold text-gray-950 leading-relaxed">
                                {q.text}
                              </div>
                              <div className="flex items-center gap-2 text-[10px] text-gray-500 font-semibold">
                                <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-200">
                                  +{pos} / -{neg} Marks
                                </span>
                                {q.explanation?.concept && (
                                  <span className="bg-gray-50 text-gray-600 px-2 py-0.5 rounded border border-gray-200">
                                    Concept: {q.explanation.concept}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Question Action Buttons */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenEditQuestion(idx)}
                              className="px-2.5 py-1.5 bg-gray-100 hover:bg-indigo-50 text-gray-700 hover:text-[#5A4BDA] font-bold text-xs rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                              title="Edit question text, options or solution"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteQuestion(idx)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              title="Remove question"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Options Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                          {q.options?.map((opt, optIdx) => {
                            const isCorrect = q.correctOptionKey === opt.key || q.correctOptionKey === String(optIdx + 1);
                            return (
                              <div
                                key={opt.key || optIdx}
                                className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-all ${
                                  isCorrect
                                    ? "bg-emerald-50 border-emerald-300 font-bold text-emerald-950 shadow-2xs"
                                    : "bg-gray-50/60 border-gray-200 text-gray-700"
                                }`}
                              >
                                <span
                                  className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-[10px] shrink-0 ${
                                    isCorrect ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-600"
                                  }`}
                                >
                                  {["A", "B", "C", "D"][optIdx] || opt.key}
                                </span>
                                <span className="flex-1 truncate">{opt.text}</span>
                                {isCorrect && (
                                  <span className="text-[10px] font-black uppercase text-emerald-700 bg-white/80 px-1.5 py-0.5 rounded border border-emerald-300">
                                    Correct Key
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Solution Steps (if present) */}
                        {q.explanation && (
                          <div className="bg-gray-50/80 border border-gray-200/80 rounded-xl p-3 text-[11px] text-gray-700 space-y-1">
                            <span className="font-bold text-gray-900 block">Step-by-step Solution:</span>
                            {Array.isArray(q.explanation.steps) ? (
                              q.explanation.steps.map((st, sIdx) => (
                                <p key={sIdx} className="text-gray-600 leading-relaxed font-mono">
                                  {st}
                                </p>
                              ))
                            ) : (
                              <p className="text-gray-600 font-mono">{String(q.explanation)}</p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-gray-200 bg-gray-50/80 flex items-center justify-between">
              <span className="text-xs text-gray-500 font-medium">
                Total Marks: <strong className="text-gray-900">{(activeAssessment.item.questions?.length || 0) * (activeAssessment.item.positiveMarks || 4)} Marks</strong> • Questions saved automatically.
              </span>
              <button
                type="button"
                onClick={() => setQuestionStudioOpen(false)}
                className="px-5 py-2 bg-[#1B212D] hover:bg-black text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Done / Close Studio
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 12. REAL EDTECH MARKING SCHEME & TIME SETTINGS MODAL     */}
      {/* ======================================================== */}
      {settingsModalOpen && editingAssessment && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-7 w-full max-w-lg shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-[#5A4BDA] flex items-center justify-center font-bold">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-950">
                    Edit Marking Scheme &amp; Test Parameters
                  </h3>
                  <p className="text-[11px] text-gray-400">PhysicsWallah / NextToppers Assessment Configuration</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettingsModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-700 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAssessmentSettings} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-gray-800 block mb-1">Assessment Title *</label>
                <input
                  type="text"
                  value={setModalTitle}
                  onChange={(e) => setSetModalTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-[#5A4BDA] font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-gray-800 block mb-1">Class / Grade *</label>
                  <select
                    value={setModalGrade}
                    onChange={(e) => setSetModalGrade(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white font-semibold text-gray-800"
                  >
                    {TEST_CLASS_OPTIONS.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-gray-800 block mb-1">Subject</label>
                  <select
                    value={setModalSubject}
                    onChange={(e) => setSetModalSubject(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white font-medium"
                  >
                    <option value="Mathematics">Mathematics</option>
                    <option value="Science">Science</option>
                    <option value="Social Science">Social Science</option>
                    <option value="Computer">Computer</option>
                    <option value="English">English</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-gray-800 block mb-1">Duration (Mins) *</label>
                  <input
                    type="number"
                    value={setModalDuration}
                    onChange={(e) => setSetModalDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl font-bold"
                    required
                  />
                </div>
              </div>

              {/* Marking Scheme Settings */}
              <div className="p-3.5 bg-gradient-to-br from-indigo-50/60 to-purple-50/40 rounded-2xl border border-indigo-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-900 text-xs">Marking Scheme Formula</span>
                  <span className="text-[10px] text-indigo-700 font-bold">Standard EdTech Rules</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">
                      Positive Marks per Correct (+) *
                    </label>
                    <input
                      type="number"
                      value={setModalPositiveMarks}
                      onChange={(e) => setSetModalPositiveMarks(Number(e.target.value))}
                      className="w-full px-3.5 py-2 bg-white border border-gray-200 rounded-xl font-bold text-[#5A4BDA]"
                      required
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">
                      Negative Penalty per Wrong (-) *
                    </label>
                    <input
                      type="number"
                      value={setModalNegativeMarks}
                      onChange={(e) => setSetModalNegativeMarks(Number(e.target.value))}
                      className="w-full px-3.5 py-2 bg-white border border-gray-200 rounded-xl font-bold text-red-600"
                      required
                    />
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-bold text-gray-500">Presets:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSetModalPositiveMarks(4);
                      setSetModalNegativeMarks(1);
                    }}
                    className="px-2 py-0.5 rounded-md bg-white border border-indigo-200 hover:bg-indigo-50 font-bold text-[10px] text-indigo-700 cursor-pointer"
                  >
                    +4 / -1 (Foundation / Olympiad)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSetModalPositiveMarks(1);
                      setSetModalNegativeMarks(0);
                    }}
                    className="px-2 py-0.5 rounded-md bg-white border border-gray-200 hover:bg-gray-50 font-bold text-[10px] text-gray-700 cursor-pointer"
                  >
                    +1 / 0 (School / Board)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSetModalPositiveMarks(3);
                      setSetModalNegativeMarks(1);
                    }}
                    className="px-2 py-0.5 rounded-md bg-white border border-gray-200 hover:bg-gray-50 font-bold text-[10px] text-gray-700 cursor-pointer"
                  >
                    +3 / -1 (Olympiad)
                  </button>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSettingsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold shadow-md shadow-[#5A4BDA]/20 transition-all cursor-pointer"
                >
                  Save Marking Scheme &amp; Time
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

            {/* ======================================================== */}
      {/* 13. UNIFIED 3-STEP ASSESSMENT PUBLISHING WIZARD (PW & NT) */}
      {/* Questions, Marking Scheme & Solutions set BEFORE publish! */}
      {/* ======================================================== */}
      {assessmentWizardOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-6 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-gray-200 w-full max-w-4xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Wizard Header with 3-Step Stepper */}
            <div className="px-6 sm:px-8 py-5 border-b border-gray-100 bg-gradient-to-r from-gray-50 via-white to-gray-50">
              <div className="flex items-center justify-between pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#5A4BDA] text-white flex items-center justify-center font-black shadow-md shadow-[#5A4BDA]/30">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-950">
                      {wizardType === "dpp" ? "Create & Publish Daily Practice Test (DPP)" : "Create & Publish CBT Mock Examination"}
                    </h2>
                    <p className="text-xs text-gray-500">
                      PhysicsWallah / NextToppers Publishing Studio • Questions, Marking Scheme &amp; Solutions bundled together.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAssessmentWizardOpen(false)}
                  className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-700 font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* 3 Steps Navigation Bar */}
              <div className="grid grid-cols-3 gap-2 pt-2">
                <div
                  onClick={() => setWizardStep(1)}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                    wizardStep === 1
                      ? "bg-[#5A4BDA] text-white border-[#5A4BDA] shadow-xs"
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="text-[10px] uppercase font-bold tracking-wider opacity-80">Step 1</div>
                  <div className="text-xs font-black truncate">Details &amp; Marking Scheme</div>
                </div>

                <div
                  onClick={() => setWizardStep(2)}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                    wizardStep === 2
                      ? "bg-[#5A4BDA] text-white border-[#5A4BDA] shadow-xs"
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="text-[10px] uppercase font-bold tracking-wider opacity-80">Step 2</div>
                  <div className="text-xs font-black truncate">Questions ({wizQuestions.length}) &amp; Solutions</div>
                </div>

                <div
                  onClick={() => setWizardStep(3)}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                    wizardStep === 3
                      ? "bg-[#5A4BDA] text-white border-[#5A4BDA] shadow-xs"
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="text-[10px] uppercase font-bold tracking-wider opacity-80">Step 3</div>
                  <div className="text-xs font-black truncate">Review &amp; Publish Live</div>
                </div>
              </div>
            </div>

            {/* Wizard Body */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-8">
              {/* STEP 1: Assessment Meta & Marking Scheme */}
              {wizardStep === 1 && (
                <div className="space-y-5 max-w-2xl mx-auto">
                  <div>
                    <label className="font-bold text-gray-800 block mb-1.5 text-xs">Assessment Title *</label>
                    <input
                      type="text"
                      value={wizTitle}
                      onChange={(e) => setWizTitle(e.target.value)}
                      placeholder="e.g. DPP 03: Quadratic Equations &amp; Roots Practice Drill"
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#5A4BDA] font-medium text-sm"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="font-bold text-gray-800 block mb-1 text-xs">Class / Grade *</label>
                      <select
                        value={wizGrade}
                        onChange={(e) => setWizGrade(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl bg-white text-xs font-bold text-[#5A4BDA]"
                      >
                        {TEST_CLASS_OPTIONS.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-gray-800 block mb-1 text-xs">Subject *</label>
                      <select
                        value={wizSubject}
                        onChange={(e) => setWizSubject(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl bg-white text-xs font-medium"
                      >
                        <option value="Mathematics">Mathematics</option>
                        <option value="Science">Science</option>
                        <option value="Social Science">Social Science</option>
                        <option value="Computer">Computer</option>
                        <option value="English">English</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-gray-800 block mb-1 text-xs">Chapter Name *</label>
                      <input
                        type="text"
                        value={wizChapter}
                        onChange={(e) => setWizChapter(e.target.value)}
                        placeholder="e.g. CH - 02 Quadratic Equations"
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl bg-white text-xs font-medium"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="font-bold text-gray-800 block mb-1 text-xs">Assessment Code / Tag</label>
                      <input
                        type="text"
                        value={wizCode}
                        onChange={(e) => setWizCode(e.target.value)}
                        placeholder="e.g. DPP 03 or MOCK 01"
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl bg-white text-xs font-medium"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-gray-800 block mb-1 text-xs">Test Duration (Minutes) *</label>
                      <input
                        type="number"
                        value={wizDuration}
                        onChange={(e) => setWizDuration(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl bg-white text-xs font-bold"
                        required
                      />
                    </div>
                  </div>

                  {/* Marking Scheme Configuration */}
                  <div className="p-4 bg-gradient-to-br from-indigo-50/70 to-purple-50/40 rounded-2xl border border-indigo-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900 text-xs">Marking Scheme Formula</span>
                      <span className="text-[11px] text-indigo-700 font-bold">Standard Real EdTech Scheme</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-semibold text-gray-700 block mb-1">
                          Marks per Correct Answer (+) *
                        </label>
                        <input
                          type="number"
                          value={wizPositiveMarks}
                          onChange={(e) => setWizPositiveMarks(Number(e.target.value))}
                          className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl font-black text-sm text-[#5A4BDA]"
                          required
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-gray-700 block mb-1">
                          Negative Penalty for Wrong (-) *
                        </label>
                        <input
                          type="number"
                          value={wizNegativeMarks}
                          onChange={(e) => setWizNegativeMarks(Number(e.target.value))}
                          className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl font-black text-sm text-red-600"
                          required
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-bold text-gray-500">Quick Presets:</span>
                      <button
                        type="button"
                        onClick={() => {
                          setWizPositiveMarks(4);
                          setWizNegativeMarks(1);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 hover:bg-indigo-50 font-bold text-xs text-indigo-700 cursor-pointer"
                      >
                        +4 / -1 (Foundation / Olympiad)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWizPositiveMarks(1);
                          setWizNegativeMarks(0);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 font-bold text-xs text-gray-700 cursor-pointer"
                      >
                        +1 / 0 (School / Board)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWizPositiveMarks(3);
                          setWizNegativeMarks(1);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 font-bold text-xs text-gray-700 cursor-pointer"
                      >
                        +3 / -1 (Olympiad)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                    <DateGridPicker
                      label="Scheduled Publish Date *"
                      value={wizScheduledDate}
                      onChange={setWizScheduledDate}
                      compact={true}
                      presets={[
                        { label: "Today (Immediate)", value: todayLabel },
                        { label: "Tomorrow", value: tomorrowLabel },
                      ]}
                    />

                    <div className="space-y-3">
                      <div>
                        <label className="font-bold text-gray-800 block mb-1 text-xs">Delivery Mode</label>
                        <select
                          value={wizExamMode}
                          onChange={(e) => setWizExamMode(e.target.value as "Online CBT" | "Offline Centre")}
                          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl bg-white text-xs font-semibold text-gray-800"
                        >
                          <option value="Online CBT">Online CBT Exam</option>
                          <option value="Offline Centre">Offline Centre Exam</option>
                        </select>
                      </div>
                      <div>
                        <label className="font-bold text-gray-800 block mb-1 text-xs">Syllabus / Pattern Summary (Optional)</label>
                        <input
                          type="text"
                          value={wizSyllabus}
                          onChange={(e) => setWizSyllabus(e.target.value)}
                          placeholder="e.g. Complete Chapter • NCERT & Olympiad Drill"
                          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl bg-white text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setWizardStep(2)}
                      className="px-6 py-3 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold text-xs rounded-xl shadow-md shadow-[#5A4BDA]/20 transition-all cursor-pointer flex items-center gap-2"
                    >
                      <span>Continue to Questions &amp; Solutions (Step 2)</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: Questions, Options & Solutions Pre-Publish Builder */}
              {wizardStep === 2 && (
                <div className="space-y-6">
                  {/* Actions Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
                    <div className="text-xs text-gray-600">
                      Questions in this test: <strong className="text-gray-950 font-black">{wizQuestions.length} Questions</strong> ({wizQuestions.length * wizPositiveMarks} Marks)
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleWizOpenAddQ}
                        className="px-4 py-2 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm shadow-[#5A4BDA]/20 transition-all cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Question</span>
                      </button>
                    </div>
                  </div>

                  {/* Question Input Form (Drawer) */}
                  {wizIsAddingQ && (
                    <form onSubmit={handleWizSaveQ} className="p-5 sm:p-6 bg-gradient-to-br from-indigo-50/70 to-purple-50/40 rounded-2xl border-2 border-[#5A4BDA]/30 space-y-4 text-xs animate-in fade-in duration-150">
                      <div className="flex items-center justify-between pb-2 border-b border-indigo-100">
                        <span className="font-bold text-sm text-gray-900">
                          {wizEditingIndex !== null ? `Edit Question ${wizEditingIndex + 1}` : `Add Question ${wizQuestions.length + 1}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setWizIsAddingQ(false)}
                          className="text-gray-500 hover:text-gray-800 font-bold"
                        >
                          Cancel
                        </button>
                      </div>

                      <div>
                        <label className="font-bold text-gray-800 block mb-1">Question Statement / Problem *</label>
                        <textarea
                          value={wizQText}
                          onChange={(e) => setWizQText(e.target.value)}
                          placeholder="Type problem statement here..."
                          rows={2}
                          className="w-full px-3.5 py-2 bg-white border border-gray-200 rounded-xl"
                          required
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="font-bold text-gray-800">4 Options &amp; Correct Answer Key *</label>
                          <span className="text-[11px] text-[#5A4BDA] font-bold">Select radio for correct key</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {[
                            { key: "1", label: "Option A", val: wizQOpt1, setVal: setWizQOpt1 },
                            { key: "2", label: "Option B", val: wizQOpt2, setVal: setWizQOpt2 },
                            { key: "3", label: "Option C", val: wizQOpt3, setVal: setWizQOpt3 },
                            { key: "4", label: "Option D", val: wizQOpt4, setVal: setWizQOpt4 },
                          ].map((opt) => (
                            <div
                              key={opt.key}
                              className={`p-3 rounded-xl border flex items-center gap-2.5 bg-white ${
                                wizQCorrectKey === opt.key ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20" : "border-gray-200"
                              }`}
                            >
                              <input
                                type="radio"
                                name="wizCorrectOpt"
                                id={`wizOpt${opt.key}`}
                                checked={wizQCorrectKey === opt.key}
                                onChange={() => setWizQCorrectKey(opt.key)}
                                className="w-4 h-4 text-emerald-600 cursor-pointer"
                              />
                              <div className="flex-1 space-y-0.5">
                                <label htmlFor={`wizOpt${opt.key}`} className="font-bold text-xs text-gray-700 block cursor-pointer">
                                  {opt.label} {wizQCorrectKey === opt.key && <span className="text-emerald-700 font-bold ml-1">✓ Correct</span>}
                                </label>
                                <input
                                  type="text"
                                  value={opt.val}
                                  onChange={(e) => opt.setVal(e.target.value)}
                                  placeholder={`Text for ${opt.label}`}
                                  className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs"
                                  required
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="font-bold text-gray-800 block mb-1">Step-by-step Solution</label>
                          <textarea
                            value={wizQExplanation}
                            onChange={(e) => setWizQExplanation(e.target.value)}
                            placeholder="Step 1: Formula...&#10;Step 2: Substitution...&#10;Step 3: Result..."
                            rows={2}
                            className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-xl font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="font-bold text-gray-800 block mb-1">Concept Note</label>
                          <input
                            type="text"
                            value={wizQConcept}
                            onChange={(e) => setWizQConcept(e.target.value)}
                            placeholder="e.g. Discriminant b² - 4ac Rule"
                            className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs"
                          />
                          <div className="mt-3 flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setWizIsAddingQ(false)}
                              className="px-3.5 py-1.5 border rounded-xl font-bold"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-1.5 bg-[#5A4BDA] text-white font-bold rounded-xl shadow-xs"
                            >
                              Save Question
                            </button>
                          </div>
                        </div>
                      </div>
                    </form>
                  )}

                  {/* Questions List */}
                  <div className="space-y-3">
                    {wizQuestions.length === 0 && !wizIsAddingQ ? (
                      <div className="p-10 text-center border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50/50 space-y-3">
                        <FileCheck className="w-9 h-9 text-gray-300 mx-auto" />
                        <div>
                          <div className="font-bold text-sm text-gray-800">No Questions Added Yet</div>
                          <p className="text-xs text-gray-400 mt-0.5">
                            Click &quot;+ Add Question&quot; above to add custom questions, 4 options, and step-by-step solutions before publishing.
                          </p>
                        </div>
                      </div>
                    ) : null}
                    {wizQuestions.map((q, idx) => (
                      <div
                        key={q.id || idx}
                        className="bg-white rounded-2xl border border-gray-200 p-4 shadow-2xs hover:shadow-md transition-all flex items-start justify-between gap-3 group"
                      >
                        <div className="space-y-1.5 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-md bg-gray-100 text-gray-800 font-bold text-xs flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <span className="text-xs font-bold text-gray-900 line-clamp-1">{q.text}</span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
                            {q.options?.map((opt, oIdx) => {
                              const isCorr = q.correctOptionKey === opt.key || q.correctOptionKey === String(oIdx + 1);
                              return (
                                <div
                                  key={opt.key || oIdx}
                                  className={`px-2 py-1 rounded-lg border text-xs truncate ${
                                    isCorr ? "bg-emerald-50 text-emerald-800 border-emerald-300 font-bold" : "bg-gray-50 text-gray-600 border-gray-200"
                                  }`}
                                >
                                  {["A", "B", "C", "D"][oIdx]}: {opt.text}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleWizOpenEditQ(idx)}
                            className="p-1.5 text-gray-500 hover:text-[#5A4BDA] rounded-lg hover:bg-indigo-50"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleWizDeleteQ(idx)}
                            className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 flex items-center justify-between border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => setWizardStep(1)}
                      className="px-5 py-2.5 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 font-bold text-xs cursor-pointer"
                    >
                      &larr; Back to Step 1
                    </button>
                    <button
                      type="button"
                      onClick={() => setWizardStep(3)}
                      className="px-6 py-2.5 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold text-xs rounded-xl shadow-md shadow-[#5A4BDA]/20 transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <span>Proceed to Final Review (Step 3)</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: Review & Live Publish */}
              {wizardStep === 3 && (
                <div className="space-y-6 max-w-2xl mx-auto">
                  <div className="p-6 bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/30 rounded-3xl border border-indigo-100 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 rounded-md bg-[#5A4BDA] text-white font-black text-xs uppercase tracking-wider">
                        Ready to Publish
                      </span>
                      <span className="text-emerald-700 font-bold text-xs bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>All {wizQuestions.length} Questions &amp; Keys Verified</span>
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-black text-gray-950">{wizTitle}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">{wizGrade} • {wizSubject} • {wizChapter || "General"}</p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                      <div className="p-3 bg-white rounded-xl border border-gray-200">
                        <div className="text-[10px] text-gray-400 uppercase font-bold">Questions</div>
                        <div className="text-base font-black text-gray-900">{wizQuestions.length} Qs</div>
                      </div>

                      <div className="p-3 bg-white rounded-xl border border-gray-200">
                        <div className="text-[10px] text-gray-400 uppercase font-bold">Duration</div>
                        <div className="text-base font-black text-gray-900">{wizDuration} Mins</div>
                      </div>

                      <div className="p-3 bg-white rounded-xl border border-gray-200">
                        <div className="text-[10px] text-gray-400 uppercase font-bold">Scheme</div>
                        <div className="text-base font-black text-[#5A4BDA]">+{wizPositiveMarks} / -{wizNegativeMarks}</div>
                      </div>

                      <div className="p-3 bg-white rounded-xl border border-gray-200">
                        <div className="text-[10px] text-gray-400 uppercase font-bold">Total Marks</div>
                        <div className="text-base font-black text-emerald-700">{wizQuestions.length * wizPositiveMarks} Marks</div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setWizardStep(2)}
                      className="px-5 py-2.5 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 font-bold text-xs cursor-pointer"
                    >
                      &larr; Back to Questions
                    </button>

                    <button
                      type="button"
                      onClick={handleFinalPublishAssessment}
                      className="px-8 py-3 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-black text-sm rounded-2xl shadow-xl shadow-[#5A4BDA]/30 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer flex items-center gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>🚀 Publish Assessment Live Now</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 10. REUSABLE 2-STAGE CONFIRMATION MODAL WITH DELIBERATE SAFETY DELAY */}
      {confirmModal.isOpen && (
        <div
          onClick={() => {
            if (!confirmModal.isProcessing) {
              setConfirmModal((prev) => ({ ...prev, isOpen: false }));
            }
          }}
          className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-7 w-full max-w-lg shadow-2xl space-y-5 animate-in zoom-in-95 duration-150"
          >
            {confirmModal.step === 1 ? (
              /* ============================================================ */
              /* WARNING 1 OF 2: Scope & Consequence Assessment              */
              /* ============================================================ */
              <>
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 bg-amber-50 text-amber-600 border border-amber-200 shadow-2xs">
                    <AlertTriangle className="w-6 h-6 animate-pulse" />
                  </div>
                  <div className="space-y-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-wider border border-amber-200">
                      Warning 1 of 2 • Sensitive Action Check
                    </span>
                    <h3 className="text-lg font-black text-gray-950 mt-1">
                      {confirmModal.title}
                    </h3>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {confirmModal.description}
                    </p>
                  </div>
                </div>

                {confirmModal.itemName && (
                  <div className="px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between text-xs">
                    <span className="text-gray-500 font-medium">Target:</span>
                    <span className="font-mono font-bold text-gray-900 truncate max-w-[280px]">
                      {confirmModal.itemName}
                    </span>
                  </div>
                )}

                <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3.5 space-y-1.5 text-xs text-amber-900">
                  <div className="font-bold flex items-center gap-1.5 text-amber-950">
                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>Consequences of this Action:</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-gray-700 text-[11px]">
                    <li>This deletion is permanent and cannot be undone via undo.</li>
                    <li>Students will instantly lose access across portal and app.</li>
                    <li>Proceeding requires a 3-second security lock verification.</li>
                  </ul>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
                    className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-bold transition-colors cursor-pointer"
                  >
                    {confirmModal.cancelText || "Cancel (Keep Safe)"}
                  </button>
                  <button
                    type="button"
                    onClick={handleProceedToStep2}
                    className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all shadow-md shadow-amber-600/20 flex items-center gap-1.5 cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
                  >
                    <span>I Understand the Impact &rarr; Proceed to Warning 2</span>
                  </button>
                </div>
              </>
            ) : (
              /* ============================================================ */
              /* WARNING 2 OF 2: Final Verification & Deliberate Safety Lock  */
              /* ============================================================ */
              <>
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 bg-red-50 text-red-600 border border-red-200 shadow-2xs">
                    <Trash2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 text-[10px] font-black uppercase tracking-wider border border-red-200">
                      Warning 2 of 2 • Final Security Lock
                    </span>
                    <h3 className="text-lg font-black text-gray-950 mt-1">
                      Final Security Verification
                    </h3>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      Confirming irreversible deletion. Accidental double-click protection is enforced.
                    </p>
                  </div>
                </div>

                {confirmModal.itemName && (
                  <div className="px-3.5 py-2 rounded-xl bg-red-50/50 border border-red-100 flex items-center justify-between text-xs">
                    <span className="text-gray-500 font-medium">Deleting:</span>
                    <span className="font-mono font-bold text-red-900 truncate max-w-[280px]">
                      {confirmModal.itemName}
                    </span>
                  </div>
                )}

                {/* Safety Delay Indicator: No extra message box during processing! */}
                {confirmModal.countdown > 0 && !confirmModal.isProcessing && (
                  <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs text-amber-900 font-bold">
                      <span className="flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-700 animate-pulse" />
                        <span>Security Lock: Unlocking in {confirmModal.countdown}s</span>
                      </span>
                      <span className="text-[10px] font-medium text-amber-700/80">Deliberate safety lock</span>
                    </div>
                    <div className="w-full bg-amber-200/70 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-amber-600 h-1.5 rounded-full transition-all duration-1000 ease-linear"
                        style={{ width: `${((3 - confirmModal.countdown) / 3) * 100}%` }}
                      />
                    </div>
                  </div>
                )}

                {confirmModal.countdown === 0 && !confirmModal.isProcessing && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50/80 border border-emerald-200/80 rounded-2xl px-3.5 py-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Security Lock Disengaged. Click below to permanently delete.</span>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={confirmModal.isProcessing}
                    onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false, step: 1 }))}
                    className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Abort &amp; Keep Data
                  </button>
                  <button
                    type="button"
                    disabled={confirmModal.countdown > 0 || confirmModal.isProcessing}
                    onClick={handleFinalExecuteConfirm}
                    className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-2 ${
                      confirmModal.isProcessing
                        ? "bg-gray-400 text-white cursor-not-allowed shadow-none"
                        : confirmModal.countdown > 0
                        ? "bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed shadow-none"
                        : "bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-600/20 active:scale-[0.98] cursor-pointer"
                    }`}
                  >
                    {confirmModal.isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Deleting...</span>
                      </>
                    ) : confirmModal.countdown > 0 ? (
                      <>
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>Locked ({confirmModal.countdown}s)</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{confirmModal.confirmText || "Yes, Delete Permanently"}</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AdminPhoneOtpGate({ onAuthorized }: { onAuthorized: () => void }) {
  const { setProfile } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState("7525009428");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timer, setTimer] = useState(30);
  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (step === "otp" && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => (prev <= 1 ? 0 : prev - 1));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanDigits = phoneNumber.replace(/\D/g, "").slice(-10);
    if (cleanDigits.length !== 10) {
      setError("Please enter a valid 10-digit mobile number");
      return;
    }
    if (cleanDigits !== "7525009428") {
      setError("Access Restricted: Only the registered Super Admin phone number (+91 75250 09428) is authorized for Admin Console.");
      return;
    }

    setLoading(true);
    setError(null);
    setOtp(["", "", "", "", "", ""]);

    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: cleanDigits }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send OTP");

      setSessionId(data.sessionId || null);
      setStep("otp");
      setTimer(30);
      setTimeout(() => otpInputsRef.current[0]?.focus(), 150);
    } catch (err: any) {
      setError(err?.message || "Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);
    if (error) setError(null);
    if (digit && index < 5) otpInputsRef.current[index + 1]?.focus();
    if (digit && index === 5 && newOtp.every((d) => d !== "")) {
      handleVerifyOtp(newOtp.join(""));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (codeToVerify?: string) => {
    const code = codeToVerify || otp.join("");
    if (code.length !== 6) return;

    setLoading(true);
    setError(null);

    try {
      const cleanDigits = phoneNumber.replace(/\D/g, "").slice(-10);
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: cleanDigits,
          otp: code,
          sessionId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid OTP code");

      const userProfile = data.profile;
      if (cleanDigits.endsWith("7525009428") || userProfile?.role === "admin") {
        setProfile(userProfile);
        try {
          localStorage.setItem("ansh_auth_profile", JSON.stringify(userProfile));
          sessionStorage.setItem("ansh_admin_auth", "authorized");
        } catch {}
        onAuthorized();
      } else {
        setError("Access Restricted: Mobile number is not registered as Super Admin.");
      }
    } catch (err: any) {
      setError(err?.message || "Failed to verify OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-200/90 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center p-2.5 mx-auto shadow-xs">
            <Image
              src="/owl-logo.png"
              alt="Ansh Tutor"
              width={42}
              height={42}
              className="object-contain"
            />
          </div>
          <div>
            <span className="px-3 py-1 rounded-full bg-indigo-50 text-[#5A4BDA] border border-indigo-100 text-xs font-bold uppercase tracking-wider">
              Super Admin Verification
            </span>
            <h1 className="text-2xl font-black text-gray-950 mt-2 tracking-tight">
              Ansh Tutor Admin Portal
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              {step === "phone"
                ? "Enter registered Super Admin mobile number to receive OTP"
                : `6-digit verification code sent to +91 ${phoneNumber}`}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === "phone" ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                Admin Mobile Number
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 text-sm font-bold text-gray-500">
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value.replace(/\D/g, ""));
                    if (error) setError(null);
                  }}
                  placeholder="7525009428"
                  className="w-full pl-13 pr-4 py-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 font-bold text-sm tracking-wide focus:outline-none focus:border-[#5A4BDA] focus:bg-white"
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || phoneNumber.length !== 10}
              className="w-full py-3.5 px-4 bg-[#5A4BDA] hover:bg-[#4939C8] disabled:bg-gray-300 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Sending OTP...</span>
                </>
              ) : (
                <>
                  <Phone className="w-4 h-4" />
                  <span>Send Verification OTP</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-600">Enter 6-Digit OTP:</span>
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setError(null);
                }}
                className="text-xs font-bold text-[#5A4BDA] hover:underline cursor-pointer"
              >
                Change Number
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpInputsRef.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  className="w-12 h-13 text-center text-xl font-bold bg-gray-50 border border-gray-300 rounded-xl text-gray-950 focus:outline-none focus:border-[#5A4BDA] focus:bg-white transition-all shadow-2xs"
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleVerifyOtp()}
              disabled={loading || otp.some((d) => d === "")}
              className="w-full py-3.5 px-4 bg-[#5A4BDA] hover:bg-[#4939C8] disabled:bg-gray-300 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Verifying OTP...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Verify OTP &amp; Open Admin Panel</span>
                </>
              )}
            </button>

            <div className="text-center">
              {timer > 0 ? (
                <p className="text-xs text-gray-500 font-medium">
                  Resend OTP in <strong className="text-gray-800">{timer}s</strong>
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSendOtp()}
                  className="text-xs font-bold text-[#5A4BDA] hover:underline cursor-pointer"
                >
                  Resend OTP Code
                </button>
              )}
            </div>
          </div>
        )}

        <div className="pt-2 text-center border-t border-gray-100">
          <Link
            href="/"
            className="text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors inline-flex items-center gap-1"
          >
            <span>&larr; Return to Student Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const { profile, loading } = useAuth();
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("ansh_auth_profile");
      if (stored) {
        const parsed = JSON.parse(stored);
        const clean = (parsed?.phone || "").replace(/\D/g, "");
        if (clean.endsWith("7525009428") || parsed?.role === "admin") {
          setAuthorized(true);
        }
      }
    } catch {}
    setChecking(false);
  }, []);

  if (loading || checking) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-3 border-[#5A4BDA] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-gray-600">Verifying Admin Access...</p>
      </div>
    );
  }

  const cleanPhone = (profile?.phone || "").replace(/\D/g, "");
  const isSuperAdmin = authorized || cleanPhone.endsWith("7525009428") || profile?.role === "admin";

  if (!isSuperAdmin) {
    return <AdminPhoneOtpGate onAuthorized={() => setAuthorized(true)} />;
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center text-sm font-semibold text-gray-600">
          Loading Admin Portal...
        </div>
      }
    >
      <AdminPortalContent />
    </Suspense>
  );
}
