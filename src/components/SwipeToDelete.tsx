import { useRef, useState } from 'react'

interface SwipeToDeleteProps {
  onDelete: () => void
  children: React.ReactNode
}

const THRESHOLD = 80

export default function SwipeToDelete({ onDelete, children }: SwipeToDeleteProps) {
  const [offset, setOffset] = useState(0)
  const [swiping, setSwiping] = useState(false)
  const startX = useRef(0)

  function handleTouchStart(e: React.TouchEvent) {
    startX.current = e.touches[0].clientX
    setSwiping(true)
  }

  function handleTouchMove(e: React.TouchEvent) {
    const delta = e.touches[0].clientX - startX.current
    if (delta < 0) setOffset(Math.max(delta, -140))
  }

  function handleTouchEnd() {
    setSwiping(false)
    if (offset <= -THRESHOLD) {
      onDelete()
      setOffset(0)
    } else {
      setOffset(0)
    }
  }

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {/* Delete background */}
      <div className="absolute inset-0 bg-danger flex items-center justify-end pr-5 rounded-2xl">
        <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2} className="w-5 h-5">
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6M14 11v6" />
          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
        </svg>
      </div>
      {/* Swipeable content */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: `translateX(${offset}px)`,
          transition: swiping ? 'none' : 'transform 0.25s ease',
        }}
      >
        {children}
      </div>
    </div>
  )
}
