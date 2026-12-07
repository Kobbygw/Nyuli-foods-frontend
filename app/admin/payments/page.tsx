'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/pricing';
import { AdminPaymentLedgerResponse, CurrencyLedgerTotals } from '@/types';
import { useToast } from '@/components/ui/Toast';
import { PortalLoader } from '@/components/ui/PortalLoader';
import {
  Search,
  RefreshCw,
  Download,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'success', label: 'Success' },
  { value: 'initialized', label: 'Initialized / Pending' },
  { value: 'failed', label: 'Failed' },
  { value: 'abandoned', label: 'Abandoned' },
];

const CURRENCY_OPTIONS = [
  { value: 'all', label: 'All currencies' },
  { value: 'GHS', label: 'GHS (Ghana)' },
  { value: 'USD', label: 'USD (Export)' },
];

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function TxStatusBadge({ status }: { status: string }) {
  const norm = (status || '').toLowerCase();
  const styles =
    norm === 'success'
      ? 'text-forest bg-sage/60 border-forest/25'
      : norm === 'failed'
        ? 'text-red-700 bg-red-50 border-red-200'
        : norm === 'abandoned'
          ? 'text-ink-secondary bg-offwhite border-hairline'
          : 'text-amber-800 bg-amber-50 border-amber-200';

  return (
    <span
      className={cn(
        'inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded border capitalize whitespace-nowrap',
        styles
      )}
    >
      {norm || 'pending'}
    </span>
  );
}

function CurrencySummaryCard({
  title,
  subtitle,
  totals,
}: {
  title: string;
  subtitle: string;
  totals: CurrencyLedgerTotals;
}) {
  return (
    <div className="bg-white border border-hairline rounded p-5 shadow-2xs space-y-4">
      <div className="flex items-start justify-between gap-2 border-b border-hairline pb-3">
        <div>
          <h3 className="font-heading font-semibold text-[15.5px] text-ink">{title}</h3>
          <p className="text-[12px] text-ink-secondary mt-0.5">{subtitle}</p>
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-forest bg-sage/60 px-2 py-0.5 rounded">
          {totals.currency}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-offwhite/70 border border-hairline/70 rounded p-3">
          <span className="text-[11px] uppercase tracking-wider text-ink-secondary block">
            Collected
          </span>
          <span className="font-heading font-semibold text-[18px] text-forest tabular-nums block mt-0.5">
            {formatMoney(totals.collected, totals.currency)}
          </span>
        </div>
        <div className="bg-offwhite/70 border border-hairline/70 rounded p-3">
          <span className="text-[11px] uppercase tracking-wider text-ink-secondary block">
            Outstanding
          </span>
          <span className="font-heading font-semibold text-[18px] text-ink tabular-nums block mt-0.5">
            {formatMoney(totals.outstanding, totals.currency)}
          </span>
        </div>
        <div className="bg-offwhite/70 border border-hairline/70 rounded p-3">
          <span className="text-[11px] uppercase tracking-wider text-ink-secondary block">
            Paystack Settled
          </span>
          <span className="font-heading font-semibold text-[18px] text-ink tabular-nums block mt-0.5">
            {formatMoney(totals.paystackSettled, totals.currency)}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-secondary pt-1 tabular-nums">
        <span>
          Paid in Full: <strong className="text-ink font-semibold">{totals.paidOrdersCount}</strong>
        </span>
        <span>
          Deposit Paid: <strong className="text-ink font-semibold">{totals.depositOrdersCount}</strong>
        </span>
        <span>
          Proof Pending:{' '}
          <strong className={cn('font-semibold', totals.proofPendingCount > 0 ? 'text-amber-800' : 'text-ink')}>
            {totals.proofPendingCount}
          </strong>
        </span>
        <span>
          Unpaid: <strong className="text-ink font-semibold">{totals.unpaidOrdersCount}</strong>
        </span>
      </div>
    </div>
  );
}

export default function AdminPaymentsLedgerPage() {
  const { showToast } = useToast();

  const [ledger, setLedger] = useState<AdminPaymentLedgerResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [reconcilingRef, setReconcilingRef] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currencyFilter, setCurrencyFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 50;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchLedger = useCallback(async () => {
    setRefreshing(true);
    setLoadError(null);
    try {
      const data = await api.payments.getAdminLedger({
        status: statusFilter,
        currency: currencyFilter,
        search: search || undefined,
        page,
        pageSize,
      });
      setLedger(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load payments ledger.';
      setLoadError(msg);
      showToast(msg, 'error');
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter, currencyFilter, search, page, showToast]);

  useEffect(() => {
    void fetchLedger();
  }, [fetchLedger]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await api.payments.exportAdminLedgerCsv({
        status: statusFilter,
        currency: currencyFilter,
        search: search || undefined,
      });
      showToast('Payments ledger CSV downloaded.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to export CSV.';
      showToast(msg, 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleReconcile = async (reference: string) => {
    setReconcilingRef(reference);
    try {
      const res = await api.payments.verifyPaystack(reference);
      if (res.verified) {
        showToast(
          `Verified ${reference}: ${formatMoney(res.transaction.amountMajor, res.transaction.currency)} (${res.order.paymentStatus}).`
        );
      } else {
        showToast(`Paystack status for ${reference}: ${res.status}.`, 'error');
      }
      await fetchLedger();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Verification request failed.';
      showToast(msg, 'error');
    } finally {
      setReconcilingRef(null);
    }
  };

  const hasFilters = Boolean(searchInput) || statusFilter !== 'all' || currencyFilter !== 'all';

  const handleReset = () => {
    setSearchInput('');
    setSearch('');
    setStatusFilter('all');
    setCurrencyFilter('all');
    setPage(1);
  };

  if (initialLoading) {
    return <PortalLoader />;
  }

  if (!ledger) {
    return (
      <div className="bg-white border border-hairline rounded p-8 text-center max-w-[560px] mx-auto my-8 space-y-3 shadow-2xs">
        <p className="font-heading font-semibold text-[16px] text-ink">
          Unable to Load Payments Ledger
        </p>
        <p className="text-[13.5px] text-ink-secondary">
          {loadError || 'Could not retrieve financial ledger data from the server.'}
        </p>
        <button
          type="button"
          onClick={() => void fetchLedger()}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-4 py-2 rounded transition-colors disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={cn('w-3.5 h-3.5', refreshing && 'animate-spin')} />
          <span>{refreshing ? 'Retrying...' : 'Retry'}</span>
        </button>
      </div>
    );
  }

  const startIdx = ledger.total === 0 ? 0 : (ledger.page - 1) * ledger.pageSize + 1;
  const endIdx = Math.min(ledger.total, ledger.page * ledger.pageSize);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-heading font-semibold text-[22px] text-ink">
            Payments &amp; Finance Ledger
          </h2>
          <p className="text-[13.5px] text-ink-secondary">
            Currency-separated revenue summary, manual proof verification queue, and Paystack settlement ledger.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => void fetchLedger()}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink hover:text-forest border border-hairline bg-white hover:bg-offwhite px-3 py-2 rounded transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={cn('w-3.5 h-3.5 text-forest', refreshing && 'animate-spin')} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting || ledger.total === 0}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-white bg-forest hover:bg-forest-dark px-3.5 py-2 rounded transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* 1. Currency-Separated Financial Totals */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <CurrencySummaryCard
          title="Ghana Domestic Ledger"
          subtitle="Cold-chain domestic orders settled via Paystack MoMo, Card, or Bank Transfer"
          totals={ledger.ghs}
        />
        <CurrencySummaryCard
          title="International Export Ledger"
          subtitle="Commercial export & air-parcel orders billed in USD"
          totals={ledger.usd}
        />
      </div>

      {/* 2. Pending Manual Payment Proof Verification Queue */}
      {ledger.pendingProofs.length > 0 && (
        <div className="bg-white border border-amber-300/80 rounded overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 bg-amber-50/70 border-b border-amber-200/80 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-heading font-semibold text-[15px] text-ink">
                Pending Payment Proofs ({ledger.pendingProofs.length})
              </h3>
              <p className="text-[12px] text-ink-secondary">
                Buyers have submitted bank transfer or MoMo receipts awaiting Accounts confirmation.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-offwhite border-b border-hairline text-[11px] uppercase tracking-wider text-ink-secondary">
                  <th className="py-2.5 px-5 font-semibold">Order</th>
                  <th className="py-2.5 px-4 font-semibold">Buyer</th>
                  <th className="py-2.5 px-4 font-semibold">Reference</th>
                  <th className="py-2.5 px-4 font-semibold">Method</th>
                  <th className="py-2.5 px-4 font-semibold">Total / Balance</th>
                  <th className="py-2.5 px-5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {ledger.pendingProofs.map((item) => (
                  <tr key={item.orderId} className="hover:bg-offwhite/50">
                    <td className="py-3 px-5 font-medium text-forest whitespace-nowrap">
                      <Link href={`/admin/orders/${item.orderId}`} className="hover:underline">
                        {item.orderId}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-ink font-medium">{item.buyerCompany}</td>
                    <td className="py-3 px-4 font-mono text-[12px] text-ink">
                      {item.paymentRef || '—'}
                    </td>
                    <td className="py-3 px-4 text-ink-secondary">
                      {item.paymentMethodUsed || 'Bank / Manual Transfer'}
                    </td>
                    <td className="py-3 px-4 tabular-nums">
                      <span className="font-medium text-ink">{item.orderTotal}</span>
                      <span className="block text-[11.5px] text-ink-secondary">
                        Bal: {item.balance}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <Link
                        href={`/admin/orders/${item.orderId}`}
                        className="inline-flex items-center gap-1 text-[12.5px] font-medium text-forest hover:underline"
                      >
                        <span>Review &amp; Confirm</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Paystack Transactions Ledger */}
      <div className="space-y-3">
        <div className="bg-white border border-hairline rounded p-3.5 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search reference, order ID, buyer email, or channel..."
                className="input-field pl-9 text-[13px] w-full"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by transaction status"
                className="input-field text-[12.5px] sm:w-[165px]"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                value={currencyFilter}
                onChange={(e) => {
                  setCurrencyFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by currency"
                className="input-field text-[12.5px] sm:w-[145px]"
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {hasFilters && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-secondary hover:text-forest border border-hairline px-3 py-2 rounded transition-colors bg-white hover:bg-offwhite cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between">
            <h3 className="font-heading font-semibold text-[15px] text-ink">
              Paystack Gateway Transactions
            </h3>
            <span className="text-[12px] text-ink-secondary tabular-nums">
              {ledger.total} transaction{ledger.total === 1 ? '' : 's'}
            </span>
          </div>

          {ledger.transactions.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-heading font-semibold text-[15px] text-ink mb-1">
                No Paystack transactions found
              </p>
              <p className="text-[13px] text-ink-secondary">
                {hasFilters
                  ? 'Try adjusting your search or filter criteria.'
                  : 'Paystack Mobile Money, Card, and Bank Transfer attempts will be logged here automatically.'}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-hairline">
                {ledger.transactions.map((tx) => (
                  <div key={tx.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/admin/orders/${tx.orderId}`}
                        className="font-semibold text-forest text-[13.5px] hover:underline"
                      >
                        {tx.orderId}
                      </Link>
                      <TxStatusBadge status={tx.status} />
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-medium text-ink text-[13.5px]">
                        {tx.buyerCompany || tx.customerEmail}
                      </span>
                      <span className="font-semibold text-ink tabular-nums text-[14px]">
                        {formatMoney(tx.amountMajor, tx.currency)}
                      </span>
                    </div>
                    <p className="text-[11.5px] font-mono text-ink-secondary break-all">
                      {tx.reference}
                    </p>
                    <div className="flex items-center justify-between text-[11.5px] text-ink-secondary pt-1">
                      <span>
                        {tx.channelDetail || tx.channel || 'Paystack'} ({tx.mode})
                      </span>
                      <span className="tabular-nums">{formatDateTime(tx.paidAt || tx.createdAt)}</span>
                    </div>
                    {tx.status !== 'success' && (
                      <button
                        type="button"
                        onClick={() => void handleReconcile(tx.reference)}
                        disabled={reconcilingRef === tx.reference}
                        className="w-full mt-1 inline-flex items-center justify-center gap-1.5 text-[12px] font-medium text-forest border border-forest/30 bg-sage/35 py-1.5 rounded cursor-pointer disabled:opacity-50"
                      >
                        {reconcilingRef === tx.reference ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>Verify with Paystack</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-offwhite border-b border-hairline text-[11px] uppercase tracking-wider text-ink-secondary">
                      <th className="py-3 px-5 font-semibold whitespace-nowrap">Date</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Reference</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Order &amp; Buyer</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Channel</th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Amount</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Status</th>
                      <th className="py-3 px-5 font-semibold text-right whitespace-nowrap">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {ledger.transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-offwhite/50">
                        <td className="py-3 px-5 whitespace-nowrap text-[12px] text-ink-secondary tabular-nums">
                          {formatDateTime(tx.paidAt || tx.createdAt)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-mono text-[12px] text-ink">{tx.reference}</div>
                          <div className="text-[11px] text-ink-muted uppercase">{tx.mode} mode</div>
                        </td>
                        <td className="py-3 px-4">
                          <Link
                            href={`/admin/orders/${tx.orderId}`}
                            className="font-medium text-forest hover:underline"
                          >
                            {tx.orderId}
                          </Link>
                          <div className="text-[11.5px] text-ink-secondary truncate max-w-[190px]">
                            {tx.buyerCompany || tx.customerEmail}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-ink-secondary whitespace-nowrap">
                          {tx.channelDetail || tx.channel || 'Paystack'}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-ink tabular-nums whitespace-nowrap">
                          {formatMoney(tx.amountMajor, tx.currency)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <TxStatusBadge status={tx.status} />
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          {tx.status === 'success' ? (
                            <Link
                              href={`/admin/orders/${tx.orderId}`}
                              className="text-[12.5px] font-medium text-forest hover:underline"
                            >
                              View Order
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleReconcile(tx.reference)}
                              disabled={reconcilingRef === tx.reference}
                              className="inline-flex items-center gap-1 text-[12px] font-medium text-forest hover:underline disabled:opacity-50 cursor-pointer"
                            >
                              {reconcilingRef === tx.reference && (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              )}
                              <span>Reconcile</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="px-5 py-3 bg-offwhite/60 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px] text-ink-secondary">
                <span className="tabular-nums">
                  Showing <strong className="text-ink font-medium">{startIdx}–{endIdx}</strong> of{' '}
                  <strong className="text-ink font-medium">{ledger.total}</strong> transactions
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1 || refreshing}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-hairline bg-white hover:bg-offwhite text-ink disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </button>
                  <span className="tabular-nums px-1">
                    Page {ledger.page} of {ledger.totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(ledger.totalPages, p + 1))}
                    disabled={page >= ledger.totalPages || refreshing}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-hairline bg-white hover:bg-offwhite text-ink disabled:opacity-40 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
