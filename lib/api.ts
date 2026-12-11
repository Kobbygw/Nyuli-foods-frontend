/**
 * NYULI Foods — Backend API Client Bridge
 * Connects the Next.js frontend to the FastAPI / Supabase backend engine.
 */

import { Product, Order, Buyer, ExportDocument, LogisticsDetails, MarketType, CurrencyType, DeliveryMethod, User, AdminInvitation, InvitationVerifyInfo, Notification, OrderMessage, TelemetryRecord, PaystackConfig, PaystackInitResult, PaymentTransaction, PaystackVerifyResult, AuditLogEntry, AuditLogListResponse, AuditLogQueryParams, AdminPaymentLedgerResponse, CurrencyLedgerTotals, GuestCheckoutPayload, GuestCheckoutResult, PublicTrackedOrder, OrderLineItem, AccountType, OrderStatusLabel, MilestoneIndex, PaymentStatus } from '@/types';
import { emitSessionExpired } from './auth';
import {
  transformProduct,
  toBackendProduct,
  transformOrder,
  toBackendOrder,
  transformBuyer,
  toBackendBuyerProfile,
  transformDocument,
  toBackendDocument,
  transformDeliveryMethod,
  toBackendDeliveryMethod,
  transformAdminUser,
  transformAdminInvitation,
} from './transformers';
import { getBrowserAccessToken } from './token';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'
).replace(/\/+$/, '');

const DEFAULT_API_TIMEOUT_MS = 25_000;

async function fetchAPI<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  // Attach JWT Bearer token from cookie / sessionStorage / localStorage for cross-origin API calls
  if (typeof window !== 'undefined' && !headers.has('Authorization')) {
    const token = getBrowserAccessToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  let response: Response;
  const controller = options.signal ? null : new AbortController();
  const timeoutId = controller
    ? setTimeout(() => controller.abort(), DEFAULT_API_TIMEOUT_MS)
    : null;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include', // Include cross-origin session cookies alongside Bearer header
      signal: options.signal ?? controller?.signal,
    });
  } catch (networkErr: unknown) {
    const isAbort = networkErr instanceof DOMException && networkErr.name === 'AbortError';
    const rawMsg = isAbort
      ? 'Request timed out'
      : networkErr instanceof Error
        ? networkErr.message
        : 'Network error';
    throw new Error(
      `Unable to reach API server (${rawMsg}). If the backend is waking up or deploying, please wait a few seconds and try again.`
    );
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  if (!response.ok) {
    let errorDetail = `API Error: ${response.status} ${response.statusText}`;
    try {
      const errorJson = await response.json();
      if (Array.isArray(errorJson.detail)) {
        errorDetail = errorJson.detail
          .map((d: any) => d?.msg || JSON.stringify(d))
          .join('; ');
      } else if (typeof errorJson.detail === 'string' && errorJson.detail) {
        errorDetail = errorJson.detail;
      }
    } catch {
      // Fallback to generic statusText
    }

    // Trigger clean Session Expired modal on 401, or when a buyer's account was suspended/deactivated
    const isAccountRevoked403 =
      response.status === 403 &&
      /(suspended|deactivated|declined|only active accounts)/i.test(errorDetail);

    if (
      (response.status === 401 || isAccountRevoked403) &&
      typeof window !== 'undefined' &&
      !endpoint.startsWith('/auth/login') &&
      !endpoint.startsWith('/auth/register')
    ) {
      const currentPath = window.location.pathname || '';
      if (currentPath.startsWith('/admin') || currentPath.startsWith('/portal')) {
        emitSessionExpired(errorDetail);
      }
    }

    throw new Error(errorDetail);
  }

  if (response.status === 204) {
    return null as T;
  }

  return response.json() as Promise<T>;
}

async function downloadProtectedBlob(endpoint: string, fallbackFilename: string): Promise<void> {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const headers = new Headers();
  if (typeof window !== 'undefined') {
    const token = getBrowserAccessToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const response = await fetch(url, {
    method: 'GET',
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    let detail = `Download failed (${response.status})`;
    try {
      const errJson = await response.json();
      if (typeof errJson.detail === 'string' && errJson.detail) {
        detail = errJson.detail;
      }
    } catch {
      // ignore
    }
    if (response.status === 401 && typeof window !== 'undefined') {
      emitSessionExpired(detail);
    }
    throw new Error(detail);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

export const api = {
  // Authentication & Identity
  auth: {
    login: (payload: { email: string; password: string }) =>
      fetchAPI<{ access_token: string; user: any }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    register: (payload: {
      email: string;
      password: string;
      name: string;
      account_type?: string;
      company?: string;
      country?: string;
      port?: string;
      phone?: string;
      website?: string;
      buyer_type?: string;
      region?: string;
      city?: string;
      digital_address?: string;
    }) =>
      fetchAPI<any>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    me: () => fetchAPI<any>('/auth/me'),
    logout: () =>
      fetchAPI<{ message: string }>('/auth/logout', {
        method: 'POST',
      }),
    verifyEmail: (token: string) =>
      fetchAPI<{ verified: boolean; email: string; message: string }>('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token }),
      }),
    resendVerification: () =>
      fetchAPI<{ sent: boolean; already_verified: boolean; message: string }>(
        '/auth/resend-verification',
        {
          method: 'POST',
        }
      ),
    resendVerificationPublic: (email: string) =>
      fetchAPI<{ sent: boolean; already_verified: boolean; message: string }>(
        '/auth/resend-verification-public',
        {
          method: 'POST',
          body: JSON.stringify({ email }),
        }
      ),
    verifyInvitation: async (token: string): Promise<InvitationVerifyInfo> => {
      const raw = await fetchAPI<any>('/auth/invitations/verify', {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
      return {
        valid: Boolean(raw.valid),
        name: raw.name || '',
        email: raw.email || '',
        roleTitle: raw.role_title ?? raw.roleTitle ?? '',
        invitedByName: raw.invited_by_name ?? raw.invitedByName ?? 'NYULI Operations',
        expiresAt: raw.expires_at ?? raw.expiresAt ?? '',
      };
    },
    acceptInvitation: (payload: { token: string; password: string; name?: string }) =>
      fetchAPI<{ access_token: string; user: any }>('/auth/invitations/accept', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    forgotPassword: (email: string) =>
      fetchAPI<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    verifyPasswordReset: (token: string) =>
      fetchAPI<{ valid: boolean; email: string }>('/auth/reset-password/verify', {
        method: 'POST',
        body: JSON.stringify({ token }),
      }),
    resetPassword: (payload: { token: string; password: string }) =>
      fetchAPI<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  // Produce Catalog
  products: {
    list: async (category?: string, publicOnly = false): Promise<Product[]> => {
      const params = new URLSearchParams();
      if (category && category !== 'All') params.set('category', category);
      if (publicOnly) params.set('public_only', 'true');
      const query = params.toString() ? `?${params.toString()}` : '';
      const raw = await fetchAPI<any[]>(`/products${query}`);
      return Array.isArray(raw) ? raw.map(transformProduct) : [];
    },
    get: async (id: string): Promise<Product> => {
      const raw = await fetchAPI<any>(`/products/${id}`);
      return transformProduct(raw);
    },
    create: async (data: Partial<Product>): Promise<Product> => {
      const payload = toBackendProduct(data);
      const raw = await fetchAPI<any>('/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return transformProduct(raw);
    },
    update: async (id: string, data: Partial<Product>): Promise<Product> => {
      const payload = toBackendProduct(data);
      const raw = await fetchAPI<any>(`/products/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      return transformProduct(raw);
    },
    delete: (id: string): Promise<void> =>
      fetchAPI<void>(`/products/${id}`, {
        method: 'DELETE',
      }),
    downloadSpecSheet: (id: string, fallbackFilename = 'NYULI_Spec_Sheet.pdf'): Promise<void> =>
      downloadProtectedBlob(`/products/${encodeURIComponent(id)}/spec-sheet`, fallbackFilename),
  },

  // Verified Buyers & KYC
  buyers: {
    list: async (): Promise<Buyer[]> => {
      const raw = await fetchAPI<any[]>('/buyers');
      return Array.isArray(raw) ? raw.map(transformBuyer) : [];
    },
    get: async (id: string): Promise<Buyer> => {
      const raw = await fetchAPI<any>(`/buyers/${id}`);
      return transformBuyer(raw);
    },
    updateStatus: async (id: string, status: string, internalNotes?: string): Promise<Buyer> => {
      const raw = await fetchAPI<any>(`/buyers/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, internal_notes: internalNotes }),
      });
      return transformBuyer(raw);
    },
    updateProfile: async (id: string, data: Partial<Buyer>): Promise<Buyer> => {
      const payload = toBackendBuyerProfile(data);
      const raw = await fetchAPI<any>(`/buyers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      return transformBuyer(raw);
    },
    delete: async (id: string): Promise<void> => {
      await fetchAPI<void>(`/buyers/${id}`, {
        method: 'DELETE',
      });
    },
    requestUpgrade: async (
      id: string,
      payload: {
        target_tier: 'ghana_company' | 'international_company';
        company: string;
        country?: string;
        port?: string;
        website?: string;
      }
    ): Promise<Buyer> => {
      const raw = await fetchAPI<any>(`/buyers/${id}/upgrade`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return transformBuyer(raw);
    },
    decideUpgrade: async (
      id: string,
      action: 'approve' | 'decline',
      internalNotes?: string
    ): Promise<Buyer> => {
      const raw = await fetchAPI<any>(`/buyers/${id}/upgrade/decision`, {
        method: 'POST',
        body: JSON.stringify({ action, internal_notes: internalNotes }),
      });
      return transformBuyer(raw);
    },
  },

  // Consignments & Orders (Domestic & Export)
  orders: {
    list: async (buyerId?: string, statusLabel?: string, marketType?: string): Promise<Order[]> => {
      const params = new URLSearchParams();
      if (buyerId) params.set('buyer_id', buyerId);
      if (statusLabel && statusLabel !== 'ALL') params.set('status_label', statusLabel);
      if (marketType && marketType !== 'ALL') params.set('market_type', marketType);
      const query = params.toString() ? `?${params.toString()}` : '';
      const raw = await fetchAPI<any[]>(`/orders${query}`);
      return Array.isArray(raw) ? raw.map(transformOrder) : [];
    },
    get: async (id: string): Promise<Order> => {
      const raw = await fetchAPI<any>(`/orders/${id}`);
      return transformOrder(raw);
    },
    create: async (data: {
      buyerId: string;
      product: string;
      quantity: string;
      items?: Array<{ productId: string; cartons: number }>;
      destination?: string;
      country?: string;
      incoterm?: string;
      shippingNotes?: string;
      contactPhone?: string;
      shippingAddress?: string;
      marketType?: MarketType;
      currency?: CurrencyType;
      region?: string;
      city?: string;
      digitalAddress?: string;
      deliveryMethod?: string;
      paymentMethodUsed?: string;
      buyerPoNumber?: string;
    }): Promise<Order> => {
      const payload = toBackendOrder(data);
      const raw = await fetchAPI<any>('/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return transformOrder(raw);
    },
    updateMilestone: async (
      id: string,
      data: {
        milestoneIndex: number;
        statusLabel?: string;
        stageName?: string;
        location: string;
        note: string;
        notifyBuyer?: boolean;
        reeferTemp?: string;
        allowRegression?: boolean;
      }
    ): Promise<Order> => {
      const payload: Record<string, any> = {
        milestone_index: data.milestoneIndex,
        status_label: data.statusLabel,
        stage_name: data.stageName,
        location: data.location,
        note: data.note,
        notify_buyer: data.notifyBuyer ?? true,
        allow_regression: Boolean(data.allowRegression),
      };
      if (data.reeferTemp && data.reeferTemp.trim()) {
        payload.reefer_temp = data.reeferTemp.trim();
      }
      const raw = await fetchAPI<any>(`/orders/${id}/milestone`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      return transformOrder(raw);
    },
    updateLogistics: async (
      id: string,
      data: Partial<LogisticsDetails>
    ): Promise<Order> => {
      const payload = {
        carrier: data.carrier,
        container_no: data.containerNo,
        tracking_ref: data.trackingRef,
        dispatch_date: data.dispatchDate,
        eta: data.eta,
      };
      const raw = await fetchAPI<any>(`/orders/${id}/logistics`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      return transformOrder(raw);
    },
    updatePayment: async (
      id: string,
      data: {
        paymentStatus: string;
        paymentRef?: string;
        paymentDate?: string;
        paidAmount?: number;
      }
    ): Promise<Order> => {
      const payload = {
        payment_status: data.paymentStatus,
        payment_ref: data.paymentRef,
        payment_date: data.paymentDate,
        paid_amount: data.paidAmount,
      };
      const raw = await fetchAPI<any>(`/orders/${id}/payment`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      return transformOrder(raw);
    },
    submitPaymentProof: async (
      id: string,
      data: {
        paymentRef: string;
        paymentDate?: string;
        paymentMethod?: string;
        amountSent?: number;
        storagePath?: string;
        filename?: string;
      }
    ): Promise<Order> => {
      const raw = await fetchAPI<any>(`/orders/${encodeURIComponent(id)}/payment-proof`, {
        method: 'POST',
        body: JSON.stringify({
          payment_ref: data.paymentRef,
          payment_date: data.paymentDate,
          payment_method: data.paymentMethod,
          amount_sent: data.amountSent,
          storage_path: data.storagePath,
          filename: data.filename,
        }),
      });
      return transformOrder(raw);
    },
    updateQuote: async (
      id: string,
      data: { totalAmount: number; note?: string; notifyBuyer?: boolean }
    ): Promise<Order> => {
      const raw = await fetchAPI<any>(`/orders/${encodeURIComponent(id)}/quote`, {
        method: 'PATCH',
        body: JSON.stringify({
          total_amount: data.totalAmount,
          note: data.note,
          notify_buyer: data.notifyBuyer ?? true,
        }),
      });
      return transformOrder(raw);
    },
    cancel: async (id: string, reason = ''): Promise<Order> => {
      const raw = await fetchAPI<any>(`/orders/${encodeURIComponent(id)}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      return transformOrder(raw);
    },
    downloadPaymentProof: (id: string, fallbackFilename = 'payment_receipt.pdf'): Promise<void> =>
      downloadProtectedBlob(
        `/orders/${encodeURIComponent(id)}/payment-proof/download`,
        fallbackFilename
      ),
    downloadPdf: (
      id: string,
      docType: 'proforma' | 'invoice' | 'packing_list' = 'proforma'
    ): Promise<void> =>
      downloadProtectedBlob(
        `/orders/${encodeURIComponent(id)}/pdf?doc_type=${encodeURIComponent(docType)}`,
        `NYULI_${docType}_${id}.pdf`
      ),
    downloadCompliancePack: (id: string): Promise<void> =>
      downloadProtectedBlob(
        `/orders/${encodeURIComponent(id)}/compliance-pack`,
        `NYULI_Compliance_Pack_${id}.zip`
      ),
    listMessages: async (id: string): Promise<OrderMessage[]> => {
      const raw = await fetchAPI<any[]>(`/orders/${encodeURIComponent(id)}/messages`);
      return Array.isArray(raw)
        ? raw.map((m) => ({
            id: m.id,
            orderId: m.order_id ?? m.orderId ?? id,
            senderRole: m.sender_role ?? m.senderRole ?? 'buyer',
            senderName: m.sender_name ?? m.senderName ?? '',
            body: m.body ?? '',
            createdAt: m.created_at ?? m.createdAt ?? '',
          }))
        : [];
    },
    postMessage: async (id: string, body: string): Promise<OrderMessage> => {
      const m = await fetchAPI<any>(`/orders/${encodeURIComponent(id)}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      });
      return {
        id: m.id,
        orderId: m.order_id ?? m.orderId ?? id,
        senderRole: m.sender_role ?? m.senderRole ?? 'buyer',
        senderName: m.sender_name ?? m.senderName ?? '',
        body: m.body ?? '',
        createdAt: m.created_at ?? m.createdAt ?? '',
      };
    },
  },

  // Statutory Trade Documents Vault
  documents: {
    list: async (orderId?: string, buyerId?: string): Promise<ExportDocument[]> => {
      const params = new URLSearchParams();
      if (orderId) params.set('order_id', orderId);
      if (buyerId) params.set('buyer_id', buyerId);
      const query = params.toString() ? `?${params.toString()}` : '';
      const raw = await fetchAPI<any[]>(`/documents${query}`);
      return Array.isArray(raw) ? raw.map(transformDocument) : [];
    },
    create: async (data: {
      name: string;
      type: string;
      orderId?: string;
      buyerId?: string;
      size?: string;
      storagePath?: string;
    }): Promise<ExportDocument> => {
      const payload = toBackendDocument(data);
      const raw = await fetchAPI<any>('/documents', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return transformDocument(raw);
    },
    delete: (id: string): Promise<void> =>
      fetchAPI<void>(`/documents/${id}`, {
        method: 'DELETE',
      }),
    download: (id: string, fallbackFilename = 'document.pdf'): Promise<void> =>
      downloadProtectedBlob(
        `/documents/${encodeURIComponent(id)}/download`,
        fallbackFilename
      ),
  },

  // Cold-Chain Telemetry Radar
  telemetry: {
    getRadar: (orderId?: string) => {
      const qs = orderId ? `?order_id=${encodeURIComponent(orderId)}` : '';
      return fetchAPI<TelemetryRecord[]>(`/telemetry/radar${qs}`);
    },
    logSensorReading: (data: Partial<TelemetryRecord>) =>
      fetchAPI<TelemetryRecord>('/telemetry/log', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },

  // Persistent Operational Notifications
  notifications: {
    list: async (): Promise<Notification[]> => {
      const raw = await fetchAPI<any[]>('/notifications');
      return Array.isArray(raw)
        ? raw.map((n) => ({
            id: n.id,
            role: n.role,
            title: n.title,
            desc: n.desc ?? n.message ?? '',
            time: n.time ?? '',
            read: Boolean(n.read),
            route: n.route ?? '',
          }))
        : [];
    },
    markRead: (id: string) =>
      fetchAPI<any>(`/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
      }),
    markAllRead: () =>
      fetchAPI<{ updated: number }>('/notifications/read-all', {
        method: 'POST',
      }),
  },

  // S3 File & Document Uploads
  upload: {
    image: (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return fetchAPI<{ url: string; key: string; filename: string; storage: string }>(
        '/upload/image',
        {
          method: 'POST',
          body: formData,
        }
      );
    },
    document: (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return fetchAPI<{ url: string; key: string; filename: string; storage: string }>(
        '/upload/document',
        {
          method: 'POST',
          body: formData,
        }
      );
    },
  },

  // Export Inquiries & Lead Generation
  inquiries: {
    create: (data: {
      name: string;
      email: string;
      company?: string;
      country: string;
      product: string;
      quantity?: string;
      unit?: string;
      incoterm?: string;
      message?: string;
    }) =>
      fetchAPI<any>('/inquiries', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    list: (statusFilter?: string) => {
      const query = statusFilter && statusFilter !== 'ALL' ? `?status_filter=${statusFilter}` : '';
      return fetchAPI<any[]>(`/inquiries${query}`);
    },
    updateStatus: (id: string, status: string) =>
      fetchAPI<any>(`/inquiries/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
  },

  // Delivery Methods & Logistics Corridors (Domestic & International)
  deliveryMethods: {
    list: async (marketType?: string, activeOnly = false): Promise<DeliveryMethod[]> => {
      const params = new URLSearchParams();
      if (marketType && marketType !== 'ALL') params.set('market_type', marketType);
      if (activeOnly) params.set('active_only', 'true');
      const query = params.toString() ? `?${params.toString()}` : '';
      const raw = await fetchAPI<any[]>(`/delivery-methods${query}`);
      return Array.isArray(raw) ? raw.map(transformDeliveryMethod) : [];
    },
    create: async (data: Partial<DeliveryMethod>): Promise<DeliveryMethod> => {
      const payload = toBackendDeliveryMethod(data);
      const raw = await fetchAPI<any>('/delivery-methods', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return transformDeliveryMethod(raw);
    },
    update: async (id: string, data: Partial<DeliveryMethod>): Promise<DeliveryMethod> => {
      const payload = toBackendDeliveryMethod(data);
      const raw = await fetchAPI<any>(`/delivery-methods/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      return transformDeliveryMethod(raw);
    },
    delete: async (id: string): Promise<void> => {
      await fetchAPI<void>(`/delivery-methods/${id}`, {
        method: 'DELETE',
      });
    },
  },

  // Operations & Admin Staff Personnel
  adminUsers: {
    list: async (): Promise<User[]> => {
      const raw = await fetchAPI<any[]>('/admin/users');
      return Array.isArray(raw) ? raw.map(transformAdminUser) : [];
    },
    create: async (data: { name: string; email: string; password: string }): Promise<User> => {
      const raw = await fetchAPI<any>('/admin/users', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return transformAdminUser(raw);
    },
    listInvitations: async (): Promise<AdminInvitation[]> => {
      const raw = await fetchAPI<any[]>('/admin/users/invitations');
      return Array.isArray(raw) ? raw.map(transformAdminInvitation) : [];
    },
    invite: async (data: {
      name: string;
      email: string;
      roleTitle?: string;
    }): Promise<AdminInvitation> => {
      const raw = await fetchAPI<any>('/admin/users/invite', {
        method: 'POST',
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          role_title: data.roleTitle || '',
        }),
      });
      return transformAdminInvitation(raw);
    },
    resendInvitation: async (inviteId: string): Promise<AdminInvitation> => {
      const raw = await fetchAPI<any>(`/admin/users/invitations/${inviteId}/resend`, {
        method: 'POST',
      });
      return transformAdminInvitation(raw);
    },
    revokeInvitation: async (inviteId: string): Promise<void> => {
      await fetchAPI<void>(`/admin/users/invitations/${inviteId}`, {
        method: 'DELETE',
      });
    },
    toggleStatus: async (id: string, isActive: boolean): Promise<User> => {
      const raw = await fetchAPI<any>(`/admin/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: isActive }),
      });
      return transformAdminUser(raw);
    },
    delete: async (id: string): Promise<void> => {
      await fetchAPI<void>(`/admin/users/${id}`, {
        method: 'DELETE',
      });
    },
  },

  // Landing Page CMS & Site Content
  content: {
    getAll: async (): Promise<Record<string, any>> => {
      return fetchAPI<Record<string, any>>('/content');
    },
    getSection: async (sectionKey: string): Promise<any> => {
      return fetchAPI<any>(`/content/${sectionKey}`);
    },
    updateSection: async (
      sectionKey: string,
      payload: {
        title?: string;
        subtitle?: string;
        content_data: any;
        is_published?: boolean;
      }
    ): Promise<any> => {
      return fetchAPI<any>(`/content/${sectionKey}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },
    resetSection: async (sectionKey: string): Promise<any> => {
      return fetchAPI<any>(`/content/${sectionKey}/reset`, {
        method: 'POST',
      });
    },
  },

  // Paystack Online Payments (MoMo, Card & Bank Transfer)
  payments: {
    getPaystackConfig: async (): Promise<PaystackConfig> => {
      const raw = await fetchAPI<any>('/payments/paystack/config');
      return {
        configured: Boolean(raw?.configured),
        mode: raw?.mode || 'unconfigured',
        enabledCurrencies: Array.isArray(raw?.enabled_currencies) ? raw.enabled_currencies : ['GHS'],
        channels: Array.isArray(raw?.channels) ? raw.channels : ['mobile_money', 'card'],
      };
    },
    initializePaystack: async (
      orderId: string,
      amountOverride?: number
    ): Promise<PaystackInitResult> => {
      const payload: Record<string, any> = { order_id: orderId };
      if (typeof amountOverride === 'number' && amountOverride > 0) {
        payload.amount_override = amountOverride;
      }
      const raw = await fetchAPI<any>('/payments/paystack/initialize', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return {
        authorizationUrl: raw.authorization_url,
        accessCode: raw.access_code || '',
        reference: raw.reference,
        amount: Number(raw.amount),
        currency: (raw.currency || 'GHS') as CurrencyType,
        mode: raw.mode || 'test',
      };
    },
    verifyPaystack: async (reference: string): Promise<PaystackVerifyResult> => {
      const raw = await fetchAPI<any>(
        `/payments/paystack/verify/${encodeURIComponent(reference)}`
      );
      const t = raw.transaction || {};
      return {
        verified: Boolean(raw.verified),
        status: raw.status || t.status || 'initialized',
        alreadySettled: Boolean(raw.already_settled),
        transaction: {
          id: t.id,
          orderId: t.order_id,
          buyerId: t.buyer_id,
          provider: t.provider || 'paystack',
          reference: t.reference,
          providerTransactionId: t.provider_transaction_id ?? null,
          currency: (t.currency || 'GHS') as CurrencyType,
          amountMinor: Number(t.amount_minor || 0),
          amountMajor: Number(t.amount_major || 0),
          channel: t.channel || '',
          channelDetail: t.channel_detail || '',
          status: t.status || 'initialized',
          gatewayResponse: t.gateway_response || '',
          customerEmail: t.customer_email || '',
          mode: t.mode || 'test',
          paidAt: t.paid_at ?? null,
          createdAt: t.created_at || '',
        },
        order: transformOrder(raw.order),
      };
    },
    listForOrder: async (orderId: string): Promise<PaymentTransaction[]> => {
      const raw = await fetchAPI<any[]>(`/payments/orders/${encodeURIComponent(orderId)}`);
      return Array.isArray(raw)
        ? raw.map((t) => ({
            id: t.id,
            orderId: t.order_id,
            buyerId: t.buyer_id,
            provider: t.provider || 'paystack',
            reference: t.reference,
            providerTransactionId: t.provider_transaction_id ?? null,
            currency: (t.currency || 'GHS') as CurrencyType,
            amountMinor: Number(t.amount_minor || 0),
            amountMajor: Number(t.amount_major || 0),
            channel: t.channel || '',
            channelDetail: t.channel_detail || '',
            status: t.status || 'initialized',
            gatewayResponse: t.gateway_response || '',
            customerEmail: t.customer_email || '',
            mode: t.mode || 'test',
            paidAt: t.paid_at ?? null,
            createdAt: t.created_at || '',
          }))
        : [];
    },
    getAdminLedger: async (params: {
      status?: string;
      currency?: string;
      search?: string;
      page?: number;
      pageSize?: number;
    } = {}): Promise<AdminPaymentLedgerResponse> => {
      const qs = new URLSearchParams();
      if (params.status && params.status !== 'all') qs.set('status', params.status);
      if (params.currency && params.currency !== 'all') qs.set('currency', params.currency);
      if (params.search && params.search.trim()) qs.set('search', params.search.trim());
      if (params.page) qs.set('page', String(params.page));
      if (params.pageSize) qs.set('page_size', String(params.pageSize));
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      const raw = await fetchAPI<any>(`/payments/admin/ledger${suffix}`);
      const mapTotals = (t: any, fallbackCur: CurrencyType): CurrencyLedgerTotals => ({
        currency: (t?.currency || fallbackCur) as CurrencyType,
        collected: Number(t?.collected || 0),
        outstanding: Number(t?.outstanding || 0),
        paystackSettled: Number(t?.paystack_settled || 0),
        paidOrdersCount: Number(t?.paid_orders_count || 0),
        depositOrdersCount: Number(t?.deposit_orders_count || 0),
        unpaidOrdersCount: Number(t?.unpaid_orders_count || 0),
        proofPendingCount: Number(t?.proof_pending_count || 0),
      });
      return {
        ghs: mapTotals(raw?.ghs, 'GHS'),
        usd: mapTotals(raw?.usd, 'USD'),
        pendingProofs: Array.isArray(raw?.pending_proofs)
          ? raw.pending_proofs.map((p: any) => ({
              orderId: p.order_id,
              buyerCompany: p.buyer_company || '',
              currency: (p.currency || 'GHS') as CurrencyType,
              orderTotal: p.order_total || '',
              balance: p.balance || '',
              paymentRef: p.payment_ref || '',
              paymentDate: p.payment_date || '',
              paymentMethodUsed: p.payment_method_used || '',
              hasPaymentProof: Boolean(p.has_payment_proof),
            }))
          : [],
        transactions: Array.isArray(raw?.transactions)
          ? raw.transactions.map((t: any) => ({
              id: t.id,
              orderId: t.order_id,
              buyerId: t.buyer_id,
              provider: t.provider || 'paystack',
              reference: t.reference,
              providerTransactionId: t.provider_transaction_id ?? null,
              currency: (t.currency || 'GHS') as CurrencyType,
              amountMinor: Number(t.amount_minor || 0),
              amountMajor: Number(t.amount_major || 0),
              channel: t.channel || '',
              channelDetail: t.channel_detail || '',
              status: t.status || 'initialized',
              gatewayResponse: t.gateway_response || '',
              customerEmail: t.customer_email || '',
              mode: t.mode || 'test',
              paidAt: t.paid_at ?? null,
              createdAt: t.created_at || '',
              buyerCompany: t.buyer_company || '',
              orderPaymentStatus: t.order_payment_status || '',
            }))
          : [],
        total: Number(raw?.total || 0),
        page: Number(raw?.page || 1),
        pageSize: Number(raw?.page_size || 50),
        totalPages: Number(raw?.total_pages || 1),
      };
    },
    exportAdminLedgerCsv: (params: {
      status?: string;
      currency?: string;
      search?: string;
    } = {}): Promise<void> => {
      const qs = new URLSearchParams();
      if (params.status && params.status !== 'all') qs.set('status', params.status);
      if (params.currency && params.currency !== 'all') qs.set('currency', params.currency);
      if (params.search && params.search.trim()) qs.set('search', params.search.trim());
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      return downloadProtectedBlob(
        `/payments/admin/export${suffix}`,
        `nyuli-payments-ledger-${new Date().toISOString().slice(0, 10)}.csv`
      );
    },
  },

  // Immutable Admin Audit Logs (Read-Only)
  auditLogs: {
    list: async (params: AuditLogQueryParams = {}): Promise<AuditLogListResponse> => {
      const qs = new URLSearchParams();
      if (params.category && params.category !== 'all') qs.set('category', params.category);
      if (params.severity && params.severity !== 'all') qs.set('severity', params.severity);
      if (params.status && params.status !== 'all') qs.set('status', params.status);
      if (params.actor) qs.set('actor', params.actor);
      if (params.resourceType && params.resourceType !== 'all') qs.set('resource_type', params.resourceType);
      if (params.resourceId) qs.set('resource_id', params.resourceId);
      if (params.search && params.search.trim()) qs.set('search', params.search.trim());
      if (params.dateFrom) qs.set('date_from', params.dateFrom);
      if (params.dateTo) qs.set('date_to', params.dateTo);
      if (params.page) qs.set('page', String(params.page));
      if (params.pageSize) qs.set('page_size', String(params.pageSize));
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      const raw = await fetchAPI<any>(`/audit-logs${suffix}`);
      const items: AuditLogEntry[] = Array.isArray(raw?.items)
        ? raw.items.map((r: any) => ({
            id: r.id,
            createdAt: r.created_at || '',
            actorId: r.actor_id ?? null,
            actorEmail: r.actor_email || 'system',
            actorName: r.actor_name || r.actor_email || 'System',
            actorRole: r.actor_role || 'system',
            category: r.category || 'system',
            action: r.action || '',
            severity: r.severity || 'info',
            status: r.status || 'success',
            resourceType: r.resource_type ?? null,
            resourceId: r.resource_id ?? null,
            resourceLabel: r.resource_label ?? null,
            summary: r.summary || '',
            changes: r.changes && typeof r.changes === 'object' ? r.changes : {},
            ipAddress: r.ip_address ?? null,
            userAgent: r.user_agent ?? null,
          }))
        : [];
      return {
        items,
        total: Number(raw?.total || 0),
        page: Number(raw?.page || 1),
        pageSize: Number(raw?.page_size || 50),
        totalPages: Number(raw?.total_pages || 1),
      };
    },
    exportCsv: async (params: AuditLogQueryParams = {}): Promise<void> => {
      const qs = new URLSearchParams();
      if (params.category && params.category !== 'all') qs.set('category', params.category);
      if (params.severity && params.severity !== 'all') qs.set('severity', params.severity);
      if (params.status && params.status !== 'all') qs.set('status', params.status);
      if (params.actor) qs.set('actor', params.actor);
      if (params.resourceType && params.resourceType !== 'all') qs.set('resource_type', params.resourceType);
      if (params.resourceId) qs.set('resource_id', params.resourceId);
      if (params.search && params.search.trim()) qs.set('search', params.search.trim());
      if (params.dateFrom) qs.set('date_from', params.dateFrom);
      if (params.dateTo) qs.set('date_to', params.dateTo);
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      await downloadProtectedBlob(
        `/audit-logs/export${suffix}`,
        `nyuli-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`
      );
    },
  },

  // Public Frictionless Guest Checkout, Guest Paystack & Tracking Code Lookup
  publicCommerce: {
    checkout: async (payload: GuestCheckoutPayload): Promise<GuestCheckoutResult> => {
      const raw = await fetchAPI<any>('/public/checkout', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return {
        orderId: raw.order_id || '',
        trackingCode: raw.tracking_code || '',
        currency: (raw.currency || 'GHS') as CurrencyType,
        orderTotal: raw.order_total || 'Quote on Proforma',
        totalAmount: raw.total_amount ?? null,
        paymentStatus: (raw.payment_status || 'Unpaid') as PaymentStatus,
        paystackEligible: Boolean(raw.paystack_eligible),
        order: mapPublicTrackedOrder(raw.order),
      };
    },
    trackByCode: async (trackingCode: string): Promise<PublicTrackedOrder> => {
      const raw = await fetchAPI<any>(
        `/public/track/${encodeURIComponent(trackingCode.trim().toUpperCase())}`
      );
      return mapPublicTrackedOrder(raw);
    },
    trackLookup: async (payload: {
      trackingCode?: string;
      orderId?: string;
      email?: string;
    }): Promise<PublicTrackedOrder> => {
      const raw = await fetchAPI<any>('/public/track', {
        method: 'POST',
        body: JSON.stringify({
          tracking_code: payload.trackingCode?.trim() || undefined,
          order_id: payload.orderId?.trim() || undefined,
          email: payload.email?.trim() || undefined,
        }),
      });
      return mapPublicTrackedOrder(raw);
    },
    initializePaystack: async (
      trackingCode: string,
      callbackUrl?: string
    ): Promise<PaystackInitResult> => {
      const raw = await fetchAPI<any>('/public/payments/paystack/initialize', {
        method: 'POST',
        body: JSON.stringify({
          tracking_code: trackingCode.trim().toUpperCase(),
          callback_url: callbackUrl,
        }),
      });
      return {
        authorizationUrl: raw.authorization_url || '',
        accessCode: raw.access_code || '',
        reference: raw.reference || '',
        amount: Number(raw.amount ?? raw.amount_major ?? 0),
        currency: (raw.currency || 'GHS') as CurrencyType,
        mode: raw.mode === 'live' ? 'live' : 'test',
      };
    },
    verifyPaystack: async (
      trackingCode: string,
      reference: string
    ): Promise<{
      verified: boolean;
      status: string;
      alreadySettled: boolean;
      order: PublicTrackedOrder;
    }> => {
      const raw = await fetchAPI<any>('/public/payments/paystack/verify', {
        method: 'POST',
        body: JSON.stringify({
          tracking_code: trackingCode.trim().toUpperCase(),
          reference: reference.trim(),
        }),
      });
      return {
        verified: Boolean(raw.verified),
        status: raw.status || 'initialized',
        alreadySettled: Boolean(raw.already_settled),
        order: mapPublicTrackedOrder(raw.order),
      };
    },
    downloadPdf: async (
      trackingCode: string,
      docType: 'proforma' | 'invoice' | 'packing_list' = 'invoice'
    ): Promise<void> => {
      await downloadProtectedBlob(
        `/public/orders/${encodeURIComponent(trackingCode.trim().toUpperCase())}/pdf?doc_type=${encodeURIComponent(docType)}`,
        `NYULI_${docType}_${trackingCode.trim().toUpperCase()}.pdf`
      );
    },
  },
};

function mapPublicTrackedOrder(raw: any): PublicTrackedOrder {
  const lineItems: OrderLineItem[] = Array.isArray(raw?.line_items)
    ? raw.line_items.map((item: any) => ({
        productId: item.productId ?? item.product_id ?? '',
        productName: item.productName ?? item.product_name ?? '',
        hsCode: item.hsCode ?? item.hs_code ?? '',
        packaging: item.packaging ?? 'Export Cartons',
        cartons: Number(item.cartons ?? 0),
        pricingUnit: item.pricingUnit ?? item.pricing_unit ?? 'kg',
        unitsPerCarton: Number(item.unitsPerCarton ?? item.units_per_carton ?? 1),
        totalUnits: Number(item.totalUnits ?? item.total_units ?? 0),
        currency: (item.currency ?? raw?.currency ?? 'GHS') as CurrencyType,
        unitPrice: item.unitPrice ?? item.unit_price ?? null,
        pricePerCarton: item.pricePerCarton ?? item.price_per_carton ?? null,
        lineTotal: item.lineTotal ?? item.line_total ?? null,
        tierApplied: item.tierApplied ?? item.tier_applied ?? 'quote',
      }))
    : [];

  return {
    orderId: raw?.order_id || '',
    trackingCode: raw?.tracking_code || '',
    isGuest: Boolean(raw?.is_guest),
    statusLabel: (raw?.status_label || 'Pending Confirmation') as OrderStatusLabel,
    milestoneIndex: (raw?.milestone_index ?? 0) as MilestoneIndex,
    marketType: (raw?.market_type || 'domestic') as MarketType,
    currency: (raw?.currency || 'GHS') as CurrencyType,
    orderDate: raw?.order_date || '',
    buyerAccountType: (raw?.buyer_account_type || 'individual') as AccountType,
    contactName: raw?.contact_name || '',
    buyerCompany: raw?.buyer_company || raw?.contact_name || '',
    maskedEmail: raw?.masked_email || '',
    maskedPhone: raw?.masked_phone || '',
    destination: raw?.destination || '',
    region: raw?.region || '',
    city: raw?.city || '',
    country: raw?.country || '',
    deliveryMethod: raw?.delivery_method || '',
    incoterm: raw?.incoterm || '',
    paymentStatus: (raw?.payment_status || 'Unpaid') as PaymentStatus,
    orderTotal: raw?.order_total || 'Quote on Proforma',
    amountPaid: raw?.amount_paid || '—',
    balance: raw?.balance || '100% Outstanding',
    subtotalAmount: raw?.subtotal_amount ?? null,
    totalAmount: raw?.total_amount ?? null,
    paidAmount: Number(raw?.paid_amount ?? 0),
    balanceAmount: raw?.balance_amount ?? null,
    paymentRef: raw?.payment_ref || '',
    paymentDate: raw?.payment_date || '',
    paymentMethodUsed: raw?.payment_method_used || '',
    lineItems,
    logistics: {
      carrier: raw?.logistics?.carrier || '',
      containerNo: raw?.logistics?.containerNo || '',
      trackingRef: raw?.logistics?.trackingRef || '',
      dispatchDate: raw?.logistics?.dispatchDate || '',
      eta: raw?.logistics?.eta || '',
    },
    timeline: Array.isArray(raw?.timeline) ? raw.timeline : [],
    telemetry: Array.isArray(raw?.telemetry)
      ? raw.telemetry.map((t: any) => ({
          id: t.id || '',
          carrier: t.carrier || '',
          vessel: t.vessel || '',
          route: t.route || '',
          reeferTemp: t.reefer_temp ?? t.reeferTemp ?? '',
          eta: t.eta || '',
          status: t.status || '',
          timestamp: t.timestamp || '',
        }))
      : [],
    paystackEligible: Boolean(raw?.paystack_eligible),
  };
}
