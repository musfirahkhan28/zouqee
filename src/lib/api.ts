import type { CartItem, Product } from '../types';

export const DELIVERY_LOCATIONS = [
  'Sindh, Karachi - Gulshan-e-Iqbal',
  'Sindh, Karachi - DHA Phase 6',
  'Punjab, Lahore - Gulberg III',
  'Punjab, Lahore - DHA Phase 5',
  'Islamabad - F-7 Markaz',
  'Punjab, Rawalpindi - Saddar',
  'KPK, Peshawar - University Town',
];

export const FREE_DELIVERY_THRESHOLD = 5000;
export const STANDARD_DELIVERY_FEE = 145;

export function formatPKR(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString('en-US')}`;
}

export function discountedPrice(price: number, discountPercent: number): number {
  return Math.round((price * (100 - discountPercent)) / 100);
}

const TOKEN_KEY = 'zouqee_token';
const GUEST_CART_KEY = 'zouqee_guest_cart';
const LOCATION_KEY = 'zouqee_delivery_location';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function getStoredLocation(): string {
  return localStorage.getItem(LOCATION_KEY) || DELIVERY_LOCATIONS[0];
}

export function setStoredLocation(location: string): void {
  localStorage.setItem(LOCATION_KEY, location);
}

export interface GuestCartRow {
  productId: number;
  size: string;
  quantity: number;
}

export function getGuestCart(): GuestCartRow[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function setGuestCart(rows: GuestCartRow[]): void {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(rows));
}

export function hydrateGuestCart(products: Product[]): CartItem[] {
  const rows = getGuestCart();
  const items: CartItem[] = [];
  rows.forEach((row, idx) => {
    const product = products.find((p) => p.id === row.productId);
    if (product) {
      items.push({
        id: -(idx + 1),
        userId: 0,
        productId: row.productId,
        size: row.size,
        quantity: row.quantity,
        product,
      });
    }
  });
  return items;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
