import {
  CalendarClock,
  FolderOpen,
  FolderSymlink,
  Gauge,
  KeyRound,
  LogOut,
  Menu,
  Monitor,
  Moon,
  ScrollText,
  Search,
  Settings2,
  Sun,
  Trash2,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { ROLE_LABEL, unitTitle, useSession, type Role } from "../lib/session";
import { useTheme, type ThemeChoice } from "../lib/theme";
import { Mosaic } from "./Mosaic";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles?: Role[];
}

const CITY_ROLES: Role[] = ["qtht", "can_bo_tp"];
const ADMIN_ROLES: Role[] = ["qtht", "qt_don_vi"];

/** Thanh bên theo vai trò. Mục nào chưa làm xong hiển thị trang "đang xây dựng". */
export const NAV: { group?: string; items: NavItem[] }[] = [
  {
    items: [
      { to: "/tong-quan", label: "Tổng quan", icon: Gauge, roles: CITY_ROLES },
      { to: "/tep", label: "Tệp của đơn vị", icon: FolderOpen },
      { to: "/van-ban-tp", label: "Văn bản TP", icon: ScrollText },
      { to: "/duoc-chia-se", label: "Được chia sẻ", icon: FolderSymlink },
      { to: "/dot-nop", label: "Đợt nộp", icon: CalendarClock },
      { to: "/thung-rac", label: "Thùng rác", icon: Trash2, roles: ADMIN_ROLES },
    ],
  },
  {
    group: "Quản trị",
    items: [
      { to: "/quan-tri/tai-khoan", label: "Tài khoản", icon: Users, roles: ADMIN_ROLES },
      { to: "/quan-tri/he-thong", label: "Hệ thống", icon: Settings2, roles: ["qtht"] },
    ],
  },
];

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { me } = useSession();
  if (!me) return null;
  return (
    <nav className="flex h-full flex-col gap-6 px-3 py-5" aria-label="Điều hướng chính">
      <div className="flex items-center gap-3 px-2">
        <span className="rounded-lg bg-brand px-2 py-1.5">
          <Mosaic className="h-5 w-auto shrink-0 [&_.tile]:[animation:none]" />
        </span>
      </div>
      <div className="px-2">
        <p className="text-[15px] font-semibold leading-snug">Kho dữ liệu số Hà Nội</p>
        <p className="mt-0.5 text-[13px] text-ink-3">{unitTitle(me.unit)}</p>
      </div>
      {NAV.map((section, i) => {
        const items = section.items.filter((it) => !it.roles || it.roles.includes(me.role));
        if (!items.length) return null;
        return (
          <div key={i}>
            {section.group && <p className="mb-1.5 px-2 text-[13px] font-medium text-ink-3">{section.group}</p>}
            <ul className="space-y-0.5">
              {items.map((it) => (
                <li key={it.to}>
                  <NavLink
                    to={it.to}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex h-9 items-center gap-3 rounded-lg px-2 text-[15px] transition-colors ${
                        isActive ? "bg-action-soft font-medium text-ink" : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                      }`
                    }
                  >
                    <it.icon className="size-[18px] shrink-0" aria-hidden />
                    {it.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

const THEMES: { value: ThemeChoice; label: string; icon: LucideIcon }[] = [
  { value: "light", label: "Sáng", icon: Sun },
  { value: "dark", label: "Tối", icon: Moon },
  { value: "system", label: "Theo máy", icon: Monitor },
];

function ThemeSwitch() {
  const { choice, setChoice } = useTheme();
  return (
    <div role="radiogroup" aria-label="Giao diện" className="flex rounded-lg border border-line bg-surface p-0.5">
      {THEMES.map((t) => (
        <button
          key={t.value}
          role="radio"
          aria-checked={choice === t.value}
          title={t.label}
          onClick={() => setChoice(t.value)}
          className={`flex size-8 items-center justify-center rounded-md ${
            choice === t.value ? "bg-surface-2 text-ink" : "text-ink-3 hover:text-ink"
          }`}
        >
          <t.icon className="size-4" aria-hidden />
          <span className="sr-only">{t.label}</span>
        </button>
      ))}
    </div>
  );
}

function AccountMenu() {
  const { me, logout } = useSession();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  if (!me) return null;
  const initials = me.fullName
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 hover:bg-surface-2"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-brand text-[13px] font-semibold text-brand-ink">
          {initials}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block text-sm font-medium leading-tight">{me.fullName}</span>
          <span className="block text-[12px] leading-tight text-ink-3">{ROLE_LABEL[me.role]}</span>
        </span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-30 w-64 rounded-xl border border-line bg-surface p-1.5 shadow-lg shadow-black/5">
          <div className="px-2.5 pb-2 pt-1.5">
            <p className="text-sm font-medium">{me.fullName}</p>
            <p className="text-[13px] text-ink-3">{me.username}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          {[
            { label: "Đổi mật khẩu", icon: KeyRound, run: () => navigate("/doi-mat-khau") },
            { label: "Đăng xuất", icon: LogOut, run: () => void logout() },
            { label: "Đăng xuất mọi thiết bị", icon: LogOut, run: () => void logout(true) },
          ].map((it) => (
            <button
              key={it.label}
              role="menuitem"
              onClick={() => {
                setOpen(false);
                it.run();
              }}
              className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-ink-2 hover:bg-surface-2 hover:text-ink"
            >
              <it.icon className="size-4" aria-hidden />
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function AppShell() {
  const [drawer, setDrawer] = useState(false);
  const location = useLocation();
  useEffect(() => setDrawer(false), [location.pathname]);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh border-r border-line bg-surface lg:block">
        <Sidebar />
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setDrawer(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] bg-surface shadow-xl">
            <button
              onClick={() => setDrawer(false)}
              aria-label="Đóng menu"
              className="absolute right-2 top-3 flex size-9 items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2"
            >
              <X className="size-5" />
            </button>
            <Sidebar onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur sm:px-6">
          <button
            onClick={() => setDrawer(true)}
            aria-label="Mở menu"
            className="flex size-9 items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2 lg:hidden"
          >
            <Menu className="size-5" />
          </button>
          <label className="relative hidden max-w-md flex-1 md:block">
            <span className="sr-only">Tìm tệp, thư mục</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
            <input
              type="search"
              disabled
              placeholder="Tìm tệp, thư mục (sắp có)"
              className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm placeholder:text-ink-3 disabled:opacity-70"
            />
          </label>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <ThemeSwitch />
            <AccountMenu />
          </div>
        </header>
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
