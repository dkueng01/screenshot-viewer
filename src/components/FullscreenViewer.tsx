import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { X, ZoomIn, ZoomOut, RotateCw } from "lucide-react"

interface FullscreenProps {
  imageSrc: string
  zoom: number
  rotation: number
  onClose: () => void
  setZoom: (z: number | ((prev: number) => number)) => void
  setRotation: (r: number | ((prev: number) => number)) => void
}

const controlClassName = "text-white hover:bg-slate-800 hover:text-white focus-visible:ring-slate-300"

export const FullscreenViewer = ({ imageSrc, zoom, rotation, onClose, setZoom, setRotation }: FullscreenProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null)

  // Panning State
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const dragStart = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoom > 1) {
      e.preventDefault()
      setIsDragging(true)
      dragStart.current = { x: e.clientX - position.x, y: e.clientY - position.y }
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      e.preventDefault()
      setPosition({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y })
    }
  }

  const handleMouseUp = () => setIsDragging(false)

  // Zoom mit Mausrad
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey) {
      // Verhindert das Browser-Zoomen
      e.preventDefault();
      if (e.deltaY < 0) setZoom(z => Math.min(z + 0.1, 4))
      else setZoom(z => Math.max(z - 0.1, 0.5))
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Fullscreen screenshot"
      onClose={onClose}
      onWheel={handleWheel}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-black text-white"
    >
      <div
        role="group"
        aria-label="Image controls"
        className="absolute left-1/2 top-4 z-10 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-slate-500 bg-slate-950 p-1.5 shadow-lg shadow-black/40"
      >
        <Button
          onClick={() => setZoom(z => Math.max(z - 0.25, 0.25))}
          aria-label="Zoom out"
          title="Zoom out"
          variant="ghost"
          size="icon"
          className={controlClassName}
        >
          <ZoomOut />
        </Button>
        <span aria-live="polite" className="min-w-12 text-center text-xs font-semibold tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
        <Button
          onClick={() => setZoom(z => Math.min(z + 0.25, 4))}
          aria-label="Zoom in"
          title="Zoom in"
          variant="ghost"
          size="icon"
          className={controlClassName}
        >
          <ZoomIn />
        </Button>
        <Button
          onClick={() => setRotation(r => (r + 90) % 360)}
          aria-label="Rotate clockwise"
          title="Rotate clockwise"
          variant="ghost"
          size="icon"
          className={controlClassName}
        >
          <RotateCw />
        </Button>
        <div aria-hidden="true" className="mx-1 h-5 w-px bg-slate-600" />
        <Button
          onClick={() => dialogRef.current?.close()}
          aria-label="Close fullscreen"
          title="Close fullscreen (Esc)"
          variant="ghost"
          size="icon"
          className={controlClassName}
        >
          <X />
        </Button>
      </div>

      {/* Image Container */}
      <div className="w-full h-full flex items-center justify-center p-4">
        <img
          src={imageSrc}
          alt="Fullscreen"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          draggable={false}
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${zoom}) rotate(${rotation}deg)`,
            cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
            maxWidth: '100%',
            maxHeight: '100%',
            transition: isDragging ? 'none' : 'transform 0.1s ease-out'
          }}
        />
      </div>

      {/* Hint */}
      {zoom > 1 && !isDragging && (
        <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950 px-3 py-1 text-sm text-white">
          Drag to pan
        </div>
      )}
    </dialog>
  )
}
