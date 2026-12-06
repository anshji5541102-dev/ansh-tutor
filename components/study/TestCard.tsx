"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { FileText, Star, Clock, Calendar } from "lucide-react";

export interface TestCardProps {
  id: string;
  title: string;
  subject?: string;
  grade?: string;
  type?: string;
  questionsCount?: number;
  totalQuestions?: number;
  totalMarks?: number;
  duration?: string;
  durationMins?: number;
  positiveMarks?: number;
  negativeMarks?: number;
  scheduledDate?: string;
  syllabus?: string;
  isAttempted?: boolean;
}

export default function TestCard({
  id,
  title,
  subject,
  grade,
  type,
  questionsCount,
  totalQuestions,
  totalMarks = 100,
  durationMins,
  positiveMarks,
  negativeMarks,
  scheduledDate,
  syllabus,
  isAttempted: propAttempted = false,
}: TestCardProps) {
  const [attempted, setAttempted] = useState(propAttempted);

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("ansh_attempted_tests");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed[id]) {
            setAttempted(true);
          }
        }
      } catch {}
    }
  }, [id]);

  const resolvedQuestions = questionsCount ?? totalQuestions ?? 0;

  return (
    <div className="w-[300px] sm:w-[320px] bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex flex-col justify-between shrink-0">
      <div>
        {/* Clean Exam Type, Class & Subject Pills (No Thumbnail) */}
        {(type || subject || grade) && (
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-2 py-0.5 rounded-[5px] bg-[#F0EEFF] text-[#5A4BDA] text-[10px] font-bold uppercase tracking-wider">
                {type ? type.replace(/_/g, " ") : "CBT TEST"}
              </span>
              <span className="px-2 py-0.5 rounded-[5px] bg-indigo-50 text-[#5A4BDA] border border-indigo-200/80 text-[10px] font-bold">
                {grade || "Class 2"}
              </span>
            </div>
            {subject && (
              <span className="text-[11px] font-semibold text-gray-500 truncate">
                {subject}
              </span>
            )}
          </div>
        )}

        {/* Title (No thumbnail / difficulty label) */}
        <h3 className="text-lg sm:text-[21px] font-bold text-gray-900 tracking-tight line-clamp-2 leading-snug">
          {title}
        </h3>

        {syllabus && (
          <p className="text-[11px] text-gray-500 mt-1 line-clamp-1">
            {syllabus}
          </p>
        )}

        {/* Meta: Questions & Marks */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-500 font-medium mt-3">
          <div className="flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-gray-500 stroke-[1.8]" />
            <span>{resolvedQuestions} Questions</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5 text-gray-500 stroke-[1.8]" />
            <span>{totalMarks} Marks</span>
          </div>
          {durationMins && (
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-gray-500 stroke-[1.8]" />
              <span>{durationMins} Mins</span>
            </div>
          )}
        </div>

        {/* Marking Scheme & Scheduled Date strip */}
        {(positiveMarks !== undefined || scheduledDate) && (
          <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px]">
            {positiveMarks !== undefined ? (
              <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/80">
                +{positiveMarks} / -{negativeMarks ?? 0} Scheme
              </span>
            ) : (
              <span />
            )}
            {scheduledDate && (
              <span className="text-gray-500 font-medium flex items-center gap-1">
                <Calendar className="w-3 h-3 text-gray-400" />
                <span>{scheduledDate}</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Button: "View Result" if attempted, else "Attempt Now" */}
      <div className="pt-5">
        <Link
          href={
            attempted
              ? `/study_v2/test/${id}/result`
              : `/study_v2/test/${id}/instructions`
          }
          className="w-full py-3 rounded-xl bg-[#F0EEFF] hover:bg-[#E5E0FF] text-[#5A4BDA] font-bold text-sm sm:text-[15px] flex items-center justify-center transition-colors cursor-pointer text-center select-none"
        >
          {attempted ? "View Result" : "Attempt Now"}
        </Link>
      </div>
    </div>
  );
}
