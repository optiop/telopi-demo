// Copyright The OpenTelemetry Authors
// SPDX-License-Identifier: Apache-2.0

import { getFaro } from './FrontendFaro';

/**
 * Telopi (optiop/telopi-demo): sample JavaScript errors, so the errors views of
 * Telopi's Real User Monitoring app have data. Each page view or action has a
 * small chance of one kind of error, so errors follow the traffic. On only
 * while Faro is on; PUBLIC_FARO_SAMPLE_ERRORS scales the chances (default 1,
 * 0 turns them off).
 *
 * The errors happen after the shop has done its work and never change what
 * the visitor sees.
 */
export type SamplePoint = 'home' | 'product' | 'add-to-cart' | 'cart' | 'checkout';

const chances: Record<SamplePoint, number> = {
  home: 0.02,
  product: 0.04,
  'add-to-cart': 0.03,
  cart: 0.03,
  checkout: 0.05,
};

const later = (fn: () => void) => setTimeout(fn, 500 + Math.random() * 2500);

const errors: Record<SamplePoint, () => void> = {
  home: () =>
    later(() => {
      JSON.parse('{"recentlyViewed": ["OLJCESPC7Z", ');
    }),
  product: () =>
    later(() => {
      const reviews = (window as unknown as { productReviews?: { summary: { rating: number } } }).productReviews;
      return reviews!.summary.rating.toFixed(1);
    }),
  'add-to-cart': () =>
    later(() => {
      Promise.reject(new Error('Cart badge sync failed: stale cart version'));
    }),
  cart: () =>
    later(async () => {
      const response = await fetch('/api/shipping-promotions');
      if (!response.ok) {
        throw new Error(`GET /api/shipping-promotions failed with ${response.status}`);
      }
    }),
  checkout: () =>
    later(() => {
      const message = 'Order confirmation: could not render the tracking widget';
      // Faro's console instrumentation is off (FrontendFaro.ts); report it as it would.
      console.error(message);
      getFaro()?.api.pushError(new Error(`console.error: ${message}`));
    }),
};

const scale = () => {
  const value = Number(window.ENV?.NEXT_PUBLIC_FARO_SAMPLE_ERRORS || '1');
  return Number.isFinite(value) && value > 0 ? value : 0;
};

export const sampleError = (point: SamplePoint) => {
  if (typeof window === 'undefined' || !getFaro()) {
    return;
  }
  if (Math.random() < chances[point] * scale()) {
    errors[point]();
  }
};

export const pointForPage = (pathname: string): SamplePoint | undefined =>
  ({
    '/': 'home',
    '/product/[productId]': 'product',
    '/cart': 'cart',
    '/cart/checkout/[orderId]': 'checkout',
  } as Record<string, SamplePoint>)[pathname];
