'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import {
  clearLocalAuthState,
  hasValidClientSession,
  isSafeInternalRedirect,
  setClientSessionCookies,
} from '@/lib/auth';
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  MapPin,
  Globe,
  Sparkles,
  User as UserIcon,
  Building2,
} from 'lucide-react';
import { GHANA_REGIONS, GHANA_MAJOR_CITIES } from '@/lib/constants';
import { AccountType, User, UserRole, MarketType } from '@/types';

export default function RegisterPage() {
  const router = useRouter();
  const { user, setUser, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();

  const [marketType, setMarketType] = useState<MarketType>('domestic');
  const [accountType, setAccountType] = useState<AccountType>('individual');

  const [formData, setFormData] = useState({
    company: '',
    contact: '',
    email: '',
    phone: '',
    country: 'Ghana',
    port: '',
    website: '',
    region: 'Ashanti',
    city: 'Kumasi',
    digitalAddress: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isIndividual = accountType === 'individual';
  const requiresApproval = marketType === 'international' && accountType === 'company';

  // Only redirect if a valid, non-expired JWT exists; purge stale cached users cleanly
  useEffect(() => {
    if (user?.id && user?.email) {
      if (hasValidClientSession()) {
        const rawRedirect =
          typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search).get('redirect') || ''
            : '';
        const target = isSafeInternalRedirect(rawRedirect, user.role)
          ? rawRedirect
          : user.role === 'admin'
          ? '/admin/dashboard'
          : '/portal/dashboard';
        router.replace(target);
      } else {
        clearLocalAuthState();
      }
    }
  }, [user, router]);

  const handleMarketTypeSwitch = (type: MarketType) => {
    setMarketType(type);
    if (type === 'domestic') {
      setFormData((prev) => ({
        ...prev,
        country: 'Ghana',
        region: prev.region || 'Ashanti',
        city: prev.city || 'Kumasi',
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        country: prev.country === 'Ghana' ? '' : prev.country,
        port: '',
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!formData.agreeTerms) {
      showToast('You must agree to the terms before submitting.', 'error');
      return;
    }

    if (!isIndividual && formData.company.trim().length < 2) {
      const msg = 'Please enter your company or business name.';
      setErrorMessage(msg);
      showToast(msg, 'error');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      const msg = 'Passwords do not match.';
      setErrorMessage(msg);
      showToast(msg, 'error');
      return;
    }

    if (formData.password.length < 8) {
      const msg = 'Password must be at least 8 characters.';
      setErrorMessage(msg);
      showToast(msg, 'error');
      return;
    }

    setLoading(true);
    try {
      const cleanName = formData.contact.trim();
      const cleanCompany = isIndividual ? '' : formData.company.trim();
      const cleanCountry = marketType === 'domestic' ? 'Ghana' : formData.country.trim();
      const cleanPort =
        marketType === 'domestic'
          ? `${formData.city.trim() || 'Kumasi'}, ${formData.region || 'Ashanti'}`
          : formData.port.trim();

      const registrationPayload = {
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        name: cleanName,
        account_type: accountType,
        company: cleanCompany,
        country: cleanCountry,
        port: cleanPort,
        phone: formData.phone.trim(),
        website: isIndividual ? '' : formData.website.trim(),
        buyer_type: marketType,
        region: marketType === 'domestic' ? formData.region : undefined,
        city: marketType === 'domestic' ? formData.city.trim() : formData.port.trim(),
        digital_address: marketType === 'domestic' ? formData.digitalAddress.trim() : undefined,
      };

      await api.auth.register(registrationPayload);

      if (!requiresApproval) {
        // Instant access for Ghana (Individual & Company) and International Individuals
        try {
          const authData = await api.auth.login({
            email: formData.email.trim().toLowerCase(),
            password: formData.password,
          });

          const initials = authData.user.name
            ? authData.user.name
                .split(' ')
                .filter(Boolean)
                .map((n: string) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()
            : authData.user.email.slice(0, 2).toUpperCase();

          const userObj: User = {
            id: authData.user.id,
            role: authData.user.role as UserRole,
            name: authData.user.name || authData.user.email,
            email: authData.user.email,
            company: isIndividual
              ? 'Individual Account'
              : authData.user.company || cleanCompany,
            initials: initials || 'U',
            buyerId: authData.user.buyer_id || undefined,
            emailVerified: authData.user.email_verified ?? false,
          };

          setClientSessionCookies(authData.access_token, userObj.role, 86400);
          setUser(userObj);
          void syncFromBackend(true);
          showToast('Welcome to NYULI Foods! Your buyer account is active.');
          const redirectParam =
            typeof window !== 'undefined'
              ? new URLSearchParams(window.location.search).get('redirect') || ''
              : '';
          const nextDest = isSafeInternalRedirect(redirectParam, userObj.role)
            ? redirectParam
            : '/portal/dashboard';
          router.push(nextDest);
          return;
        } catch {
          showToast('Account registered successfully! Please sign in with your credentials.');
          router.push('/login?registered=1');
          return;
        }
      } else {
        // International company KYC review workflow
        showToast('Company application submitted to NYULI Export Operations for verification.');
        router.push('/pending-approval');
      }
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error && err.message
          ? err.message
          : 'Registration failed. Please verify your details.';
      setErrorMessage(errorMsg);
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/login"
          className="text-[13px] text-forest font-medium hover:underline mb-4 inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </Link>
        <h2 className="font-heading font-semibold text-[24px] text-ink">
          Create Your Buyer Account
        </h2>
        <p className="text-[13.5px] text-ink-secondary mt-1">
          Order fresh and frozen Ghanaian produce as an individual buyer or a registered business—locally in Ghana or internationally.
        </p>
      </div>

      {/* Step 1: Account Type Selector (Individual vs Company) */}
      <div className="mb-4">
        <span className="block text-[12px] font-medium text-ink mb-1.5">
          I am registering as *
        </span>
        <div className="grid grid-cols-2 gap-2 p-1 bg-offwhite rounded-lg border border-hairline">
          <button
            type="button"
            onClick={() => setAccountType('individual')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded text-[13px] font-medium transition-all cursor-pointer ${
              accountType === 'individual'
                ? 'bg-white text-forest shadow-sm border border-forest/25'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <UserIcon className="w-4 h-4 text-forest shrink-0" />
            <span>Individual</span>
          </button>

          <button
            type="button"
            onClick={() => setAccountType('company')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded text-[13px] font-medium transition-all cursor-pointer ${
              accountType === 'company'
                ? 'bg-white text-forest shadow-sm border border-forest/25'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Building2 className="w-4 h-4 text-forest shrink-0" />
            <span>Company / Business</span>
          </button>
        </div>
      </div>

      {/* Step 2: Market Selector (Ghana Domestic vs International) */}
      <div className="mb-5">
        <span className="block text-[12px] font-medium text-ink mb-1.5">
          Delivery Market *
        </span>
        <div className="grid grid-cols-2 gap-2 p-1 bg-offwhite rounded-lg border border-hairline">
          <button
            type="button"
            onClick={() => handleMarketTypeSwitch('domestic')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded text-[13px] font-medium transition-all cursor-pointer ${
              marketType === 'domestic'
                ? 'bg-white text-forest shadow-sm border border-forest/25'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <MapPin className="w-4 h-4 text-forest shrink-0" />
            <span>Ghana Domestic</span>
          </button>

          <button
            type="button"
            onClick={() => handleMarketTypeSwitch('international')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded text-[13px] font-medium transition-all cursor-pointer ${
              marketType === 'international'
                ? 'bg-white text-forest shadow-sm border border-forest/25'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Globe className="w-4 h-4 text-forest shrink-0" />
            <span>International</span>
          </button>
        </div>
      </div>

      {/* Dynamic Access & Approval Notice */}
      {!requiresApproval ? (
        <div className="mb-5 p-3.5 bg-emerald-50/80 border border-emerald-200/80 rounded-lg flex items-start gap-2.5 text-[12.5px] text-emerald-900 leading-relaxed">
          <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-emerald-950">Instant Portal Access:</span>{' '}
            {marketType === 'domestic' && isIndividual
              ? 'Personal buyers across Ghana get immediate access to browse produce and schedule cold-chain delivery or pickup.'
              : marketType === 'domestic'
              ? 'Ghanaian businesses (restaurants, hotels, supermarkets, caterers, and institutions) get immediate access to wholesale ordering.'
              : 'International individual buyers receive immediate access to browse the catalog and submit orders—our team confirms freight & delivery before dispatch.'}
          </div>
        </div>
      ) : (
        <div className="mb-5 p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-lg flex items-start gap-2.5 text-[12.5px] text-amber-900 leading-relaxed">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-amber-950">Trade Account Verification:</span>{' '}
            International company applications are reviewed by our Export Operations desk to verify commercial import &amp; phytosanitary requirements before activation.
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-[13px] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Identity Fields: Individual vs Company */}
        {isIndividual ? (
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="Enter your full name"
              value={formData.contact}
              onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
              className="input-field"
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                {marketType === 'domestic' ? 'Business / Company Name *' : 'Company Name *'}
              </label>
              <input
                type="text"
                required
                placeholder={
                  marketType === 'domestic' ? 'e.g. Kumasi Harvest Kitchen' : 'e.g. Nordic Fresh GmbH'
                }
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Contact Person *
              </label>
              <input
                type="text"
                required
                placeholder="Full name"
                value={formData.contact}
                onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
        )}

        {/* Email & Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              {isIndividual ? 'Email Address *' : 'Business Email *'}
            </label>
            <input
              type="email"
              required
              placeholder={isIndividual ? 'you@email.com' : 'orders@company.com'}
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Phone / WhatsApp Number *
            </label>
            <input
              type="tel"
              required
              placeholder={marketType === 'domestic' ? '024 450 2917 / +233 ...' : '+44 20 0000 0000'}
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        {/* Market-Specific Location Fields */}
        {marketType === 'domestic' ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Ghana Region *
                </label>
                <select
                  required
                  value={formData.region}
                  onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                  className="input-field cursor-pointer"
                >
                  {GHANA_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r} Region
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  City / Town *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kumasi, Accra, Tema"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="input-field"
                    list="ghana-major-cities-list"
                  />
                  <datalist id="ghana-major-cities-list">
                    {GHANA_MAJOR_CITIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                GhanaPost Digital Address / GPS (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. AK-W535-55450 or nearby landmark"
                value={formData.digitalAddress}
                onChange={(e) => setFormData({ ...formData, digitalAddress: e.target.value })}
                className="input-field"
              />
              <p className="text-[11px] text-ink-muted mt-1">
                Helps our dispatch team route cold-chain delivery straight to your location.
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Destination Country *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. United Kingdom, Netherlands, USA"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  {isIndividual ? 'Delivery City / Area *' : 'Destination Port / City *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    isIndividual ? 'e.g. London, New York, Toronto' : 'e.g. Rotterdam, London Gateway, Hamburg'
                  }
                  value={formData.port}
                  onChange={(e) => setFormData({ ...formData, port: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            {!isIndividual && (
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Business Website (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://company.com"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  className="input-field"
                />
              </div>
            )}
          </>
        )}

        {/* Password */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Password *
            </label>
            <input
              type="password"
              required
              minLength={8}
              placeholder="Minimum 8 characters"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Confirm Password *
            </label>
            <input
              type="password"
              required
              minLength={8}
              placeholder="Confirm password"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        {/* Terms */}
        <div className="pt-1 space-y-1.5">
          <label className="flex items-start gap-2.5 text-[12.5px] text-ink-secondary cursor-pointer select-none">
            <input
              type="checkbox"
              required
              checked={formData.agreeTerms}
              onChange={(e) => setFormData({ ...formData, agreeTerms: e.target.checked })}
              className="mt-0.5 accent-forest w-4 h-4 cursor-pointer"
            />
            <span className="leading-snug">
              I agree to the NYULI Foods terms of service, quality guidelines, and Privacy Policy.
            </span>
          </label>
          {!formData.agreeTerms && (
            <p className="text-[11px] text-ink-muted pl-6.5">
              You must accept the terms above before creating your account.
            </p>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !formData.agreeTerms}
          title={!formData.agreeTerms ? 'Please agree to the terms to submit' : undefined}
          className="w-full bg-forest hover:bg-forest-dark text-white font-medium text-[14px] py-2.5 rounded transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {loading
              ? 'Creating Account...'
              : requiresApproval
              ? 'Submit International Company Application'
              : 'Create & Activate Buyer Account'}
          </span>
        </button>
      </form>
    </div>
  );
}
