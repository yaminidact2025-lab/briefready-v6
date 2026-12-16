import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", {
  variants: {
    tone: {
      CONFIRMED: "bg-green-100 text-green-800",
      UNCLEAR: "bg-amber-100 text-amber-900",
      MISSING: "bg-red-100 text-red-800",
      neutral: "bg-slate-100 text-slate-700",
      info: "bg-blue-100 text-blue-800",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ className, tone, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
