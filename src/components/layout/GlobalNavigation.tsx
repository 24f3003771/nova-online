'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { X, LogOut, ArrowLeft, Menu } from 'lucide-react'
import { cn } from '@/components/ui/Button'
import { createClient } from '@/lib/neon/client'
import { BuiltBy } from '@/components/ui/BuiltBy'
import { NovaLogo } from '@/components/ui/NovaLogo'

const publicNav = [
  { href: '/',                         label: 'Home' },
  { href: '/about',                    label: 'About' },
  { href: '/timeline',                 label: 'Timeline' },
  { href: '/leaderboard',              label: 'Leaderboard' },
]

const studentNav = [
  { href: '/',                         label: 'Home' },
  { href: '/dashboard',                label: 'My page' },
  { href: '/dashboard/events',         label: 'Events' },
  { href: '/dashboard/announcements', label: 'Announcements' },
  { href: '/timeline',                 label: 'Timeline' },
  { href: '/leaderboard',              label: 'Leaderboard' },
  { href: '/profile',                  label: 'Profile' },
  { href: '/about',                    label: 'About' },
]

export function GlobalNavigation() {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [user, setUser] = useState<any>(null)
  useEffect(() => {
    createClient().auth.getUser().then(({ data }: any) => setUser(data.user))
  }, [pathname])

  // Prevent body scroll when drawer is open
  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : ''
    return () => { document.documentElement.style.overflow = '' }
  }, [open])

  // Close drawer on path change
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  const handleSignOut = async () => {
    await createClient().auth.signOut()
    window.location.href = '/login'
  }

  const onTeam = (user?.roleLevel ?? 0) >= 2
  const navLinks = user ? [...studentNav, ...(onTeam ? [{ href: '/admin/control', label: 'Control room' }] : [])] : publicNav

  // Hide the global navigation completely on admin routes, as it has its own sidebar
  if (pathname.startsWith('/admin') || pathname.startsWith('/judge/') || pathname.startsWith('/brochure/')) {
    return null
  }

  const round = 'fixed top-5 z-[100] grid h-[52px] w-[52px] place-items-center rounded-full bg-nova-ink text-white transition-all duration-200 hover:bg-nova-primary active:scale-95'

  return (
    <>
      {pathname !== '/' && (
        <button onClick={() => router.back()} aria-label="Go back" className={cn(round, 'left-5')}>
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
      )}
      {/* Scrolls away with the page, so it never covers what you are reading */}
      <Link href="/" aria-label="Nova Online home" className={cn('absolute top-6 z-[90]', pathname === '/' ? 'left-5' : 'left-[84px]')}>
        <NovaLogo size="md" className="max-[350px]:h-9 sm:-mt-1 sm:h-[52px]" />
      </Link>
      <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className={cn(round, 'right-5')}>
        <Menu size={24} aria-hidden="true" />
      </button>

      <div
        onClick={() => setOpen(false)}
        className={cn('fixed inset-0 z-[110] bg-nova-ink/70 transition-opacity duration-300', open ? 'opacity-100' : 'pointer-events-none opacity-0')}
      />

      <aside
        // Off-screen links stay out of the tab order
        {...(open ? {} : { inert: '' as any })}
        aria-label="Menu"
        className={cn(
          'fixed right-0 top-0 z-[120] flex h-[100dvh] w-[min(400px,90vw)] flex-col overflow-hidden bg-[linear-gradient(#D6115E,#A80D4B)] text-white transition-transform duration-300 ease-out',
          open ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        <div className="flex items-center justify-between px-7 pb-4 pt-5">
          <Link href="/" onClick={() => setOpen(false)} aria-label="Nova home">
            <NovaLogo size="md" />
          </Link>
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="grid h-11 w-11 place-items-center rounded-full bg-white/15 transition-all hover:bg-white/30">
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col justify-center gap-1 overflow-y-auto px-7 py-4">
          {navLinks.map((link) => {
            const active = pathname === link.href || (link.href !== '/' && link.href !== '/dashboard' && pathname.startsWith(link.href))
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                onClick={() => setOpen(false)}
                className={cn('w-fit py-1.5 font-display text-[2rem] leading-tight transition-all hover:translate-x-2 hover:text-festiveGold', active && 'text-festiveGold')}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="relative flex flex-col gap-3 px-7 pb-14 pt-4">
          {user ? (
            <button onClick={handleSignOut} className="nova-btn bg-white/15 text-white hover:bg-white/30">
              <LogOut size={17} aria-hidden="true" /> Sign out
            </button>
          ) : (
            <>
              <Link href="/register" onClick={() => setOpen(false)} className="nova-btn-gold text-lg">Register now</Link>
              <Link href="/login" onClick={() => setOpen(false)} className="nova-btn bg-white/15 text-white hover:bg-white/30">Login</Link>
            </>
          )}
          <BuiltBy className="pt-1 text-[13px] text-white/90" />
        </div>
        <div className="hedge pointer-events-none absolute inset-x-0 bottom-0" aria-hidden="true" />
      </aside>
    </>
  )
}
