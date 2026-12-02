'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { PORTS_OF_DESTINATION, GHANA_REGIONS, GHANA_MAJOR_CITIES } from '@/lib/constants';
import { performLogout } from '@/lib/auth';
import {
  Building2,
  Ship,
  Bell,
  Shield,
  LogOut,
  Loader2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MapPin,
  Truck,
  Globe,
  Save,
} from 'lucide-react';

export default function BuyerSettingsPage() {
  const router = useRouter();
  const { user, buyers, updateBuyerProfile } = usePlatformStore();
  const { showToast } = useToast();

  const [loggingOut, setLoggingOut] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingFulfillment, setSavingFulfillment] = useState(false);

  // Active buyer profile resolved from authenticated session or store
  const buyer = buyers.find((b) => b.id === user.buyerId) || buyers[0];
  const isDomestic =
    buyer?.buyerType === 'domestic' ||
    buyer?.country?.trim().toLowerCase() === 'ghana';
  const isIndividual = buyer?.accountType === 'individual';

  // Profile Form State
  const [company, setCompany] = useState(buyer?.company || '');
  const [contact, setContact] = useState(buyer?.contact || '');
  const [email, setEmail] = useState(buyer?.email || user.email || '');
  const [phone, setPhone] = useState(buyer?.phone || '');
  const [country, setCountry] = useState(buyer?.country || '');
  const [website, setWebsite] = useState(buyer?.website || '');

  // Fulfillment & Logistics State
  const [port, setPort] = useState(buyer?.port || PORTS_OF_DESTINATION[0]);
  const [region, setRegion] = useState(buyer?.region || GHANA_REGIONS[0]);
  const [city, setCity] = useState(buyer?.city || GHANA_MAJOR_CITIES[0]);
  const [digitalAddress, setDigitalAddress] = useState(buyer?.digitalAddress || '');

  // Synchronize state when buyer data updates
  useEffect(() => {
    if (buyer) {
      setCompany(buyer.company || '');
      setContact(buyer.contact || '');
      setEmail(buyer.email || user.email || '');
      setPhone(buyer.phone || '');
      setCountry(buyer.country || '');
      setWebsite(buyer.website || '');
      setPort(buyer.port || PORTS_OF_DESTINATION[0]);
      setRegion(buyer.region || GHANA_REGIONS[0]);
      setCity(buyer.city || GHANA_MAJOR_CITIES[0]);
      setDigitalAddress(buyer.digitalAddress || '');
    }
  }, [buyer, user.email]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyer) return;
    setSavingProfile(true);
    try {
      await updateBuyerProfile(buyer.id, {
        company: isIndividual ? contact : company,
        contact,
        phone,
        country,
        website: isIndividual ? '' : website,
      });
      showToast(isIndividual ? 'Personal profile updated successfully.' : 'Company profile updated successfully.');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveFulfillment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyer) return;
    setSavingFulfillment(true);
    try {
      if (isDomestic) {
        await updateBuyerProfile(buyer.id, {
          region,
          city,
          digitalAddress,
        });
        showToast('Ghana domestic delivery address saved successfully.');
      } else {
        await updateBuyerProfile(buyer.id, {
          port,
        });
        showToast(`Default ocean discharge port set to ${port}.`);
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to update fulfillment destination.', 'error');
    } finally {
      setSavingFulfillment(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await performLogout();
  };

  return (
    <div className="max-w-[840px] space-y-6 pb-12">
      {/* 1. KYC Verification & Account Tier Banner */}
      <div className="bg-white border border-hairline rounded p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-hairline">
          <div className="flex items-start gap-3">
            <div
              className={`p-2.5 rounded-full shrink-0 ${
                buyer?.status === 'Active'
                  ? 'bg-emerald-50 text-emerald-700'
                  : buyer?.status === 'Pending Admin Approval'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {buyer?.status === 'Active' ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : buyer?.status === 'Pending Admin Approval' ? (
                <Clock className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="font-heading font-semibold text-[17px] text-ink">
                  KYC &amp; Trade Verification
                </h3>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border ${
                    buyer?.status === 'Active'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : buyer?.status === 'Pending Admin Approval'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-red-50 text-red-800 border-red-200'
                  }`}
                >
                  {buyer?.status === 'Active'
                    ? isIndividual
                      ? isDomestic
                        ? '✓ Active Individual (Ghana)'
                        : '✓ Active Individual (International)'
                      : isDomestic
                      ? '✓ Verified Domestic Company'
                      : '✓ Verified Export Importer'
                    : buyer?.status || 'Pending Verification'}
                </span>
              </div>
              <p className="text-[13px] text-ink-secondary mt-1">
                {isIndividual
                  ? isDomestic
                    ? 'Active personal buyer account for fresh & frozen produce delivery across Ghana.'
                    : 'Active international individual buyer account—freight and dispatch details are confirmed per order.'
                  : isDomestic
                  ? 'Active commercial account for Ghana domestic wholesale and cold-chain road fulfillment.'
                  : 'Verified international company account for commercial export consignments.'}
              </p>
            </div>
          </div>
        </div>

        {/* Verification Credentials Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 text-[12.5px]">
          <div className="bg-sand/30 p-3 rounded border border-hairline/60">
            <div className="text-ink-secondary text-[11.5px] uppercase tracking-wide">Account ID</div>
            <div className="font-mono font-medium text-ink mt-0.5">{buyer?.id || 'buy-current'}</div>
          </div>
          <div className="bg-sand/30 p-3 rounded border border-hairline/60">
            <div className="text-ink-secondary text-[11.5px] uppercase tracking-wide">Account Type</div>
            <div className="font-medium text-ink mt-0.5">
              {isIndividual ? 'Individual' : 'Company / Business'}
            </div>
          </div>
          <div className="bg-sand/30 p-3 rounded border border-hairline/60">
            <div className="text-ink-secondary text-[11.5px] uppercase tracking-wide">Market</div>
            <div className="font-medium text-ink mt-0.5">
              {isDomestic ? 'Ghana Domestic' : 'International'}
            </div>
          </div>
          <div className="bg-sand/30 p-3 rounded border border-hairline/60">
            <div className="text-ink-secondary text-[11.5px] uppercase tracking-wide">Registered Date</div>
            <div className="font-medium text-ink mt-0.5">{buyer?.registeredDate || '—'}</div>
          </div>
        </div>

        {buyer?.internalNotes && (
          <div className="mt-4 p-3 bg-forest/5 border border-forest/15 rounded text-[12.5px] text-forest-dark flex items-start gap-2">
            <Shield className="w-4 h-4 shrink-0 text-forest mt-0.5" />
            <div>
              <span className="font-semibold">KYC Verification Record: </span>
              {buyer.internalNotes}
            </div>
          </div>
        )}
      </div>

      {/* 2. Personal or Company Profile */}
      <div className="bg-white border border-hairline rounded p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Building2 className="w-4 h-4 text-forest" />
          <h3 className="font-heading font-semibold text-[16px] text-ink">
            {isIndividual ? 'Personal Account Profile' : 'Company & Organization Profile'}
          </h3>
        </div>

        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {!isIndividual && (
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">Company / Business Name</label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                required
                className="input-field"
                placeholder="e.g. Kumasi Harvest Kitchen Ltd"
              />
            </div>
          )}
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              {isIndividual ? 'Full Name' : 'Authorized Contact Person'}
            </label>
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              required
              className="input-field"
              placeholder="e.g. Ama Osei"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              {isIndividual ? 'Email Address (Primary Login)' : 'Business Email (Primary Login)'}
            </label>
            <input
              type="email"
              value={email}
              disabled
              className="input-field bg-sand/30 text-ink-secondary cursor-not-allowed"
              title="Email address is linked to your security login credentials."
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">Phone / WhatsApp Line</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-field"
              placeholder="e.g. +233 24 450 2917"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">Country</label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              required
              className="input-field"
              placeholder="e.g. Ghana, United Kingdom, Netherlands"
            />
          </div>
          {!isIndividual && (
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">Company Website (Optional)</label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="input-field"
                placeholder="e.g. https://www.harvestkitchen.gh"
              />
            </div>
          )}

          <div className="sm:col-span-2 pt-2 flex items-center justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors disabled:opacity-60 shadow-xs cursor-pointer"
            >
              {savingProfile ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Profile Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* 3. Fulfillment & Delivery Coordinates */}
      <div className="bg-white border border-hairline rounded p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          {isDomestic ? (
            <Truck className="w-4 h-4 text-forest" />
          ) : (
            <Ship className="w-4 h-4 text-forest" />
          )}
          <h3 className="font-heading font-semibold text-[16px] text-ink">
            {isDomestic
              ? 'Ghana Domestic Delivery Coordinates'
              : 'Saved Destination Port (Ex-Port of Tema)'}
          </h3>
        </div>

        <p className="text-[13px] text-ink-secondary mb-4">
          {isDomestic
            ? 'Default road delivery address and GhanaPost GPS coordinates for cold-chain van distribution to your premises.'
            : 'Default discharge port used for ocean container freight calculations ex-Port of Tema.'}
        </p>

        <form onSubmit={handleSaveFulfillment} className="space-y-4">
          {isDomestic ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Delivery Region (Ghana)
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="input-field"
                >
                  {GHANA_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  City / Town
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="input-field"
                >
                  {GHANA_MAJOR_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  GhanaPost GPS Address
                </label>
                <input
                  type="text"
                  value={digitalAddress}
                  onChange={(e) => setDigitalAddress(e.target.value)}
                  placeholder="e.g. GA-492-1029"
                  className="input-field"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Primary Discharge Port of Destination
              </label>
              <select
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="input-field sm:w-[360px]"
              >
                {PORTS_OF_DESTINATION.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-end pt-2">
            <button
              type="submit"
              disabled={savingFulfillment}
              className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors disabled:opacity-60 shadow-xs cursor-pointer"
            >
              {savingFulfillment ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating Coordinates...</span>
                </>
              ) : (
                <>
                  <MapPin className="w-4 h-4" />
                  <span>Save Delivery Destination</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* 4. Trade Alert & Notification Preferences */}
      <div className="bg-white border border-hairline rounded p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="w-4 h-4 text-forest" />
          <h3 className="font-heading font-semibold text-[16px] text-ink">
            Trade Alert &amp; Dispatch Notifications
          </h3>
        </div>
        <div className="space-y-3 text-[13.5px]">
          <label className="flex items-center justify-between cursor-pointer py-1 border-b border-hairline/60">
            <span>Order Acceptance &amp; Proforma Invoice Alerts</span>
            <input type="checkbox" defaultChecked className="accent-forest" />
          </label>
          <label className="flex items-center justify-between cursor-pointer py-1 border-b border-hairline/60">
            <span>Cold-Chain Dispatch &amp; Live Transit Milestone Updates</span>
            <input type="checkbox" defaultChecked className="accent-forest" />
          </label>
          <label className="flex items-center justify-between cursor-pointer py-1 border-b border-hairline/60">
            <span>Phytosanitary, Waybill &amp; Delivery Note Availability</span>
            <input type="checkbox" defaultChecked className="accent-forest" />
          </label>
          <label className="flex items-center justify-between cursor-pointer py-1">
            <span>Deposit Confirmation &amp; Final Payment Receipts</span>
            <input type="checkbox" defaultChecked className="accent-forest" />
          </label>
        </div>
      </div>

      {/* 5. Session & Security */}
      <div className="bg-white border border-hairline rounded p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-ink-secondary" />
            <h3 className="font-heading font-semibold text-[15.5px] text-ink">
              Security &amp; Active Session
            </h3>
          </div>
          <p className="text-[13px] text-ink-secondary mt-1">
            Signed in as <span className="font-medium text-ink">{user.email || 'buyer'}</span> (Role: {user.role}).
          </p>
        </div>
        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 border border-red-200 text-red-700 hover:bg-red-50 text-[13px] font-medium px-4 py-2.5 rounded transition-colors disabled:opacity-50 cursor-pointer shrink-0"
        >
          {loggingOut ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-red-700" />
              <span>Signing out...</span>
            </>
          ) : (
            <>
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
