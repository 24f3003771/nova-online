/** Shows at once when a tab is pressed, while its page is on the way. */
export default function Loading() {
  return (
    <div role="status" className="slab p-5 sm:p-6">
      <p className="font-semibold">Opening...</p>
      <div aria-hidden="true" className="mt-4 flex flex-col gap-3 motion-safe:animate-pulse">
        {['w-2/3', 'w-full', 'w-5/6', 'w-3/4'].map((width) => <div key={width} className={`h-5 rounded bg-nova-ink/10 ${width}`} />)}
      </div>
    </div>
  )
}
