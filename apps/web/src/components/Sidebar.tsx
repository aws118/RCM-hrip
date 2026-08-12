import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import clsx from 'clsx';

interface NavItem {
  href: string;
  label: string;
  icon: string;
  children?: NavItem[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    icon: '📊',
  },
  {
    href: '/claims',
    label: 'Claims',
    icon: '📋',
    children: [
      { href: '/claims', label: 'All Claims', icon: '📄' },
      { href: '/claims/findings', label: 'Validation Findings', icon: '🔍' },
      { href: '/claims/import', label: 'Import Claims', icon: '⬆️' },
    ],
  },
  {
    href: '/denial-prediction',
    label: 'Denial Prediction',
    icon: '⚠️',
    children: [
      { href: '/denial-prediction/queue', label: 'Prediction Queue', icon: '📑' },
      { href: '/denial-prediction/analysis', label: 'Risk Analysis', icon: '📈' },
    ],
  },
  {
    href: '/workbench',
    label: 'RCM Workbench',
    icon: '🛠️',
    children: [
      { href: '/workbench/queue', label: 'Work Queue', icon: '📑' },
      { href: '/workbench/approvals', label: 'Approvals', icon: '✓' },
      { href: '/workbench/assignments', label: 'Assignments', icon: '👥' },
    ],
  },
  {
    href: '/leakage',
    label: 'Revenue Leakage',
    icon: '💰',
    children: [
      { href: '/leakage/detection', label: 'Detection', icon: '🔍' },
      { href: '/leakage/recovery', label: 'Recovery', icon: '💵' },
    ],
  },
  {
    href: '/analytics',
    label: 'Intelligence',
    icon: '🧠',
    children: [
      { href: '/analytics/metrics', label: 'Metrics', icon: '📊' },
      { href: '/analytics/insights', label: 'Insights', icon: '💡' },
      { href: '/analytics/forecasts', label: 'Forecasts', icon: '🔮' },
    ],
  },
];

export const Sidebar: React.FC = () => {
  const router = useRouter();
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const toggleExpand = (href: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(href)) {
      newExpanded.delete(href);
    } else {
      newExpanded.add(href);
    }
    setExpandedItems(newExpanded);
  };

  const isActive = (href: string) => router.pathname === href || router.pathname.startsWith(href + '/');

  const renderNavItem = (item: NavItem, level = 0) => {
    const isExpanded = expandedItems.has(item.href);
    const active = isActive(item.href);

    return (
      <div key={item.href}>
        <div
          className={clsx(
            'flex items-center justify-between px-4 py-2 cursor-pointer transition-colors',
            level === 0 && 'ml-0',
            level > 0 && 'ml-4',
            active ? 'bg-blue-100 text-blue-900 font-semibold' : 'hover:bg-gray-100'
          )}
        >
          <Link href={item.href} className="flex items-center flex-1">
            <span className="mr-3">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
          {item.children && (
            <button
              onClick={() => toggleExpand(item.href)}
              className="ml-2 text-gray-600 hover:text-gray-900"
            >
              {isExpanded ? '▼' : '▶'}
            </button>
          )}
        </div>
        {item.children && isExpanded && (
          <div className="bg-gray-50">
            {item.children.map((child) => renderNavItem(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className="w-64 bg-white border-r border-gray-200 min-h-screen">
      <div className="py-6 px-4 border-b border-gray-200">
        <h2 className="text-xl font-bold text-blue-600">HRIP</h2>
        <p className="text-xs text-gray-600 mt-1">Healthcare Revenue Intelligence</p>
      </div>
      <nav className="flex-1 py-4">
        {NAV_ITEMS.map((item) => renderNavItem(item))}
      </nav>
    </aside>
  );
};
