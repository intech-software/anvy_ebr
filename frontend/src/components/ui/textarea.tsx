import type { ComponentProps } from "react";
import { twMerge } from "tailwind-merge";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={twMerge(
        "min-h-16 w-full min-w-0 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20 disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
