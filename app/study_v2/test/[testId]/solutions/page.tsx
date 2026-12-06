"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronRight,
  ArrowLeft,
  CheckCircle2,
  Check,
  X,
  BookOpen,
  Bookmark,
  LayoutGrid,
} from "lucide-react";
import { QuestionItem } from "@/lib/test-data";
import { useAuth } from "@/context/AuthContext";

function TestSolutionsContent() {
  const router = useRouter();
  const params = useParams();
  const testId = (params?.testId as string) || "";
  const { user, profile } = useAuth();

  const candidateName =
    (profile?.name && profile.name !== "Student" ? profile.name.trim() : "") ||
    user?.displayName?.trim() ||
    profile?.name?.trim() ||
    "Student";
  const candidateInitials =
    candidateName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "ST";
  const candidateId =
    profile?.phone || user?.phoneNumber || (profile?.id ? profile.id.slice(0, 12) : "Candidate");

  const [testTitle, setTestTitle] = useState("Assessment");
  const [testSubject, setTestSubject] = useState("General");
  const [positiveMarks, setPositiveMarks] = useState<number>(4);
  const [negativeMarks, setNegativeMarks] = useState<number>(1);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const applyFound = (found: any) => {
      if (!found) return;
      if (found.title) setTestTitle(found.title);
      if (found.subject) setTestSubject(found.subject);
      if (found.positiveMarks !== undefined) setPositiveMarks(Number(found.positiveMarks));
      if (found.negativeMarks !== undefined) setNegativeMarks(Number(found.negativeMarks));
      if (Array.isArray(found.questions) && found.questions.length > 0) {
        setQuestions(found.questions);
      }
    };

    if (typeof window !== "undefined") {
      try {
        const rawTests = localStorage.getItem("ansh_admin_tests");
        const rawDpps = localStorage.getItem("ansh_admin_dpps");
        let found: any = null;
        if (rawTests) {
          const tests = JSON.parse(rawTests);
          found = Array.isArray(tests)
            ? tests.find((t: any) => t.id === testId || t.title?.toLowerCase().replace(/\s+/g, "-") === testId)
            : null;
        }
        if (!found && rawDpps) {
          const dpps = JSON.parse(rawDpps);
          found = Array.isArray(dpps)
            ? dpps.find((d: any) => d.id === testId || d.dppNumber?.toLowerCase().replace(/\s+/g, "-") === testId)
            : null;
        }
        if (found) applyFound(found);
      } catch {}
    }

    fetch(`/api/tests?id=${encodeURIComponent(testId)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.test) applyFound(data.test);
      })
      .catch(() => {})
      .finally(() => {
        setIsLoaded(true);
      });
  }, [testId]);

  const currentTestTitle = testTitle;
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [userStatuses, setUserStatuses] = useState<Record<number, string>>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<number[]>([]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("ansh_bookmarked_questions");
        if (raw) {
          const list = JSON.parse(raw);
          if (Array.isArray(list)) {
            setBookmarkedIds(
              list
                .filter((item: any) => item.testId === testId)
                .map((item: any) => item.questionNumber || item.id)
            );
          }
        }
      } catch (e) {}
    }
  }, [testId]);

  const toggleBookmark = (q: QuestionItem) => {
    if (typeof window === "undefined") return;
    try {
      let saved = JSON.parse(
        localStorage.getItem("ansh_bookmarked_questions") || "[]"
      );
      if (!Array.isArray(saved)) saved = [];
      const exists = saved.some(
        (item: any) => item.id === q.id && item.testId === testId
      );
      if (exists) {
        saved = saved.filter(
          (item: any) => !(item.id === q.id && item.testId === testId)
        );
        setBookmarkedIds((prev) => prev.filter((num) => num !== q.questionNumber));
      } else {
        saved.push({
          id: q.id,
          questionNumber: q.questionNumber,
          testId: testId,
          testTitle: currentTestTitle,
          subject: q.subject,
          text: q.text,
          options: q.options,
          correctOptionKey: q.correctOptionKey,
          explanation: q.explanation,
          bookmarkedAt: new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        });
        setBookmarkedIds((prev) => [...prev, q.questionNumber]);
      }
      localStorage.setItem("ansh_bookmarked_questions", JSON.stringify(saved));
    } catch (e) {}
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("ansh_attempted_tests");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed[testId]) {
            const data = parsed[testId];
            if (data.answers) {
              setUserAnswers(data.answers);
            }
            if (data.questionStatuses) {
              setUserStatuses(data.questionStatuses);
            }
          }
        }
      } catch {}
    }
  }, [testId]);

  // Combine questions with actual user choices
  const solutionsList = questions.map((q) => {
    const userChoice = userAnswers[q.id] || null;
    let status: "correct" | "incorrect" | "skipped" = "skipped";
    if (userChoice) {
      status = userChoice === q.correctOptionKey ? "correct" : "incorrect";
    }
    const isReview =
      userStatuses[q.id] === "marked" ||
      userStatuses[q.id] === "answered-marked";

    return {
      ...q,
      userSelectedKey: userChoice,
      status,
      isReview,
    };
  });

  const currentQ = solutionsList[currentIdx] || solutionsList[0];

  // Dynamic status counts based on student's actual responses
  const correctCount = solutionsList.filter((q) => q.status === "correct").length;
  const incorrectCount = solutionsList.filter((q) => q.status === "incorrect").length;
  const skippedCount = solutionsList.filter((q) => q.status === "skipped").length;
  const reviewCount = solutionsList.filter((q) => q.isReview).length;

  const renderPaletteButton = (q: typeof solutionsList[0], idx: number) => {
    const isCurrent = currentIdx === idx;
    const labelNum = q.questionNumber || idx + 1;

    let shapeClass = "w-9 h-9 flex items-center justify-center font-bold text-xs ";
    let content = <span>{labelNum}</span>;

    if (q.status === "correct") {
      shapeClass += "bg-[#00BA66] text-white rounded-t-lg rounded-b-sm";
    } else if (q.status === "incorrect") {
      shapeClass += "bg-[#E02424] text-white rounded-t-sm rounded-b-lg";
    } else {
      shapeClass += "bg-[#F3F4F6] text-gray-700 border border-gray-300 rounded-[3px]";
    }

    // Indicator for review
    if (q.isReview) {
      shapeClass += " relative";
      content = (
        <>
          <span>{labelNum}</span>
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#4338CA] border-2 border-white rounded-full" />
        </>
      );
    }

    if (isCurrent) {
      shapeClass += " ring-2 ring-blue-600 ring-offset-1";
    }

    return (
      <button
        key={q.id || idx}
        onClick={() => {
          setCurrentIdx(idx);
          setMobilePaletteOpen(false);
        }}
        className={`${shapeClass} transition-none cursor-pointer select-none`}
      >
        {content}
      </button>
    );
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-sm font-semibold text-gray-600">
        Loading Solutions...
      </div>
    );
  }

  if (solutionsList.length === 0 || !currentQ) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-6 font-sans">
        <div className="bg-white rounded-3xl border border-gray-200 p-8 max-w-md w-full text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-[#5A4BDA] flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-gray-900">{testTitle}</h2>
          <p className="text-xs text-gray-500">
            Solutions and answer keys will appear here once questions are published for this test.
          </p>
          <button
            onClick={() => router.push("/study_v2/study")}
            className="px-6 py-2.5 bg-[#5A4BDA] text-white text-xs font-bold rounded-xl cursor-pointer hover:bg-[#4939C8]"
          >
            Back to Study
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] bg-white text-gray-900 flex flex-col font-sans select-none lg:overflow-hidden">
      {/* 1. TOP HEADER (Mobile-safe sticky header) */}
      <header className="min-h-14 py-2 border-b border-gray-200 bg-white px-3 sm:px-6 flex flex-wrap items-center justify-between gap-2 shrink-0 sticky top-0 z-30">
        <div className="flex items-center gap-2 sm:gap-5 min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-gray-500 text-xs font-semibold hidden sm:inline">Candidate Name:</span>
            <span className="text-[#0084FF] font-bold text-xs sm:text-sm truncate max-w-[115px] sm:max-w-[200px]">
              {candidateName}
            </span>
          </div>
          <div className="h-4 w-[1px] bg-gray-200 shrink-0" />
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-gray-500 text-xs font-semibold hidden md:inline">Test Name:</span>
            <span className="text-gray-900 font-bold text-xs sm:text-sm truncate max-w-[140px] sm:max-w-xs">
              {currentTestTitle}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <div className="bg-emerald-50 text-emerald-700 font-bold text-[11px] sm:text-xs px-2.5 sm:px-3 py-1 rounded-full flex items-center gap-1.5 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden sm:inline">Solutions Mode</span>
            <span className="sm:hidden">Solutions</span>
          </div>

          <Link
            href={`/study_v2/test/${testId}/result`}
            className="border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-bold px-2.5 sm:px-3 py-1.5 rounded-[4px] flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-gray-500" />
            <span className="hidden sm:inline">Back to Result</span>
            <span className="sm:hidden">Result</span>
          </Link>
        </div>
      </header>

      {/* 2. SECTION SUB-BAR */}
      <div className="min-h-10 py-1.5 bg-[#F9FAFB] border-b border-gray-200 px-3 sm:px-6 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="bg-white border border-gray-300 text-gray-800 text-xs font-bold px-2.5 sm:px-3 py-1 rounded-[3px] flex items-center gap-1.5 shadow-sm">
            <span>{testSubject}</span>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
          </div>

          <button
            type="button"
            onClick={() => setMobilePaletteOpen(true)}
            className="lg:hidden bg-indigo-50 border border-indigo-200 text-[#5A4BDA] text-xs font-bold px-2.5 py-1 rounded-[4px] flex items-center gap-1.5 cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Palette ({currentIdx + 1}/{solutionsList.length})</span>
          </button>
        </div>

        {/* Current question status badge */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] sm:text-xs">
          {currentQ.status === "correct" && (
            <span className="bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <Check className="w-3 h-3 stroke-[3]" /> Correct (+{positiveMarks})
            </span>
          )}
          {currentQ.status === "incorrect" && (
            <span className="bg-red-100 text-red-800 font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <X className="w-3 h-3 stroke-[3]" /> Incorrect (-{negativeMarks})
            </span>
          )}
          {currentQ.status === "skipped" && (
            <span className="bg-gray-100 text-gray-700 font-bold px-2.5 py-0.5 rounded-full">
              Skipped (0 Marks)
            </span>
          )}

          {currentQ.isReview && (
            <span className="bg-indigo-100 text-[#4338CA] font-bold px-2.5 py-0.5 rounded-full">
              Marked for Review
            </span>
          )}

          <span className="text-gray-300 hidden sm:inline">|</span>
          <span className="text-gray-600 hidden sm:inline">Correct: <strong className="text-emerald-600">+{positiveMarks}</strong></span>
          <span className="text-gray-300 hidden sm:inline">|</span>
          <span className="text-gray-600 hidden sm:inline">Negative: <strong className="text-red-500">-{negativeMarks}</strong></span>
        </div>
      </div>

      {/* 3. MAIN BODY (Question & Detailed Solution + Question Palette) */}
      <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden min-h-0">
        {/* LEFT / CENTER: QUESTION, OPTIONS & DETAILED STEP-BY-STEP SOLUTION */}
        <div className="flex-1 flex flex-col bg-white lg:overflow-y-auto lg:border-r border-gray-200 min-h-0">
          <div className="p-4 md:p-6 flex-1 flex flex-col space-y-6">
            {/* Question Header with Bookmark Option */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <span className="font-bold text-gray-800 text-base">
                Question No. {currentQ.questionNumber}
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => toggleBookmark(currentQ)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    bookmarkedIds.includes(currentQ.questionNumber)
                      ? "bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
                  }`}
                  title="Bookmark this question"
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      bookmarkedIds.includes(currentQ.questionNumber)
                        ? "fill-amber-600 text-amber-600"
                        : "text-gray-500"
                    }`}
                  />
                  <span>
                    {bookmarkedIds.includes(currentQ.questionNumber)
                      ? "Bookmarked"
                      : "Bookmark"}
                  </span>
                </button>
                <div className="text-xs text-gray-500 font-semibold hidden sm:block">
                  <span>Single Choice</span>
                </div>
              </div>
            </div>

            {/* Question Text */}
            <div className="text-gray-900 text-sm md:text-base leading-relaxed font-normal">
              {currentQ.text}
            </div>

            {/* Options with Correct / User Answer Indicators */}
            <div className="space-y-3 max-w-2xl">
              {currentQ.options.map((opt) => {
                const isCorrect = opt.key === currentQ.correctOptionKey;
                const isUserSelected = opt.key === currentQ.userSelectedKey;

                let cardStyle = "border-gray-200 bg-white text-gray-800";
                let badge = null;

                if (isCorrect && isUserSelected) {
                  cardStyle = "border-[#00BA66] bg-[#F0FDF4] text-emerald-950 font-medium";
                  badge = (
                    <span className="ml-auto px-2 py-0.5 text-[11px] font-bold rounded bg-emerald-100 text-emerald-800 flex items-center gap-1 shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" /> Your Answer &amp; Correct Answer
                    </span>
                  );
                } else if (isCorrect) {
                  cardStyle = "border-[#00BA66] bg-[#F0FDF4] text-emerald-950 font-medium";
                  badge = (
                    <span className="ml-auto px-2 py-0.5 text-[11px] font-bold rounded bg-emerald-100 text-emerald-800 flex items-center gap-1 shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" /> Correct Answer
                    </span>
                  );
                } else if (isUserSelected && !isCorrect) {
                  cardStyle = "border-red-400 bg-red-50 text-red-950 font-medium";
                  badge = (
                    <span className="ml-auto px-2 py-0.5 text-[11px] font-bold rounded bg-red-100 text-red-800 flex items-center gap-1 shrink-0">
                      <X className="w-3 h-3 stroke-[3]" /> Your Answer (Incorrect)
                    </span>
                  );
                }

                return (
                  <div
                    key={opt.key}
                    className={`flex items-start gap-3 p-3.5 rounded border transition-none ${cardStyle}`}
                  >
                    <div className="flex items-start gap-2 flex-1">
                      <span className="font-bold text-sm">{opt.key}.</span>
                      <span className="text-sm leading-snug">{opt.text}</span>
                    </div>
                    {badge}
                  </div>
                );
              })}
            </div>

            {/* DETAILED SOLUTION CONTAINER */}
            <div className="bg-[#FAF5FF] border border-[#E9D5FF] rounded-xl p-5 sm:p-6 space-y-4 max-w-3xl mt-4">
              <div className="flex items-center gap-2 text-[#6B21A8] font-bold text-sm">
                <BookOpen className="w-4 h-4 text-[#7E22CE]" />
                <span>Detailed Solution &amp; Explanation</span>
              </div>

              {/* Steps */}
              <div className="space-y-2.5 text-xs sm:text-sm text-gray-800 leading-relaxed font-normal">
                {currentQ.explanation.steps.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="text-[#7E22CE] font-bold">&bull;</span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>

              {/* Core Concept */}
              <div className="pt-3 border-t border-[#E9D5FF] text-xs sm:text-sm">
                <span className="font-bold text-[#6B21A8]">Key Concept: </span>
                <span className="text-gray-700">{currentQ.explanation.concept}</span>
              </div>

              {/* Final Conclusion */}
              <div className="p-3 bg-white/80 rounded-lg border border-[#D8B4FE] text-xs sm:text-sm font-semibold text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{currentQ.explanation.conclusion}</span>
              </div>
            </div>
          </div>

          {/* 4. BOTTOM ACTION TOOLBAR */}
          <div className="border-t border-gray-200 bg-white p-3 md:px-6 flex items-center justify-between shrink-0">
            <div className="text-xs font-semibold text-gray-500">
              Question <span className="text-gray-900 font-bold">{currentIdx + 1}</span> of {solutionsList.length}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
                disabled={currentIdx === 0}
                className="border border-gray-300 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed text-gray-700 font-bold text-xs uppercase px-5 py-2.5 rounded-[4px] cursor-pointer"
              >
                &lt; PREVIOUS
              </button>

              <button
                onClick={() => setCurrentIdx((prev) => Math.min(solutionsList.length - 1, prev + 1))}
                disabled={currentIdx === solutionsList.length - 1}
                className="bg-[#00BA66] hover:bg-[#00A358] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs uppercase px-6 py-2.5 rounded-[4px] shadow-sm cursor-pointer"
              >
                NEXT &gt;
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: QUESTION PALETTE SIDEBAR (Desktop sidebar + Mobile drawer) */}
        {mobilePaletteOpen && (
          <div
            onClick={() => setMobilePaletteOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          />
        )}
        <div
          className={`${
            mobilePaletteOpen
              ? "fixed inset-y-0 right-0 z-50 w-[85%] max-w-xs shadow-2xl flex"
              : "hidden lg:flex"
          } lg:w-80 bg-[#FAFAFA] border-l border-gray-200 flex-col shrink-0`}
        >
          {/* User Profile Mini Banner */}
          <div className="p-4 border-b border-gray-200 bg-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-blue-100 text-[#0084FF] font-bold flex items-center justify-center text-sm shrink-0">
                {candidateInitials}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-gray-900 truncate">{candidateName}</div>
                <div className="text-[11px] text-gray-500 truncate">{candidateId}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobilePaletteOpen(false)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
              aria-label="Close palette"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Solutions Legend */}
          <div className="p-3 border-b border-gray-200 bg-white grid grid-cols-2 gap-2 text-[11px] text-gray-700">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-[#00BA66] text-white rounded-t-md rounded-b-xs flex items-center justify-center font-bold text-[10px]">
                {correctCount}
              </div>
              <span>Correct</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-[#E02424] text-white rounded-t-xs rounded-b-md flex items-center justify-center font-bold text-[10px]">
                {incorrectCount}
              </div>
              <span>Incorrect</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-[#F3F4F6] text-gray-700 border border-gray-300 rounded-[3px] flex items-center justify-center font-bold text-[10px]">
                {skippedCount}
              </div>
              <span>Skipped</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-[#4338CA] text-white rounded-full flex items-center justify-center font-bold text-[10px]">
                {reviewCount}
              </div>
              <span>Reviewed</span>
            </div>
          </div>

          {/* Section Indicator */}
          <div className="px-4 py-2.5 bg-[#EEF2F6] font-bold text-xs text-gray-700 flex items-center justify-between">
            <span>SECTION : {testSubject}</span>
          </div>

          {/* Questions Grid */}
          <div className="p-4 flex-1 overflow-y-auto">
            <div className="text-xs font-semibold text-gray-600 mb-3">Jump to Question Solution</div>
            <div className="grid grid-cols-5 gap-2.5">
              {solutionsList.map((q, idx) => renderPaletteButton(q, idx))}
            </div>
          </div>

          {/* Back to Result Button */}
          <div className="p-4 border-t border-gray-200 bg-white">
            <Link
              href={`/study_v2/test/${testId}/result`}
              className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs rounded-[4px] flex items-center justify-center gap-1.5 transition-colors text-center"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Result Summary</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TestSolutionsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center text-sm font-semibold text-gray-600">
          Loading Solutions View...
        </div>
      }
    >
      <TestSolutionsContent />
    </Suspense>
  );
}
