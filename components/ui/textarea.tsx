import * as React from "react"

import { cn } from "@/lib/utils"

// Matches Input: 16px text, so iOS does not zoom into the field.
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "w-full min-w-0 resize-y rounded-md border border-line-strong bg-ink-800 px-3 py-2 text-base font-medium text-fg transition-[border-color] duration-150 ease-out placeholder:font-normal placeholder:text-fg-3 focus-visible:border-gold focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:border-line disabled:bg-ink-850 disabled:text-fg-off aria-invalid:border-incorrect",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
