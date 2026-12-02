'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { Badge } from '@/components/ui/Badge';
import {
  ArrowRight,
  Users,
  ShieldAlert,
  CheckCircle,
  PauseCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';

function AdminBuyersContent({ initialQuery }: { initialQuery: string }) {
  const { buyers, orders, syncFromBackend } = usePlatformStore();
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [marketFilter, setMarketFilter] = useState<'ALL' | 'domestic' | 'international'>('ALL');
  const [accountTypeFilter, setAccountTypeFilter] = useState<'ALL' | 'individual' | 'company'>('ALL');

  useEffect(() => {
    Promise.resolve()
      .then(() => {
        setSyncing(true);
        return syncFromBackend();
      })
      .finally(() => setSyncing(false));
  }, [syncFromBackend]);

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      await syncFromBackend();
    } finally {
      setSyncing(false);
    }
  };

  const filteredBuyers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return buyers.filter((b) => {
      const isDomestic = b.buyerType === 'domestic' || b.country === 'Ghana';
      const accType = b.accountType === 'individual' ? 'individual' : 'company';
      const matchMarket =
        marketFilter === 'ALL' ||
        (marketFilter === 'domestic' ? isDomestic : !isDomestic);
      const matchAccountType =
        accountTypeFilter === 'ALL' || accType === accountTypeFilter;
      const matchStatus = statusFilter === 'ALL' || b.status === statusFilter;
      const matchSearch =
        !q ||
        [b.company, b.contact, b.email, b.country, b.city, b.region, b.port, b.status, accType]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q);
      return matchMarket && matchAccountType && matchStatus && matchSearch;
    });
  }, [buyers, search, statusFilter, marketFilter, accountTypeFilter]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'ALL' ||
    marketFilter !== 'ALL' ||
    accountTypeFilter !== 'ALL';

  const total = buyers.length;
  const active = buyers.filter((b) => b.status === 'Active').length;
  const pending = buyers.filter((b) => b.status === 'Pending Admin Approval').length;
  const suspended = buyers.filter((b) => b.status === 'Suspended').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-heading font-semibold text-[22px] text-ink">Buyer Directory &amp; KYC</h2>
          <p className="text-[14px] text-ink-secondary">
            Review international B2B applications, verify import documentation, and manage approved buyer accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={handleManualSync}
          disabled={syncing}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 border border-hairline rounded bg-white text-ink text-[13px] font-medium hover:bg-offwhite transition-colors disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-forest' : 'text-ink-secondary'}`} />
          <span>{syncing ? 'Syncing...' : 'Sync Directory'}</span>
        </button>
      </div>

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-hairline rounded p-4">
          <div className="flex items-center justify-between text-ink-secondary mb-1">
            <span className="text-[12px]">Total Trade Accounts</span>
            <Users className="w-4 h-4" />
          </div>
          <p className="font-heading font-semibold text-[22px] text-ink tabular-nums">{total}</p>
        </div>

        <div className="bg-white border border-hairline rounded p-4">
          <div className="flex items-center justify-between text-forest mb-1">
            <span className="text-[12px]">Active Buyers</span>
            <CheckCircle className="w-4 h-4" />
          </div>
          <p className="font-heading font-semibold text-[22px] text-forest tabular-nums">{active}</p>
        </div>

        <div className="bg-white border border-hairline rounded p-4">
          <div className="flex items-center justify-between text-[#7A5908] mb-1">
            <span className="text-[12px]">Pending Review</span>
            <ShieldAlert className="w-4 h-4" />
          </div>
          <p className="font-heading font-semibold text-[22px] text-[#7A5908] tabular-nums">{pending}</p>
        </div>

        <div className="bg-white border border-hairline rounded p-4">
          <div className="flex items-center justify-between text-red-700 mb-1">
            <span className="text-[12px]">Suspended</span>
            <PauseCircle className="w-4 h-4" />
          </div>
          <p className="font-heading font-semibold text-[22px] text-red-700 tabular-nums">{suspended}</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white border border-hairline rounded p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company, contact, email, or country..."
            className="input-field pl-9 pr-8 w-full"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-ink-secondary hover:text-ink"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field sm:w-[200px]"
        >
          <option value="ALL">All Account Statuses</option>
          <option value="Active">Active</option>
          <option value="Pending Admin Approval">Pending Admin Approval</option>
          <option value="Suspended">Suspended</option>
          <option value="Rejected">Rejected</option>
        </select>

        <select
          value={accountTypeFilter}
          onChange={(e) => setAccountTypeFilter(e.target.value as 'ALL' | 'individual' | 'company')}
          className="input-field sm:w-[170px]"
        >
          <option value="ALL">All Account Types</option>
          <option value="company">Companies</option>
          <option value="individual">Individuals</option>
        </select>

        <select
          value={marketFilter}
          onChange={(e) => setMarketFilter(e.target.value as 'ALL' | 'domestic' | 'international')}
          className="input-field sm:w-[180px]"
        >
          <option value="ALL">All Markets</option>
          <option value="domestic">Ghana Domestic</option>
          <option value="international">International</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('ALL');
              setMarketFilter('ALL');
              setAccountTypeFilter('ALL');
            }}
            className="text-[12.5px] font-medium text-forest hover:underline px-2 py-1"
          >
            Reset
          </button>
        )}
      </div>

      {/* Buyers Table */}
      <div className="bg-white border border-hairline rounded overflow-hidden">
        {buyers.length === 0 ? (
          <div className="py-16 text-center px-4">
            <Users className="w-9 h-9 text-ink-secondary/40 mx-auto mb-2.5" />
            <p className="font-semibold text-ink text-[15px]">No registered buyers found</p>
            <p className="text-[13px] text-ink-secondary max-w-md mx-auto mt-1">
              Applications submitted through the buyer registration desk will appear here for KYC verification.
            </p>
          </div>
        ) : filteredBuyers.length === 0 ? (
          <div className="py-14 text-center px-4">
            <Search className="w-8 h-8 text-ink-secondary/40 mx-auto mb-2" />
            <p className="font-semibold text-ink text-[15px]">No buyers match your filters</p>
            <p className="text-[13px] text-ink-secondary mt-1">
              Try adjusting your search query or status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden">
            {/* Mobile Card View */}
            <div className="md:hidden divide-y divide-hairline">
              {filteredBuyers.map((b) => {
                const bOrderCount = orders.filter((o) => o.buyerId === b.id).length;
                return (
                  <Link
                    key={b.id}
                    href={`/admin/buyers/${b.id}`}
                    className="block p-4 space-y-2.5 hover:bg-offwhite/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-ink text-[14px]">{b.company}</span>
                        <span
                          className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                            b.accountType === 'individual'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-offwhite text-ink-secondary border-hairline'
                          }`}
                        >
                          {b.accountType === 'individual' ? 'Individual' : 'Company'}
                        </span>
                        {(b.buyerType === 'domestic' || b.country === 'Ghana') && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-forest bg-sage/70 px-1.5 py-0.5 rounded">
                            Ghana
                          </span>
                        )}
                      </div>
                      <Badge status={b.status} />
                    </div>

                    <div className="text-[12.5px] text-ink-secondary space-y-0.5">
                      <p>Contact: <span className="text-ink font-medium">{b.contact}</span></p>
                      <p>Country: <span className="text-ink">{b.country}</span> &bull; Orders: <span className="font-semibold text-forest tabular-nums">{bOrderCount}</span></p>
                    </div>

                    <div className="flex items-center justify-between text-[12px] pt-1 border-t border-hairline/60">
                      <span className="text-ink-secondary">Registered: {b.registeredDate}</span>
                      <span className="text-forest font-semibold flex items-center gap-1">
                        Review KYC &rarr;
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13.5px]">
                <thead>
                  <tr className="bg-offwhite border-b border-hairline text-[11.5px] uppercase tracking-wider text-ink-secondary">
                    <th className="py-3.5 px-5 font-medium">Account / Company</th>
                    <th className="py-3.5 px-4 font-medium">Type</th>
                    <th className="py-3.5 px-4 font-medium">Contact Person</th>
                    <th className="py-3.5 px-4 font-medium">Country</th>
                    <th className="py-3.5 px-4 font-medium">Orders</th>
                    <th className="py-3.5 px-4 font-medium">Account Status</th>
                    <th className="py-3.5 px-4 font-medium">Registered</th>
                    <th className="py-3.5 px-5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {filteredBuyers.map((b) => {
                    const bOrderCount = orders.filter((o) => o.buyerId === b.id).length;
                    return (
                      <tr
                        key={b.id}
                        className="hover:bg-offwhite/50 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-5 font-semibold text-ink whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span>{b.company}</span>
                            {(b.buyerType === 'domestic' || b.country === 'Ghana') && (
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-forest bg-sage/70 px-1.5 py-0.5 rounded">
                                Ghana
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`text-[10.5px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${
                              b.accountType === 'individual'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-offwhite text-ink-secondary border-hairline'
                            }`}
                          >
                            {b.accountType === 'individual' ? 'Individual' : 'Company'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-ink-secondary">{b.contact}</td>
                        <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap">{b.country}</td>
                        <td className="py-3.5 px-4 text-ink-secondary tabular-nums whitespace-nowrap">
                          {bOrderCount} order(s)
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Badge status={b.status} />
                        </td>
                        <td className="py-3.5 px-4 text-ink-secondary tabular-nums whitespace-nowrap">
                          {b.registeredDate}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <Link
                            href={`/admin/buyers/${b.id}`}
                            className="inline-flex items-center gap-1 text-forest font-medium hover:underline text-[13px]"
                          >
                            <span>Review</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminBuyersWithParams() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  return <AdminBuyersContent key={initialQuery} initialQuery={initialQuery} />;
}

export default function AdminBuyersPage() {
  return (
    <Suspense fallback={null}>
      <AdminBuyersWithParams />
    </Suspense>
  );
}
