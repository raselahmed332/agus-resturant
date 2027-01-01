import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, Eye, RotateCcw, Trash2, UploadCloud, X } from 'lucide-react'
import { Button } from '../ui/button'
import { Dialog } from '../ui/dialog'
import { useStore } from '../../store/AppStore'
import { useToast } from '../ui/toast'
import { validatePackage } from '../../lib/packages'
import { timeAgo } from '../../lib/utils'

export function AdminPageHeader({ eyebrow, title, description, actions, backTo }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {backTo ? (
          <Link
            to={backTo}
            className="mb-2 inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-muted transition hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
        ) : null}
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 className="mt-1 font-display text-2xl font-semibold text-foreground sm:text-3xl">{title}</h2>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

// The logo has one canonical home (Website Settings). Other editors show it
// read-only and link there, so one logo edit creates one draft, not three.
export function LogoSettingsNote({ logo, where = 'here' }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-3">
      {logo ? <img src={logo} alt="AGUS logo" className="h-9 w-auto object-contain" /> : null}
      <p className="min-w-[200px] flex-1 text-xs leading-5 text-muted">
        The logo is shared by the header, footer and every page, so it is edited in one place only — not {where}.
      </p>
      <Link
        to="/admin/settings"
        className="inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
      >
        Edit logo in Website Settings
      </Link>
    </div>
  )
}

// --- Publish / Discard confirmation -----------------------------------------

function ChangeList({ changes }) {
  if (!changes?.length) return <p className="text-sm text-muted">No changes listed.</p>
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-foreground">
      {changes.map((change) => (
        <li key={change}>{change}</li>
      ))}
    </ul>
  )
}

// Package problems that must stop a publish, in plain language.
function packagePublishProblems(working) {
  const problems = []
  const warnings = []
  ;(working?.packages || []).forEach((pkg) => {
    const result = validatePackage(pkg, { sections: working.menuSections || [], foods: working.foods || [] })
    result.errors.forEach((issue) =>
      problems.push(`${pkg.nameEn || 'Unnamed package'}: ${issue.message}`),
    )
    result.warnings.forEach((issue) =>
      warnings.push(`${pkg.nameEn || 'Unnamed package'}: ${issue.message}`),
    )
  })
  return { problems, warnings }
}

export function PublishConfirmDialog({ status, open, onClose, onConfirm }) {
  const { working } = useStore()
  if (!status) return null
  const { problems, warnings } = status.pageId === 'packages' ? packagePublishProblems(working) : { problems: [], warnings: [] }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      title={`Publish ${status.name}?`}
      description="These changes will go live on the customer website. Only this page is published — other page drafts stay unpublished."
      size="sm"
      footer={
        <>
          <Button variant="secondary" className="min-h-10" onClick={onClose}>
            Not yet
          </Button>
          <Button className="min-h-10" disabled={problems.length > 0} onClick={onConfirm}>
            <UploadCloud className="h-4 w-4" />
            Publish {status.name}
          </Button>
        </>
      }
    >
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">What will change</p>
      <ChangeList changes={status.changes} />
      {warnings.length ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
          <p className="font-semibold">Check these warnings before publishing (publishing is still allowed):</p>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {problems.length ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs leading-5 text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
          <p className="font-semibold">Fix these package problems before publishing:</p>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </Dialog>
  )
}

export function DiscardConfirmDialog({ status, open, onClose, onConfirm }) {
  if (!status) return null
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      title={`Discard the ${status.name} draft?`}
      description="The published website will not change. You can undo this right after discarding, from the bar on this page."
      size="sm"
      footer={
        <>
          <Button variant="secondary" className="min-h-10" onClick={onClose}>
            Keep draft
          </Button>
          <Button variant="destructive" className="min-h-10" onClick={onConfirm}>
            <Trash2 className="h-4 w-4" />
            Discard draft
          </Button>
        </>
      }
    >
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Changes that will be thrown away</p>
      <ChangeList changes={status.changes} />
    </Dialog>
  )
}

export function PublishBar({ pageId, label = 'Changes', previewHref, className, sticky = true }) {
  const { pageStatuses, pageDrafts, publish, discardDraft, restoreDraft } = useStore()
  const { toast } = useToast()
  const [dialog, setDialog] = useState(null) // 'publish' | 'discard' | null
  const [undoSnapshot, setUndoSnapshot] = useState(null)
  const status = pageStatuses.find((item) => item.pageId === pageId)
  const pending = Boolean(status?.pending)
  const href = previewHref || `/?preview=${pageId || 'draft'}`
  const showUndo = Boolean(undoSnapshot) && !pending

  const handlePublish = () => {
    setDialog(null)
    const entry = publish(pageId)
    if (!entry) return
    setUndoSnapshot(null)
    toast({
      type: 'success',
      title: `${entry.pageName} published`,
      description: 'Only this page was published. Other page drafts are untouched.',
    })
  }

  const handleDiscard = () => {
    const snapshot = pageDrafts?.[pageId] ? structuredClone(pageDrafts[pageId]) : null
    setDialog(null)
    discardDraft(pageId)
    setUndoSnapshot(snapshot)
    toast({
      type: 'success',
      title: 'Draft discarded',
      description: snapshot
        ? `The ${status?.name || label} draft was removed. Use Undo in the bar above if that was a mistake.`
        : `The ${status?.name || label} draft was removed.`,
    })
  }

  const handleUndoDiscard = () => {
    if (!undoSnapshot) return
    restoreDraft(pageId, undoSnapshot)
    setUndoSnapshot(null)
    toast({ type: 'success', title: 'Draft restored', description: 'Your discarded changes are back in the draft.' })
  }

  return (
    <div
      className={
        className ||
        `${sticky ? 'sticky top-[4.25rem] z-20 lg:top-[4.75rem] ' : ''}mb-6 rounded-xl border border-border bg-card px-4 py-3 shadow-soft`
      }
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={
              pending
                ? 'mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500'
                : 'mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500'
            }
          />
          <div>
            <p className="text-sm font-semibold text-foreground">
              {pending ? `Unpublished ${status?.name || label} draft` : `${status?.name || label} is published`}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {pending
                ? `Published ${status.lastPublished ? timeAgo(status.lastPublished) : 'seed version'}${status.changes.length ? ` · ${status.changes.join('; ')}` : ''}`
                : `Last published ${status?.lastPublished ? timeAgo(status.lastPublished) : 'seed version'} · Start editing to create a draft for this page`}
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              Saved automatically{status?.lastSaved ? ` · ${timeAgo(status.lastSaved)}` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview draft
          </Link>
          {pending ? (
            <Button
              size="sm"
              variant="destructive-outline"
              className="ml-2 min-h-10 sm:ml-6"
              onClick={() => setDialog('discard')}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Discard
            </Button>
          ) : null}
          <Button size="sm" className="min-h-10" onClick={() => setDialog('publish')} disabled={!pending}>
            <UploadCloud className="h-3.5 w-3.5" />
            Publish {label}
          </Button>
        </div>
      </div>

      {showUndo ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <span className="flex-1">Draft discarded. Changed your mind?</span>
          <Button size="sm" variant="secondary" className="min-h-10" onClick={handleUndoDiscard}>
            <RotateCcw className="h-3.5 w-3.5" />
            Undo discard
          </Button>
          <button
            type="button"
            aria-label="Dismiss undo"
            onClick={() => setUndoSnapshot(null)}
            className="flex h-10 w-10 items-center justify-center rounded-lg transition hover:bg-amber-100 dark:hover:bg-amber-900/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <PublishConfirmDialog
        status={status}
        open={dialog === 'publish'}
        onClose={() => setDialog(null)}
        onConfirm={handlePublish}
      />
      <DiscardConfirmDialog
        status={status}
        open={dialog === 'discard'}
        onClose={() => setDialog(null)}
        onConfirm={handleDiscard}
      />
    </div>
  )
}

export function AdminNote({ children, tone = 'neutral' }) {
  const tones = {
    neutral: 'border-border bg-surface text-muted',
    warning:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300',
    info: 'border-primary/20 bg-primary-soft text-foreground',
  }
  return (
    <div className={`rounded-xl border px-4 py-3 text-xs leading-5 ${tones[tone]}`}>{children}</div>
  )
}
