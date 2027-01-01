import { useId, useRef, useState } from 'react'
import { ImagePlus, Loader2, RotateCcw, Trash2, Upload } from 'lucide-react'
import { Button } from './button'
import { Label } from './input'
import { useToast } from './toast'
import { cn, fileToDataUrl } from '../../lib/utils'

export function ImageField({
  label,
  value,
  onChange,
  hint,
  aspect = 'aspect-[16/10]',
  defaultValue = '',
  className,
}) {
  const inputRef = useRef(null)
  const inputId = useId()
  const hintId = useId()
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)

  const pickFile = () => inputRef.current?.click()

  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const dataUrl = await fileToDataUrl(file)
      onChange(dataUrl)
      toast({ type: 'success', title: 'Image updated', description: 'The new image is ready to preview.' })
    } catch (error) {
      toast({ type: 'error', title: 'Upload failed', description: error.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={cn('w-full', className)}>
      {label ? <Label htmlFor={inputId}>{label}</Label> : null}
      <div className="rounded-xl border border-border bg-surface p-2">
        <div className={cn('relative overflow-hidden rounded-lg bg-card', aspect)}>
          {value ? (
            <img src={value} alt="Selected preview" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted">
              <ImagePlus className="h-7 w-7" />
              <span className="text-xs">No image selected</span>
            </div>
          )}
          {busy ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : null}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={pickFile} disabled={busy}>
            {value ? <Upload className="h-3.5 w-3.5" /> : <ImagePlus className="h-3.5 w-3.5" />}
            {value ? 'Replace' : 'Upload image'}
          </Button>
          {value ? (
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange('')}>
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </Button>
          ) : null}
          {defaultValue && value !== defaultValue ? (
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange(defaultValue)}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          ) : null}
        </div>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/*"
          className="hidden"
          aria-label={label ? `${label} — choose image file` : 'Choose image file'}
          aria-describedby={hint ? hintId : undefined}
          onChange={handleFile}
        />
      </div>
      {hint ? (
        <p id={hintId} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
