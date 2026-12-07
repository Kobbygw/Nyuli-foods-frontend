'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { AuditLogEntry } from '@/types';
import { useToast } from '@/components/ui/Toast';
import { PortalLoader } from '@/components/ui/PortalLoader';
import {
  Search,
  RefreshCw,
  Download,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const CATEGORIES = [
  { value: 'all', label: 'All categories' },
  { value: 'auth', label: 'Authentication' },
  { value: 'orders', label: 'Orders' },
  { value: 'payments', label: 'Payments' },
  { value: 'buyers', label: 'Buyers & KYC' },
  { value: 'products', label: 'Products' },
  { value: 'documents', label: 'Documents' },
  { value: 'content', label: 'Content (CMS)' },
  { value: 'system', label: 'System & Team' },
];

const SEVERITIES = [
  { value: 'all', label: 'All severities' },
  { value: 'info', label: 'Info' },
  { value: 'warning', label: 'Warning' },
  { value: 'critical', label: 'Critical' },
];

function formatTimestamp(iso: string): { date: string; time: string } {
  if (!iso) return { date: '—', time: '' };
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return { date: iso, time: '' };
  return {
    date: parsed.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    }),
    time: parsed.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  };
}

function resolveResourceHref(entry: AuditLogEntry): string | null {
  if (!entry.resourceId || !entry.resourceType) return null;
  if (entry.resourceType === 'order') return `/admin/orders/${entry.resourceId}`;
  if (entry.resourceType === 'buyer') return `/admin/buyers/${entry.resourceId}`;
  if (entry.resourceType === 'product') return `/admin/products/${entry.resourceId}`;
  if (entry.resourceType === 'content') return '/admin/content';
  return null;
}

function formatChangeValue(val: unknown): string {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'object') {
    try {
      return JSON.stringify(val);
    } catch {
      return String(val);
    }
  }
  return String(val);
}

function SeverityBadge({ severity, status }: { severity: string; status: string }) {
  const isFailed = status === 'failed';
  const badgeClass =
    severity === 'critical' || isFailed
      ? 'text-red-700 bg-red-50 border-red-200'
      : severity === 'warning'
        ? 'text-amber-800 bg-amber-50 border-amber-200'
        : 'text-ink-secondary bg-offwhite border-hairline';

  return (
    <span
      className={cn(
        'inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded border capitalize whitespace-nowrap',
        badgeClass
      )}
    >
      {isFailed ? 'Failed' : severity}
    </span>
  );
}

function RoleTag({ role }: { role: string }) {
  const styles =
    role === 'admin'
      ? 'text-forest bg-sage/60'
      : role === 'webhook' || role === 'system'
        ? 'text-slate-700 bg-slate-100'
        : role === 'anonymous'
          ? 'text-amber-800 bg-amber-50'
          : 'text-ink-secondary bg-offwhite border border-hairline';

  return (
    <span
      className={cn(
        'text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded whitespace-nowrap',
        styles
      )}
    >
      {role}
    </span>
  );
}

function ChangeDetailsPanel({ entry }: { entry: AuditLogEntry }) {
  const entries = Object.entries(entry.changes || {});

  return (
    <div className="bg-offwhite/70 border-t border-hairline px-5 py-4 space-y-3 text-[12.5px]">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[12px]">
        <div>
          <span className="text-ink-muted block">Log ID</span>
          <span className="font-mono text-ink">{entry.id}</span>
        </div>
        <div>
          <span className="text-ink-muted block">Action</span>
          <span className="font-mono text-ink">{entry.action}</span>
        </div>
        <div>
          <span className="text-ink-muted block">Actor Email</span>
          <span className="text-ink break-all">{entry.actorEmail}</span>
        </div>
        <div>
          <span className="text-ink-muted block">IP Address</span>
          <span className="font-mono text-ink">{entry.ipAddress || '—'}</span>
        </div>
      </div>

      {entries.length > 0 && (
        <div className="bg-white border border-hairline rounded overflow-hidden">
          <div className="px-3.5 py-2 bg-offwhite border-b border-hairline text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
            Recorded Changes &amp; Metadata
          </div>
          <div className="divide-y divide-hairline/70">
            {entries.map(([key, val]) => {
              const isDiffObj =
                val &&
                typeof val === 'object' &&
                !Array.isArray(val) &&
                ('before' in val || 'after' in val);

              return (
                <div
                  key={key}
                  className="px-3.5 py-2 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-baseline"
                >
                  <span className="sm:col-span-3 font-mono text-[11.5px] text-ink-secondary">
                    {key}
                  </span>
                  {isDiffObj ? (
                    <div className="sm:col-span-9 flex flex-wrap items-center gap-2 text-[12.5px]">
                      <span className="text-ink-muted line-through">
                        {formatChangeValue((val as { before?: unknown }).before)}
                      </span>
                      <span className="text-ink-muted">&rarr;</span>
                      <span className="font-medium text-ink">
                        {formatChangeValue((val as { after?: unknown }).after)}
                      </span>
                    </div>
                  ) : (
                    <span className="sm:col-span-9 text-ink break-words">
                      {formatChangeValue(val)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {entry.userAgent && (
        <p className="text-[11px] text-ink-muted break-all">
          <span className="font-medium text-ink-secondary">User-Agent:</span> {entry.userAgent}
        </p>
      )}
    </div>
  );
}

export default function AdminAuditLogsPage() {
  const { showToast } = useToast();

  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 50;

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [severity, setSeverity] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Debounce search input cleanly
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchLogs = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setRefreshing(true);
      try {
        const res = await api.auditLogs.list({
          category,
          severity,
          search: search || undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          page,
          pageSize,
        });
        setLogs(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unable to load audit logs.';
        showToast(msg, 'error');
      } finally {
        setInitialLoading(false);
        setRefreshing(false);
      }
    },
    [category, severity, search, dateFrom, dateTo, page, showToast]
  );

  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  const hasFilters =
    Boolean(searchInput) ||
    category !== 'all' ||
    severity !== 'all' ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const handleReset = () => {
    setSearchInput('');
    setSearch('');
    setCategory('all');
    setSeverity('all');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await api.auditLogs.exportCsv({
        category,
        severity,
        search: search || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      showToast('Audit log CSV exported.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'CSV export failed.';
      showToast(msg, 'error');
    } finally {
      setExporting(false);
    }
  };

  if (initialLoading) {
    return <PortalLoader />;
  }

  const startIdx = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIdx = Math.min(total, page * pageSize);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-heading font-semibold text-[22px] text-ink">Audit Logs</h2>
          <p className="text-[13.5px] text-ink-secondary">
            Append-only record of administrative actions, authentication events, order updates, and payment settlements.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => void fetchLogs()}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink hover:text-forest border border-hairline bg-white hover:bg-offwhite px-3 py-2 rounded transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={cn('w-3.5 h-3.5 text-forest', refreshing && 'animate-spin')} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={exporting || total === 0}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-white bg-forest hover:bg-forest-dark px-3.5 py-2 rounded transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-hairline rounded p-3.5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search actor, order ID, action, IP, or summary..."
              className="input-field pl-9 text-[13px] w-full"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="input-field text-[12.5px] sm:w-[155px]"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={severity}
              onChange={(e) => {
                setSeverity(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by severity"
              className="input-field text-[12.5px] sm:w-[140px]"
            >
              {SEVERITIES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              aria-label="From date"
              className="input-field text-[12.5px] sm:w-[142px]"
            />

            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              aria-label="To date"
              className="input-field text-[12.5px] sm:w-[142px]"
            />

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

      {/* Audit Log Table */}
      <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
        {logs.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-heading font-semibold text-[15.5px] text-ink mb-1">
              No audit entries found
            </p>
            <p className="text-[13px] text-ink-secondary">
              {hasFilters
                ? 'Try clearing or adjusting your active filters.'
                : 'System activity will appear here automatically as users sign in and perform actions.'}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-hairline">
              {logs.map((entry) => {
                const { date, time } = formatTimestamp(entry.createdAt);
                const isExpanded = expandedId === entry.id;
                const href = resolveResourceHref(entry);
                return (
                  <div key={entry.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setExpandedId(isExpanded ? null : entry.id);
                        }
                      }}
                      className="w-full text-left p-4 space-y-2 hover:bg-offwhite/50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11.5px] text-ink-secondary tabular-nums">
                          {date} · {time}
                        </span>
                        <SeverityBadge severity={entry.severity} status={entry.status} />
                      </div>

                      <p className="text-[13.5px] font-medium text-ink leading-snug">
                        {entry.summary}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-secondary">
                        <span className="font-medium text-ink">{entry.actorName}</span>
                        <RoleTag role={entry.actorRole} />
                        <span className="font-mono text-[11px] text-ink-muted">{entry.action}</span>
                      </div>

                      {href && (
                        <div className="pt-0.5">
                          <Link
                            href={href}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-forest hover:underline"
                          >
                            <span>{entry.resourceLabel || entry.resourceId}</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      )}
                    </div>
                    {isExpanded && <ChangeDetailsPanel entry={entry} />}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-offwhite border-b border-hairline text-[11px] uppercase tracking-wider text-ink-secondary">
                    <th className="py-3 pl-4 pr-2 w-8" />
                    <th className="py-3 px-3 font-semibold whitespace-nowrap">Timestamp</th>
                    <th className="py-3 px-3 font-semibold whitespace-nowrap">Actor</th>
                    <th className="py-3 px-3 font-semibold">Event &amp; Summary</th>
                    <th className="py-3 px-3 font-semibold whitespace-nowrap">Resource</th>
                    <th className="py-3 px-3 font-semibold whitespace-nowrap">Severity</th>
                    <th className="py-3 pl-3 pr-5 font-semibold whitespace-nowrap text-right">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {logs.map((entry) => {
                    const { date, time } = formatTimestamp(entry.createdAt);
                    const isExpanded = expandedId === entry.id;
                    const href = resolveResourceHref(entry);

                    return (
                      <React.Fragment key={entry.id}>
                        <tr
                          onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                          className={cn(
                            'hover:bg-offwhite/60 cursor-pointer transition-colors',
                            isExpanded && 'bg-offwhite/60'
                          )}
                        >
                          <td className="py-3 pl-4 pr-2 text-ink-muted">
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </td>

                          <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                            <div className="text-ink font-medium text-[12.5px]">{date}</div>
                            <div className="text-[11px] text-ink-muted">{time}</div>
                          </td>

                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-ink max-w-[150px] truncate" title={entry.actorEmail}>
                                {entry.actorName}
                              </span>
                              <RoleTag role={entry.actorRole} />
                            </div>
                            <div className="text-[11px] text-ink-muted max-w-[190px] truncate">
                              {entry.actorEmail}
                            </div>
                          </td>

                          <td className="py-3 px-3 max-w-[380px]">
                            <div className="text-ink leading-snug truncate" title={entry.summary}>
                              {entry.summary}
                            </div>
                            <div className="text-[11px] font-mono text-ink-muted mt-0.5">
                              {entry.category} &middot; {entry.action}
                            </div>
                          </td>

                          <td className="py-3 px-3 whitespace-nowrap">
                            {href ? (
                              <Link
                                href={href}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-forest hover:underline max-w-[160px]"
                              >
                                <span className="truncate">{entry.resourceLabel || entry.resourceId}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </Link>
                            ) : entry.resourceLabel || entry.resourceId ? (
                              <span className="text-[12.5px] text-ink-secondary max-w-[160px] inline-block truncate">
                                {entry.resourceLabel || entry.resourceId}
                              </span>
                            ) : (
                              <span className="text-ink-muted">—</span>
                            )}
                          </td>

                          <td className="py-3 px-3 whitespace-nowrap">
                            <SeverityBadge severity={entry.severity} status={entry.status} />
                          </td>

                          <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap font-mono text-[11.5px] text-ink-secondary">
                            {entry.ipAddress || '—'}
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr>
                            <td colSpan={7} className="p-0">
                              <ChangeDetailsPanel entry={entry} />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-5 py-3 bg-offwhite/60 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px] text-ink-secondary">
              <span className="tabular-nums">
                Showing <strong className="text-ink font-medium">{startIdx}–{endIdx}</strong> of{' '}
                <strong className="text-ink font-medium">{total}</strong> events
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
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages || refreshing}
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
  );
}
