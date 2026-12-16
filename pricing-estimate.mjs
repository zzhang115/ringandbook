export function estimateMonthlyCost(calls, averageMinutes, includedMinutes, monthlyCents, overageCents) {
  if (!Number.isSafeInteger(calls) || calls < 0 || !Number.isFinite(averageMinutes) || averageMinutes <= 0) {
    throw new RangeError('Enter a non-negative number of calls and a positive call length.');
  }
  const minutes = Math.ceil(calls * averageMinutes);
  const additionalMinutes = Math.max(0, minutes - includedMinutes);
  return { minutes, additionalMinutes, totalCents: monthlyCents + additionalMinutes * overageCents };
}

if (typeof document !== 'undefined') {
  const form = document.getElementById('pricing-estimate');
  const displayCurrency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const formatCents = cents => displayCurrency.format(cents / 100);
  const panels = document.querySelectorAll('[data-plan-name]');
  const callsInput = document.getElementById('calls');
  const minutesInput = document.getElementById('minutes');

  form?.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const overageCents = Number(form.dataset.overageCents);
    for (const panel of panels) {
      const includedMinutes = Number(panel.dataset.included);
      const monthlyCents = Number(panel.dataset.monthlyCents);
      const result = estimateMonthlyCost(callsInput.valueAsNumber, minutesInput.valueAsNumber, includedMinutes, monthlyCents, overageCents);
      panel.querySelector('[data-estimate-total]').textContent = formatCents(result.totalCents);
      panel.querySelector('[data-estimate-detail]').textContent = result.additionalMinutes
        ? `${formatCents(monthlyCents)} base + ${formatCents(result.additionalMinutes * overageCents)} for ${result.additionalMinutes.toLocaleString('en-US')} additional minutes.`
        : `${formatCents(monthlyCents)} base. Your estimated usage is within the ${includedMinutes} included minutes.`;
      document.getElementById('estimated-minutes').textContent = result.minutes.toLocaleString('en-US');
    }
    window.rabTrackEvent?.('pricing_estimate_calculated');
  });
}
