'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { ArrowLeft, Loader2, AlertCircle, CheckCircle2, MapPin, Globe, Sparkles } from 'lucide-react';
import { GHANA_REGIONS, GHANA_MAJOR_CITIES } from '@/lib/constants';
import { User, UserRole, MarketType } from '@/types';

export default function RegisterPage() {
  const router = useRouter();
  const { user, setUser } = usePlatformStore();
  const { showToast } = useToast();

  const [marketType, setMarketType] = useState<MarketType>('domestic');

  const [formData, setFormData] = useState({
    company: '',
    contact: '',
    email: '',
    phone: '',
    country: 'Ghana',
    port: 'Accra Cold Depot Hub',
    website: '',
    region: 'Greater Accra',
    city: 'Accra',
    digitalAddress: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);

  // If already authenticated, redirect to active dashboard
  useEffect(() => {
    if (user?.id && user?.email) {
      setIsRedirecting(true);
      const target = user.role === 'admin' ? '/admin/dashboard' : '/portal/dashboard';
      router.replace(target);
    }
  }, [user, router]);

  const handleMarketTypeSwitch = (type: MarketType) => {
    setMarketType(type);
    if (type === 'domestic') {
      setFormData((prev) => ({
        ...prev,
        country: 'Ghana',
        port: 'Accra Cold Depot Hub',
        region: prev.region || 'Greater Accra',
        city: prev.city || 'Accra',
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        country: prev.country === 'Ghana' ? '' : prev.country,
        port: prev.port === 'Accra Cold Depot Hub' ? '' : prev.port,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!formData.agreeTerms) {
      showToast('You must agree to the commercial terms before submitting.', 'error');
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
      const registrationPayload = {
        email: formData.email.trim(),
        password: formData.password,
        name: formData.contact.trim(),
        company: formData.company.trim(),
        country: marketType === 'domestic' ? 'Ghana' : formData.country.trim(),
        port: marketType === 'domestic' ? (formData.port || 'Accra Hub') : formData.port.trim(),
        phone: formData.phone.trim(),
        website: formData.website.trim(),
        buyer_type: marketType,
        region: marketType === 'domestic' ? formData.region : undefined,
        city: marketType === 'domestic' ? formData.city.trim() : undefined,
        digital_address: marketType === 'domestic' ? formData.digitalAddress.trim() : undefined,
      };

      await api.auth.register(registrationPayload);

      if (marketType === 'domestic') {
        // Instant activation for domestic buyers — perform immediate login
        try {
          const authData = await api.auth.login({
            email: formData.email.trim(),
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
            company: authData.user.company || formData.company,
            initials: initials || 'U',
            buyerId: authData.user.buyer_id || undefined,
          };

          if (authData.access_token) {
            localStorage.setItem('nyuli_access_token', authData.access_token);
            document.cookie = `nyuli_access_token=${authData.access_token}; path=/; max-age=86400; SameSite=Lax`;
          }

          setUser(userObj);
          document.cookie = `nyuli_session=${userObj.role}; path=/; max-age=86400; SameSite=Lax`;
          showToast(`Welcome to NYULI Foods! Your domestic buyer account is active.`);
          router.push('/portal/dashboard');
          return;
        } catch {
          showToast('Account registered successfully! Please sign in with your credentials.');
          router.push('/login?registered=domestic');
          return;
        }
      } else {
        // International export buyer KYC review workflow
        showToast('Application successfully submitted to NYULI Export Operations desk.');
        router.push('/pending-approval');
      }
    } catch (err: any) {
      const errorMsg = err.message || 'Registration failed. Please verify your details.';
      setErrorMessage(errorMsg);
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (isRedirecting) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-forest" />
        <p className="text-[13.5px] text-ink-secondary">
          Active session detected. Redirecting to your dashboard...
        </p>
      </div>
    );
  }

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
          Select your market profile below to register for domestic distribution across Ghana or international export consignments.
        </p>
      </div>

      {/* Market Selector Tabs */}
      <div className="mb-5 grid grid-cols-2 gap-2 p-1 bg-surface-muted rounded-lg border border-border">
        <button
          type="button"
          onClick={() => handleMarketTypeSwitch('domestic')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded text-[13px] font-medium transition-all ${
            marketType === 'domestic'
              ? 'bg-white text-forest shadow-sm border border-forest/20'
              : 'text-ink-secondary hover:text-ink'
          }`}
        >
          <MapPin className="w-4 h-4 text-forest" />
          <span>Ghana Domestic Buyer</span>
        </button>

        <button
          type="button"
          onClick={() => handleMarketTypeSwitch('international')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded text-[13px] font-medium transition-all ${
            marketType === 'international'
              ? 'bg-white text-forest shadow-sm border border-forest/20'
              : 'text-ink-secondary hover:text-ink'
          }`}
        >
          <Globe className="w-4 h-4 text-forest" />
          <span>International Export</span>
        </button>
      </div>

      {/* Account Type Notice */}
      {marketType === 'domestic' ? (
        <div className="mb-5 p-3.5 bg-emerald-50/80 border border-emerald-200/80 rounded-lg flex items-start gap-2.5 text-[12.5px] text-emerald-900 leading-relaxed">
          <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-emerald-950">Instant Activation:</span> Domestic Ghana businesses (restaurants, supermarkets, caterers, schools, and bulk buyers) receive instant portal access and direct cold-chain van delivery across all regions.
          </div>
        </div>
      ) : (
        <div className="mb-5 p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-lg flex items-start gap-2.5 text-[12.5px] text-amber-900 leading-relaxed">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-amber-950">Export Compliance Review:</span> International ocean container and air freight consignments are vetted by the NYULI export desk to verify destination phytosanitary and customs documentation.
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
        {/* Company & Contact */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              {marketType === 'domestic' ? 'Business / Restaurant / Company Name *' : 'Company Name *'}
            </label>
            <input
              type="text"
              required
              placeholder={marketType === 'domestic' ? 'e.g. Accra Harvest Kitchen' : 'e.g. Nordic Fresh GmbH'}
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

        {/* Email & Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Business Email *
            </label>
            <input
              type="email"
              required
              placeholder="orders@company.com"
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
              placeholder={marketType === 'domestic' ? '024 123 4567 / +233 ...' : '+31 10 000 0000'}
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        {/* Market-Specific Fields */}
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
                    placeholder="e.g. Accra, Tema, Kumasi"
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
                GhanaPost Digital Address / GPS (Optional for Delivery)
              </label>
              <input
                type="text"
                placeholder="e.g. GA-183-9024 or landmark"
                value={formData.digitalAddress}
                onChange={(e) => setFormData({ ...formData, digitalAddress: e.target.value })}
                className="input-field"
              />
              <p className="text-[11px] text-ink-muted mt-1">
                Enables precise cold-chain van routing directly to your kitchen, supermarket, or warehouse dock.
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
                  placeholder="e.g. Netherlands, United Kingdom, USA"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Destination Port *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rotterdam, London Gateway, Hamburg"
                  value={formData.port}
                  onChange={(e) => setFormData({ ...formData, port: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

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
              I agree to the NYULI Foods commercial terms, quality guidelines, and Privacy Policy.
            </span>
          </label>
          {!formData.agreeTerms && (
            <p className="text-[11px] text-ink-muted pl-6.5">
              You must accept the terms above before submitting your application.
            </p>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !formData.agreeTerms}
          title={!formData.agreeTerms ? 'Please agree to the commercial terms to submit' : undefined}
          className="w-full bg-forest hover:bg-forest-dark text-white font-medium text-[14px] py-2.5 rounded transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {loading
              ? 'Creating Account...'
              : marketType === 'domestic'
              ? 'Activate Domestic Buyer Account'
              : 'Submit International Export Application'}
          </span>
        </button>
      </form>
    </div>
  );
}