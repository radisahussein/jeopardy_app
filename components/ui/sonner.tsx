"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      icons={{
        success: <CircleCheckIcon className="size-4 text-correct" />,
        info: <InfoIcon className="size-4 text-fg-2" />,
        warning: <TriangleAlertIcon className="size-4 text-gold" />,
        error: <OctagonXIcon className="size-4 text-incorrect" />,
        loading: <Loader2Icon className="size-4 animate-spin text-fg-2" />,
      }}
      // Sonner ships its own font stack, size and shadow: the inline font and the ! classes outrank its stylesheet.
      style={
        {
          "--normal-bg": "var(--card)",
          "--normal-text": "var(--foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "calc(var(--radius) * 1.4)",
          fontFamily: "var(--font-chakra), ui-sans-serif, system-ui, sans-serif",
        } as React.CSSProperties
      }
      toastOptions={{ classNames: { toast: "shadow-float! text-sm!" } }}
      {...props}
    />
  )
}

export { Toaster }
