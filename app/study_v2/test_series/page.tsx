'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import StudyHeader from '@/components/study/StudyHeader'
import StudySidebar from '@/components/study/StudySidebar'
import TestCarousel from '@/components/study/TestCarousel'
import { TEST_CLASS_OPTIONS, mergeTestLists, normalizeTestList } from '@/lib/tests-store'
import {
  Search,
  ChevronDown,
  SlidersHorizontal,
} from 'lucide-react'

export default function TestSeriesPage() {
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedGrade, setSelectedGrade] = useState('All Classes')
  const [selectedType, setSelectedType] = useState('All')
  const [selectedMode, setSelectedMode] = useState('All')
  const [gradeDropdownOpen, setGradeDropdownOpen] = useState(false)
  const [typeDropdownOpen, setTypeDropdownOpen] = useState(false)
  const [modeDropdownOpen, setModeDropdownOpen] = useState(false)
  const [testsList, setTestsList] = useState<any[]>([])

  React.useEffect(() => {
    const loadTests = () => {
      let localTests: any[] = []
      if (typeof window !== 'undefined') {
        try {
          const stored = JSON.parse(localStorage.getItem('ansh_admin_tests') || '[]')
          localTests = Array.isArray(stored) ? normalizeTestList(stored) : []
          const publishedLocal = localTests.filter((t) => (t.status || 'Published') === 'Published')
          if (publishedLocal.length > 0) {
            setTestsList(publishedLocal)
          }
        } catch {
          localTests = []
        }
      }

      fetch('/api/tests', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const serverTests = Array.isArray(data?.tests) ? normalizeTestList(data.tests) : []
          const merged = mergeTestLists(serverTests, localTests).filter(
            (t: any) => (t.status || 'Published') === 'Published'
          )
          setTestsList(merged)
          if (typeof window !== 'undefined' && merged.length > 0) {
            try {
              localStorage.setItem('ansh_admin_tests', JSON.stringify(merged))
            } catch {}
          }
        })
        .catch(() => {})
    }

    loadTests()
    window.addEventListener('ansh-app-refresh', loadTests)
    return () => window.removeEventListener('ansh-app-refresh', loadTests)
  }, [])

  const filteredTests = testsList.filter((t) => {
    const matchesSearch =
      searchQuery.trim().length < 3 ||
      (t.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.subject || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.grade || '').toLowerCase().includes(searchQuery.toLowerCase())
    const matchesGrade =
      selectedGrade === 'All Classes' || (t.grade || 'Class 2') === selectedGrade
    const matchesType =
      selectedType === 'All' ||
      (selectedType === 'Full Syllabus' && t.type === 'FULL_MOCK') ||
      (selectedType === 'Chapter Test' && t.type === 'CHAPTER_TEST') ||
      (selectedType === 'Mock Test' && (t.type === 'FULL_MOCK' || t.type === 'DPP_QUIZ'))
    const matchesMode =
      selectedMode === 'All' || !t.examMode || t.examMode === selectedMode
    return matchesSearch && matchesGrade && matchesType && matchesMode
  })

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] bg-white flex flex-col lg:overflow-hidden font-sans selection:bg-[#5A4BDA] selection:text-white antialiased">
      {/* 1. TOP HEADER */}
      <StudyHeader
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      {/* 2. BODY: WIDER SIDEBAR + TEST SERIES CONTENT */}
      <div className="flex flex-1 overflow-hidden relative">
        <StudySidebar
          activeTab="test-series"
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
        />

        {/* RIGHT MAIN CONTENT */}
        <main className="flex-1 overflow-y-auto px-6 sm:px-10 lg:px-14 py-6 sm:py-8 bg-white">
          
          {/* Subheader: "Test Series" (Left) & XP 0 (Right) */}
          <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB] mb-6">
            <h2 className="text-[17px] font-bold text-[#1B212D] tracking-tight">
              Test Series
            </h2>

            {/* XP 0 Badge */}
            <div className="flex items-center gap-1.5 text-sm font-bold text-gray-700 select-none">
              <span className="px-2 py-0.5 rounded-[5px] bg-[#E0E7FF] text-[#4F46E5] text-[11px] font-black">
                XP
              </span>
              <span>0</span>
            </div>
          </div>

          {/* Main White Card matching Screenshot */}
          <div className="bg-white rounded-[16px] border border-[#E5E7EB] p-6 sm:p-9 shadow-[0_1px_3px_rgba(0,0,0,0.04)] min-h-[420px]">
            
            {/* Row 1: Search Box & My Tests Button */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              
              {/* Search input with icon on the right */}
              <div className="relative flex-1 max-w-[620px]">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Here (Min. 3 characters required)"
                  className="w-full h-11 pl-4 pr-11 bg-white border border-[#D1D5DB] rounded-[8px] text-sm text-gray-800 placeholder:text-gray-400 outline-none focus:border-[#5A4BDA] transition-colors"
                />
                <Search className="w-4 h-4 text-gray-500 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* My Tests Button (Links to /study_v2/my_test) */}
              <Link
                href="/study_v2/my_test"
                className="h-11 px-6 rounded-[8px] border border-[#5A4BDA] hover:bg-[#5A4BDA]/5 text-[#5A4BDA] text-sm font-semibold flex items-center justify-center transition-colors shrink-0"
              >
                My Tests
              </Link>
            </div>

            {/* Row 2: "Recommended" and Filter Pills */}
            <div className="mt-8 pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              
              <h3 className="text-[20px] sm:text-[22px] font-bold text-[#1B212D] tracking-tight">
                Recommended ({filteredTests.length})
              </h3>

              {/* Filter Pills */}
              <div className="flex items-center gap-2.5 flex-wrap">
                {/* Class Filter */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setGradeDropdownOpen(!gradeDropdownOpen)
                      setTypeDropdownOpen(false)
                      setModeDropdownOpen(false)
                    }}
                    className="border border-[#D1D5DB] hover:border-gray-400 bg-white rounded-full px-4 py-1.5 text-xs font-semibold text-gray-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Class: {selectedGrade}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
                  </button>

                  {gradeDropdownOpen && (
                    <div className="absolute right-0 mt-1.5 w-40 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5 z-20 text-xs max-h-64 overflow-y-auto">
                      {['All Classes', ...TEST_CLASS_OPTIONS].map((g) => (
                        <button
                          key={g}
                          onClick={() => {
                            setSelectedGrade(g)
                            setGradeDropdownOpen(false)
                          }}
                          className={`w-full text-left px-3.5 py-1.5 hover:bg-gray-50 font-medium transition-colors ${
                            selectedGrade === g ? 'text-[#5A4BDA] font-bold bg-indigo-50/60' : 'text-gray-700'
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Type Filter */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setTypeDropdownOpen(!typeDropdownOpen)
                      setGradeDropdownOpen(false)
                      setModeDropdownOpen(false)
                    }}
                    className="border border-[#D1D5DB] hover:border-gray-400 bg-white rounded-full px-4 py-1.5 text-xs font-semibold text-gray-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Type: {selectedType}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
                  </button>

                  {typeDropdownOpen && (
                    <div className="absolute right-0 mt-1.5 w-36 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5 z-20 text-xs">
                      {['All', 'Full Syllabus', 'Chapter Test', 'Mock Test'].map((t) => (
                        <button
                          key={t}
                          onClick={() => {
                            setSelectedType(t)
                            setTypeDropdownOpen(false)
                          }}
                          className="w-full text-left px-3.5 py-1.5 hover:bg-gray-50 font-medium text-gray-700 hover:text-[#5A4BDA] transition-colors"
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Mode Filter */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setModeDropdownOpen(!modeDropdownOpen)
                      setGradeDropdownOpen(false)
                      setTypeDropdownOpen(false)
                    }}
                    className="border border-[#D1D5DB] hover:border-gray-400 bg-white rounded-full px-4 py-1.5 text-xs font-semibold text-gray-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Mode: {selectedMode}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
                  </button>

                  {modeDropdownOpen && (
                    <div className="absolute right-0 mt-1.5 w-36 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5 z-20 text-xs">
                      {['All', 'Online CBT', 'Offline Centre'].map((m) => (
                        <button
                          key={m}
                          onClick={() => {
                            setSelectedMode(m)
                            setModeDropdownOpen(false)
                          }}
                          className="w-full text-left px-3.5 py-1.5 hover:bg-gray-50 font-medium text-gray-700"
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Filters Pill */}
                <button
                  onClick={() => {
                    setSelectedGrade('All Classes')
                    setSelectedType('All')
                    setSelectedMode('All')
                  }}
                  className="border border-[#D1D5DB] hover:border-gray-400 bg-white rounded-[8px] px-3.5 py-1.5 text-xs font-semibold text-gray-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-gray-600" />
                  <span>Reset</span>
                </button>

              </div>

            </div>

            {/* Test Cards List (Populated via Admin Portal) */}
            {filteredTests.length > 0 ? (
              <div className="mt-6">
                <TestCarousel tests={filteredTests} />
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-lg mx-auto shadow-xs my-8 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-[#5A4BDA] flex items-center justify-center mx-auto text-2xl font-bold">
                  📝
                </div>
                <h4 className="text-base font-bold text-gray-900">No Tests Scheduled Yet</h4>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  When chapterwise CBT assessments, DPP tests, or All India Mocks are scheduled by faculty, they will appear here.
                </p>
                <Link
                  href="/study_v2/study"
                  className="inline-block px-6 py-2.5 bg-[#5A4BDA] hover:bg-[#4939C8] text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  Go to Study Room
                </Link>
              </div>
            )}

          </div>

        </main>
      </div>
    </div>
  )
}
