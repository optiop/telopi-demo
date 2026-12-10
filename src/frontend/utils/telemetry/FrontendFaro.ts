// Copyright The OpenTelemetry Authors
// SPDX-License-Identifier: Apache-2.0

import { faro, getWebInstrumentations, initializeFaro } from '@grafana/faro-web-sdk';

/**
 * Telopi (optiop/telopi-demo): Grafana Faro beside the OpenTelemetry browser
 * SDK, for Telopi's Real User Monitoring app, which reads Faro's page loads,
 * web vitals, errors and sessions. Off unless PUBLIC_FARO_URL is set, so the
 * shop behaves as upstream's without it.
 *
 * No Faro tracing: the OpenTelemetry SDK already traces fetch and XHR, and two
 * instrumentations patching fetch would fight. Name the Faro app after the
 * OpenTelemetry browser service (WEB_OTEL_SERVICE_NAME) so the RUM app's
 * failed-requests panel finds those spans' metrics.
 */
const FrontendFaro = () => {
  const {
    NEXT_PUBLIC_FARO_URL = '',
    NEXT_PUBLIC_FARO_APP_NAME = '',
    NEXT_PUBLIC_FARO_ENVIRONMENT = '',
    NEXT_PUBLIC_OTEL_SERVICE_NAME = '',
  } = window.ENV ?? {};

  if (!NEXT_PUBLIC_FARO_URL || faro.api) {
    return;
  }

  try {
    initializeFaro({
      url: NEXT_PUBLIC_FARO_URL,
      app: {
        name: NEXT_PUBLIC_FARO_APP_NAME || NEXT_PUBLIC_OTEL_SERVICE_NAME || 'frontend-web',
        environment: NEXT_PUBLIC_FARO_ENVIRONMENT || 'demo',
      },
      // The OpenTelemetry SDK's console instrumentation already sends console output.
      instrumentations: getWebInstrumentations({ captureConsole: false }),
    });
  } catch {
    // Telemetry must never break the shop.
  }
};

export default FrontendFaro;
