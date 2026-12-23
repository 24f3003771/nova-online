import Link from 'next/link'
import { InsideBuilding } from './InsideBuilding'

/** What the login and register pages show while an admin has closed login. No form, so nothing is sent anywhere. */
export function LoginClosed() {
  return (
    <InsideBuilding title="Login opens soon" lead="You cannot log in or register yet. Your Zonal Representative will tell you when it opens.">
      <div className="flex flex-col gap-4">
        <p className="leading-relaxed">Until then you can see every event, the timeline and the leaderboard without logging in.</p>
        <Link href="/events" className="nova-btn-primary text-center">See the events</Link>
        <Link href="/login?team=1" className="min-h-[44px] pt-3 text-center text-sm font-semibold text-nova-text-dim hover:underline">Nova team login</Link>
      </div>
    </InsideBuilding>
  )
}
