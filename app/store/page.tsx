'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import {
  BookOpen,
  ShoppingBag,
  Download,
  Truck,
  ShieldCheck,
} from 'lucide-react'

interface LibraryResource {
  id: string
  title: string
  subject: string
  category?: string
  questionsCount?: number
  topics?: string[]
  fileName?: string
  thumbnail?: string
}

export default function StorePage() {
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [resources, setResources] = useState<LibraryResource[]>([])

  useEffect(() => {
    const loadResources = () => {
      if (typeof window !== 'undefined') {
        try {
          const local = JSON.parse(localStorage.getItem('ansh_admin_library') || '[]')
          if (Array.isArray(local)) setResources(local)
        } catch {}
      }
      fetch('/api/platform/state', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (Array.isArray(data?.state?.library)) {
            setResources(data.state.library)
          }
        })
        .catch(() => {})
    }
    loadResources()
    window.addEventListener('ansh-app-refresh', loadResources)
    return () => window.removeEventListener('ansh-app-refresh', loadResources)
  }, [])

  const categories = ['All', 'Question Bank', 'Formula Sheet', 'NCERT Exemplar', 'PYQs']

  const filtered = selectedCategory === 'All'
    ? resources
    : resources.filter((b) => (b.category || 'Question Bank') === selectedCategory)

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FD] text-gray-900 selection:bg-[#5a4bda] selection:text-white">
      <Navbar />

      <main className="flex-1 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        {/* Top Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
            <span>Ansh Tutor Publications • Classes 1 to 8</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-gray-950 tracking-tight leading-tight">
            Academic Modules &amp;{' '}
            <span className="text-[#5a4bda]">Study Materials</span>
          </h1>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
            Printed workbooks, question banks, and digital reference sheets published by Ansh Tutor faculty for Classes 1 to 8.
          </p>

          {/* 3 Value Badges */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-3 text-xs font-semibold text-gray-700">
            <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-gray-200 shadow-2xs">
              <Truck className="w-4 h-4 text-[#5a4bda]" />
              <span>Campus Desk Pickup</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-gray-200 shadow-2xs">
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Digital PDF Access in Portal</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-gray-200 shadow-2xs">
              <ShieldCheck className="w-4 h-4 text-amber-500" />
              <span>Verified Solutions</span>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-4 mb-10 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#1B212D] text-white shadow-sm'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-3xl border border-gray-200/90 shadow-sm hover:shadow-xl hover:border-indigo-300 transition-all flex flex-col justify-between p-6 sm:p-7 space-y-5 group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="px-2.5 py-0.5 bg-indigo-50 text-[#5a4bda] rounded-lg">{item.subject}</span>
                    <span className="px-2.5 py-0.5 bg-gray-100 text-gray-700 rounded-lg">{item.category || 'Study Material'}</span>
                  </div>

                  <h3 className="text-lg font-bold leading-snug text-gray-900">
                    {item.title}
                  </h3>

                  {Array.isArray(item.topics) && item.topics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.topics.map((topic, i) => (
                        <span key={i} className="px-2 py-0.5 text-[11px] bg-gray-50 border border-gray-200 rounded text-gray-600 font-medium">
                          {topic}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500">
                    {item.questionsCount ? `${item.questionsCount} Questions` : item.fileName || 'Digital PDF'}
                  </span>

                  <Link
                    href="/study_v2/library"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#5a4bda] hover:bg-[#4a3bc7] text-white text-xs font-bold rounded-xl transition-all shadow-xs"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Open in Library</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-12 text-center max-w-xl mx-auto mb-16 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-[#5a4bda] flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900">No Study Materials Published Yet</h3>
            <p className="text-xs text-gray-500">
              Modules, question banks, and formula sheets uploaded in the Admin Digital Library will appear here automatically.
            </p>
          </div>
        )}

        {/* Offline Pickup at Lucknow Campus */}
        <div className="rounded-3xl bg-white border border-gray-200/90 p-8 sm:p-10 shadow-md flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <h3 className="text-xl sm:text-2xl font-bold text-gray-950">
              Collect Books Directly from Rajajipuram Campus
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 max-w-xl">
              Parents and students in Lucknow can pick up printed spiral study packs and formula handbooks from our campus student desk.
            </p>
          </div>
          <Link
            href="/book"
            className="px-6 py-3.5 bg-[#5a4bda] hover:bg-[#4a3bc7] text-white font-bold rounded-xl text-sm transition-all whitespace-nowrap shadow-md"
          >
            Schedule Campus Pickup Slot &rarr;
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  )
}
