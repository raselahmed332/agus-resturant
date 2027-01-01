import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Minus, Plus, RotateCcw, X } from 'lucide-react'
import { cn } from '../../lib/utils'
import { useModalOverlay } from './dialog'

const MIN_SCALE = 1
const MAX_SCALE = 4

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function getContentSize(frame, image) {
  const rect = frame.getBoundingClientRect()
  let width = rect.width
  let height = rect.height
  if (image?.naturalWidth && image?.naturalHeight) {
    const imageRatio = image.naturalWidth / image.naturalHeight
    const frameRatio = rect.width / rect.height
    if (imageRatio > frameRatio) {
      width = rect.width
      height = rect.width / imageRatio
    } else {
      height = rect.height
      width = rect.height * imageRatio
    }
  }
  return { width, height }
}

function clampOffset(offset, scale, frame, image) {
  if (!frame) return offset
  const { width, height } = getContentSize(frame, image)
  const maxX = Math.max(0, (width * (scale - 1)) / 2)
  const maxY = Math.max(0, (height * (scale - 1)) / 2)
  return { x: clamp(offset.x, -maxX, maxX), y: clamp(offset.y, -maxY, maxY) }
}

export function ImageZoomDialog({ open, src, srcSet, sizes, alt = 'Menu image', onClose }) {
  if (!open || !src) return null
  return createPortal(
    <ImageZoomViewer src={src} srcSet={srcSet} sizes={sizes} alt={alt} onClose={onClose} />,
    document.body,
  )
}

function ImageZoomViewer({ src, srcSet, sizes, alt, onClose }) {
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [interacting, setInteracting] = useState(false)
  const frameRef = useRef(null)
  const imageRef = useRef(null)
  const panelRef = useRef(null)
  const pointersRef = useRef(new Map())
  const pinchRef = useRef(null)
  const dragRef = useRef(null)
  const tapRef = useRef({ time: 0, x: 0, y: 0 })
  const scaleRef = useRef(scale)
  const offsetRef = useRef(offset)

  scaleRef.current = scale
  offsetRef.current = offset

  const reset = useCallback(() => {
    pinchRef.current = null
    dragRef.current = null
    setScale(1)
    setOffset({ x: 0, y: 0 })
  }, [])

  const zoomTo = useCallback(
    (nextScale, point) => {
      const clampedScale = clamp(nextScale, MIN_SCALE, MAX_SCALE)
      if (clampedScale === 1) {
        reset()
        return
      }
      const frame = frameRef.current
      const rect = frame?.getBoundingClientRect()
      const focusX = point && rect ? point.x - (rect.left + rect.width / 2) : 0
      const focusY = point && rect ? point.y - (rect.top + rect.height / 2) : 0
      const ratio = clampedScale / scaleRef.current
      const current = offsetRef.current
      const next = {
        x: focusX - ratio * (focusX - current.x),
        y: focusY - ratio * (focusY - current.y),
      }
      setScale(clampedScale)
      setOffset(clampOffset(next, clampedScale, frame, imageRef.current))
    },
    [reset],
  )

  // Focus trap + restore, Escape, and nested-overlay scroll lock; zoom
  // keys only fire while this viewer is the topmost overlay.
  useModalOverlay({
    active: true,
    panelRef,
    onClose: () => onClose?.(),
    initialFocus: '[data-autofocus]',
    onKeyDown: (event) => {
      if (event.key === '+' || event.key === '=') {
        event.preventDefault()
        zoomTo(scaleRef.current * 1.25)
      } else if (event.key === '-') {
        event.preventDefault()
        zoomTo(scaleRef.current * 0.8)
      } else if (event.key === '0') {
        event.preventDefault()
        reset()
      }
    },
  })

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return undefined
    const onWheel = (event) => {
      event.preventDefault()
      const factor = event.deltaY < 0 ? 1.25 : 0.8
      zoomTo(scaleRef.current * factor, { x: event.clientX, y: event.clientY })
    }
    frame.addEventListener('wheel', onWheel, { passive: false })
    return () => frame.removeEventListener('wheel', onWheel)
  }, [zoomTo])

  const handlePointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })

    if (pointersRef.current.size === 1) {
      pinchRef.current = null
      dragRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        offset: { ...offsetRef.current },
        moved: false,
      }
      setInteracting(true)
    } else if (pointersRef.current.size === 2) {
      const [first, second] = [...pointersRef.current.values()]
      const rect = frameRef.current.getBoundingClientRect()
      pinchRef.current = {
        startDistance: Math.hypot(first.x - second.x, first.y - second.y) || 1,
        startScale: scaleRef.current,
        startOffset: { ...offsetRef.current },
        midpoint: {
          x: (first.x + second.x) / 2 - (rect.left + rect.width / 2),
          y: (first.y + second.y) / 2 - (rect.top + rect.height / 2),
        },
      }
      dragRef.current = null
    }
  }

  const handlePointerMove = (event) => {
    if (!pointersRef.current.has(event.pointerId)) return
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })

    if (pointersRef.current.size >= 2 && pinchRef.current) {
      const [first, second] = [...pointersRef.current.values()]
      const distance = Math.hypot(first.x - second.x, first.y - second.y) || 1
      const ratio = distance / pinchRef.current.startDistance
      const nextScale = clamp(pinchRef.current.startScale * ratio, MIN_SCALE, MAX_SCALE)
      const scaleRatio = nextScale / pinchRef.current.startScale
      const next = {
        x:
          pinchRef.current.midpoint.x -
          scaleRatio * (pinchRef.current.midpoint.x - pinchRef.current.startOffset.x),
        y:
          pinchRef.current.midpoint.y -
          scaleRatio * (pinchRef.current.midpoint.y - pinchRef.current.startOffset.y),
      }
      setScale(nextScale)
      setOffset(clampOffset(next, nextScale, frameRef.current, imageRef.current))
      if (event.cancelable) event.preventDefault()
      return
    }

    if (dragRef.current && pointersRef.current.size === 1 && scaleRef.current > 1) {
      const dx = event.clientX - dragRef.current.startX
      const dy = event.clientY - dragRef.current.startY
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true
      setOffset(
        clampOffset(
          { x: dragRef.current.offset.x + dx, y: dragRef.current.offset.y + dy },
          scaleRef.current,
          frameRef.current,
          imageRef.current,
        ),
      )
      if (event.cancelable) event.preventDefault()
    }
  }

  const handlePointerUp = (event) => {
    const pointer = pointersRef.current.get(event.pointerId)
    pointersRef.current.delete(event.pointerId)

    if (pointersRef.current.size < 2) pinchRef.current = null

    if (pointersRef.current.size === 1) {
      const [remaining] = [...pointersRef.current.values()]
      dragRef.current = {
        startX: remaining.x,
        startY: remaining.y,
        offset: { ...offsetRef.current },
        moved: true,
      }
      return
    }

    if (pointersRef.current.size > 0) return

    const wasDrag = dragRef.current?.moved
    dragRef.current = null
    setInteracting(false)

    if (event.type === 'pointercancel' || wasDrag || !pointer) return

    const now = Date.now()
    const last = tapRef.current
    const isDoubleTap = now - last.time < 320 && Math.hypot(pointer.x - last.x, pointer.y - last.y) < 36
    if (isDoubleTap) {
      if (scaleRef.current > 1) reset()
      else zoomTo(2.5, { x: pointer.x, y: pointer.y })
      tapRef.current = { time: 0, x: 0, y: 0 }
    } else {
      tapRef.current = { time: now, x: pointer.x, y: pointer.y }
    }
  }

  const handlePointerCancel = (event) => {
    pointersRef.current.delete(event.pointerId)
    if (pointersRef.current.size < 2) pinchRef.current = null
    if (pointersRef.current.size === 0) {
      dragRef.current = null
      setInteracting(false)
    }
  }

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`${alt} image viewer`}
      className="fixed inset-0 z-[1000] flex flex-col bg-black/95 text-white animate-fade-in outline-none"
    >
      <div className="relative z-20 flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <p className="truncate text-sm font-medium text-white/85">{alt}</p>
        <button
          data-autofocus
          type="button"
          onClick={onClose}
          aria-label="Close image viewer"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20 focus-ring"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-1 pb-1 sm:px-4">
        <div
          ref={frameRef}
          className={cn(
            'relative flex h-full w-full max-w-[min(98vw,1440px)] touch-pan-y select-none items-center justify-center overflow-hidden',
            scale > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in',
          )}
          style={{ touchAction: scale > 1 ? 'none' : 'pan-y' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
        >
          <img
            ref={imageRef}
            src={src}
            srcSet={srcSet}
            sizes={sizes || '100vw'}
            alt={alt}
            draggable={false}
            onDragStart={(event) => event.preventDefault()}
            className="max-h-full max-w-full select-none object-contain will-change-transform"
            style={{
              transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
              transition: interacting ? 'none' : 'transform 180ms ease-out',
            }}
          />
        </div>
        {scale === 1 ? (
          <span className="pointer-events-none absolute bottom-4 left-1/2 w-max max-w-[92vw] -translate-x-1/2 rounded-full bg-black/60 px-3.5 py-2 text-center text-xs font-medium text-white/85 backdrop-blur">
            Pinch or double-tap to zoom ·{' '}
            <span lang="ar" dir="rtl">
              قرّب بإصبعين أو انقر مرتين للتكبير
            </span>
          </span>
        ) : null}
      </div>

      <div className="relative z-20 flex flex-col items-center gap-2 px-4 pb-4 sm:pb-6">
        <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/60 p-1.5 backdrop-blur">
          <button
            type="button"
            onClick={() => zoomTo(scaleRef.current * 0.8)}
            aria-label="Zoom out"
            className="flex h-11 w-11 items-center justify-center rounded-full text-white transition hover:bg-white/15 disabled:opacity-40 focus-ring"
            disabled={scale <= MIN_SCALE}
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-12 text-center text-xs font-semibold tabular-nums text-white/80">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => zoomTo(scaleRef.current * 1.25)}
            aria-label="Zoom in"
            className="flex h-11 w-11 items-center justify-center rounded-full text-white transition hover:bg-white/15 disabled:opacity-40 focus-ring"
            disabled={scale >= MAX_SCALE}
          >
            <Plus className="h-4 w-4" />
          </button>
          <span className="mx-1 h-5 w-px bg-white/15" />
          <button
            type="button"
            onClick={reset}
            aria-label="Reset zoom"
            className="flex h-11 w-11 items-center justify-center rounded-full text-white transition hover:bg-white/15 disabled:opacity-40 focus-ring"
            disabled={scale === 1}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
        <p className="text-center text-xs text-white/65">
          Drag to pan when zoomed · Scroll to zoom ·{' '}
          <span lang="ar" dir="rtl">
            اسحب للتحريك عند التكبير
          </span>
        </p>
      </div>
    </div>
  )
}
