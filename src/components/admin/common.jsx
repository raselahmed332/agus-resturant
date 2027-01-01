import { Link } from 'react-router-dom'
import { ArrowLeft, Eye, Save, UploadCloud } from 'lucide-react'
import { Button } from '../ui/button'
import { useStore } from '../../store/AppStore'
import { useToast } from '../ui/toast'
import { timeAgo } from '../../lib/utils'

export function AdminPageHeader({ eyebrow, title, description, actions, backTo }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {backTo ? (
          <Link
            to={backTo}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted transition hover:text-primary"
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

export function PublishBar({ pageId, label = 'Changes', previewHref, className }) {
  const { pageStatuses, saveDraft, publish, discardDraft } = useStore()
  const { toast } = useToast()
  const status = pageStatuses.find((item) => item.pageId === pageId)
  const pending = Boolean(status?.pending)
  const href = previewHref || `/?preview=${pageId || 'draft'}`

  const handleSave = () => {
    saveDraft(pageId)
    toast({
      type: 'success',
      title: 'Draft saved',
      description: `The ${status?.name || label} draft is saved locally. It does not change the public website.`,
    })
  }

  const handlePublish = () => {
    const entry = publish(pageId)
    if (!entry) return
    toast({
      type: 'success',
      title: `${entry.pageName} published`,
      description: 'Only this page was published. Other page drafts are untouched.',
    })
  }

  const handleDiscard = () => {
    discardDraft(pageId)
    toast({ type: 'success', title: 'Draft discarded', description: `The ${status?.name || label} draft was removed.` })
  }

  return (
    <div
      className={
        className ||
        'mb-6 flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-soft sm:flex-row sm:items-center sm:justify-between'
      }
    >
      <div className="flex items-start gap-3">
        <span
          className={
            pending
              ? 'mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-500'
              : 'mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500'
          }
        />
        <div>
          <p className="text-sm font-semibold text-foreground">
            {pending ? `Unpublished ${status?.name || label} draft` : `${status?.name || label} is published`}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {pending
              ? `Draft saved ${status.lastSaved ? timeAgo(status.lastSaved) : 'just now'} · Published ${status.lastPublished ? timeAgo(status.lastPublished) : 'seed version'}${status.changes.length ? ` · ${status.changes.join('; ')}` : ''}`
              : `Last published ${status?.lastPublished ? timeAgo(status.lastPublished) : 'seed version'} · Start editing to create a draft for this page`}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          to={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
        >
          <Eye className="h-3.5 w-3.5" />
          Preview draft
        </Link>
        <Button size="sm" variant="secondary" onClick={handleSave} disabled={!pending}>
          <Save className="h-3.5 w-3.5" />
          Save draft
        </Button>
        {pending ? (
          <Button size="sm" variant="secondary" onClick={handleDiscard}>
            Discard
          </Button>
        ) : null}
        <Button size="sm" onClick={handlePublish} disabled={!pending}>
          <UploadCloud className="h-3.5 w-3.5" />
          Publish {label}
        </Button>
      </div>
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
