import { CalendarCheck, Grid2X2, Milk, Pill, PillBottle, ShoppingBag, TestTube } from "lucide-react";

export const appearanceIcons = {
  DATE_PRINT: CalendarCheck,
  TABLET: Pill, BLISTER: Grid2X2, BAG: ShoppingBag, BOTTLE: Milk,
  AMPOULE: TestTube, FILM_COATED_TABLET: PillBottle,
};

export const orderActionLayout = [
  "inline-flex w-full min-w-0 flex-col items-center gap-1 rounded-md p-0.5 text-center text-xs leading-tight font-semibold text-balance",
  "focus-visible:outline-2",
  "[&>span]:size-9 @min-[38rem]:p-1 @min-[38rem]:text-sm @min-[38rem]:leading-tight @min-[38rem]:[&>span]:size-10",
].join(" ");

export const orderActionClass = `${orderActionLayout} text-gray-700 hover:bg-blue-50 focus-visible:outline-blue-600`;
