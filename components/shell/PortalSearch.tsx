'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import {
  Search,
  X,
  Package,
  FileText,
  Users,
  ShoppingBag,
  Compass,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type SearchGroupKey = 'orders' | 'products' | 'documents' | 'buyers' | 'pages';

interface SearchResultItem {
  id: string;
  group: SearchGroupKey;
  title: string;
  subtitle?: string;
  badge?: string;
  href: string;
}

interface SearchGroup {
  key: SearchGroupKey;
  label: string;
  totalCount: number;
  items: SearchResultItem[];
  viewAllHref?: string;
}

interface QuickRoute {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  keywords: string;
}

const ADMIN_ROUTES: QuickRoute[] = [
  {
    id: 'page-admin-dashboard',
    title: 'Operations Dashboard',
    subtitle: 'KPIs, market filters & active dispatch overview',
    href: '/admin/dashboard',
    keywords: 'home overview metrics revenue kpi ghana export',
  },
  {
    id: 'page-admin-orders',
    title: 'Orders & Shipments',
    subtitle: 'Manage consignments, milestones & payments',
    href: '/admin/orders',
    keywords: 'orders shipments consignments dispatch tracking fulfillment',
  },
  {
    id: 'page-admin-payments',
    title: 'Payments & Finance Ledger',
    subtitle: 'GHS/USD revenue totals, pending proofs & Paystack ledger',
    href: '/admin/payments',
    keywords: 'payments finance ledger paystack momo receipts reconciliation ghs usd',
  },
  {
    id: 'page-admin-audit-logs',
    title: 'Audit Logs',
    subtitle: 'Immutable trail of admin, security & order actions',
    href: '/admin/audit-logs',
    keywords: 'audit logs compliance history security trail csv',
  },
  {
    id: 'page-admin-products',
    title: 'Product & Catalog Manager',
    subtitle: 'Produce SKUs, availability & portal publishing',
    href: '/admin/products',
    keywords: 'products catalog sku produce inventory commodities',
  },
  {
    id: 'page-admin-products-new',
    title: 'Add New Product',
    subtitle: 'Create a new produce listing in the catalog',
    href: '/admin/products/new',
    keywords: 'new product create sku add commodity',
  },
  {
    id: 'page-admin-buyers',
    title: 'Buyer Directory & KYC',
    subtitle: 'Review applications & manage trade accounts',
    href: '/admin/buyers',
    keywords: 'buyers kyc accounts verification clients companies customers',
  },
  {
    id: 'page-admin-content',
    title: 'Corporate Content Manager',
    subtitle: 'Update public website & CMS sections',
    href: '/admin/content',
    keywords: 'cms content landing page website hero sustainability',
  },
  {
    id: 'page-admin-notifications',
    title: 'Admin Alert Center',
    subtitle: 'Operational notifications & updates',
    href: '/admin/notifications',
    keywords: 'notifications alerts inbox messages',
  },
  {
    id: 'page-admin-settings',
    title: 'Trade Desk & Settings',
    subtitle: 'Admin team, invitations & delivery methods',
    href: '/admin/settings',
    keywords: 'settings team invite admins delivery methods logistics security',
  },
];

const BUYER_ROUTES: QuickRoute[] = [
  {
    id: 'page-buyer-dashboard',
    title: 'Dashboard',
    subtitle: 'Account overview & recent activity',
    href: '/portal/dashboard',
    keywords: 'home overview summary dashboard',
  },
  {
    id: 'page-buyer-catalog',
    title: 'Product Catalog',
    subtitle: 'Browse wholesale produce & add to order cart',
    href: '/portal/catalog',
    keywords: 'catalog products browse shop produce wholesale order',
  },
  {
    id: 'page-buyer-checkout',
    title: 'Order Cart & Checkout',
    subtitle: 'Review cart & submit a purchase order',
    href: '/portal/checkout',
    keywords: 'cart checkout submit purchase order po',
  },
  {
    id: 'page-buyer-orders',
    title: 'My Orders',
    subtitle: 'Order history, totals & payment status',
    href: '/portal/orders',
    keywords: 'orders history payments balance invoices',
  },
  {
    id: 'page-buyer-shipments',
    title: 'Active Shipments',
    subtitle: 'Live milestones, carrier & transit tracking',
    href: '/portal/shipments',
    keywords: 'shipments tracking delivery transit logistics eta',
  },
  {
    id: 'page-buyer-documents',
    title: 'My Document Vault',
    subtitle: 'Invoices, certificates, POs & shipping docs',
    href: '/portal/documents',
    keywords: 'documents vault invoices proforma phyto bill of lading packing list',
  },
  {
    id: 'page-buyer-notifications',
    title: 'Notification Center',
    subtitle: 'Order status & document alerts',
    href: '/portal/notifications',
    keywords: 'notifications alerts updates messages',
  },
  {
    id: 'page-buyer-settings',
    title: 'Account & Company Settings',
    subtitle: 'Company profile, delivery details & password',
    href: '/portal/settings',
    keywords: 'settings profile company address password account',
  },
];

const MAX_PER_DATA_GROUP = 4;
const MAX_PAGES = 3;

function tokenize(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

function matchesAllTokens(fields: Array<string | undefined | null>, tokens: string[]): boolean {
  if (tokens.length === 0) return false;
  const haystack = fields
    .filter((f): f is string => Boolean(f))
    .join(' ')
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

function usePortalSearch(onSelectExtra?: () => void) {
  const router = useRouter();
  const { user, orders, products, buyers, documents, syncFromBackend } = usePlatformStore();

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const hasTriggeredFocusSync = useRef(false);
  const isAdmin = user.role === 'admin';

  const activeBuyerId = useMemo(() => {
    if (isAdmin) return undefined;
    return user.buyerId || buyers.find((b) => b.email === user.email)?.id;
  }, [isAdmin, user.buyerId, user.email, buyers]);

  const ensureFreshData = useCallback(() => {
    const storeLooksEmpty = orders.length === 0 && products.length === 0 && documents.length === 0;
    if (!hasTriggeredFocusSync.current || storeLooksEmpty) {
      hasTriggeredFocusSync.current = true;
      Promise.resolve()
        .then(() => {
          setSyncing(true);
          return syncFromBackend();
        })
        .finally(() => setSyncing(false));
    }
  }, [orders.length, products.length, documents.length, syncFromBackend]);

  const trimmed = query.trim();
  const tokens = useMemo(() => tokenize(query), [query]);

  const groups = useMemo<SearchGroup[]>(() => {
    const routes = isAdmin ? ADMIN_ROUTES : BUYER_ROUTES;

    // Empty query: show concise quick-navigation shortcuts
    if (tokens.length === 0) {
      return [
        {
          key: 'pages',
          label: 'Quick Navigation',
          totalCount: routes.length,
          items: routes.slice(0, 5).map((r) => ({
            id: r.id,
            group: 'pages',
            title: r.title,
            subtitle: r.subtitle,
            href: r.href,
          })),
        },
      ];
    }

    const resultGroups: SearchGroup[] = [];
    const encodedQuery = encodeURIComponent(trimmed);

    // 1. Orders
    const visibleOrders = isAdmin
      ? orders
      : orders.filter((o) => !activeBuyerId || o.buyerId === activeBuyerId);

    const matchedOrders = visibleOrders.filter((o) =>
      matchesAllTokens(
        [
          o.id,
          o.product,
          o.buyerCompany,
          o.contactName,
          o.destination,
          o.country,
          o.city,
          o.region,
          o.statusLabel,
          o.paymentStatus,
          o.marketType,
          o.deliveryMethod,
          o.logistics?.trackingRef,
          o.logistics?.containerNo,
          o.logistics?.carrier,
        ],
        tokens
      )
    );

    if (matchedOrders.length > 0) {
      resultGroups.push({
        key: 'orders',
        label: 'Orders & Shipments',
        totalCount: matchedOrders.length,
        viewAllHref: isAdmin ? `/admin/orders?q=${encodedQuery}` : '/portal/orders',
        items: matchedOrders.slice(0, MAX_PER_DATA_GROUP).map((o) => ({
          id: `order-${o.id}`,
          group: 'orders',
          title: o.id,
          subtitle: isAdmin
            ? `${o.buyerCompany || o.contactName} · ${o.product}`
            : `${o.product} · ${o.city || o.destination}`,
          badge: o.statusLabel,
          href: isAdmin ? `/admin/orders/${o.id}` : `/portal/orders/${o.id}`,
        })),
      });
    }

    // 2. Products
    const visibleProducts = isAdmin
      ? products
      : products.filter((p) => p.publishedBuyer);

    const matchedProducts = visibleProducts.filter((p) =>
      matchesAllTokens(
        [
          p.name,
          p.category,
          p.processingType,
          p.packaging,
          p.availability,
          p.shortDesc,
          p.moq,
        ],
        tokens
      )
    );

    if (matchedProducts.length > 0) {
      resultGroups.push({
        key: 'products',
        label: 'Products',
        totalCount: matchedProducts.length,
        viewAllHref: isAdmin
          ? `/admin/products?q=${encodedQuery}`
          : `/portal/catalog?q=${encodedQuery}`,
        items: matchedProducts.slice(0, MAX_PER_DATA_GROUP).map((p) => ({
          id: `product-${p.id}`,
          group: 'products',
          title: p.name,
          subtitle: `${p.category}${p.packaging ? ` · ${p.packaging}` : ''}`,
          badge: p.availability,
          href: isAdmin ? `/admin/products/${p.id}/edit` : `/portal/catalog/${p.id}`,
        })),
      });
    }

    // 3. Documents
    const visibleDocs = isAdmin
      ? documents
      : documents.filter((d) => !activeBuyerId || d.buyerId === activeBuyerId);

    const matchedDocs = visibleDocs.filter((d) =>
      matchesAllTokens(
        [d.name, d.type, d.orderId, d.certificateNo, d.issuer, d.status],
        tokens
      )
    );

    if (matchedDocs.length > 0) {
      resultGroups.push({
        key: 'documents',
        label: 'Trade Documents',
        totalCount: matchedDocs.length,
        viewAllHref: isAdmin ? '/admin/orders' : `/portal/documents?q=${encodedQuery}`,
        items: matchedDocs.slice(0, MAX_PER_DATA_GROUP).map((d) => ({
          id: `doc-${d.id}`,
          group: 'documents',
          title: d.name,
          subtitle: `${d.type}${d.orderId ? ` · ${d.orderId}` : ''}`,
          badge: d.status,
          href: isAdmin
            ? d.orderId
              ? `/admin/orders/${d.orderId}`
              : '/admin/orders'
            : `/portal/documents?q=${encodeURIComponent(d.name)}`,
        })),
      });
    }

    // 4. Buyers (Admin only)
    if (isAdmin) {
      const matchedBuyers = buyers.filter((b) =>
        matchesAllTokens(
          [
            b.company,
            b.contact,
            b.email,
            b.country,
            b.city,
            b.region,
            b.port,
            b.status,
            b.buyerType,
            b.accountType,
          ],
          tokens
        )
      );

      if (matchedBuyers.length > 0) {
        resultGroups.push({
          key: 'buyers',
          label: 'Buyers & Accounts',
          totalCount: matchedBuyers.length,
          viewAllHref: `/admin/buyers?q=${encodedQuery}`,
          items: matchedBuyers.slice(0, MAX_PER_DATA_GROUP).map((b) => ({
            id: `buyer-${b.id}`,
            group: 'buyers',
            title: b.company,
            subtitle: `${b.accountType === 'individual' ? 'Individual' : b.contact} · ${b.city || b.country}`,
            badge: b.status,
            href: `/admin/buyers/${b.id}`,
          })),
        });
      }
    }

    // 5. Portal Pages
    const matchedPages = routes.filter((r) =>
      matchesAllTokens([r.title, r.subtitle, r.keywords], tokens)
    );

    if (matchedPages.length > 0) {
      resultGroups.push({
        key: 'pages',
        label: 'Portal Pages',
        totalCount: matchedPages.length,
        items: matchedPages.slice(0, MAX_PAGES).map((r) => ({
          id: r.id,
          group: 'pages',
          title: r.title,
          subtitle: r.subtitle,
          href: r.href,
        })),
      });
    }

    return resultGroups;
  }, [isAdmin, tokens, trimmed, orders, products, documents, buyers, activeBuyerId]);

  const flatItems = useMemo(
    () => groups.flatMap((g) => g.items),
    [groups]
  );

  const safeActiveIndex =
    flatItems.length === 0 ? -1 : Math.min(activeIndex, flatItems.length - 1);

  const handleSelect = useCallback(
    (href: string) => {
      setIsOpen(false);
      setQuery('');
      setActiveIndex(0);
      onSelectExtra?.();
      router.push(href);
    },
    [router, onSelectExtra]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsOpen(false);
        e.currentTarget.blur();
        return;
      }

      if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        setIsOpen(true);
        return;
      }

      if (flatItems.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % flatItems.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      } else if (e.key === 'Enter' && safeActiveIndex >= 0) {
        e.preventDefault();
        const target = flatItems[safeActiveIndex];
        if (target) {
          handleSelect(target.href);
        }
      }
    },
    [isOpen, flatItems, safeActiveIndex, handleSelect]
  );

  const placeholder = isAdmin
    ? 'Search orders, products, buyers, docs...'
    : 'Search orders, products, documents...';

  return {
    query,
    setQuery,
    trimmed,
    isOpen,
    setIsOpen,
    syncing,
    groups,
    flatItems,
    safeActiveIndex,
    setActiveIndex,
    placeholder,
    ensureFreshData,
    handleSelect,
    handleKeyDown,
  };
}

function GroupIcon({ group }: { group: SearchGroupKey }) {
  switch (group) {
    case 'orders':
      return <ShoppingBag className="w-3.5 h-3.5 text-forest shrink-0" />;
    case 'products':
      return <Package className="w-3.5 h-3.5 text-forest shrink-0" />;
    case 'documents':
      return <FileText className="w-3.5 h-3.5 text-forest shrink-0" />;
    case 'buyers':
      return <Users className="w-3.5 h-3.5 text-forest shrink-0" />;
    case 'pages':
      return <Compass className="w-3.5 h-3.5 text-ink-secondary shrink-0" />;
  }
}

interface ResultsPanelProps {
  groups: SearchGroup[];
  flatItems: SearchResultItem[];
  safeActiveIndex: number;
  trimmed: string;
  syncing: boolean;
  onSelect: (href: string) => void;
  onHoverIndex: (idx: number) => void;
  className?: string;
}

function SearchResultsPanel({
  groups,
  flatItems,
  safeActiveIndex,
  trimmed,
  syncing,
  onSelect,
  onHoverIndex,
  className,
}: ResultsPanelProps) {
  const indexById = useMemo(() => {
    const map = new Map<string, number>();
    flatItems.forEach((item, idx) => map.set(item.id, idx));
    return map;
  }, [flatItems]);

  return (
    <div
      id="portal-search-listbox"
      role="listbox"
      className={cn(
        'bg-white border border-hairline rounded shadow-lg overflow-hidden',
        className
      )}
    >
      <div className="max-h-[380px] overflow-y-auto divide-y divide-hairline">
        {groups.length === 0 ? (
          <div className="p-5 text-center space-y-1">
            <p className="text-[13px] font-medium text-ink">
              No matching records for &ldquo;{trimmed}&rdquo;
            </p>
            <p className="text-[12px] text-ink-secondary">
              Try an order ID, product name, tracking ref, document type, or portal section.
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.key} className="p-2">
              <div className="px-2 py-1 flex items-center justify-between gap-2">
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-ink-secondary">
                  {group.label}
                  {trimmed && (
                    <span className="ml-1.5 text-ink-secondary/70 font-normal">
                      ({group.totalCount})
                    </span>
                  )}
                </p>
                {trimmed && group.viewAllHref && group.totalCount > group.items.length && (
                  <Link
                    href={group.viewAllHref}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelect(group.viewAllHref!);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-forest hover:underline"
                  >
                    <span>View all {group.totalCount}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                )}
              </div>

              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const idx = indexById.get(item.id) ?? -1;
                  const isActive = idx === safeActiveIndex;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => {
                        if (idx >= 0) onHoverIndex(idx);
                      }}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelect(item.href);
                      }}
                      className={cn(
                        'flex items-center justify-between gap-2.5 px-2.5 py-2 rounded text-[13px] transition-colors',
                        isActive ? 'bg-sage/40 text-ink' : 'hover:bg-offwhite text-ink'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <GroupIcon group={item.group} />
                        <div className="min-w-0">
                          <p
                            className={cn(
                              'font-medium truncate leading-snug',
                              item.group === 'orders' ? 'text-forest' : 'text-ink'
                            )}
                          >
                            {item.title}
                          </p>
                          {item.subtitle && (
                            <p className="text-[11.5px] text-ink-secondary truncate leading-snug">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                      </div>
                      {item.badge && (
                        <span className="text-[10.5px] font-medium px-1.5 py-0.5 rounded bg-offwhite border border-hairline text-ink-secondary shrink-0 whitespace-nowrap">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer status & keyboard hint */}
      <div className="px-3 py-2 bg-offwhite/70 border-t border-hairline flex items-center justify-between text-[11px] text-ink-secondary">
        <div className="hidden sm:flex items-center gap-3">
          <span>
            <kbd className="px-1 py-0.5 rounded bg-white border border-hairline text-[10px] font-mono">
              ↑↓
            </kbd>{' '}
            Navigate
          </span>
          <span>
            <kbd className="px-1 py-0.5 rounded bg-white border border-hairline text-[10px] font-mono">
              Enter
            </kbd>{' '}
            Open
          </span>
          <span>
            <kbd className="px-1 py-0.5 rounded bg-white border border-hairline text-[10px] font-mono">
              Esc
            </kbd>{' '}
            Close
          </span>
        </div>
        <div className="flex items-center gap-1.5 ml-auto">
          {syncing ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin text-forest" />
              <span>Refreshing records...</span>
            </>
          ) : (
            <span>
              {trimmed
                ? `${flatItems.length} result${flatItems.length === 1 ? '' : 's'} shown`
                : 'Type to search records'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function DesktopPortalSearch() {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    query,
    setQuery,
    trimmed,
    isOpen,
    setIsOpen,
    syncing,
    groups,
    flatItems,
    safeActiveIndex,
    setActiveIndex,
    placeholder,
    ensureFreshData,
    handleSelect,
    handleKeyDown,
  } = usePortalSearch();

  // Click outside closes dropdown
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [setIsOpen]);

  // Global Ctrl+K / Cmd+K shortcut to focus search
  useEffect(() => {
    function handleGlobalKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        ensureFreshData();
        setIsOpen(true);
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [ensureFreshData, setIsOpen]);

  return (
    <div ref={containerRef} className="relative hidden md:block w-[240px] lg:w-[300px]">
      <Search className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveIndex(0);
          setIsOpen(true);
        }}
        onFocus={() => {
          ensureFreshData();
          setIsOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        role="combobox"
        aria-label="Global portal search"
        aria-expanded={isOpen}
        aria-controls="portal-search-listbox"
        aria-autocomplete="list"
        className="w-full bg-offwhite border border-hairline rounded pl-9 pr-14 py-1.5 text-[13px] text-ink placeholder:text-ink-secondary focus:outline-none focus:border-forest focus:bg-white transition-colors"
      />

      {query ? (
        <button
          type="button"
          onClick={() => {
            setQuery('');
            setActiveIndex(0);
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ink-secondary hover:text-ink rounded"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      ) : (
        <kbd className="hidden lg:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white border border-hairline text-[10px] font-mono text-ink-secondary absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
          Ctrl K
        </kbd>
      )}

      {isOpen && (
        <SearchResultsPanel
          groups={groups}
          flatItems={flatItems}
          safeActiveIndex={safeActiveIndex}
          trimmed={trimmed}
          syncing={syncing}
          onSelect={handleSelect}
          onHoverIndex={setActiveIndex}
          className="absolute right-0 mt-1.5 w-[390px] max-w-[calc(100vw-32px)] z-40"
        />
      )}
    </div>
  );
}

interface MobilePortalSearchProps {
  onClose: () => void;
}

export function MobilePortalSearch({ onClose }: MobilePortalSearchProps) {
  const {
    query,
    setQuery,
    trimmed,
    syncing,
    groups,
    flatItems,
    safeActiveIndex,
    setActiveIndex,
    placeholder,
    ensureFreshData,
    handleSelect,
    handleKeyDown,
  } = usePortalSearch(onClose);

  useEffect(() => {
    ensureFreshData();
  }, [ensureFreshData]);

  return (
    <div className="md:hidden absolute top-[64px] inset-x-0 bg-white border-b border-hairline p-3 shadow-md z-30">
      <div className="relative">
        <Search className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              onClose();
              return;
            }
            handleKeyDown(e);
          }}
          placeholder={placeholder}
          aria-label="Global portal search"
          className="w-full bg-offwhite border border-hairline rounded pl-9 pr-9 py-2 text-[13px] text-ink focus:outline-none focus:border-forest focus:bg-white"
        />
        <button
          type="button"
          onClick={() => {
            if (query) {
              setQuery('');
              setActiveIndex(0);
            } else {
              onClose();
            }
          }}
          aria-label={query ? 'Clear search' : 'Close search'}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-secondary hover:text-ink"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <SearchResultsPanel
        groups={groups}
        flatItems={flatItems}
        safeActiveIndex={safeActiveIndex}
        trimmed={trimmed}
        syncing={syncing}
        onSelect={handleSelect}
        onHoverIndex={setActiveIndex}
        className="mt-2"
      />
    </div>
  );
}
