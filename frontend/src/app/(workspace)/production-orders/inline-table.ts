export const inlineTableClass = [
  "w-full text-left text-sm",
  "[&_tr]:border-gray-200 [&_thead_tr]:border-b [&_tbody_tr:not(:last-child)]:border-b",
  "[&_th]:h-10 [&_th]:whitespace-nowrap [&_th]:font-medium",
  "[&_th]:px-2 [&_td]:p-2 [&_th]:align-middle [&_td]:align-middle",
  "[&_th:not(:last-child)]:border-r [&_td:not(:last-child)]:border-r",
  "[&_th]:border-gray-200 [&_td]:border-gray-200",
  "[&_tbody_tr:hover]:bg-gray-50 [&_tbody_tr:focus-within]:bg-gray-50",
].join(" ");
