'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { TEST_CLASS_OPTIONS, mergeTestLists, normalizeTestList } from '@/lib/tests-store'
import {
  FileCheck,
  Sparkles,
  Clock,
  Award,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  Brain,
  BarChart3,
  Calendar,
} from 'lucide-react'

export default function TestSeriesPage() {
  const [selectedGrade, setSelectedGrade] = useState('All Classes')
  const [liveTests, setLiveTests] = useState<any[]>([])

  useEffect(() => {
    const loadTests = () => {
      let localTests: any[] = []
      if (typeof window !== 'undefined') {
        try {
          const stored = JSON.parse(localStorage.getItem('ansh_admin_tests') || '[]')
          localTests = Array.isArray(stored) ? normalizeTestList(stored) : []
          const pub = localTests.filter((t: any) => (t.status || 'Published') === 'Published')
          if (pub.length > 0) setLiveTests(pub)
        } catch {}
      }
      fetch('/api/tests', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const serverTests = Array.isArray(data?.tests) ? normalizeTestList(data.tests) : []
          const merged = mergeTestLists(serverTests, localTests).filter(
            (t: any) => (t.status || 'Published') === 'Published'
          )
          setLiveTests(merged)
        })
        .catch(() => {})
    }

    loadTests()
    window.addEventListener('ansh-app-refresh', loadTests)
    return () => window.removeEventListener('ansh-app-refresh', loadTests)
  }, [])

  const visibleLiveTests = liveTests.filter(
    (t) => selectedGrade === 'All Classes' || (t.grade || 'Class 2') === selectedGrade
  )

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FD] text-gray-900 selection:bg-[#5a4bda] selection:text-white">
      <Navbar />

      <main className="flex-1 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-50 text-[#5a4bda] text-xs font-bold border border-purple-100">
            <FileCheck className="w-4 h-4 text-[#5a4bda]" />
            <span>Academic Examination Portal • Classes 1 to 8</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-gray-950 tracking-tight leading-tight">
            Online CBT &amp;{' '}
            <span className="text-[#5a4bda]">Practice Test Series</span>
          </h1>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
            Attempt published chapter tests and mock assessments for Classes 1 to 8 directly in the real-time CBT player.
          </p>
        </div>

        {/* Live Published CBT Tests Section */}
        <div className="mb-14 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold text-gray-950 tracking-tight">
                Live Published Tests ({visibleLiveTests.length})
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Tests scheduled and published from the Admin Portal appear here immediately by Class.
              </p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {['All Classes', ...TEST_CLASS_OPTIONS].map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setSelectedGrade(cls)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    selectedGrade === cls
                      ? 'bg-[#5a4bda] text-white shadow-xs'
                      : 'bg-white border border-gray-200 text-gray-700 hover:border-indigo-300'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>

          {visibleLiveTests.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleLiveTests.map((t) => {
                const qCount = t.questions?.length || t.totalQuestions || 0
                const totalMarks = t.totalMarks || qCount * (t.positiveMarks || 4)
                return (
                  <div
                    key={t.id}
                    className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs hover:shadow-md hover:border-indigo-300 transition-all flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-purple-50 text-[#5a4bda] text-[10px] font-black uppercase tracking-wider">
                            {(t.type || 'CBT_TEST').replace(/_/g, ' ')}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-[#5a4bda] border border-indigo-200 text-[10px] font-bold">
                            {t.grade || 'Class 2'}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-gray-500">{t.subject}</span>
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 leading-snug">{t.title}</h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 font-medium mt-3">
                        <span>{qCount} Questions</span>
                        <span>•</span>
                        <span>{totalMarks} Marks</span>
                        <span>•</span>
                        <span>{t.durationMins || 60} Mins</span>
                      </div>
                    </div>
                    <Link
                      href={`/study_v2/test/${t.id}/instructions`}
                      className="w-full py-2.5 rounded-xl bg-[#5a4bda] hover:bg-[#4a3bc7] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Attempt Now</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-8 text-center text-xs text-gray-500">
              No live published tests found for <strong>{selectedGrade}</strong> right now. Switch to <strong>All Classes</strong> or open the Student Portal to browse all assessments.
            </div>
          )}
        </div>

        {/* Portal CTA */}
        <div className="rounded-3xl bg-gradient-to-r from-[#17183B] to-[#25225E] text-white p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-2xl sm:text-3xl font-extrabold">Student Test Portal</h3>
            <p className="text-xs sm:text-sm text-gray-300 max-w-xl">
              Sign in to view your class assessments, scorecards, and detailed solutions.
            </p>
          </div>
          <Link
            href="/study_v2/test-series"
            className="px-6 py-3.5 bg-white text-[#17183B] hover:bg-gray-100 font-extrabold rounded-xl text-sm transition-all whitespace-nowrap shadow-lg"
          >
            Open Student Test Series &rarr;
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  )
}
