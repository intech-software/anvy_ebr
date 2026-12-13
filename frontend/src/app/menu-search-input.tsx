"use client";

import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSWRConfig } from "swr";
import { Input } from "@/components/ui/input";
import { menuKeyword, menuSearch, type SearchableMenu } from "@/lib/menu-search";
import { clearSettingsDetail, hasSettingsDetail } from "@/lib/settings-navigation";

export function MenuSearchInput({ path, onKeyword, placeholder = "Tìm kiếm" }: {
  path: SearchableMenu;
  onKeyword?: (path: SearchableMenu, keyword: string) => void;
  placeholder?: string;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const input = useRef<HTMLInputElement>(null);
  const { parameter, limit } = menuSearch[path];
  const keyword = menuKeyword(params.get(parameter), limit);
  const [draft, setDraft] = useState(keyword);
  const [previousKeyword, setPreviousKeyword] = useState(keyword);
  const [submitted, setSubmitted] = useState<string | null>(null);

  if (previousKeyword !== keyword) {
    setPreviousKeyword(keyword);
    if (submitted !== keyword) setDraft(keyword);
    setSubmitted(null);
  }

  useEffect(() => {
    onKeyword?.(path, keyword);
  }, [keyword, onKeyword, path]);

  const search = useCallback((value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(parameter, value);
    else next.delete(parameter);
    next.delete("page");
    if (path === "/setting") clearSettingsDetail(next);
    setSubmitted(value);
    router.replace(next.size ? `${path}?${next}` : path, { scroll: false });
  }, [parameter, params, path, router]);

  useEffect(() => {
    const value = menuKeyword(draft, limit);
    if (value === keyword || value === submitted) return;
    const timer = window.setTimeout(() => search(value), 1_000);
    return () => window.clearTimeout(timer);
  }, [draft, keyword, limit, search, submitted]);

  return (
    <form role="search" className="group relative h-9 w-9 min-w-0 transition-[width] duration-300 ease-in-out focus-within:w-40 motion-reduce:transition-none md:w-40 md:focus-within:w-100"
      onSubmit={(event) => {
        event.preventDefault();
        const value = menuKeyword(draft, limit);
        if (value !== keyword || (path === "/setting" && hasSettingsDetail(params))) {
          search(value);
        } else if (path === "/connection-history") {
          void mutate((key) => typeof key === "string" && key.startsWith("/api/connection-history?")).catch(() => null);
        } else {
          router.refresh();
        }
        input.current?.focus();
      }}
    >
      <Input ref={input} type="text" aria-label={placeholder} placeholder={placeholder} maxLength={limit}
        value={draft} onChange={(event) => setDraft(event.target.value)}
        className="size-full min-w-0 rounded-full border-gray-200 pl-3 pr-9 text-transparent placeholder:text-transparent focus-visible:border-blue-600 focus-visible:ring-0 group-focus-within:text-gray-900 group-focus-within:placeholder:text-gray-500 md:text-gray-900 md:placeholder:text-gray-500"
      />
      <button type="submit" aria-label="Áp dụng tìm kiếm"
        className="absolute inset-y-0 right-0 grid w-9 place-items-center rounded-full text-gray-500 hover:text-gray-700 focus-visible:outline-2 focus-visible:outline-blue-600">
        <Search aria-hidden="true" className="size-4" />
      </button>
    </form>
  );
}
