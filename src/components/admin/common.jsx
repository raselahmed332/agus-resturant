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

export function PublishBar({ label = 'Changes', previewHref = '/?preview=draft', className }) {
  const { hasDraft, saveDraft, publish, meta, draft } = useStore()
  const { toast } = useToast()

  const handleSave = () => {
    saveDraft()
    toast({
      type: 'success',
      title: 'Draft saved',
      description: 'Your draft is saved locally. Publish it when you are ready.',
    })
  }

  const handlePublish = () => {
    publish()
    toast({
      type: 'success',
      title: 'Published successfully',
      description: 'The customer website now shows your latest changes.',
    })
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
            hasDraft
              ? 'mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-500'
              : 'mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500'
          }
        />
        <div>
          <p className="text-sm font-semibold text-foreground">
            {hasDraft ? 'Unpublished draft changes' : 'All published changes are live'}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {hasDraft
              ? `Draft saved ${meta.lastSaved ? timeAgo(meta.lastSaved) : 'just now'} · Published ${meta.lastPublished ? timeAgo(meta.lastPublished) : 'not yet'}`
              : `Last published ${meta.lastPublished ? timeAgo(meta.lastPublished) : 'recently'}`}
            {draft ? '' : ' · Start editing to create a draft'}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          to={previewHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
        >
          <Eye className="h-3.5 w-3.5" />
          Preview draft
        </Link>
        <Button size="sm" variant="secondary" onClick={handleSave} disabled={!hasDraft}>
          <Save className="h-3.5 w-3.5" />
          Save draft
        </Button>
        <Button size="sm" onClick={handlePublish} disabled={!hasDraft}>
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
