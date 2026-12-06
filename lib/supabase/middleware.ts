import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl
  const profileId = request.cookies.get('user_profile_id')?.value
  const userRole = request.cookies.get('user_role')?.value

  // Logged-in users opening root homepage go directly to their dashboard
  if (pathname === '/' && profileId) {
    const isAdmin = userRole === 'admin' || profileId === 'usr_7525009428'
    const destination = isAdmin ? '/admin' : '/study_v2/study'
    return NextResponse.redirect(new URL(destination, request.url))
  }

  return NextResponse.next()
}
