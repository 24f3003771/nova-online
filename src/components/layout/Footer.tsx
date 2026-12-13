import Link from 'next/link'
import { MessageCircle, Mail } from 'lucide-react'
import { NovaLogo } from '@/components/ui/NovaLogo'

const InstagramIcon = ({ size = 24 }: { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
)

const social = [
  { Icon: InstagramIcon, href: 'https://www.instagram.com/bbadbeiimb?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==', label: 'Instagram' },
  { Icon: MessageCircle, href: 'https://chat.whatsapp.com/Kc5eCJjVk5gCGDbP7xDaWM?mode=gi_t', label: 'WhatsApp' },
  { Icon: Mail, href: 'mailto:nova.unplugged26@gmail.com', label: 'Email' },
]

const links = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/timeline', label: 'Timeline' },
  { href: '/leaderboard', label: 'Leaderboard' },
  { href: '/register', label: 'Register' },
  { href: '/login', label: 'Login' },
]

const credit = 'font-semibold text-white underline decoration-white/40 underline-offset-4 hover:text-festiveGold'

export function Footer() {
  return (
    <footer className="relative z-20 -mt-[40px] text-white">
      <div className="hedge" aria-hidden="true" />
      <div className="bg-nova-ink">
      <div className="mx-auto max-w-6xl px-5 pb-10 pt-12 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1.4fr]">
          <div className="flex flex-col items-start gap-5">
            <NovaLogo size="lg" />
            <p className="max-w-[36ch] font-medium leading-relaxed text-white/85">The BBA DBE student fest of IIM Bangalore. Made with love, by students, for everyone who shows up.</p>
            <div className="flex gap-2">
              {social.map(({ Icon, href, label }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 transition-all hover:bg-festiveGold hover:text-nova-text">
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>

          <nav aria-label="Footer" className="flex flex-col items-start gap-1">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="py-1.5 font-semibold transition-all hover:text-festiveGold">
                {link.label}
              </Link>
            ))}
          </nav>

          <address className="not-italic leading-relaxed text-white/85">
            IIM Bangalore campus
            <br />
            Bannerghatta Road, Bengaluru
            <br />
            Karnataka 560076
            <a href="mailto:nova.unplugged26@gmail.com" className="mt-3 block break-all font-semibold text-festiveGold hover:underline">
              nova.unplugged26@gmail.com
            </a>
          </address>
        </div>

        <p className="mt-10 border-t border-white/15 pt-6 text-sm text-white/75">
          © 2026 Nova Online, IIM Bangalore. Built by{' '}
          <a href="https://www.linkedin.com/in/ishaan-jha-2b6977340/" target="_blank" rel="noopener noreferrer" className={credit}>Ishaan Jha</a>
          {' and '}
          <a href="https://www.linkedin.com/in/madhwendra-shukla-77a13920b/" target="_blank" rel="noopener noreferrer" className={credit}>Madhwendra Shukla</a>.
        </p>
      </div>
      </div>
    </footer>
  )
}
