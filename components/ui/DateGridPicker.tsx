"use client";

import React, { useState, useEffect, useMemo } from "react";
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * Formats a Date as "DD Month YYYY", e.g., "31 March 2027", matching lib/batchValidity.ts
 */
export function formatDateLong(date: Date): string {
  const day = date.getDate();
  const month = MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Parses either "YYYY-MM-DD", "DD Month YYYY", "Today", or Date-parseable string into a Date.
 */
export function parseFlexibleDate(val?: string | null): Date | null {
  if (!val) return null;
  const clean = val.trim();
  if (!clean) return null;
  if (clean.toLowerCase() === "today") return new Date();
  if (clean.toLowerCase() === "tomorrow") {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d;
  }

  // Try YYYY-MM-DD
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }

  // Try "DD Month YYYY"
  const natMatch = clean.match(/^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})$/);
  if (natMatch) {
    const day = parseInt(natMatch[1], 10);
    const monthIdx = MONTHS.findIndex((m) =>
      m.toLowerCase().startsWith(natMatch[2].toLowerCase().slice(0, 3))
    );
    const year = parseInt(natMatch[3], 10);
    if (monthIdx >= 0 && !isNaN(day) && !isNaN(year)) {
      return new Date(year, monthIdx, day);
    }
  }

  const parsed = Date.parse(clean);
  if (!isNaN(parsed)) return new Date(parsed);
  return null;
}

interface PresetItem {
  label: string;
  value: string;
}

interface DateGridPickerProps {
  label?: string;
  value: string;
  onChange: (formattedDate: string) => void;
  disablePast?: boolean;
  presets?: PresetItem[];
  compact?: boolean;
  defaultOpen?: boolean;
  accentColor?: "indigo" | "amber" | "red";
}

export default function DateGridPicker({
  label,
  value,
  onChange,
  disablePast = true,
  presets,
  compact = false,
  defaultOpen = false,
  accentColor = "indigo",
}: DateGridPickerProps) {
  const [today, setToday] = useState<Date | null>(null);
  const selectedDate = useMemo(() => parseFlexibleDate(value), [value]);

  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [viewMonth, setViewMonth] = useState<number>(
    selectedDate ? selectedDate.getMonth() : 11
  );
  const [viewYear, setViewYear] = useState<number>(
    selectedDate ? selectedDate.getFullYear() : 2026
  );

  useEffect(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    setToday(d);
    if (!selectedDate) {
      setViewMonth(d.getMonth());
      setViewYear(d.getFullYear());
    }
  }, []);

  useEffect(() => {
    if (selectedDate) {
      setViewMonth(selectedDate.getMonth());
      setViewYear(selectedDate.getFullYear());
    }
  }, [value, selectedDate]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Convert Sunday (0) .. Saturday (6) into Monday-first (0..6)
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: (number | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const picked = new Date(viewYear, viewMonth, day);
    onChange(formatDateLong(picked));
    if (!defaultOpen) setIsOpen(false);
  };

  const accentClasses =
    accentColor === "amber"
      ? {
          ring: "border-amber-300 focus-within:border-amber-500",
          activeBtn: "bg-amber-600 text-white shadow-sm",
          presetActive: "bg-amber-600 text-white border-amber-600",
          presetIdle: "bg-white text-amber-900 border-amber-200 hover:bg-amber-50",
        }
      : accentColor === "red"
      ? {
          ring: "border-gray-200 focus-within:border-red-500",
          activeBtn: "bg-red-600 text-white shadow-sm",
          presetActive: "bg-red-600 text-white border-red-600",
          presetIdle: "bg-white text-gray-700 border-gray-200 hover:bg-red-50",
        }
      : {
          ring: "border-gray-200 focus-within:border-[#5A4BDA]",
          activeBtn: "bg-[#5A4BDA] text-white shadow-sm",
          presetActive: "bg-[#5A4BDA] text-white border-[#5A4BDA]",
          presetIdle: "bg-white text-gray-700 border-gray-200 hover:bg-indigo-50",
        };

  return (
    <div className="space-y-2">
      {label && (
        <label className="font-bold text-gray-700 block text-xs">
          {label}
        </label>
      )}

      {/* Selected Date Trigger Display */}
      {!defaultOpen && (
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`w-full px-3.5 py-2.5 bg-white border ${accentClasses.ring} rounded-xl flex items-center justify-between text-xs font-semibold text-gray-900 hover:bg-gray-50/70 transition-colors cursor-pointer`}
        >
          <span className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#5A4BDA] shrink-0" />
            <span>{value || "Select a date from grid"}</span>
          </span>
          <span className="text-[11px] font-bold text-[#5A4BDA]">
            {isOpen ? "Hide Grid" : "Pick Date"}
          </span>
        </button>
      )}

      {/* Quick Presets */}
      {presets && presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onChange(p.value)}
              className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                value === p.value ? accentClasses.presetActive : accentClasses.presetIdle
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {/* Interactive 7-Column Calendar Date Grid */}
      {isOpen && (
        <div
          className={`bg-white rounded-2xl border border-gray-200 shadow-lg ${
            compact ? "p-3" : "p-4"
          } space-y-3 animate-in fade-in zoom-in-95 duration-150`}
        >
          {/* Month / Year Bar */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={goPrevMonth}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 hover:text-gray-900 cursor-pointer transition-colors"
              aria-label="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="text-xs sm:text-sm font-bold text-gray-900">
              {MONTHS[viewMonth]} {viewYear}
            </div>

            <button
              type="button"
              onClick={goNextMonth}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 hover:text-gray-900 cursor-pointer transition-colors"
              aria-label="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 text-center text-[10px] font-bold uppercase tracking-wider text-gray-400">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {calendarCells.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="h-8" />;
              }

              const cellDate = new Date(viewYear, viewMonth, day);
              const isPast = Boolean(disablePast && today && cellDate.getTime() < today.getTime());
              const isToday = Boolean(today && cellDate.getTime() === today.getTime());
              const isSelected =
                selectedDate !== null &&
                selectedDate.getDate() === day &&
                selectedDate.getMonth() === viewMonth &&
                selectedDate.getFullYear() === viewYear;

              return (
                <button
                  key={`day-${day}`}
                  type="button"
                  disabled={isPast}
                  onClick={() => handleSelectDay(day)}
                  className={`h-8 w-full rounded-lg text-xs font-semibold flex items-center justify-center transition-all ${
                    isSelected
                      ? `${accentClasses.activeBtn} font-bold cursor-pointer`
                      : isPast
                      ? "text-gray-300 cursor-not-allowed"
                      : isToday
                      ? "bg-indigo-50 text-[#5A4BDA] border border-[#5A4BDA]/30 font-bold hover:bg-indigo-100 cursor-pointer"
                      : "text-gray-700 hover:bg-gray-100 cursor-pointer"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
