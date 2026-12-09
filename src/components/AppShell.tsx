"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Box,
  Check,
  ChevronDown,
  ClipboardList,
  HelpCircle,
  LayoutGrid,
  LogOut,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  UserCheck,
} from "lucide-react";
import type { UserSummary } from "@/types/dorm";
import { getRoleLabel } from "@/lib/constants";
import type { AppNotification, NavCounts } from "@/app/api/notifications/route";
import { useAnnouncer } from "./AnnouncerProvider";
import { BrandMark } from "./BrandMark";

interface AppShellProps {
  user: UserSummary;
  demoUsers: UserSummary[];
  children: React.ReactNode;
  pageTitle: string;
  pageSubtitle?: string;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

const EMPTY_COUNTS: NavCounts = {
  borrowerActive: 0,
  ownerActions: 0,
  srQueue: 0,
  openIncidents: 0,
};

const NOTIF_CACHE_TTL_MS = 20_000;
let notifCache: {
  userId: string;
  notifications: AppNotification[];
  counts: NavCounts;
  fetchedAt: number;
} | null = null;

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function AppShell({
  user,
  demoUsers,
  children,
  pageTitle,
  pageSubtitle,
  searchQuery,
  onSearchChange,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { announce } = useAnnouncer();

  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    notifCache && notifCache.userId === user.id ? notifCache.notifications : []
  );
  const [counts, setCounts] = useState<NavCounts>(() =>
    notifCache && notifCache.userId === user.id ? notifCache.counts : EMPTY_COUNTS
  );
  const [switching, setSwitching] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [topSearch, setTopSearch] = useState(searchQuery ?? "");

  const notifPanelId = useId();
  const switcherPanelId = useId();
  const notifRef = useRef<HTMLDivElement>(null);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTopSearch(searchQuery ?? "");
  }, [searchQuery]);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const fetchNotifications = useCallback(
    async (force = false) => {
      if (
        !force &&
        notifCache &&
        notifCache.userId === user.id &&
        Date.now() - notifCache.fetchedAt < NOTIF_CACHE_TTL_MS
      ) {
        setNotifications(notifCache.notifications);
        setCounts(notifCache.counts);
        return;
      }

      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const nextNotifs: AppNotification[] = data.notifications ?? [];
          const nextCounts: NavCounts = data.counts ?? EMPTY_COUNTS;
          notifCache = {
            userId: user.id,
            notifications: nextNotifs,
            counts: nextCounts,
            fetchedAt: Date.now(),
          };
          setNotifications(nextNotifs);
          setCounts(nextCounts);
        }
      } catch {
        // ignore transient poll errors
      }
    },
    [user.id]
  );

  useEffect(() => {
    const userChanged = !notifCache || notifCache.userId !== user.id;
    void fetchNotifications(userChanged);
  }, [fetchNotifications, user.id]);

  const handleNavClick = (href: string) => {
    if (href !== pathname) {
      setPendingHref(href);
    }
  };

  // Close popovers cleanly on outside click or Escape
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (notifOpen && notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (
        switcherOpen &&
        switcherRef.current &&
        !switcherRef.current.contains(target)
      ) {
        setSwitcherOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setSwitcherOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [notifOpen, switcherOpen]);

  const isSr = user.role === "SENIOR_RESIDENT" || user.role === "ADMIN";

  const navItems = [
    { href: "/dashboard", label: "Katalog", icon: LayoutGrid, badge: 0 },
    {
      href: "/peminjaman-aktif",
      label: "Pinjaman",
      icon: ClipboardList,
      badge: counts.borrowerActive,
    },
    {
      href: "/aset-saya",
      label: "Aset Saya",
      icon: Box,
      badge: counts.ownerActions,
    },
    ...(isSr
      ? [
          {
            href: "/pos-sr",
            label: "Pos SR",
            icon: ShieldCheck,
            badge: counts.srQueue,
          },
        ]
      : []),
    { href: "/pusat-bantuan", label: "Bantuan", icon: HelpCircle, badge: 0 },
  ];

  const mobileNavItems = isSr
    ? navItems.filter((i) => i.href !== "/pusat-bantuan")
    : navItems;

  const handleSwitchDemoUser = async (nextUserId: string) => {
    setSwitcherOpen(false);
    if (!nextUserId || nextUserId === user.id) return;
    setSwitching(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoUserId: nextUserId }),
      });
      if (res.ok) {
        notifCache = null;
        const data = await res.json();
        announce(
          `Beralih ke akun ${data.user.fullName} (${getRoleLabel(
            data.user.role
          )})`,
          "info"
        );
        if (
          pathname === "/pos-sr" &&
          data.user.role !== "SENIOR_RESIDENT" &&
          data.user.role !== "ADMIN"
        ) {
          router.push("/dashboard");
        } else {
          router.refresh();
        }
      }
    } finally {
      setSwitching(false);
    }
  };

  const handleLogout = async () => {
    notifCache = null;
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const handleTopSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearchChange) {
      onSearchChange(topSearch);
    } else {
      router.push(`/dashboard?q=${encodeURIComponent(topSearch.trim())}`);
    }
  };

  return (
    <div className="min-h-dvh flex bg-[#F8FAFC] text-[#0F172A]">
      {pendingHref ? (
        <div
          aria-hidden="true"
          className="fixed top-0 inset-x-0 z-50 h-0.5 bg-[#FEE2E2] overflow-hidden"
        >
          <div className="h-full w-1/2 bg-[#ED1B24] loading-bar-sweep" />
        </div>
      ) : null}
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white shadow-lg"
      >
        Lewati ke konten utama
      </a>

      {/* Desktop Left Sidebar (>= 1024px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#E2E8F0] bg-white">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center gap-3">
          <BrandMark />
          <div className="min-w-0">
            <p className="font-bold text-base text-[#0F172A] leading-tight truncate">
              Dorm Asset
            </p>
            <p className="text-xs text-[#64748B] truncate">
              Asrama Telkom University
            </p>
          </div>
        </div>

        <nav aria-label="Menu Utama" className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pendingHref === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => handleNavClick(item.href)}
                aria-current={pathname === item.href ? "page" : undefined}
                className={`relative flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                  active
                    ? "bg-[#FEF2F2] text-[#C41230] font-semibold shadow-[inset_0_0_0_1px_#FECACA]"
                    : "text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A] hover:translate-x-0.5 motion-reduce:transform-none"
                }`}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-[#ED1B24]"
                  />
                ) : null}
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? "text-[#ED1B24]" : "text-[#64748B]"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge > 0 ? (
                  <span
                    className={`inline-flex items-center justify-center min-w-[20px] h-5 rounded-full px-1.5 text-[11px] font-bold ${
                      active
                        ? "bg-[#ED1B24] text-white"
                        : "bg-[#F1F5F9] text-[#334155]"
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E2E8F0] space-y-3 bg-[#F8FAFC]">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    isSr
                      ? "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                      : "bg-[#FEF2F2] text-[#C41230] border border-[#FECACA]"
                  }`}
                >
                  {getInitials(user.fullName)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F172A] truncate">
                    {user.fullName}
                  </p>
                  <p className="text-[11px] text-[#64748B]">NIM {user.nim}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#FFFBEB] border border-[#FDE68A] px-1.5 py-0.5 text-[11px] font-bold text-[#B45309] shrink-0">
                <Star
                  className="w-3 h-3 text-[#D97706] fill-[#D97706]"
                  aria-hidden="true"
                />
                {user.trustScore.toFixed(1)}
              </span>
            </div>

            <p className="text-xs text-[#475569]">
              {user.dormBuilding} • {user.roomNumber}
            </p>

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#F1F5F9]">
              <span className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold text-[#1E293B]">
                <UserCheck className="w-3 h-3 text-[#ED1B24]" aria-hidden="true" />
                {getRoleLabel(user.role)}
              </span>
              {user.isClearanceLocked ? (
                <span className="text-[11px] font-bold text-[#DC2626]">
                  Terkunci
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-[#059669]">
                  Clearance Aman
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Keluar Portal SSO</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/92 backdrop-blur-md">
          <div className="px-3.5 sm:px-4 lg:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
            {/* Mobile Brand + Title */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <Link
                href="/dashboard"
                className="group lg:hidden shrink-0"
                aria-label="Beranda Dorm Asset"
              >
                <BrandMark size="sm" />
              </Link>
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-bold text-[#0F172A] truncate">
                  {pageTitle}
                </p>
                {pageSubtitle ? (
                  <p className="hidden md:block text-xs text-[#64748B] truncate">
                    {pageSubtitle}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Desktop & Mobile Top Right Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* Quick Top Search on Desktop */}
              <search className="hidden md:block">
                <form
                  onSubmit={handleTopSearchSubmit}
                  className="relative flex items-center"
                >
                  <Search
                    className="w-4 h-4 text-[#64748B] absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={topSearch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTopSearch(val);
                      if (onSearchChange) onSearchChange(val);
                    }}
                    placeholder="Cari setrika, obeng, raket..."
                    aria-label="Cari barang asrama"
                    className="w-48 xl:w-64 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] pl-9 pr-3 py-1.5 text-sm text-[#0F172A] focus:bg-white"
                  />
                </form>
              </search>

              {/* Presenter Persona Switcher Dropdown */}
              <div ref={switcherRef} className="relative">
                <button
                  type="button"
                  disabled={switching}
                  onClick={() => {
                    setNotifOpen(false);
                    setSwitcherOpen((prev) => !prev);
                  }}
                  aria-expanded={switcherOpen}
                  aria-controls={switcherPanelId}
                  aria-label="Ganti akun demo aktif"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-left hover:border-[#94A3B8] hover:bg-[#F8FAFC] transition-colors"
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                      isSr
                        ? "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                        : "bg-[#FEF2F2] text-[#C41230] border border-[#FECACA]"
                    }`}
                  >
                    {getInitials(user.fullName)}
                  </span>
                  <span className="hidden sm:block min-w-0">
                    <span className="block text-xs font-bold text-[#0F172A] truncate max-w-[125px]">
                      {user.fullName}
                    </span>
                    <span className="block text-[10px] text-[#64748B] truncate max-w-[125px]">
                      {isSr ? "SR Midman" : user.dormBuilding}
                    </span>
                  </span>
                  <ChevronDown
                    className="w-3.5 h-3.5 text-[#64748B] shrink-0"
                    aria-hidden="true"
                  />
                </button>

                {switcherOpen ? (
                  <div
                    id={switcherPanelId}
                    className="popover-reveal absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-[#E2E8F0] bg-white shadow-xl z-50 overflow-hidden"
                  >
                    <div className="px-4 py-2.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                      <p className="text-xs font-bold text-[#0F172A]">
                        Ganti Peran Demo Presentasi
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        Uji alur Peminjam, Pemilik, dan Pos QC SR dalam 1 klik
                      </p>
                    </div>
                    <ul className="divide-y divide-[#F1F5F9]">
                      {demoUsers.map((u) => {
                        const isCurrent = u.id === user.id;
                        const uIsSr = u.role === "SENIOR_RESIDENT";
                        return (
                          <li key={u.id}>
                            <button
                              type="button"
                              onClick={() => handleSwitchDemoUser(u.id)}
                              className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                                isCurrent
                                  ? "bg-[#FEF2F2]/70"
                                  : "hover:bg-[#F8FAFC]"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                    uIsSr
                                      ? "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                                      : "bg-[#F1F5F9] text-[#334155] border border-[#E2E8F0]"
                                  }`}
                                >
                                  {getInitials(u.fullName)}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-[#0F172A] truncate">
                                      {u.fullName}
                                    </span>
                                    <span
                                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                        uIsSr
                                          ? "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                                          : "bg-white text-[#475569] border border-[#E2E8F0]"
                                      }`}
                                    >
                                      {uIsSr ? "SR Midman" : "Mahasiswa"}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#64748B] truncate">
                                    {u.dormBuilding} • {u.roomNumber}
                                  </p>
                                </div>
                              </div>
                              {isCurrent ? (
                                <Check
                                  className="w-4 h-4 text-[#ED1B24] shrink-0"
                                  aria-hidden="true"
                                />
                              ) : null}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
              </div>

              {/* Notifications Trigger & Dropdown */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setSwitcherOpen(false);
                    const nextOpen = !notifOpen;
                    setNotifOpen(nextOpen);
                    if (nextOpen) {
                      void fetchNotifications(true);
                    }
                  }}
                  aria-expanded={notifOpen}
                  aria-controls={notifPanelId}
                  aria-label={`Notifikasi (${notifications.length} perlu perhatian)`}
                  className="relative inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white p-2 text-[#334155] hover:bg-[#F8FAFC]"
                >
                  <Bell className="w-4 h-4" aria-hidden="true" />
                  {notifications.length > 0 ? (
                    <span className="absolute -top-1.5 -right-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] rounded-full bg-[#ED1B24] px-1 text-[10px] font-bold text-white">
                      {notifications.length}
                    </span>
                  ) : null}
                </button>

                {notifOpen ? (
                  <div
                    id={notifPanelId}
                    className="popover-reveal absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-[#E2E8F0] bg-white shadow-xl z-50 overflow-hidden"
                  >
                    <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                      <span className="text-xs font-bold text-[#0F172A]">
                        Notifikasi Sistem ({notifications.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-semibold text-[#C41230] hover:underline"
                      >
                        Tutup
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-[#64748B]">
                        Tidak ada tanggungan atau antrean aktif saat ini.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#F1F5F9] max-h-80 overflow-y-auto">
                        {notifications.map((n) => (
                          <li key={n.id}>
                            <Link
                              href={n.href}
                              onClick={() => setNotifOpen(false)}
                              className="block px-4 py-3 hover:bg-[#F8FAFC] transition-colors"
                            >
                              <p
                                className={`text-xs font-bold ${
                                  n.severity === "danger"
                                    ? "text-[#DC2626]"
                                    : n.severity === "warning"
                                    ? "text-[#B45309]"
                                    : n.severity === "success"
                                    ? "text-[#059669]"
                                    : "text-[#0F172A]"
                                }`}
                              >
                                {n.title}
                              </p>
                              <p className="text-xs text-[#475569] mt-0.5">
                                {n.detail}
                              </p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Mobile Help / Logout shortcuts */}
              {isSr ? (
                <Link
                  href="/pusat-bantuan"
                  aria-label="Pusat Bantuan"
                  className="md:hidden inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white min-w-[40px] min-h-[40px] p-2 text-[#334155] hover:bg-[#F8FAFC]"
                >
                  <HelpCircle className="w-4 h-4" aria-hidden="true" />
                </Link>
              ) : null}

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Keluar dari Portal SSO"
                className="lg:hidden inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white min-w-[40px] min-h-[40px] p-2 text-[#334155] hover:bg-[#F8FAFC]"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Tablet horizontal nav (768px..1023px) */}
          <nav
            aria-label="Navigasi Tablet"
            className="hidden md:flex lg:hidden items-center gap-1 px-4 py-2 border-t border-[#F1F5F9] bg-[#F8FAFC] overflow-x-auto"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pendingHref === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => handleNavClick(item.href)}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                    active
                      ? "bg-[#FEF2F2] text-[#C41230] border border-[#FECACA]"
                      : "text-[#475569] hover:bg-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.badge > 0 ? (
                    <span className="rounded-full bg-[#ED1B24] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </header>

        {/* Main Content */}
        <main
          id="main-content"
          className="page-reveal flex-1 px-3.5 sm:px-4 lg:px-6 py-4 sm:py-5 pb-6 max-w-7xl w-full mx-auto space-y-5"
        >
          {user.isClearanceLocked ? (
            <div
              role="alert"
              className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert
                  className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-[#DC2626]">
                    Akun Dibekukan Sementara — Status Surat Bebas Asrama Terkunci
                  </p>
                  <p className="text-xs sm:text-sm text-[#991B1B] mt-0.5">
                    Anda tidak dapat mengajukan peminjaman baru hingga laporan
                    insiden diselesaikan oleh Senior Resident di Pos Piket.
                  </p>
                </div>
              </div>
              <Link
                href="/pusat-bantuan"
                className="inline-flex items-center justify-center rounded-lg bg-[#DC2626] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] shrink-0"
              >
                Hubungi Pos SR
              </Link>
            </div>
          ) : null}

          {children}
        </main>

        <footer className="border-t border-[#E2E8F0] bg-white/70 px-4 lg:px-6 py-4 pb-24 md:pb-5 text-xs text-[#64748B]">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p>
              <strong className="text-[#0F172A]">Dorm Asset</strong> • Asrama Mahasiswa Telkom University
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>Jalur Mandiri &amp; Pos Piket SR (16.00 – 20.00 WIB)</span>
              <Link
                href="/pusat-bantuan"
                className="font-semibold text-[#C41230] hover:underline"
              >
                Pusat Bantuan
              </Link>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation (< 768px) */}
      <nav
        aria-label="Navigasi Bawah"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#E2E8F0] bg-white/95 backdrop-blur-md mobile-bottom-nav"
      >
        <ul className="grid grid-cols-4 gap-1 pt-1.5">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pendingHref === item.href;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => handleNavClick(item.href)}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={`btn-tactile relative flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 min-h-[46px] text-[11px] font-semibold transition-colors ${
                    active
                      ? "text-[#C41230] bg-[#FEF2F2]"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  <span className="relative inline-flex items-center justify-center">
                    <Icon
                      className={`w-4 h-4 ${
                        active ? "text-[#ED1B24]" : "text-[#64748B]"
                      }`}
                      aria-hidden="true"
                    />
                    {item.badge > 0 ? (
                      <span className="absolute -top-1.5 -right-2.5 inline-flex items-center justify-center min-w-[16px] h-4 rounded-full bg-[#ED1B24] px-1 text-[9px] font-bold text-white ring-2 ring-white">
                        {item.badge}
                      </span>
                    ) : null}
                  </span>
                  <span className="truncate max-w-full px-1">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
