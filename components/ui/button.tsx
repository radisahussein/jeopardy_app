import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// A busy button (aria-busy) keeps its colours while it is disabled; only an unavailable one turns to ink.
const buttonClasses = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-transparent font-bold whitespace-nowrap select-none transition-[transform,background-color,border-color,color] duration-150 ease-out motion-safe:active:scale-[0.97] disabled:pointer-events-none disabled:not-aria-busy:border-line disabled:not-aria-busy:bg-ink-850 disabled:not-aria-busy:text-fg-off [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary: "bg-gold text-on-gold hover:bg-gold-hover",
        secondary: "border-line-strong bg-ink-800 text-fg hover:bg-ink-700",
        ghost: "text-fg-2 hover:bg-ink-800 hover:text-fg",
        danger: "bg-incorrect-fill text-fg hover:bg-incorrect-fill-hover",
        correct: "bg-correct-fill text-fg hover:bg-correct-fill-hover",
      },
      size: {
        default: "h-10 px-4 text-sm pointer-coarse:h-12 pointer-coarse:text-base",
        // Dense editor and run-panel controls that predate the touch and default sizes.
        sm: "h-8 px-3 text-sm",
        touch: "h-12 px-5 text-base",
        verdict: "h-16 px-6 text-lg",
        icon: "size-10 pointer-coarse:size-12",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
)

/**
 * Classes for a link that looks like a button. cva only joins strings, so this runs them through cn():
 * without it the base's transparent border and a variant's border colour would both apply.
 */
function buttonVariants(props?: Parameters<typeof buttonClasses>[0]) {
  return cn(buttonClasses(props))
}

function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonClasses>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonClasses({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
