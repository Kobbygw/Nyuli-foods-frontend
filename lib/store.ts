'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Buyer,
  BuyerStatus,
  CartItem,
  CMSState,
  ExportDocument,
  LogisticsDetails,
  MilestoneIndex,
  Notification,
  Order,
  PaymentStatus,
  Product,
  ProductAvailability,
  User,
  UserRole,
  MarketType,
  CurrencyType,
  DeliveryMethod,
  emptyUser,
  defaultCMSState,
} from '@/types';
import { SHIPMENT_MILESTONES } from './constants';
import { api } from './api';
import { resolveImageUrl } from './transformers';

interface PlatformStore {
  // User & Role Context
  user: User;
  setUser: (user: User) => void;
  loginAs: (role: UserRole) => void;
  logout: () => void;

  // Sidebar UI State
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;

  // Buyer Preview Controls
  buyerDashboardEmptyPreview: boolean;
  toggleBuyerDashboardEmptyPreview: () => void;

  // Cart
  cart: CartItem[];
  addToCart: (productId: string) => void;
  addToCartWithQty: (productId: string, qty: number, unit?: string) => void;
  updateCartQty: (index: number, qty: number) => void;
  removeCartItem: (index: number) => void;
  clearCart: () => void;

  // Products
  products: Product[];
  saveProduct: (productData: Partial<Product> & { id?: string }) => void;
  deleteProduct: (productId: string) => Promise<void>;
  toggleProductPublish: (productId: string, field: 'publishedBuyer' | 'publishedPublic') => void;

  // Buyers
  buyers: Buyer[];
  registerBuyer: (data: Omit<Buyer, 'id' | 'status' | 'registeredDate' | 'internalNotes'>) => string;
  setBuyerStatus: (buyerId: string, status: BuyerStatus) => void;
  saveBuyerInternalNote: (buyerId: string, note: string) => void;
  updateBuyerProfile: (buyerId: string, data: Partial<Buyer>) => Promise<Buyer>;
  deleteBuyer: (buyerId: string) => Promise<void>;

  // Orders & Shipments
  orders: Order[];
  submitOrder: (params: {
    buyerId: string;
    buyerCompany: string;
    contactName: string;
    destination?: string;
    country?: string;
    incoterm?: string;
    shippingNotes?: string;
    marketType?: MarketType;
    currency?: CurrencyType;
    region?: string;
    city?: string;
    digitalAddress?: string;
    deliveryMethod?: string;
  }) => Promise<Order>;
  updateMilestone: (
    orderId: string,
    milestoneIndex: MilestoneIndex,
    location: string,
    note: string,
    notifyBuyer: boolean
  ) => void;
  updateLogistics: (orderId: string, logistics: Partial<LogisticsDetails>) => void;
  updatePayment: (orderId: string, payment: { status: PaymentStatus; ref?: string; date?: string }) => void;

  // Documents Vault
  documents: ExportDocument[];
  uploadDocument: (doc: Omit<ExportDocument, 'id' | 'date'>) => Promise<ExportDocument>;
  removeDocument: (id: string) => void;

  // Notifications
  notifications: Notification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (role: UserRole) => void;

  // Activity Log
  adminActivity: Array<{ text: string; time: string }>;

  // CMS
  cms: CMSState;
  updateCMSHomepage: (heroHeading: string, heroDesc: string, heroCta: string) => void;
  toggleSustainabilityStatus: (id: string) => void;
  toggleCertificationPublished: (id: string) => void;

  // Logistics & Delivery Methods (Domestic & International)
  deliveryMethods: DeliveryMethod[];
  saveDeliveryMethod: (method: Partial<DeliveryMethod>) => Promise<DeliveryMethod>;
  toggleDeliveryMethodActive: (id: string) => Promise<void>;
  deleteDeliveryMethod: (id: string) => Promise<void>;

  // Dynamic Site Content & Landing Page CMS
  siteContent: Record<string, any>;
  updateSiteSection: (
    key: string,
    payload: {
      title?: string;
      subtitle?: string;
      content_data: any;
      is_published?: boolean;
    }
  ) => Promise<any>;
  resetSiteSection: (key: string) => Promise<any>;

  // Reset to seed data
  resetPlatformState: () => void;

  // Live Backend Synchronization
  syncFromBackend: () => Promise<void>;
}

export const usePlatformStore = create<PlatformStore>()(
  persist(
    (set, get) => ({
      // Current User
      user: emptyUser,
      setUser: (user) => set({ user }),
      loginAs: () => {
        // Disabled: live authentication required via FastAPI backend
      },
      logout: () =>
        set({
          user: emptyUser,
          cart: [],
          orders: [],
          buyers: [],
          documents: [],
        }),

      // Sidebar UI State
      sidebarCollapsed: false,
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebarCollapsed: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      // Buyer Preview Mode
      buyerDashboardEmptyPreview: false,
      toggleBuyerDashboardEmptyPreview: () =>
        set((state) => ({ buyerDashboardEmptyPreview: !state.buyerDashboardEmptyPreview })),

      // Cart
      cart: [],
      addToCart: (productId) => {
        const product = get().products.find((p) => p.id === productId);
        if (!product) return;
        set((state) => {
          const existing = state.cart.find((c) => c.productId === productId);
          if (existing) {
            return {
              cart: state.cart.map((c) =>
                c.productId === productId ? { ...c, qty: c.qty + 100 } : c
              ),
            };
          }
          return {
            cart: [
              ...state.cart,
              {
                productId: product.id,
                name: product.name,
                unit: 'Cartons',
                qty: 100,
                priceLabel: 'Quote on Proforma',
              },
            ],
          };
        });
      },
      addToCartWithQty: (productId, qty, unit = 'Cartons') => {
        const product = get().products.find((p) => p.id === productId);
        if (!product) return;
        set((state) => {
          const existing = state.cart.find((c) => c.productId === productId);
          if (existing) {
            return {
              cart: state.cart.map((c) =>
                c.productId === productId ? { ...c, qty: c.qty + qty } : c
              ),
            };
          }
          return {
            cart: [
              ...state.cart,
              {
                productId: product.id,
                name: product.name,
                unit: unit || 'Cartons',
                qty: qty > 0 ? qty : 100,
                priceLabel: 'Quote on Proforma',
              },
            ],
          };
        });
      },
      updateCartQty: (index, qty) =>
        set((state) => ({
          cart: state.cart.map((item, i) =>
            i === index ? { ...item, qty: Math.max(1, qty) } : item
          ),
        })),
      removeCartItem: (index) =>
        set((state) => ({
          cart: state.cart.filter((_, i) => i !== index),
        })),
      clearCart: () => set({ cart: [] }),

      // Products
      products: [],
      saveProduct: (productData) => {
        if (productData.id && !productData.id.startsWith('prod-temp-')) {
          set((state) => ({
            products: state.products.map((p) =>
              p.id === productData.id ? ({ ...p, ...productData } as Product) : p
            ),
          }));

          api.products.update(productData.id, productData).catch((err) => {
            console.warn('Backend product update failed (using local store):', err);
          });
          return;
        }

        const tempId = 'prod-' + Date.now();
        const newProduct: Product = {
          id: tempId,
          name: productData.name || 'Untitled Produce',
          category: productData.category || 'Frozen Produce',
          shortDesc: productData.shortDesc || '',
          fullDesc: productData.fullDesc || '',
          image: resolveImageUrl(productData.image) || productData.image || '',
          gallery: (productData.gallery || [productData.image || '']).map(resolveImageUrl),
          packaging: productData.packaging || 'Export Cartons',
          packagingType: productData.packagingType || 'Bulk Cartons',
          processingType: productData.processingType || 'Peeled & Cut',
          moq: productData.moq || 'Confirmed per Order',
          storage: productData.storage || 'Frozen storage.',
          shelfLife: productData.shelfLife || 'Confirmed per specification.',
          availability: productData.availability || 'In Stock',
          priceMode: productData.priceMode || 'Request a Quote',
          publishedBuyer: productData.publishedBuyer ?? true,
          publishedPublic: productData.publishedPublic ?? true,
        };

        set((state) => ({ products: [newProduct, ...state.products] }));

        api.products
          .create(newProduct)
          .then((created) => {
            if (created && created.id) {
              set((state) => ({
                products: state.products.map((p) => (p.id === tempId ? created : p)),
              }));
            }
          })
          .catch((err) => {
            console.warn('Backend product creation failed (using local store):', err);
          });
      },
      deleteProduct: async (productId) => {
        set((state) => ({
          products: state.products.filter((p) => p.id !== productId),
        }));
        try {
          await api.products.delete(productId);
        } catch (err) {
          console.warn('Backend product deletion note (removed from local store):', err);
        }
      },
      toggleProductPublish: (productId, field) =>
        set((state) => ({
          products: state.products.map((p) =>
            p.id === productId ? { ...p, [field]: !p[field] } : p
          ),
        })),

      // Buyers
      buyers: [],
      registerBuyer: (data) => {
        const id = 'buy-' + (get().buyers.length + 1);
        const newBuyer: Buyer = {
          ...data,
          id,
          status: 'Pending Admin Approval',
          registeredDate: new Date().toISOString().split('T')[0],
          internalNotes: 'Registered via web onboarding form.',
        };
        set((state) => ({
          buyers: [newBuyer, ...state.buyers],
          notifications: [
            {
              id: 'n-' + Date.now(),
              role: 'admin',
              title: 'New Buyer Application',
              desc: `${newBuyer.company} (${newBuyer.country}) applied for portal access.`,
              time: 'Just now',
              read: false,
              route: `/admin/buyers/${id}`,
            },
            ...state.notifications,
          ],
          adminActivity: [
            {
              text: `New buyer registration received from ${newBuyer.company}`,
              time: 'Just now',
            },
            ...state.adminActivity,
          ],
        }));
        return id;
      },
      setBuyerStatus: (buyerId, status) => {
        const buyer = get().buyers.find((b) => b.id === buyerId);
        set((state) => ({
          buyers: state.buyers.map((b) => (b.id === buyerId ? { ...b, status } : b)),
          adminActivity: buyer
            ? [
                {
                  text: `Buyer ${buyer.company} status changed to ${status}`,
                  time: 'Just now',
                },
                ...state.adminActivity,
              ]
            : state.adminActivity,
        }));

        api.buyers.updateStatus(buyerId, status, buyer?.internalNotes).catch((err) => {
          console.warn('Backend buyer status update failed (using local store):', err);
        });
      },
      saveBuyerInternalNote: (buyerId, note) => {
        const buyer = get().buyers.find((b) => b.id === buyerId);
        set((state) => ({
          buyers: state.buyers.map((b) =>
            b.id === buyerId ? { ...b, internalNotes: note } : b
          ),
        }));

        if (buyer) {
          api.buyers.updateStatus(buyerId, buyer.status, note).catch((err) => {
            console.warn('Backend buyer note update failed (using local store):', err);
          });
        }
      },
      updateBuyerProfile: async (buyerId, data) => {
        // Optimistic store update
        set((state) => ({
          buyers: state.buyers.map((b) => (b.id === buyerId ? { ...b, ...data } : b)),
          user:
            state.user.buyerId === buyerId
              ? {
                  ...state.user,
                  company: data.company ?? state.user.company,
                  name: data.contact ?? state.user.name,
                }
              : state.user,
        }));

        try {
          const updated = await api.buyers.updateProfile(buyerId, data);
          set((state) => ({
            buyers: state.buyers.map((b) => (b.id === buyerId ? updated : b)),
          }));
          return updated;
        } catch (err) {
          console.warn('Backend buyer profile update failed (using local store):', err);
          const current = get().buyers.find((b) => b.id === buyerId);
          return current as Buyer;
        }
      },

      deleteBuyer: async (buyerId) => {
        await api.buyers.delete(buyerId);
        set((state) => {
          const removedOrderIds = new Set(
            state.orders.filter((o) => o.buyerId === buyerId).map((o) => o.id)
          );
          return {
            buyers: state.buyers.filter((b) => b.id !== buyerId),
            orders: state.orders.filter((o) => o.buyerId !== buyerId),
            documents: state.documents.filter(
              (d) => d.buyerId !== buyerId && !removedOrderIds.has(d.orderId)
            ),
          };
        });
      },

      // Orders
      orders: [],
      submitOrder: async ({
        buyerId,
        buyerCompany,
        contactName,
        destination,
        country,
        incoterm,
        shippingNotes,
        marketType,
        currency,
        region,
        city,
        digitalAddress,
        deliveryMethod,
      }) => {
        const totalQty = get().cart.reduce((s, i) => s + Number(i.qty), 0) + ' Cartons';
        const productSummary =
          get().cart.length === 1
            ? get().cart[0].name
            : get().cart.map((i) => `${i.name} (${i.qty} Cartons)`).join(' + ');

        const orderData = {
          buyerId,
          product: productSummary || 'Ghanaian Agricultural Consignment',
          quantity: totalQty,
          destination: destination || (marketType === 'domestic' ? `${city || 'Accra'}, ${region || 'Greater Accra'}` : ''),
          country: country || (marketType === 'domestic' ? 'Ghana' : ''),
          incoterm:
            incoterm ||
            (marketType === 'domestic'
              ? 'Local Cold-Chain Van Road Delivery'
              : destination
              ? `CIF ${destination}`
              : 'CIF Port of Rotterdam'),
          shippingNotes,
          marketType: marketType || 'international',
          currency: currency || (marketType === 'domestic' ? 'GHS' : 'USD'),
          region,
          city,
          digitalAddress,
          deliveryMethod,
        };

        const createdOrder = await api.orders.create(orderData);

        set((state) => ({
          orders: [createdOrder, ...state.orders.filter((o) => o.id !== createdOrder.id)],
          cart: [],
          notifications: [
            {
              id: 'n-' + Date.now(),
              role: 'admin',
              title: 'New Consignment Order',
              desc: `${createdOrder.id} submitted by ${buyerCompany || createdOrder.buyerCompany} (${totalQty}).`,
              time: 'Just now',
              read: false,
              route: `/admin/orders/${createdOrder.id}`,
            },
            ...state.notifications,
          ],
          adminActivity: [
            {
              text: `Order ${createdOrder.id} submitted by ${buyerCompany || createdOrder.buyerCompany}`,
              time: 'Just now',
            },
            ...state.adminActivity,
          ],
        }));

        return createdOrder;
      },

      updateMilestone: (orderId, milestoneIndex, location, note, notifyBuyer) => {
        const milestoneName = SHIPMENT_MILESTONES[milestoneIndex];
        const statusLabel =
          milestoneIndex === 0
            ? 'Confirmed'
            : milestoneIndex <= 2
            ? 'Processing'
            : milestoneIndex === 3
            ? 'Dispatched'
            : milestoneIndex === 4
            ? 'In Transit'
            : 'Delivered';

        const newTimelineEvent = {
          date: new Date().toISOString().split('T')[0],
          time: 'Just now',
          status: milestoneName,
          location,
          note,
        };

        const newNotifs = notifyBuyer
          ? [
              {
                id: 'n-' + Date.now(),
                role: 'buyer' as UserRole,
                title: `Order ${orderId}: ${milestoneName}`,
                desc: note,
                time: 'Just now',
                read: false,
                route: `/portal/orders/${orderId}`,
              },
            ]
          : [];

        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  milestoneIndex,
                  statusLabel,
                  timeline: [newTimelineEvent, ...o.timeline],
                }
              : o
          ),
          notifications: [...newNotifs, ...state.notifications],
          adminActivity: [
            {
              text: `Order ${orderId} updated to ${milestoneName}`,
              time: 'Just now',
            },
            ...state.adminActivity,
          ],
        }));

        api.orders
          .updateMilestone(orderId, {
            milestoneIndex,
            statusLabel,
            location,
            note,
            notifyBuyer,
          })
          .catch((err) => {
            console.warn('Backend milestone update fallback to local store:', err);
          });
      },

      updateLogistics: (orderId, logistics) => {
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? { ...o, logistics: { ...o.logistics, ...logistics } }
              : o
          ),
          adminActivity: [
            {
              text: `Logistics updated for Order ${orderId}`,
              time: 'Just now',
            },
            ...state.adminActivity,
          ],
        }));

        api.orders.updateLogistics(orderId, logistics).catch((err) => {
          console.warn('Backend logistics update fallback to local store:', err);
        });
      },

      updatePayment: (orderId, payment) => {
        set((state) => ({
          orders: state.orders.map((o) => {
            if (o.id !== orderId) return o;
            const amountPaid =
              payment.status === 'Paid in Full'
                ? '100% Paid'
                : payment.status === 'Deposit Paid'
                ? 'Deposit Received'
                : 'Pending';
            const balance =
              payment.status === 'Paid in Full' ? '0' : 'Balance Due on B/L';
            return {
              ...o,
              paymentStatus: payment.status,
              paymentRef: payment.ref ?? o.paymentRef,
              paymentDate: payment.date ?? o.paymentDate,
              amountPaid,
              balance,
            };
          }),
        }));

        api.orders
          .updatePayment(orderId, {
            paymentStatus: payment.status,
            paymentRef: payment.ref,
            paymentDate: payment.date,
          })
          .catch((err) => {
            console.warn('Backend payment update fallback to local store:', err);
          });
      },

      // Documents
      documents: [],
      uploadDocument: async (doc) => {
        const created = await api.documents.create({
          name: doc.name,
          type: doc.type,
          orderId: doc.orderId,
          buyerId: doc.buyerId,
          size: doc.size,
          storagePath: doc.storagePath,
        });

        set((state) => ({
          documents: [created, ...state.documents.filter((d) => d.id !== created.id)],
          notifications: [
            {
              id: 'n-' + Date.now(),
              role: 'buyer',
              title: `${created.type} Uploaded`,
              desc: `${created.name} is now available in your Document Vault.`,
              time: 'Just now',
              read: false,
              route: `/portal/documents`,
            },
            ...state.notifications,
          ],
          adminActivity: [
            {
              text: `${created.type} uploaded for Order ${created.orderId}`,
              time: 'Just now',
            },
            ...state.adminActivity,
          ],
        }));

        return created;
      },
      removeDocument: (id) => {
        set((state) => ({
          documents: state.documents.filter((d) => d.id !== id),
        }));

        api.documents.delete(id).catch((err) => {
          console.warn('Backend document delete fallback to local store:', err);
        });
      },

      // Notifications
      notifications: [],
      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        })),
      markAllNotificationsRead: (role) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.role === role ? { ...n, read: true } : n
          ),
        })),

      // Admin Activity
      adminActivity: [],

      // CMS
      cms: defaultCMSState,
      updateCMSHomepage: (heroHeading, heroDesc, heroCta) =>
        set((state) => ({
          cms: { ...state.cms, heroHeading, heroDesc, heroCta },
          adminActivity: [
            { text: 'Homepage marketing copy updated', time: 'Just now' },
            ...state.adminActivity,
          ],
        })),
      toggleSustainabilityStatus: (id) =>
        set((state) => ({
          cms: {
            ...state.cms,
            sustainabilityUpdates: state.cms.sustainabilityUpdates.map((u) =>
              u.id === id
                ? { ...u, status: u.status === 'Published' ? 'Draft' : 'Published' }
                : u
            ),
          },
        })),
      toggleCertificationPublished: (id) =>
        set((state) => ({
          cms: {
            ...state.cms,
            certifications: state.cms.certifications.map((c) =>
              c.id === id ? { ...c, published: !c.published } : c
            ),
          },
        })),

      // Logistics & Delivery Methods (Domestic & International)
      deliveryMethods: [],
      saveDeliveryMethod: async (methodData) => {
        if (methodData.id && !methodData.id.startsWith('temp-')) {
          const updated = await api.deliveryMethods.update(methodData.id, methodData);
          set((state) => ({
            deliveryMethods: state.deliveryMethods.map((m) =>
              m.id === updated.id ? updated : m
            ),
          }));
          return updated;
        }
        const created = await api.deliveryMethods.create(methodData);
        set((state) => ({
          deliveryMethods: [...state.deliveryMethods, created],
        }));
        return created;
      },
      toggleDeliveryMethodActive: async (id) => {
        const method = get().deliveryMethods.find((m) => m.id === id);
        if (!method) return;
        const newActive = !method.isActive;
        set((state) => ({
          deliveryMethods: state.deliveryMethods.map((m) =>
            m.id === id ? { ...m, isActive: newActive } : m
          ),
        }));
        await api.deliveryMethods.update(id, { isActive: newActive }).catch(console.warn);
      },
      deleteDeliveryMethod: async (id) => {
        set((state) => ({
          deliveryMethods: state.deliveryMethods.filter((m) => m.id !== id),
        }));
        await api.deliveryMethods.delete(id).catch(console.warn);
      },

      // Landing Page CMS & Site Content
      siteContent: {},
      updateSiteSection: async (key, payload) => {
        // Optimistic store update
        set((state) => ({
          siteContent: {
            ...state.siteContent,
            [key]: {
              ...(state.siteContent[key] || {}),
              key,
              title: payload.title ?? state.siteContent[key]?.title ?? '',
              subtitle: payload.subtitle ?? state.siteContent[key]?.subtitle ?? '',
              content_data: payload.content_data,
              is_published: payload.is_published ?? true,
              updated_at: new Date().toISOString(),
            },
          },
        }));

        const updated = await api.content.updateSection(key, payload);
        set((state) => ({
          siteContent: {
            ...state.siteContent,
            [key]: updated,
          },
        }));
        return updated;
      },
      resetSiteSection: async (key) => {
        const resetSection = await api.content.resetSection(key);
        set((state) => ({
          siteContent: {
            ...state.siteContent,
            [key]: resetSection,
          },
        }));
        return resetSection;
      },

      // Reset
      resetPlatformState: () =>
        set({
          user: emptyUser,
          buyerDashboardEmptyPreview: false,
          cart: [],
          products: [],
          buyers: [],
          orders: [],
          documents: [],
          notifications: [],
          adminActivity: [],
          cms: defaultCMSState,
          deliveryMethods: [],
          siteContent: {},
        }),

      // Live Backend Synchronization
      syncFromBackend: async () => {
        try {
          const hasAuthToken =
            typeof window !== 'undefined' &&
            Boolean(
              localStorage.getItem('nyuli_access_token') ||
                document.cookie.split('; ').find((row) => row.startsWith('nyuli_access_token='))
            );

          const [backendProducts, backendMethods, backendContent] = await Promise.allSettled([
            api.products.list(),
            api.deliveryMethods.list(),
            api.content.getAll(),
          ]);

          if (backendProducts.status === 'fulfilled' && Array.isArray(backendProducts.value)) {
            set({ products: backendProducts.value });
          }
          if (backendMethods.status === 'fulfilled' && Array.isArray(backendMethods.value)) {
            set({ deliveryMethods: backendMethods.value });
          }
          if (backendContent.status === 'fulfilled' && backendContent.value) {
            set({ siteContent: backendContent.value });
          }

          if (!hasAuthToken) {
            return;
          }

          const [backendOrders, backendBuyers, backendDocs] = await Promise.allSettled([
            api.orders.list(),
            api.buyers.list(),
            api.documents.list(),
          ]);

          if (backendOrders.status === 'fulfilled' && Array.isArray(backendOrders.value)) {
            set({ orders: backendOrders.value });
          }
          if (backendBuyers.status === 'fulfilled' && Array.isArray(backendBuyers.value)) {
            set({ buyers: backendBuyers.value });
          }
          if (backendDocs.status === 'fulfilled' && Array.isArray(backendDocs.value)) {
            set({ documents: backendDocs.value });
          }
        } catch {
          // Gracefully continue with local store if backend is not reachable
        }
      },
    }),
    {
      name: 'nyuli-platform-storage',
      version: 8,
      migrate: () => {
        return {
          user: emptyUser,
          buyerDashboardEmptyPreview: false,
          cart: [],
          products: [],
          buyers: [],
          orders: [],
          documents: [],
          notifications: [],
          adminActivity: [],
          cms: defaultCMSState,
          deliveryMethods: [],
          siteContent: {},
        };
      },
    }
  )
);
