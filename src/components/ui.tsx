import { AlertTriangle, ChevronDown, Inbox, Loader2, X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import type { ReactNode, SelectHTMLAttributes } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'

export function Spinner({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-mute">
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
      <span>{label}</span>
    </div>
  )
}

export function Empty({ title, children, icon }: { title: string; children?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-12 text-center">
      <div className="text-mute" aria-hidden>{icon ?? <Inbox className="h-8 w-8" />}</div>
      <p className="font-display text-lg font-bold">{title}</p>
      {children && <div className="max-w-md text-mute">{children}</div>}
    </div>
  )
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const msg = error instanceof Error ? error.message : 'Ocurrió un error inesperado.'
  return (
    <div role="alert" className="card flex flex-col items-start gap-3 border-ember/40 bg-ember-soft/40 p-5">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-ember" aria-hidden />
        <div>
          <p className="font-bold">No pudimos completar la acción</p>
          <p className="text-mute">{msg}</p>
        </div>
      </div>
      {onRetry && (
        <button className="btn btn-sm" onClick={onRetry}>
          Reintentar
        </button>
      )}
    </div>
  )
}

/** Resuelve loading / error / vacío para una query y renderiza hijos con los datos. */
export function Async<T>({
  q, children, empty, isEmpty,
}: {
  q: UseQueryResult<T>
  children: (data: T) => ReactNode
  empty?: ReactNode
  isEmpty?: (d: T) => boolean
}) {
  if (q.isPending) return <Spinner />
  if (q.isError) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />
  if (isEmpty?.(q.data) && empty) return <>{empty}</>
  return <>{children(q.data)}</>
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-prose text-mute">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

export function Field({ label, children, hint }: { label: string; children: (id: string) => ReactNode; hint?: string }) {
  const id = useId()
  return (
    <div className="min-w-0 max-w-full">
      <label htmlFor={id} className="label">{label}</label>
      {children(id)}
      {hint && <p className="mt-1 text-sm text-mute">{hint}</p>}
    </div>
  )
}

/**
 * Desplegable con flecha propia centrada verticalmente (appearance-none + ChevronDown).
 * `auto`: ancho según el contenido (reemplaza el antiguo `!w-auto`).
 * Con `size` > 1 es un listbox: se estiliza igual pero sin flecha.
 */
export function Select({ auto, className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { auto?: boolean }) {
  if (rest.size && rest.size > 1) {
    return (
      <select className={`input overflow-y-auto !py-1.5 ${className}`} {...rest}>
        {children}
      </select>
    )
  }
  return (
    <span className={`relative max-w-full ${auto ? 'inline-block align-middle' : 'block'}`}>
      <select className={`input block max-w-full truncate appearance-none pr-10 ${auto ? '!w-auto' : ''} ${className}`} {...rest}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden />
    </span>
  )
}

export function Modal({
  open, onClose, title, children, footer,
}: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-card border border-line bg-surface p-0 text-ink backdrop:bg-black/60"
    >
      {open && (
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 className="text-lg font-bold">{title}</h2>
            <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Cerrar">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}

export function Confirm({
  open, title, children, confirmLabel = 'Confirmar', danger, busy, onConfirm, onCancel,
}: {
  open: boolean; title: string; children?: ReactNode; confirmLabel?: string; danger?: boolean; busy?: boolean
  onConfirm: () => void; onCancel: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <button className="btn" onClick={onCancel}>Cancelar</button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-mute">{children}</div>
    </Modal>
  )
}

export interface Col<T> {
  header: string
  cell: (row: T) => ReactNode
  primary?: boolean // título de la tarjeta en móvil
  className?: string
}

/** Tabla en md+; tarjetas apiladas en móvil. */
export function ResponsiveTable<T>({ rows, cols, rowKey }: { rows: T[]; cols: Col<T>[]; rowKey: (r: T) => string | number }) {
  const primary = cols.find((c) => c.primary) ?? cols[0]
  const rest = cols.filter((c) => c !== primary)
  return (
    <>
      <div className="card hidden overflow-x-auto md:block">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-line text-sm text-mute">
              {cols.map((c) => (
                <th key={c.header} scope="col" className="px-4 py-3 font-medium">{c.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={rowKey(r)} className="border-b border-line/60 last:border-0 align-middle">
                {cols.map((c) => (
                  <td key={c.header} className={`px-4 py-3 ${c.className ?? ''}`}>{c.cell(r)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">
        {rows.map((r) => (
          <li key={rowKey(r)} className="card p-4">
            <div className="font-bold">{primary.cell(r)}</div>
            <dl className="mt-2 space-y-2">
              {rest.map((c) => (
                <div key={c.header} className="flex items-center justify-between gap-3">
                  <dt className="text-sm text-mute">{c.header}</dt>
                  <dd className="min-w-0 text-right">{c.cell(r)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  )
}

export function Toast({ msg, kind = 'ok' }: { msg: string | null; kind?: 'ok' | 'error' }) {
  if (!msg) return null
  return (
    <div
      role="status"
      className={`fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md rounded-xl border px-4 py-3 shadow-lift lg:bottom-6 ${
        kind === 'ok' ? 'border-ok/40 bg-ok-soft text-ok' : 'border-ember/40 bg-ember-soft text-ember'
      }`}
    >
      {msg}
    </div>
  )
}
