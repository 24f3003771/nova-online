'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import {
  LayoutDashboard, Users, Calendar,
  List, Download, LogOut, Menu, X, ChevronLeft, Bell, Tag, Mail, Trophy, ClipboardCheck, Gavel, Shuffle, KeyRound, Hand, MessageCircleQuestion
} from 'lucide-react'
import { createClient } from '@/lib/neon/client'
import { cn } from '@/components/ui/Button'
import { NovaLogo } from '@/components/ui/NovaLogo'

interface SidebarItem {
  href: string
  label: string
  icon: React.ElementType
  minLevel: number
  /** Shown only to the people who run the IPL Auction, whatever their level. */
  auction?: boolean
  /** Shown only to the people who run the Ad War draw. */
  adWar?: boolean
  /** Shown only to the people who run Reverse Feud. */
  feud?: boolean
  /** Also shown to the people who read who signed up, below its level. */
  signups?: boolean
}

const navItems: SidebarItem[] = [
  { href: '/admin',               label: 'Dashboard',     icon: LayoutDashboard, minLevel: 4 },
  { href: '/admin/control',       label: 'Control room',  icon: ClipboardCheck,  minLevel: 2 },
  { href: '/admin/auction',       label: 'IPL Auction',   icon: Gavel,           minLevel: 2, auction: true },
  { href: '/admin/ad-war',        label: 'Ad War draw',   icon: Shuffle,         minLevel: 2, adWar: true },
  { href: '/admin/reverse-feud',  label: 'Reverse Feud',  icon: MessageCircleQuestion, minLevel: 2, feud: true },
  { href: '/admin/users',         label: 'Users',         icon: Users,           minLevel: 4 },
  { href: '/admin/allowed-emails',label: 'Allowed emails',icon: Mail,            minLevel: 4 },
  { href: '/admin/categories',    label: 'Categories',    icon: Tag,             minLevel: 4 },
  { href: '/admin/events',        label: 'Events',        icon: Calendar,        minLevel: 4 },
  { href: '/admin/interest',      label: 'Interest',      icon: Hand,            minLevel: 4, signups: true },
  { href: '/admin/registrations', label: 'Registrations', icon: List,            minLevel: 4 },
  { href: '/admin/zr-lists',      label: 'ZR lists',      icon: KeyRound,        minLevel: 5, signups: true },
  { href: '/leaderboard',         label: 'Leaderboard',   icon: Trophy,          minLevel: 4 },
  { href: '/admin/announcements', label: 'Announcements', icon: Bell,            minLevel: 4 },
  { href: '/admin/export',        label: 'Export',        icon: Download,        minLevel: 4 },
]

interface AdminSidebarProps {
  roleLevel: number
  userName: string
  userEmail: string
  /** Runs the IPL Auction desk */
  auction?: boolean
  /** Runs the Ad War draw */
  adWar?: boolean
  /** Runs Reverse Feud */
  feud?: boolean
  /** Reads the interest and ZR lists without being an admin */
  signups?: boolean
}

export function AdminSidebar({ roleLevel, userName, userEmail, auction = false, adWar = false, feud = false, signups = false }: AdminSidebarProps) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  const home = roleLevel >= 4 ? '/admin' : '/admin/control'
  const visibleItems = navItems.filter(item => (roleLevel >= item.minLevel || (signups && item.signups)) && (!item.auction || auction) && (!item.adWar || adWar) && (!item.feud || feud))

  const handleSignOut = async () => {
    const db = createClient()
    await db.auth.signOut()
    window.location.href = '/login'
  }

  const roleLabel = ['', 'Student', 'Volunteer', 'OC Team', 'Admin', 'Super Admin'][roleLevel] || 'Admin'

  const content = (
    <div className="flex h-full flex-col">
      <div className="p-5">
        <Link href={home} className="inline-block" aria-label="Admin home"><NovaLogo size="md" /></Link>
        <p className="mt-3 text-sm font-semibold text-festiveGold">{roleLabel}</p>
      </div>

      <nav aria-label="Admin" className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3">
        {visibleItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/admin' && pathname.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              aria-current={active ? 'page' : undefined}
              className={cn('flex min-h-[44px] items-center gap-3 rounded px-4 font-semibold transition-all', active ? 'bg-festiveGold text-nova-ink' : 'text-white/85 hover:bg-white/10 hover:text-white')}
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="flex flex-col gap-1 border-t border-white/15 p-3 pb-14 text-sm">
        <div className="px-4 py-2">
          <p className="truncate font-semibold">{userName}</p>
          <p className="truncate text-white/75">{userEmail}</p>
        </div>
        <Link href="/dashboard" className="flex min-h-[40px] items-center gap-2 rounded px-4 text-white/85 transition-all hover:bg-white/10 hover:text-white">
          <ChevronLeft size={16} aria-hidden="true" /> Student view
        </Link>
        <button onClick={handleSignOut} className="flex min-h-[40px] items-center gap-2 rounded px-4 text-white/85 transition-all hover:bg-white/10 hover:text-white">
          <LogOut size={16} aria-hidden="true" /> Sign out
        </button>
      </div>
      <div className="hedge pointer-events-none absolute inset-x-0 bottom-0" aria-hidden="true" />
    </div>
  )

  return (
    <>
      <aside className="fixed left-0 top-0 z-30 hidden h-full w-60 flex-col bg-royalNavy text-white md:flex print:hidden">{content}</aside>

      <div className="fixed left-0 right-0 top-0 z-40 flex h-14 items-center justify-between bg-royalNavy px-4 text-white md:hidden print:hidden">
        <Link href={home} aria-label="Admin home"><NovaLogo size="sm" /></Link>
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} className="grid h-11 w-11 place-items-center rounded">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-30 md:hidden">
          <div className="absolute inset-0 bg-nova-ink/60" onClick={() => setOpen(false)} />
          <aside className="absolute bottom-0 left-0 top-14 w-72 bg-royalNavy text-white">{content}</aside>
        </div>
      )}
    </>
  )
}
