'use client'

/** Replaces the whole document when the root layout itself fails, so it carries its own styles. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const button = { padding: '14px 28px', borderRadius: 6, border: 0, font: 'inherit', fontWeight: 700, cursor: 'pointer', textDecoration: 'none' }
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, boxSizing: 'border-box', background: '#FFF1F5', color: '#3B0A2A', fontFamily: 'system-ui, sans-serif' }}>
        <main style={{ maxWidth: 440, padding: 36, background: '#fff', borderTop: '10px solid #E9E6DE', textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 32 }}>The site did not load</h1>
          <p style={{ margin: '14px 0 26px', lineHeight: 1.6 }}>Reload the page. If it still fails, try again in a few minutes.</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => reset()} style={{ ...button, background: '#D6115E', color: '#fff' }}>Reload</button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- the router may be what broke */}
            <a href="/" style={{ ...button, background: '#FFE0EA', color: '#3B0A2A' }}>Back to campus</a>
          </div>
        </main>
      </body>
    </html>
  )
}
