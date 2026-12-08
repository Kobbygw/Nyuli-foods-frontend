'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { TelemetryRecord } from '@/types';
import { useToast } from '@/components/ui/Toast';
import { Thermometer, Plus, Loader2 } from 'lucide-react';

interface ColdChainTelemetryPanelProps {
  orderId: string;
  defaultContainerNo?: string;
  defaultCarrier?: string;
  defaultCargo?: string;
  defaultRoute?: string;
  defaultEta?: string;
  isAdmin?: boolean;
}

export function ColdChainTelemetryPanel({
  orderId,
  defaultContainerNo = '',
  defaultCarrier = '',
  defaultCargo = '',
  defaultRoute = '',
  defaultEta = '',
  isAdmin = false,
}: ColdChainTelemetryPanelProps) {
  const { showToast } = useToast();
  const [records, setRecords] = useState<TelemetryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [containerId, setContainerId] = useState(defaultContainerNo || `REEF-${orderId}`);
  const [carrier, setCarrier] = useState(defaultCarrier || 'NYULI Cold Fleet');
  const [vessel, setVessel] = useState('');
  const [route, setRoute] = useState(defaultRoute || 'Kumasi -> Port of Tema');
  const [reeferTemp, setReeferTemp] = useState('-18.5°C');
  const [statusText, setStatusText] = useState('Optimal Cold Chain');

  // Keep form defaults synced when parent order data arrives asynchronously
  useEffect(() => {
    if (defaultContainerNo) setContainerId(defaultContainerNo);
  }, [defaultContainerNo]);

  useEffect(() => {
    if (defaultCarrier) setCarrier(defaultCarrier);
  }, [defaultCarrier]);

  useEffect(() => {
    if (defaultRoute) setRoute(defaultRoute);
  }, [defaultRoute]);

  useEffect(() => {
    let active = true;
    api.telemetry
      .getRadar(orderId)
      .then((all) => {
        if (!active) return;
        const matched = all.filter(
          (r) => r.order_id === orderId || (defaultContainerNo && r.id === defaultContainerNo)
        );
        setRecords(matched);
      })
      .catch(() => {
        // Non-blocking
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId, defaultContainerNo]);

  const handleLogReading = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!containerId.trim() || !reeferTemp.trim()) return;
    setSaving(true);
    try {
      const saved = await api.telemetry.logSensorReading({
        id: containerId.trim(),
        order_id: orderId,
        carrier: carrier.trim() || 'NYULI Cold Fleet',
        vessel: vessel.trim() || 'Reefer Unit',
        route: route.trim() || 'Kumasi -> Destination',
        cargo: defaultCargo || 'Frozen Produce',
        reefer_temp: reeferTemp.trim(),
        eta: defaultEta.trim() || 'Scheduled',
        status: statusText.trim() || 'Optimal Cold Chain',
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
      });
      setRecords((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
      setShowForm(false);
      showToast('Cold-chain telemetry reading recorded.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to log telemetry reading.';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!loading && records.length === 0 && !isAdmin) {
    return null;
  }

  return (
    <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
      <div className="px-6 py-4 border-b border-hairline flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Thermometer className="w-4 h-4 text-forest" />
          <h3 className="font-heading font-semibold text-[15.5px] text-ink">
            Cold-Chain Telemetry
          </h3>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="text-[12px] font-medium text-forest hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showForm ? 'Close Form' : 'Log Reading'}</span>
          </button>
        )}
      </div>

      {isAdmin && showForm && (
        <form
          onSubmit={handleLogReading}
          className="p-5 border-b border-hairline bg-offwhite/60 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]"
        >
          <div>
            <label className="block font-medium text-ink-secondary mb-1">Container / Unit ID</label>
            <input
              type="text"
              required
              value={containerId}
              onChange={(e) => setContainerId(e.target.value)}
              className="input-field font-mono"
            />
          </div>
          <div>
            <label className="block font-medium text-ink-secondary mb-1">Reefer Core Temp</label>
            <input
              type="text"
              required
              value={reeferTemp}
              onChange={(e) => setReeferTemp(e.target.value)}
              placeholder="-18.5°C"
              className="input-field tabular-nums"
            />
          </div>
          <div>
            <label className="block font-medium text-ink-secondary mb-1">Carrier / Fleet</label>
            <input
              type="text"
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block font-medium text-ink-secondary mb-1">Vessel / Vehicle</label>
            <input
              type="text"
              value={vessel}
              onChange={(e) => setVessel(e.target.value)}
              placeholder="e.g. MV Tema Express / Van 02"
              className="input-field"
            />
          </div>
          <div>
            <label className="block font-medium text-ink-secondary mb-1">Route Corridor</label>
            <input
              type="text"
              value={route}
              onChange={(e) => setRoute(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block font-medium text-ink-secondary mb-1">Thermal Status</label>
            <input
              type="text"
              value={statusText}
              onChange={(e) => setStatusText(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end pt-1">
            <button
              type="submit"
              disabled={saving}
              className="bg-forest hover:bg-forest-dark text-white font-medium px-4 py-2 rounded inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Telemetry Reading</span>
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="p-5 text-[13px] text-ink-secondary">Loading telemetry...</div>
      ) : records.length === 0 ? (
        <div className="p-5 text-[13px] text-ink-secondary bg-offwhite/40">
          No reefer temperature readings logged for this consignment yet.
        </div>
      ) : (
        <div className="divide-y divide-hairline">
          {records.map((rec) => (
            <div key={rec.id} className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12.5px]">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-ink-secondary">Unit / Container</p>
                <p className="font-mono font-semibold text-ink mt-0.5">{rec.id}</p>
                <p className="text-[11.5px] text-ink-secondary">{rec.carrier}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-ink-secondary">Core Temp</p>
                <p className="font-heading font-semibold text-[16px] text-forest tabular-nums mt-0.5">
                  {rec.reefer_temp}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-ink-secondary">Corridor</p>
                <p className="font-medium text-ink mt-0.5">{rec.route}</p>
                {rec.vessel && <p className="text-[11.5px] text-ink-secondary">{rec.vessel}</p>}
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-ink-secondary">Status</p>
                <p className="font-semibold text-ink mt-0.5">{rec.status}</p>
                {rec.timestamp && (
                  <p className="text-[11px] text-ink-secondary tabular-nums">{rec.timestamp}</p>
                )}
              </div>
              {rec.history && rec.history.length > 1 && (
                <div className="col-span-2 sm:col-span-4 pt-3 mt-1 border-t border-hairline/70">
                  <p className="text-[10.5px] uppercase tracking-wider text-ink-secondary font-semibold mb-1.5">
                    Reading History ({rec.history.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {rec.history.slice(0, 6).map((h, idx) => (
                      <span
                        key={`${rec.id}-h-${idx}`}
                        className="text-[11px] bg-offwhite border border-hairline rounded px-2 py-0.5 text-ink tabular-nums"
                      >
                        <strong className="text-forest">{h.reefer_temp}</strong> · {h.status}
                        {h.timestamp ? ` (${h.timestamp})` : ''}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
