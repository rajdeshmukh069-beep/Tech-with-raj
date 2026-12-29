import React from 'react';
import {
  BarChart3,
  BookOpen,
  LayoutDashboard,
  RotateCcw,
  Target,
  X,
} from 'lucide-react';
import { ViewId } from '../types';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  transactionCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenReset: () => void;
}

const NAV_ITEMS: { id: ViewId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'analytics', label: 'Charts & Analytics', icon: BarChart3 },
  { id: 'transactions', label: 'Transactions', icon: BookOpen },
  { id: 'budgets', label: 'Budgets', icon: Target },
];

export function Sidebar({
  activeView,
  onSelectView,
  transactionCount,
  mobileOpen,
  onCloseMobile,
  onOpenReset,
}: SidebarProps) {
  const handleSelect = (id: ViewId) => {
    onSelectView(id);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#14181F]/35 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[248px] shrink-0 flex-col border-r border-[#E0DAD0] bg-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary navigation"
      >
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between border-b border-[#E0DAD0] px-6">
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#1E3A8A] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] focus-visible:ring-offset-2 rounded"
          >
            Crumb &amp; Ledger
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#57534E] hover:bg-[#F3EFE6] hover:text-[#181615] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 px-3 py-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] focus-visible:ring-offset-1 ${
                  isActive
                    ? 'bg-[#E8EEFC] text-[#1E3A8A] font-semibold'
                    : 'text-[#44403C] hover:bg-[#F3EFE6] hover:text-[#181615]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[#1E40AF]' : 'text-[#78716C]'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.id === 'transactions' && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isActive ? 'text-[#1E3A8A]' : 'text-[#57534E]'
                    }`}
                  >
                    {transactionCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom utility area */}
        <div className="border-t border-[#E0DAD0] px-4 py-4">
          <div className="mb-3 px-2 text-xs text-[#57534E] leading-relaxed">
            Saved locally in this browser. Export CSV anytime from Transactions.
          </div>
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenReset();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#44403C] transition-colors hover:bg-[#F3EFE6] hover:text-[#181615] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF]"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>Reset sample data</span>
          </button>
        </div>
      </aside>
    </>
  );
}
