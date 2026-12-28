// Accept only public marketing routes. Never copy a referrer or query string into Stripe.
const PUBLIC_PATHS = new Set([
  '/', '/pricing', '/ai-answering-service', '/after-hours-call-answering',
  '/ai-appointment-booking', '/ai-receptionist-for-service-businesses',
  '/hvac-answering-service', '/answering-service-for-contractors',
  '/watch-ai-receptionist-demo', '/watch-ai-receptionist-overview', '/after-hours-call-handling-checklist',
  '/how-ring-and-booked-works', '/resources', '/service-business-call-forwarding-guide',
  '/ai-receptionist-onboarding-checklist',
  '/overflow-call-answering', '/receptionist-phone-script-examples',
  '/plumbing-answering-service', '/electrician-answering-service', '/hvac-answering-service-guide',
]);

/**
 * @param {unknown} path
 * @returns {Record<string, string>}
 */
export function marketingLandingMetadata(path) {
  return typeof path === 'string' && PUBLIC_PATHS.has(path) ? { rab_landing_path: path } : {};
}
