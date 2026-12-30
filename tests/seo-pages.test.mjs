import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = name => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const publicPages = [
  ['watch-ai-receptionist-overview.html', 'https://ringandbooked.com/watch-ai-receptionist-overview'],
  ['overflow-call-answering.html', 'https://ringandbooked.com/overflow-call-answering'],
  ['receptionist-phone-script-examples.html', 'https://ringandbooked.com/receptionist-phone-script-examples'],
  ['ai-answering-service.html', 'https://ringandbooked.com/ai-answering-service'],
  ['after-hours-call-answering.html', 'https://ringandbooked.com/after-hours-call-answering'],
  ['ai-appointment-booking.html', 'https://ringandbooked.com/ai-appointment-booking'],
  ['ai-receptionist-for-service-businesses.html', 'https://ringandbooked.com/ai-receptionist-for-service-businesses'],
  ['hvac-answering-service.html', 'https://ringandbooked.com/hvac-answering-service'],
  ['plumbing-answering-service.html', 'https://ringandbooked.com/plumbing-answering-service'],
  ['electrician-answering-service.html', 'https://ringandbooked.com/electrician-answering-service'],
  ['answering-service-for-contractors.html', 'https://ringandbooked.com/answering-service-for-contractors'],
  ['watch-ai-receptionist-demo.html', 'https://ringandbooked.com/watch-ai-receptionist-demo'],
  ['how-ring-and-booked-works.html', 'https://ringandbooked.com/how-ring-and-booked-works'],
  ['after-hours-call-handling-checklist.html', 'https://ringandbooked.com/after-hours-call-handling-checklist'],
  ['service-business-call-forwarding-guide.html', 'https://ringandbooked.com/service-business-call-forwarding-guide'],
  ['ai-receptionist-onboarding-checklist.html', 'https://ringandbooked.com/ai-receptionist-onboarding-checklist']
];

test('new public landing pages have one H1, canonical metadata, and valid JSON-LD', () => {
  for (const [file, canonical] of publicPages) {
    const html = read(file);
    assert.equal((html.match(/<h1\b/gi) || []).length, 1, `${file} should have one H1`);
    assert.match(html, new RegExp(`<link rel="canonical" href="${canonical}">`));
    const description = html.match(/<meta name="description" content="([^"]+)">/i)?.[1] || '';
    assert.ok(description.length >= 70 && description.length <= 165, `${file} description length`);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.equal(blocks.length, 2, `${file} schema count`);
    for (const block of blocks) JSON.parse(block[1]);
  }
});

test('resource hub has a canonical, one H1, and valid collection schema', () => {
  const html = read('resources.html');
  assert.equal((html.match(/<h1\b/gi) || []).length, 1);
  assert.match(html, /<link rel="canonical" href="https:\/\/ringandbooked\.com\/resources">/);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 1);
  assert.equal(JSON.parse(blocks[0][1])['@type'], 'CollectionPage');
});

test('sitemap includes all public landing and resource pages and 404 page is present', () => {
  const sitemap = read('sitemap.xml');
  for (const [, canonical] of publicPages) assert.match(sitemap, new RegExp(`<loc>${canonical}</loc>`));
  assert.match(sitemap, /<loc>https:\/\/ringandbooked\.com\/resources<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/ringandbooked\.com\/pricing<\/loc>/);
  assert.match(read('pricing.html'), /<link rel="canonical" href="https:\/\/ringandbooked\.com\/pricing">/);
  assert.match(read('after-hours-call-handling-checklist.html'), /href="\/assets\/resources\/hvac-after-hours-routing-template.txt" download/);
  assert.ok(fs.existsSync(new URL('../assets/resources/hvac-after-hours-routing-template.txt', import.meta.url)));
  assert.match(read('watch-ai-receptionist-demo.html'), /src="\/assets\/demos\/calendar-booking-redacted.webp"/);
  assert.ok(fs.existsSync(new URL('../assets/demos/calendar-booking-redacted.webp', import.meta.url)));
  const notFound = read('404.html');
  assert.match(notFound, /<meta name="robots" content="noindex">/);
  assert.match(notFound, /Page not found/);
});

test('homepage video structured data is valid and based on the embedded video', () => {
  const html = read('index.html');
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/g)].map(match => JSON.parse(match[1]));
  const video = blocks.find(block => block['@type'] === 'VideoObject');
  assert.equal(video.embedUrl, 'https://www.youtube-nocookie.com/embed/4eVvqsl6CsI');
  assert.equal(video.uploadDate, '2026-09-27');
  assert.equal(video.duration, 'PT2M3S');
  assert.match(html, /href="\/ai-answering-service"/);
  assert.match(html, /href="\/watch-ai-receptionist-demo"/);
});

test('homepage, llms files, and resource hub link to the content system', () => {
  const homepage = read('index.html');
  const hub = read('resources.html');
  const llms = read('llms.txt');
  assert.match(homepage, /id="resources"/);
  assert.match(homepage, /href="\/resources"/);
  assert.match(homepage, /href="\/how-ring-and-booked-works"/);
  assert.match(homepage, /href="\/watch-ai-receptionist-demo"/);
  assert.match(homepage, /href="\/hvac-answering-service"/);
  for (const path of ['/plumbing-answering-service', '/electrician-answering-service']) {
    assert.ok(homepage.includes(`href="${path}"`));
    assert.ok(hub.includes(`href="${path}"`));
    assert.ok(read('analytics-events.js').includes(`'${path}'`));
  }
  assert.match(homepage, /href="\/answering-service-for-contractors"/);
  for (const path of ['/after-hours-call-handling-checklist', '/service-business-call-forwarding-guide', '/ai-receptionist-onboarding-checklist']) {
    assert.match(homepage, new RegExp(`href="${path}"`));
    assert.match(hub, new RegExp(`href="${path}"`));
    assert.match(llms, new RegExp(path));
  }
});

test('homepage presents original service-call scenarios and outcome-focused copy', () => {
  const homepage = read('index.html');
  assert.match(homepage, /id="service-scenarios"/);
  assert.match(homepage, /href="#service-scenarios"/);
  const sources = [...homepage.matchAll(/<img\s+src="([^"?]+)(?:\?[^"]*)?"/g)].map(match => match[1]);
  for (const image of ['/assets/scenarios/plumbing-call-flow.webp', '/assets/scenarios/dental-reception.webp', '/assets/scenarios/office-consultation.webp']) {
    assert.ok(sources.includes(image));
    assert.ok(fs.existsSync(new URL(`../${image.slice(1)}`, import.meta.url)), `${image} should exist`);
  }
  assert.doesNotMatch(homepage, /Most small businesses lose 30–40% of bookings/);
  assert.doesNotMatch(homepage, /AI response time/);
  assert.match(homepage, /Missed calls\./);
  assert.match(homepage, /Ring &amp; Booked’s AI receptionist answers your calls/);
  assert.match(homepage, /class="video-cover" href="\/watch-ai-receptionist-demo"/);
  const sections = ['call-flow', 'overview-video', 'solutions', 'demo', 'booking-result', 'pricing', 'how-it-works', 'service-scenarios'];
  for (const [index, id] of sections.entries()) {
    const position = homepage.indexOf(`id="${id}"`);
    assert.ok(position >= 0, `missing ${id}`);
    if (index) assert.ok(position > homepage.indexOf(`id="${sections[index - 1]}"`));
  }
});

test('business pages link to their practical resources and public pages use consent-safe analytics', () => {
  const businessResources = {
    'ai-answering-service.html': ['/ai-receptionist-onboarding-checklist', '/after-hours-call-handling-checklist'],
    'after-hours-call-answering.html': ['/after-hours-call-handling-checklist', '/watch-ai-receptionist-demo'],
    'ai-appointment-booking.html': ['/ai-receptionist-onboarding-checklist', '/watch-ai-receptionist-demo'],
    'ai-receptionist-for-service-businesses.html': ['/ai-receptionist-onboarding-checklist', '/resources'],
    'hvac-answering-service.html': ['/watch-ai-receptionist-demo', '/answering-service-for-contractors'],
    'answering-service-for-contractors.html': ['/watch-ai-receptionist-demo', '/hvac-answering-service']
  };
  for (const [file, links] of Object.entries(businessResources)) {
    const html = read(file);
    for (const link of links) assert.match(html, new RegExp(`href="${link}"`), `${file} should link to ${link}`);
    assert.match(html, /src="\/analytics-events\.js"/);
    assert.match(html, /src="\/privacy-consent\.js"/);
  }
  const tracking = read('analytics-events.js');
  for (const event of ['start_setup_click', 'watch_demo_click', 'select_plan']) assert.match(tracking, new RegExp(event));
  const homepage = read('index.html');
  for (const event of ['begin_checkout', 'generate_lead', 'sign_up']) assert.match(homepage, new RegExp(event));
  assert.match(homepage, /src="\/demo-videos\.js"/);
  assert.match(read('demo-videos.js'), /video_start/);
});

test('Supabase loads after page content but before account initialization', () => {
  const html = read('index.html');
  const sdk = html.indexOf('src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"');
  const body = html.indexOf('<body>');
  const initialization = html.indexOf('const CLIENT_CONFIG =');
  assert.ok(sdk > body, 'Supabase should not block initial document parsing from the head');
  assert.ok(sdk < initialization, 'Supabase must load before account initialization');
});

test('HVAC buyer guide is discoverable and links to practical next steps', () => {
  const url = '/hvac-answering-service-guide';
  const guide = read('hvac-answering-service-guide.html');
  assert.equal((guide.match(/<h1\b/gi) || []).length, 1);
  assert.ok(guide.includes(`<link rel="canonical" href="https://ringandbooked.com${url}">`));
  assert.ok(read('sitemap.xml').includes(`<loc>https://ringandbooked.com${url}</loc>`));
  for (const page of ['resources.html', 'hvac-answering-service.html']) {
    assert.ok(read(page).includes(`href="${url}"`), page);
  }
  for (const link of ['/hvac-answering-service', '/pricing#estimate', '/after-hours-call-handling-checklist#hvac-template']) {
    assert.ok(guide.includes(`href="${link}"`), link);
  }
});


test('sitemap and landing attribution agree on every public route', async () => {
  const { marketingLandingMetadata } = await import('../supabase/functions/_shared/landing-path.mjs');
  const sitemap = read('sitemap.xml');
  const analytics = read('analytics-events.js');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.equal(new Set(urls).size, urls.length);
  for (const url of urls) {
    const path = new URL(url).pathname;
    assert.deepEqual(marketingLandingMetadata(path), { rab_landing_path: path });
    assert.ok(analytics.includes(`'${path}'`), `${path} should support consented landing attribution`);
    const html = read(path === '/' ? 'index.html' : `${path.slice(1)}.html`);
    assert.doesNotMatch(html, /<meta[^>]+name="(?:robots|googlebot)"[^>]+content="[^"]*noindex/i);
  }
  for (const path of ['/account', '/privacy', '/terms', '/refund-policy', '/onboarding', '/reset-password']) {
    assert.ok(!urls.includes(`https://ringandbooked.com${path}`));
    assert.match(read(`${path.slice(1)}.html`), /noindex/);
  }
});


test('two homepage videos have distinct destinations and load players only after a click', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /<iframe[^>]+src="https:\/\/www.youtube/);
  for (const [id, route, duration] of [['I3uVDvsrRqM', '/watch-ai-receptionist-overview', 'PT32S'], ['4eVvqsl6CsI', '/watch-ai-receptionist-demo', 'PT2M3S']]) {
    assert.ok(html.includes(`data-video-id="${id}"`));
    assert.ok(html.includes(`href="${route}"`));
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/g)].map(m => JSON.parse(m[1]));
    assert.ok(schemas.some(s => s['@type'] === 'VideoObject' && s.duration === duration && s.embedUrl.endsWith(id)));
  }
  const script = read('demo-videos.js');
  assert.ok(script.includes('www.youtube-nocookie.com'));
  assert.ok(script.includes("window.rabTrackEvent?.('video_start'"));
});


test('booking preview is clearly illustrative and original evidence remains available', () => {
  const image = '/assets/demos/calendar-booking-preview.webp';
  assert.ok(fs.existsSync(new URL(`..${image}`, import.meta.url)));
  for (const file of ['index.html', 'watch-ai-receptionist-demo.html']) {
    const html = read(file);
    assert.ok(html.includes(`src="${image}"`));
    assert.match(html, /Illustrative (?:booking )?preview/);
    assert.ok(html.includes('width="1536" height="1024"'));
  }
  assert.ok(read('watch-ai-receptionist-demo.html').includes('<summary>View the original redacted calendar frame</summary>'));
});
