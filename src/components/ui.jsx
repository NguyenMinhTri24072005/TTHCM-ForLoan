import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

/**
 * Hàng cuộn ngang có thanh trượt bên dưới để kéo (hiện khi nội dung dài hơn khung).
 * Thanh trượt đồng bộ hai chiều với việc vuốt/cuộn hàng.
 */
export function ScrollRow({ children, label = 'Kéo để xem thêm' }) {
  const rowRef = useRef(null)
  const [scrollable, setScrollable] = useState(false)
  const [pos, setPos] = useState(0)

  useEffect(() => {
    const el = rowRef.current
    if (!el) return undefined
    const ro = new ResizeObserver(() => setScrollable(el.scrollWidth > el.clientWidth + 1))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const onScroll = (e) => {
    const el = e.currentTarget
    const max = el.scrollWidth - el.clientWidth
    setPos(max > 0 ? Math.round((el.scrollLeft / max) * 1000) : 0)
  }

  const onSlide = (e) => {
    const el = rowRef.current
    const v = Number(e.target.value)
    setPos(v)
    if (el) el.scrollLeft = (v / 1000) * (el.scrollWidth - el.clientWidth)
  }

  return (
    <div>
      <div ref={rowRef} onScroll={onScroll} className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {children}
      </div>
      {scrollable && (
        <input
          type="range"
          min={0}
          max={1000}
          value={pos}
          onChange={onSlide}
          aria-label={label}
          className="mt-2 block h-2 w-full cursor-pointer accent-teal-600 dark:accent-teal-400"
        />
      )}
    </div>
  )
}

export function Chip({ active, onClick, children, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
        active
          ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500/90 dark:text-slate-950'
          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700/70'
      } ${className}`}
    >
      {children}
    </button>
  )
}

export function Badge({ tone = 'slate', children }) {
  const tones = {
    slate: 'bg-slate-200/80 text-slate-700 dark:bg-slate-700/70 dark:text-slate-300',
    teal: 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300',
    amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
    rose: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
    emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    indigo: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300',
  }
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>
  )
}

export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-800/80 ${className}`}
    >
      {children}
    </div>
  )
}

export function Button({ variant = 'primary', className = '', ...props }) {
  const variants = {
    primary:
      'bg-teal-600 text-white hover:bg-teal-700 disabled:bg-slate-300 disabled:text-slate-500 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 dark:disabled:bg-slate-700 dark:disabled:text-slate-500',
    secondary:
      'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700',
    danger:
      'bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 dark:bg-rose-500 dark:text-slate-950 dark:hover:bg-rose-400',
    ghost: 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700/60',
  }
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    />
  )
}

export function ProgressBar({ value, max, tone = 'teal' }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0
  const color = tone === 'teal' ? 'bg-teal-500' : tone === 'amber' ? 'bg-amber-500' : 'bg-rose-500'
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <div className={`h-full rounded-full transition-all duration-300 ${color}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Modal({ title, onClose, children, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Đóng" className="absolute inset-0 bg-slate-950/60" onClick={onClose} />
      <div className="animate-pop relative z-10 max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-3xl dark:border-slate-700 dark:bg-slate-800">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <X size={18} />
          </button>
        </div>
        <div className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{children}</div>
        {footer && <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>
  )
}
