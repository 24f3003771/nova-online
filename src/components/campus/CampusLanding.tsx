'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/neon/client'
import { CampusHero } from './CampusHero'
import { NoticeBoard } from './NoticeBoard'
import './campus.css'

export default function CampusLanding() {
  const [signedIn, setSignedIn] = useState(false)

  useEffect(() => {
    createClient().auth.getUser().then(({ data }: any) => setSignedIn(Boolean(data.user)))
  }, [])

  return (
    <div className="campus">
      <CampusHero signedIn={signedIn} />
      <NoticeBoard signedIn={signedIn} />
    </div>
  )
}
