import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * An on/off switch built on a native checkbox with role="switch", so a wrapping <label> names it and Space
 * toggles it without any script.
 */
function Switch({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return (
    <span className={cn("relative inline-flex h-6 w-11 shrink-0", className)}>
      <input
        type="checkbox"
        role="switch"
        className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-full border border-line-strong bg-ink-800 transition-[background-color,border-color] duration-150 ease-out checked:border-gold checked:bg-gold disabled:cursor-not-allowed disabled:border-line disabled:bg-ink-850"
        {...props}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute top-1 left-1 size-4 rounded-full bg-fg-2 transition-[transform,background-color] duration-150 ease-out peer-checked:translate-x-5 peer-checked:bg-on-gold"
      />
    </span>
  )
}

export { Switch }
