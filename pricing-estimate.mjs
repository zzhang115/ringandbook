export function estimateMonthlyCost(calls, averageMinutes, includedMinutes, monthlyCents, overageCents) {
  if (!Number.isSafeInteger(calls) || calls < 0 || !Number.isFinite(averageMinutes) || averageMinutes <= 0) {
    throw new RangeError('Enter a non-negative number of calls and a positive call length.');
  }
  const minutes = Math.ceil(calls * averageMinutes);
  const additionalMinutes = Math.max(0, minutes - includedMinutes);
  return { minutes, additionalMinutes, totalCents: monthlyCents + additionalMinutes * overageCents };
}

export function comparePlanCosts(starterCents, growthCents) {
  if (starterCents === growthCents) return 'equal';
  return starterCents < growthCents ? 'starter' : 'growth';
}

if (typeof document !== 'undefined') {
  const form = document.getElementById('pricing-estimate');
  const displayCurrency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const formatCents = cents => displayCurrency.format(cents / 100);
  const panels = document.querySelectorAll('[data-plan-name]');
  const callsInput = document.getElementById('calls');
  const minutesInput = document.getElementById('minutes');
  const output = document.getElementById('estimate-result');
  const recommendation = document.getElementById('estimate-recommendation');

  function updateEstimate() {
    const valid = form.checkValidity();
    output.hidden = !valid;
    if (!valid) return;
    const overageCents = Number(form.dataset.overageCents);
    const totals = {};
    let usageMinutes = 0;
    for (const panel of panels) {
      const includedMinutes = Number(panel.dataset.included);
      const monthlyCents = Number(panel.dataset.monthlyCents);
      const result = estimateMonthlyCost(callsInput.valueAsNumber, minutesInput.valueAsNumber, includedMinutes, monthlyCents, overageCents);
      totals[panel.dataset.planName] = result.totalCents;
      usageMinutes = result.minutes;
      panel.querySelector('[data-estimate-total]').textContent = formatCents(result.totalCents);
      panel.querySelector('[data-estimate-detail]').textContent = result.additionalMinutes
        ? `${formatCents(monthlyCents)} base + ${formatCents(result.additionalMinutes * overageCents)} for ${result.additionalMinutes.toLocaleString('en-US')} additional minutes.`
        : `${formatCents(monthlyCents)} base. Your estimated usage is within the ${includedMinutes} included minutes.`;
    }
    const usage = usageMinutes.toLocaleString('en-US');
    document.getElementById('estimated-minutes').textContent = usage;
    const lowerCost = comparePlanCosts(totals.starter, totals.growth);
    recommendation.textContent = lowerCost === 'equal'
      ? `At ${usage} minutes, the plans cost the same. Growth also includes urgent-call transfers.`
      : lowerCost === 'starter'
        ? `At ${usage} minutes, Starter costs ${formatCents(totals.growth - totals.starter)} less per month. Choose Growth if you need urgent-call transfers.`
        : `At ${usage} minutes, Growth costs ${formatCents(totals.starter - totals.growth)} less per month and includes urgent-call transfers.`;
  }

  if (form) {
    form.addEventListener('input', updateEstimate);
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      updateEstimate();
      window.rabTrackEvent?.('pricing_estimate_calculated');
    });
    updateEstimate();
  }
}
