import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { Dialog } from './dialog'
import { Button } from './button'

const ConfirmContext = createContext(null)

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null)

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        setState({
          title: options?.title || 'Are you sure?',
          description: options?.description || 'This action cannot be undone.',
          confirmLabel: options?.confirmLabel || 'Confirm',
          cancelLabel: options?.cancelLabel || 'Cancel',
          destructive: options?.destructive ?? true,
          icon: options?.icon,
          resolve,
        })
      }),
    [],
  )

  const close = useCallback(
    (result) => {
      setState((prev) => {
        prev?.resolve(result)
        return null
      })
    },
    [],
  )

  const value = useMemo(() => ({ confirm }), [confirm])
  const Icon = state?.icon || (state?.destructive ? Trash2 : AlertTriangle)

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <Dialog
        open={Boolean(state)}
        onOpenChange={(open) => {
          if (!open) close(false)
        }}
        title={state?.title}
        size="sm"
        showClose={false}
        footer={
          <>
            <Button variant="secondary" onClick={() => close(false)}>
              {state?.cancelLabel}
            </Button>
            <Button
              variant={state?.destructive ? 'destructive' : 'default'}
              onClick={() => close(true)}
            >
              <Icon className="h-4 w-4" />
              {state?.confirmLabel}
            </Button>
          </>
        }
      >
        <div className="flex gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Icon className="h-5 w-5" />
          </div>
          <p className="pt-1 text-sm leading-6 text-muted">{state?.description}</p>
        </div>
      </Dialog>
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider')
  return ctx.confirm
}
