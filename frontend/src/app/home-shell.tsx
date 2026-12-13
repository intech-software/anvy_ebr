"use client";

import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Bell, Boxes, ClipboardList, History, House, Info, LogOut, Settings, Unplug, User, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useState, type ReactNode } from "react";
import { MdDehaze } from "react-icons/md";
import { toast } from "sonner";
import { UserAvatar } from "@/components/user-avatar";
import type { SessionUser } from "@/lib/auth";
import { isSearchableMenu, menuSearch, type SearchableMenu } from "@/lib/menu-search";
import { resolveSettingsSection, settingsSections } from "@/lib/settings-navigation";
import { version } from "../../package.json";
import { logout } from "./home-actions";
import { MenuSearchInput } from "./menu-search-input";

const workspaceSections = [
  { name: "Danh sách lô", icon: Boxes, href: "/" },
  { name: "Danh mục hàng hoá", icon: ClipboardList, href: "/items" },
  { name: "Lịch sử kết nối", icon: Unplug, href: "/connection-history" },
  { name: "Lịch sử thay đổi", icon: History, href: "/audit-logs" },
  { name: "About", icon: Info, href: "/about" },
];

const iconButton =
  "grid size-9 shrink-0 place-items-center rounded-full text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const dropdownPanel =
  "z-30 min-w-44 rounded-md border border-gray-200 bg-white p-1 text-sm shadow-md";

export function HomeShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const inSettings = pathname === "/setting";
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [keywords, setKeywords] = useState<Partial<Record<SearchableMenu, string>>>({});
  const rememberKeyword = useCallback((path: SearchableMenu, keyword: string) => {
    setKeywords((previous) => previous[path] === keyword ? previous : { ...previous, [path]: keyword });
  }, []);
  const displayName = user.name ?? user.username;
  const subtitle = [user.position, user.department].filter(Boolean).join(" · ");
  const closeMobileMenu = () => setMobileOpen(false);

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-[60px] shrink-0 items-center justify-between gap-2 border-b border-gray-200 bg-white px-2 sm:px-4">
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            aria-label="Menu điều hướng"
            aria-controls="home-sidebar"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(!mobileOpen)}
            className={`${iconButton} md:hidden`}
          >
            <MdDehaze size={22} />
          </button>
          <button
            type="button"
            aria-label="Menu điều hướng"
            aria-controls="home-sidebar"
            aria-expanded={desktopOpen}
            onClick={() => setDesktopOpen(!desktopOpen)}
            className={`${iconButton} hidden md:grid`}
          >
            <MdDehaze size={22} />
          </button>
          <Link href="/" aria-label="Trang chủ" title="Trang chủ" onClick={closeMobileMenu} className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
            <Image src="/brand/logo_anvy.svg" alt="Logo Anvy" width={470} height={568} className="h-5 w-auto" />
          </Link>
          <h1 className={`text-base ${inSettings ? "sr-only md:not-sr-only" : "hidden md:block"}`}>{inSettings ? "CÀI ĐẶT" : "HỒ SƠ LÔ"}</h1>
        </div>

        <div className="flex min-w-0 items-center gap-1 sm:gap-3">
          {inSettings ? (
            <Suspense>
              <SettingsSearch />
            </Suspense>
          ) : isSearchableMenu(pathname) && (
            <Suspense>
              <MenuSearchInput key={pathname} path={pathname} onKeyword={rememberKeyword} />
            </Suspense>
          )}
          <Dropdown.Root>
            <Dropdown.Trigger aria-label="Thông báo" className={iconButton}>
              <Bell size={20} />
            </Dropdown.Trigger>
            <Dropdown.Portal>
              <Dropdown.Content align="end" sideOffset={8} className={dropdownPanel}>
                <Dropdown.Label className="px-3 py-2 font-medium">
                  Thông báo
                </Dropdown.Label>
                <p className="border-t border-gray-100 px-3 py-3 text-gray-600">
                  Chưa có thông báo
                </p>
              </Dropdown.Content>
            </Dropdown.Portal>
          </Dropdown.Root>
          <Dropdown.Root>
            <Dropdown.Trigger
              aria-label={`Tài khoản ${displayName}`}
              className="flex shrink-0 items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <span className="hidden max-w-52 flex-col items-end text-right md:flex">
                <span className="max-w-full truncate text-base leading-5 font-bold text-gray-900">
                  {displayName}
                </span>
                <span className="max-w-full truncate text-xs leading-4 text-gray-500">
                  {subtitle}
                </span>
              </span>
              <UserAvatar user={user} className="size-9 text-sm" />
            </Dropdown.Trigger>
            <Dropdown.Portal>
              <Dropdown.Content align="end" sideOffset={8} className={dropdownPanel}>
                <Dropdown.Item asChild>
                  <Link
                    href={inSettings ? "/" : "/setting"}
                    onClick={closeMobileMenu}
                    className="flex cursor-pointer items-center gap-2 rounded px-3 py-2 outline-none data-highlighted:bg-blue-50"
                  >
                    {inSettings ? <House aria-hidden="true" size={16} /> : <Settings aria-hidden="true" size={16} />}
                    {inSettings ? "Về trang chủ" : "Cài đặt"}
                  </Link>
                </Dropdown.Item>
                <Dropdown.Item asChild>
                  <Link
                    href="/profile"
                    className="flex cursor-pointer items-center gap-2 rounded px-3 py-2 outline-none data-highlighted:bg-blue-50"
                  >
                    <User aria-hidden="true" size={16} />
                    Hồ sơ cá nhân
                  </Link>
                </Dropdown.Item>
                <Dropdown.Item
                  onSelect={async () => {
                    await logout();
                    toast.success("Đã đăng xuất.");
                    router.replace("/login");
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded px-3 py-2 outline-none data-highlighted:bg-blue-50"
                >
                  <LogOut size={16} />
                  Đăng xuất
                </Dropdown.Item>
              </Dropdown.Content>
            </Dropdown.Portal>
          </Dropdown.Root>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <button
          type="button"
          aria-label="Đóng menu điều hướng"
          onClick={() => setMobileOpen(false)}
          className={`absolute inset-0 z-10 bg-slate-900/20 transition-[opacity,visibility] duration-300 ease-in-out motion-reduce:transition-none md:hidden ${mobileOpen ? "visible opacity-100" : "pointer-events-none invisible opacity-0"}`}
        />
        <aside
          id="home-sidebar"
          className={`absolute inset-y-0 left-0 z-20 flex shrink-0 flex-col overflow-x-hidden overflow-y-auto border-gray-200 bg-white transition-[width,visibility] duration-300 ease-in-out motion-reduce:transition-none md:pointer-events-auto md:visible md:static md:border-r ${mobileOpen ? "visible w-64" : "pointer-events-none invisible w-0"} ${desktopOpen ? "md:w-64" : "md:w-20"}`}
        >
          {inSettings ? (
            <Suspense fallback={<SidebarMenu label="Các mục cài đặt" items={settingsSections} desktopOpen={desktopOpen} onNavigate={closeMobileMenu} />}>
              <SettingsSidebar desktopOpen={desktopOpen} onNavigate={closeMobileMenu} />
            </Suspense>
          ) : (
            <SidebarMenu label="Nghiệp vụ EBR" items={workspaceSections} activeHref={pathname} desktopOpen={desktopOpen} onNavigate={closeMobileMenu} keywords={keywords} />
          )}
          <Link
            href="/versions"
            aria-current={pathname === "/versions" ? "page" : undefined}
            title="Quản lý phiên bản"
            onClick={() => setMobileOpen(false)}
            className={`mx-2 mb-2 mt-auto min-w-60 rounded-md p-2 text-center text-xs hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600 md:min-w-0 ${pathname === "/versions" ? "bg-blue-100 text-blue-700" : "text-gray-500"}`}
          >
            Phiên bản {version}
          </Link>
        </aside>
        <main className="min-w-0 flex-1 overflow-auto bg-blue-50">
          {children}
        </main>
      </div>
    </div>
  );
}

type SidebarControls = { desktopOpen: boolean; onNavigate: () => void };

function useActiveSettingsSection() {
  const sections = useSearchParams().getAll("section");
  return resolveSettingsSection(sections.length === 1 ? sections[0] : sections);
}

function SettingsSearch() {
  const active = useActiveSettingsSection();
  return <MenuSearchInput key={active.key} path="/setting" placeholder={`Tìm ${active.name.toLocaleLowerCase("vi")}`} />;
}

function SettingsSidebar(controls: SidebarControls) {
  const active = useActiveSettingsSection();
  return <SidebarMenu {...controls} label="Các mục cài đặt" items={settingsSections} activeHref={active.href} />;
}

function SidebarMenu({ label, items, activeHref, desktopOpen, onNavigate, keywords }: SidebarControls & {
  label: string;
  items: readonly { name: string; icon: LucideIcon; href: string }[];
  activeHref?: string;
  keywords?: Partial<Record<SearchableMenu, string>>;
}) {
  const row = `flex min-h-9 w-full items-center gap-2 overflow-hidden border-b border-gray-200 px-3 py-2 text-left text-sm font-normal text-gray-800 transition-[padding,background-color,color] duration-300 ease-in-out hover:bg-blue-50 motion-reduce:transition-none ${desktopOpen ? "" : "md:pl-[22px]"}`;
  return (
    <nav aria-label={label} className="min-w-64 p-2 md:min-w-0">
      <ul>
        {items.map(({ name, icon: Icon, href }) => {
          const keyword = isSearchableMenu(href) ? keywords?.[href] : undefined;
          const target = keyword && isSearchableMenu(href)
            ? `${href}?${new URLSearchParams({ [menuSearch[href].parameter]: keyword })}`
            : href;
          const active = activeHref === href;
          return (
            <li key={href}>
              <Link href={target} aria-current={active ? "page" : undefined} title={name} onClick={onNavigate} className={`${row} ${active ? "bg-blue-100" : ""}`}>
                <Icon aria-hidden="true" size={20} strokeWidth={2} className="size-5 shrink-0" />
                <span className={`shrink-0 whitespace-nowrap transition-opacity duration-300 ease-in-out motion-reduce:transition-none ${desktopOpen ? "" : "md:opacity-0"}`}>{name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
