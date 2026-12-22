// Copyright The OpenTelemetry Authors
// SPDX-License-Identifier: Apache-2.0

import { type Faro, FetchTransport, getWebInstrumentations, initializeFaro } from '@grafana/faro-web-sdk';

/**
 * Telopi (optiop/telopi-demo): Grafana Faro beside the OpenTelemetry browser
 * SDK, for Telopi's Real User Monitoring app, which reads Faro's page loads,
 * web vitals, errors and sessions. Off unless PUBLIC_FARO_URL is set, so the
 * shop behaves as upstream's without it. It may hold several addresses, with
 * commas between them: every one gets everything, each on its own, so one that
 * is down does not hold up the others (PLT-332).
 *
 * No Faro tracing: the OpenTelemetry SDK already traces fetch and XHR. Each
 * ignores the other's exports, or every export would report the other's and
 * the two would send to each other for as long as a tab is open. Name the
 * Faro app after the OpenTelemetry browser service (WEB_OTEL_SERVICE_NAME)
 * so the RUM app's failed-requests panel finds those spans' metrics.
 *
 * Started once per page. Not `faro.api`: before initializeFaro, the SDK's
 * exported faro is a placeholder whose api is already set (no-op calls).
 *
 * Also reports where the visitor came from, as Telopi's customer snippet does
 * (optiop/gaas infrastructure/data-plane/hetzner/clients/faro/snippet.html):
 * a "referrer" event with only the referring site's hostname, once per page
 * load, and nothing when the visitor came from the shop's own pages (with or
 * without "www.").
 *
 * And the browser's time zone (for example Europe/Berlin) as the session
 * attribute "timezone", which Telopi's Faro receiver turns into the visitor's
 * country for the RUM app's Geography tab (PLT-338, optiop/gaas ADR-0086), so
 * no IP address is needed.
 */
let started = false;
let instance: Faro | undefined;

export const getFaro = () => instance;

const FrontendFaro = () => {
  const {
    NEXT_PUBLIC_FARO_URL = '',
    NEXT_PUBLIC_FARO_APP_NAME = '',
    NEXT_PUBLIC_FARO_ENVIRONMENT = '',
    NEXT_PUBLIC_OTEL_SERVICE_NAME = '',
  } = window.ENV ?? {};

  if (!NEXT_PUBLIC_FARO_URL || started) {
    return;
  }
  started = true;

  try {
    const faro = initializeFaro({
      transports: NEXT_PUBLIC_FARO_URL.split(',').map(url => new FetchTransport({ url: url.trim() })),
      app: {
        name: NEXT_PUBLIC_FARO_APP_NAME || NEXT_PUBLIC_OTEL_SERVICE_NAME || 'frontend-web',
        environment: NEXT_PUBLIC_FARO_ENVIRONMENT || 'demo',
      },
      sessionTracking: {
        session: { attributes: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } },
      },
      // The OpenTelemetry SDK's console instrumentation already sends console output.
      instrumentations: getWebInstrumentations({ captureConsole: false }),
      // The OpenTelemetry SDK's exports (FrontendTracer.ts).
      ignoreUrls: [/\/otlp-http\//, /\/v1\/(traces|logs)$/],
    });
    instance = faro;

    const bare = (host: string) => host.replace(/^www\./, '');
    const from = document.referrer ? new URL(document.referrer).hostname : '';
    if (from && bare(from) !== bare(window.location.hostname)) {
      faro.api.pushEvent('referrer', { host: from });
    }
  } catch {
    // Telemetry must never break the shop.
  }
};

export default FrontendFaro;
