"use client";

import { CircleCheck, Info, LoaderCircle, OctagonX, TriangleAlert } from "lucide-react";
import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      position="top-right"
      containerAriaLabel="Thông báo"
      icons={{
        success: <CircleCheck className="size-4 text-green-600" />,
        info: <Info className="size-4 text-blue-600" />,
        warning: <TriangleAlert className="size-4 text-amber-600" />,
        error: <OctagonX className="size-4 text-red-600" />,
        loading: <LoaderCircle className="size-4 animate-spin text-gray-500" />,
      }}
    />
  );
}
