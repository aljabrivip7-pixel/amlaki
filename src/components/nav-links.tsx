'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export interface NavItem {
  href: string;
  label: string;
  /** Pre-rendered SVG icon element (from components/icons). */
  icon: ReactNode;
  /** Optional count badge (e.g. maintenance items needing attention). */
  badge?: number;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

function isActive(pathname: string, href: string): boolean {
  if (href === '/' || href === '/admin') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Grouped navigation for the dark desktop sidebar. */
export function SidebarNav({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex-1 overflow-y-auto px-3 pb-4">
      {groups.map((group, gi) => (
        <div key={gi}>
          {group.label ? <p className="side-group">{group.label}</p> : <div className="pt-3" />}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href} className="relative">
                  <span className="side-ind" style={active ? { opacity: 1 } : undefined} />
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`side-link ${active ? 'side-link-active' : ''}`}
                  >
                    <span className={active ? 'text-bronze-400' : 'text-ink-400'}>{item.icon}</span>
                    <span className="flex-1">{item.label}</span>
                    {item.badge && item.badge > 0 ? (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-bronze-500 px-1.5 text-[11px] font-bold text-white">
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Mobile bottom tab bar — large touch targets, max 5 items. */
export function BottomNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const shown = items.slice(0, 5);
  return (
    <nav
      className="no-print fixed inset-x-0 bottom-0 z-40 grid border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      style={{ gridTemplateColumns: `repeat(${shown.length}, minmax(0, 1fr))` }}
    >
      {shown.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`relative flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-150 ${
              active ? 'text-bronze-600' : 'text-muted'
            }`}
          >
            <span className="relative">
              {item.icon}
              {item.badge && item.badge > 0 ? (
                <span className="absolute -end-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-bronze-500 px-1 text-[9px] font-bold text-white">
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              ) : null}
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
