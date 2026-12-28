import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { selectPlan, billingConsent, overageMinutes } from '../supabase/functions/_shared/plans.mjs';
test('advertised monthly and annual prices match server configuration', () => {
  for (const [plan, period, amount] of [['starter','monthly',8900],['starter','annually',97900],['growth','monthly',18900],['growth','annually',207900]]) assert.equal(selectPlan(plan, period).amount, amount);
  for (const plan of ['enterprise','__proto__','toString']) assert.throws(() => selectPlan(plan, 'monthly'));
  assert.throws(() => selectPlan('starter','weekly'));
});
test('consent explains delayed trial, renewal, allowance and monthly overage', () => {
  const text = billingConsent('growth', 'annually');
  for (const phrase of ['$2,079/year', '7-day', 'phone service goes live', '700 minutes', '$0.35', 'billed monthly', 'Cancel']) assert.ok(text.includes(phrase));
});
test('monthly total rounding and included-minute boundaries', () => {
  assert.equal(overageMinutes(0,250),0);
  assert.equal(overageMinutes(15000,250),0);
  assert.equal(overageMinutes(15001,250),1);
  assert.equal(overageMinutes(15060,250),1);
  assert.equal(overageMinutes(15061,250),2);
  assert.equal(overageMinutes(42000,700),0);
  assert.equal(overageMinutes(42001,700),1);
  assert.throws(() => overageMinutes(-1,250));
});
test('all inline scripts parse and checkout respects all four prices', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url),'utf8');
  for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    if (!match[0].includes('application/ld+json')) new vm.Script(match[1]);
  }
  const source = html.match(/function showCheckout\(plan\) \{[\s\S]*?\n\}/)[0];
  for (const [plan, annual, expected] of [['starter',false,'$89/mo'],['growth',false,'$189/mo'],['starter',true,'$979/year'],['growth',true,'$2,079/year']]) {
    const elements={}; const ctx={document:{getElementById(id){return elements[id] ||= {style:{},getAttribute(){return String(annual)}};}},openModal(){}};
    vm.createContext(ctx); vm.runInContext(source+`;showCheckout('${plan}')`,ctx);
    assert.equal(elements['checkout-plan-price'].textContent, expected);
    assert.equal(elements['billing-consent'].checked, false);
    assert.ok(elements['billing-terms'].textContent.includes(expected));
  }
});

test('public calculator agrees with the published plans and overage rounding', async () => {
  const { estimateMonthlyCost } = await import('../pricing-estimate.mjs');
  const pricing = fs.readFileSync(new URL('../pricing.html', import.meta.url), 'utf8');
  for (const name of ['starter', 'growth']) {
    const plan = selectPlan(name, 'monthly');
    const match = pricing.match(new RegExp(`data-plan-name="${name}" data-monthly-cents="(\\d+)" data-included="(\\d+)"`));
    assert.equal(Number(match?.[1]), plan.amount);
    assert.equal(Number(match?.[2]), plan.minutes);
    const overage = Number(pricing.match(/data-overage-cents="(\d+)"/)?.[1]);
    assert.equal(overage, 35);
    const estimate = estimateMonthlyCost(101, 2.5, plan.minutes, plan.amount, overage);
    assert.equal(estimate.minutes, 253);
    assert.equal(estimate.additionalMinutes, overageMinutes(101 * 150, plan.minutes));
  }
  assert.equal(estimateMonthlyCost(100, 4, 250, 8900, 35).totalCents, 14150);
  assert.equal(estimateMonthlyCost(0, 4, 700, 18900, 35).totalCents, 18900);
  assert.throws(() => estimateMonthlyCost(-1, 4, 250, 8900, 35), RangeError);
});

test('marketing attribution excludes private paths and untrusted URL data', async () => {
  const { marketingLandingMetadata } = await import('../supabase/functions/_shared/landing-path.mjs');
  assert.deepEqual(marketingLandingMetadata('/hvac-answering-service'), { rab_landing_path: '/hvac-answering-service' });
  for (const path of [undefined, null, '/account', '/onboarding', '/pricing?ref=example', 'https://other.example/pricing']) {
    assert.deepEqual(marketingLandingMetadata(path), {});
  }
});


test('calculator recommendation changes at the actual monthly break-even point', async () => {
  const { estimateMonthlyCost, comparePlanCosts } = await import('../pricing-estimate.mjs');
  for (const [minutes, expected] of [[0, 'starter'], [150, 'starter'], [400, 'starter'], [535, 'starter'], [536, 'growth'], [700, 'growth'], [800, 'growth']]) {
    const starter = selectPlan('starter', 'monthly');
    const growth = selectPlan('growth', 'monthly');
    const a = estimateMonthlyCost(minutes, 1, starter.minutes, starter.amount, 35);
    const b = estimateMonthlyCost(minutes, 1, growth.minutes, growth.amount, 35);
    assert.equal(comparePlanCosts(a.totalCents, b.totalCents), expected, `${minutes} minutes`);
  }
  assert.equal(comparePlanCosts(100, 100), 'equal');
  assert.throws(() => estimateMonthlyCost(NaN, 4, 250, 8900, 35), RangeError);
  assert.throws(() => estimateMonthlyCost(100, Infinity, 250, 8900, 35), RangeError);
});
