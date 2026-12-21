"use client"

import { useState } from "react"
import { AlertDialog } from "@base-ui/react/alert-dialog"

import { Button } from "@/components/ui/button"
import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

type Ask = {
  title: string
  description?: string
  confirm: string
  cancel?: string
  variant?: "danger" | "primary"
  onConfirm: () => void
}

/**
 * A question that needs an answer before something hard to undo: confirm(ask) opens it, and the element goes
 * anywhere in the caller's tree. The question stays set after it closes, so its words do not vanish mid-fade.
 */
export function useConfirm() {
  const [ask, setAsk] = useState<Ask | null>(null)
  const [open, setOpen] = useState(false)

  const element = (
    <AlertDialog.Root open={open} onOpenChange={setOpen}>
      {ask && (
        <DialogContent showCloseButton={false}>
          <DialogHeader className="pr-0">
            <DialogTitle>{ask.title}</DialogTitle>
            {ask.description && <DialogDescription>{ask.description}</DialogDescription>}
          </DialogHeader>
          <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <AlertDialog.Close render={<Button variant="secondary" />}>{ask.cancel ?? "Cancel"}</AlertDialog.Close>
            <Button
              variant={ask.variant ?? "danger"}
              onClick={() => {
                setOpen(false)
                ask.onConfirm()
              }}
            >
              {ask.confirm}
            </Button>
          </div>
        </DialogContent>
      )}
    </AlertDialog.Root>
  )

  return [
    (next: Ask) => {
      setAsk(next)
      setOpen(true)
    },
    element,
  ] as const
}
