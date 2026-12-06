'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { auth } from '@/lib/firebase/config'
import { onAuthStateChanged, signOut, User } from 'firebase/auth'

export interface UserProfile {
  id: string
  firebase_uid: string
  phone: string
  name: string | null
  email: string | null
  role: 'student' | 'tutor' | 'admin'
  avatar_url?: string | null
  created_at?: string
  class?: string | null
}

interface AuthContextType {
  user: User | null
  profile: UserProfile | null
  selectedClass: string
  setSelectedClass: (cls: string) => void
  loading: boolean
  isLoginModalOpen: boolean
  openLoginModal: () => void
  closeLoginModal: () => void
  setProfile: (profile: UserProfile | null) => void
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfileState] = useState<UserProfile | null>(null)
  const [selectedClass, setSelectedClassState] = useState<string>('Class 8')
  const [loading, setLoading] = useState(true)
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)

  // Initialize profile & selected class from localStorage + fresh server sync on app open/reopen
  const syncSessionFromServer = async () => {
    try {
      const [meRes, stateRes, testsRes] = await Promise.all([
        fetch('/api/auth/me', { cache: 'no-store' }),
        fetch('/api/platform/state', { cache: 'no-store' }),
        fetch('/api/tests', { cache: 'no-store' }),
      ])

      if (meRes.ok) {
        const data = await meRes.json()
        if (data?.profile) {
          setProfileState((prev) => {
            const merged: UserProfile = {
              ...(prev || {}),
              ...data.profile,
              name:
                data.profile.name && data.profile.name !== 'Student'
                  ? data.profile.name
                  : prev?.name || data.profile.name,
              class: prev?.class || data.profile.class || null,
            }
            try {
              localStorage.setItem('ansh_auth_profile', JSON.stringify(merged))
            } catch {}
            return merged
          })
        }
      }

      if (stateRes.ok) {
        const stateData = await stateRes.json()
        const s = stateData?.state
        if (s && typeof window !== 'undefined') {
          const isAdminRoute = window.location.pathname.startsWith('/admin')
          if (!isAdminRoute) {
            try {
              if (Array.isArray(s.batches) && s.batches.length > 0) localStorage.setItem('ansh_admin_batches', JSON.stringify(s.batches))
              if (Array.isArray(s.live)) localStorage.setItem('ansh_admin_live', JSON.stringify(s.live))
              if (Array.isArray(s.lectures)) localStorage.setItem('ansh_admin_lectures', JSON.stringify(s.lectures))
              if (Array.isArray(s.dpps)) localStorage.setItem('ansh_admin_dpps', JSON.stringify(s.dpps))
              if (Array.isArray(s.notes)) localStorage.setItem('ansh_admin_notes', JSON.stringify(s.notes))
              if (Array.isArray(s.library)) localStorage.setItem('ansh_admin_library', JSON.stringify(s.library))
              if (Array.isArray(s.announcements)) localStorage.setItem('ansh_admin_announcements', JSON.stringify(s.announcements))
            } catch {}
          }
        }
      }

      if (testsRes.ok) {
        const testsData = await testsRes.json()
        if (Array.isArray(testsData?.tests) && typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin')) {
          try {
            if (testsData.tests.length > 0) {
              localStorage.setItem('ansh_admin_tests', JSON.stringify(testsData.tests))
            }
          } catch {}
        }
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('ansh-app-refresh'))
      }
    } catch {}
  }

  useEffect(() => {
    try {
      const storedProfile = localStorage.getItem('ansh_auth_profile')
      if (storedProfile) {
        setProfileState(JSON.parse(storedProfile))
      }
      const stored = localStorage.getItem('ansh_selected_class')
      if (stored) {
        setSelectedClassState(stored)
      }
    } catch (e) {
      // ignore
    }

    syncSessionFromServer()

    const handleVisibilityOrReopen = () => {
      if (document.visibilityState === 'visible') {
        syncSessionFromServer()
      }
    }
    const handlePageShow = () => {
      syncSessionFromServer()
    }

    document.addEventListener('visibilitychange', handleVisibilityOrReopen)
    window.addEventListener('pageshow', handlePageShow)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrReopen)
      window.removeEventListener('pageshow', handlePageShow)
    }
  }, [])

  const setProfile = (newProfile: UserProfile | null) => {
    setProfileState(newProfile)
    try {
      if (newProfile) {
        localStorage.setItem('ansh_auth_profile', JSON.stringify(newProfile))
      } else {
        localStorage.removeItem('ansh_auth_profile')
      }
    } catch {}
  }

  const setSelectedClass = (cls: string) => {
    setSelectedClassState(cls)
    try {
      localStorage.setItem('ansh_selected_class', cls)
    } catch (e) {
      // ignore
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser)
      if (fbUser) {
        // Sync or retrieve existing profile from backend
        try {
          const res = await fetch('/api/auth/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              firebaseUid: fbUser.uid,
              phoneNumber: fbUser.phoneNumber,
            }),
          })
          if (res.ok) {
            const data = await res.json()
            setProfile(data.profile)
          }
        } catch (e) {
          console.error('Failed to sync profile on auth state change:', e)
        }
      } else {
        // Fallback to local profile from serverless OTP verification
        try {
          const storedProfile = localStorage.getItem('ansh_auth_profile')
          if (storedProfile) {
            setProfileState(JSON.parse(storedProfile))
          } else {
            setProfileState(null)
          }
        } catch {
          setProfileState(null)
        }
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  const openLoginModal = () => setIsLoginModalOpen(true)
  const closeLoginModal = () => setIsLoginModalOpen(false)

  const logout = async () => {
    try {
      await signOut(auth)
      await fetch('/api/auth/logout', { method: 'POST' })
      setUser(null)
      setProfile(null)
    } catch (e) {
      console.error('Logout error:', e)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        selectedClass,
        setSelectedClass,
        loading,
        isLoginModalOpen,
        openLoginModal,
        closeLoginModal,
        setProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
