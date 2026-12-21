import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

// Text stays at 16px on every screen: below that, iOS zooms into the field.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-md pointer-coarse:h-12 border border-line-strong bg-ink-800 px-3 text-base font-medium text-fg transition-[border-color] duration-150 ease-out placeholder:font-normal placeholder:text-fg-3 focus-visible:border-gold focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:border-line disabled:bg-ink-850 disabled:text-fg-off aria-invalid:border-incorrect file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-semibold file:text-fg",
        className
      )}
      {...props}
    />
  )
}

export { Input }
