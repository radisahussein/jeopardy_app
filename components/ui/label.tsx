import * as React from "react"

import { cn } from "@/lib/utils"

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn("block text-sm font-semibold text-fg-2 select-none", className)}
      {...props}
    />
  )
}

export { Label }
