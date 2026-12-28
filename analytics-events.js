(() => {
  'use strict';

  const CONSENT_KEY = 'rab-optional-services-consent';
  const MEASUREMENT_ID = 'G-N3M64HSJKR';
  const LANDING_KEY = 'rab-analytics-landing';
  const ACTIVATION_KEY = 'rab-analytics-activation';
  const ATTRIBUTION_WINDOW = 30 * 86400000;
  const PUBLIC_PATHS = new Set([
    '/', '/pricing', '/ai-answering-service', '/after-hours-call-answering',
    '/ai-appointment-booking', '/ai-receptionist-for-service-businesses',
    '/hvac-answering-service', '/answering-service-for-contractors',
    '/plumbing-answering-service', '/electrician-answering-service', '/hvac-answering-service-guide',
    '/watch-ai-receptionist-demo', '/watch-ai-receptionist-overview', '/after-hours-call-handling-checklist',
    '/how-ring-and-booked-works', '/resources', '/service-business-call-forwarding-guide',
    '/ai-receptionist-onboarding-checklist',
    '/overflow-call-answering', '/receptionist-phone-script-examples',
  ]);

  function hasAnalyticsConsent() {
    return window.localStorage.getItem(CONSENT_KEY) === 'accepted';
  }

  function getLandingPath() {
    if (!hasAnalyticsConsent()) return null;
    try {
      const saved = JSON.parse(window.localStorage.getItem(LANDING_KEY) || 'null');
      const now = Date.now();
      if (PUBLIC_PATHS.has(saved?.path) && saved.expiresAt > now) return saved.path;
      const path = window.location.pathname.replace(/\/index(?:\.html)?$/, '/').replace(/\.html$/, '');
      if (!PUBLIC_PATHS.has(path)) return null;
      window.localStorage.setItem(LANDING_KEY, JSON.stringify({ path, expiresAt: now + ATTRIBUTION_WINDOW }));
      return path;
    } catch {
      return null;
    }
  }

  function enableAnalytics() {
    if (!hasAnalyticsConsent()) return;
    getLandingPath();
    window['ga-disable-' + MEASUREMENT_ID] = false;
    if (window.rabAnalyticsLoaded) return;
    window.rabAnalyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', MEASUREMENT_ID, { page_location: window.location.origin + window.location.pathname });

    if (!document.querySelector(`script[data-rab-ga="${MEASUREMENT_ID}"]`)) {
      const script = document.createElement('script');
      script.async = true;
      script.dataset.rabGa = MEASUREMENT_ID;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
      document.head.append(script);
    }
  }

  // Event values must never include form fields, contact details, or account IDs.
  window.rabTrackEvent = (name, values = {}) => {
    if (!hasAnalyticsConsent()) return false;
    enableAnalytics();
    const landingPath = getLandingPath();
    window.gtag?.('event', name, { ...values, ...(landingPath ? { landing_path: landingPath } : {}) });
    return true;
  };
  window.rabEnableOptionalAnalytics = enableAnalytics;
  window.rabGetLandingPath = getLandingPath;
  window.rabDisableOptionalAnalytics = () => {
    window['ga-disable-' + MEASUREMENT_ID] = true;
    window.localStorage.removeItem(LANDING_KEY);
    window.localStorage.removeItem(ACTIVATION_KEY);
  };
  window.rabTrackServiceActivation = info => {
    if (!info?.serviceActivatedAt || !hasAnalyticsConsent()) return;
    if (window.localStorage.getItem(ACTIVATION_KEY) === info.serviceActivatedAt) return;
    const sent = window.rabTrackEvent('service_activated_seen', { plan: info.plan, billing_period: info.period });
    if (sent) window.localStorage.setItem(ACTIVATION_KEY, info.serviceActivatedAt);
  };

  if (hasAnalyticsConsent()) enableAnalytics();

  document.addEventListener('click', event => {
    const target = event.target.closest('a, button');
    if (!target) return;
    const href = target instanceof HTMLAnchorElement ? new URL(target.href, window.location.href) : null;
    const location = target.dataset.trackLocation || target.closest('section')?.id || 'page';

    if (target.dataset.plan) {
      window.rabTrackEvent('select_plan', { plan: target.dataset.plan, cta_location: location });
    } else if (href?.pathname === '/onboarding' || href?.pathname === '/onboarding.html') {
      window.rabTrackEvent('start_setup_click', { cta_location: location });
    } else if (href?.pathname === '/watch-ai-receptionist-demo' || href?.pathname === '/watch-ai-receptionist-overview') {
      window.rabTrackEvent('watch_demo_click', { cta_location: location });
    }
  });
})();
