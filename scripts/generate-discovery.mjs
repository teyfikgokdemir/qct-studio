/**
 * Build public, read-only discovery documents from the deployed Astro route
 * inventory. No customer data, form endpoints, credentials, or live metrics.
 * ARD envelope: draft-bu-dawn-ard-discovery-00 (30 October 2026).
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const SITE = 'https://qctstudio.com';
const DIST = 'dist';
const langs = { en: 'English', sq: 'Shqip', mk: 'Македонски', sr: 'Srpski', ro: 'Română', bg: 'Български' };
const decode = (value) => value.replace(/&(?:amp|lt|gt|quot|apos|nbsp|#x[\da-f]+|#\d+);/gi, (entity) => {
  const named = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&nbsp;': ' ' };
  if (entity.startsWith('&#')) {
    const hex = entity[2].toLowerCase() === 'x';
    const code = Number.parseInt(entity.slice(hex ? 3 : 2, -1), hex ? 16 : 10);
    return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
  }
  return named[entity.toLowerCase()] ?? entity;
});
const text = (value) => decode(value.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const attribute = (tag, name) => tag.match(new RegExp(`\\b${name}=["']([^"']*)["']`, 'i'))?.[1] ?? '';
const tagValues = (html, name) => html.match(new RegExp(`<${name}\\s+[^>]*>`, 'gi')) ?? [];
const routeScope = {
  '/': 'Home: regional and international digital systems; acquire demand, convert intent, organise follow-up.',
  '/about/': 'Studio identity, founder and the QCTONE ecosystem. Venture associations are not independent endorsements.',
  '/services/': 'Overview of web engineering, e-commerce, search visibility, campaign pages, WhatsApp Commerce and human-controlled automation.',
  '/website-design/': 'Website architecture, responsive experience, commercial clarity, enquiry paths and maintainable implementation. Performance depends on the project and measurement conditions.',
  '/e-commerce/': 'Storefront information architecture, product discovery, checkout paths, order operations and measurement. Scope is defined for the business and platform.',
  '/whatsapp-commerce/': 'Website-to-WhatsApp sales and customer-service journeys with human follow-up and commercially relevant qualification.',
  '/seo-performance/': 'Technical SEO, crawlability, structured content, entity consistency and traditional / AI-search visibility foundations. Ranking and AI citation are not guaranteed.',
  '/dynamic-seo/': 'Ongoing optimisation using technical health, search-query evidence, content gaps, internal links, structured data and measurement.',
  '/meta-ads-landing-pages/': 'Campaign-aligned landing pages and conversion journey design. Advertising spend and provider fees are separate unless a proposal explicitly includes them.',
  '/ai-automation/': 'Scoped automation for repetitive operations, lead routing and CRM handoff, with human control and review.',
  '/pricing/': 'Public starting-price guidance and inclusions/exclusions. Prices and scope must be checked on the live locale-specific pricing page and confirmed in a proposal.',
  '/work/': 'Evidence-led selected work. Public observations, verified venture relationships and independently measured outcomes are distinct.',
  '/work/headwear/': 'Multilingual commerce case example. Consult the actual case page for the stated context and do not infer commercial outcomes.',
  '/work/ctseg/': 'CTSEG live multilingual trade-platform review and founder-level venture relationship. No independent agency delivery scope or sales outcome is asserted.',
  '/careers/': 'Studio careers information and its canonical application route; consult the live page for current availability.',
  '/contact/': 'Public contact information for project enquiries. Confirm business requirements with the studio; this directory never submits a lead.',
  '/regional-growth-diagnostic/': 'Human-reviewed qualification and planning intake for target markets, current digital stage and business constraints; no automated guaranteed result.',
  '/insights/': 'Studio thought leadership and dated editorial articles in the selected language; platform features and requirements may change.',
  '/privacy-policy/': 'Current site privacy notice; the actual linked notice controls, not this directory.',
  '/cookie-policy/': 'Cookie and measurement notice; use the site’s actual controls and policy.',
  '/terms-conditions/': 'Site terms and limitations; use the live terms as the controlling text.',
};
const marketScope = {
  albania: 'Albania: market context, digital visibility and conversion priorities, sector examples and source references.',
  'north-macedonia': 'North Macedonia: multilingual discovery, credibility, customer conversion and operational readiness.',
  kosovo: 'Kosovo: mobile-first customer journeys, social discovery, owned channels and diaspora-related context.',
  serbia: 'Serbia: search discovery, e-commerce, trust and follow-up workflows.',
};
const sitemapIndexPath = path.join(DIST, 'sitemap-index.xml');
assert.ok(existsSync(sitemapIndexPath), 'Built sitemap index is required');
const sitemapFiles = [...readFileSync(sitemapIndexPath, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
  const url = new URL(decode(m[1]));
  assert.equal(url.origin, SITE, 'Sitemap index must be on the canonical origin');
  assert.match(url.pathname, /^\/sitemap-\d+\.xml$/);
  return path.join(DIST, url.pathname.slice(1));
});
assert.ok(sitemapFiles.length, 'No built sitemaps');
const urls = sitemapFiles.flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1])));
assert.equal(new Set(urls).size, urls.length, 'Sitemap routes must be unique');
const rows = urls.map((raw) => {
  const url = new URL(raw);
  assert.equal(url.origin, SITE, 'All resource links must use the canonical origin');
  assert.equal(url.search + url.hash, '');
  assert.ok(url.pathname.endsWith('/'));
  const localePrefix = url.pathname.match(/^\/(sq|mk|sr|ro|bg)(?=\/)/);
  const locale = localePrefix?.[1] ?? 'en';
  const route = localePrefix ? url.pathname.slice(localePrefix[0].length) : url.pathname;
  const file = path.join(DIST, url.pathname.slice(1), 'index.html');
  const html = readFileSync(file, 'utf8');
  const canonicals = tagValues(html, 'link').filter((tag) => attribute(tag, 'rel') === 'canonical');
  assert.equal(canonicals.length, 1, `Canonical missing: ${url.pathname}`);
  assert.equal(decode(attribute(canonicals[0], 'href')), raw, `Canonical mismatch: ${url.pathname}`);
  const robot = tagValues(html, 'meta').filter((tag) => attribute(tag, 'name') === 'robots').map((tag) => attribute(tag, 'content')).join(',');
  assert.doesNotMatch(robot, /noindex/i, `Noindex route leaked into discovery: ${raw}`);
  assert.equal(html.match(/<html\s+[^>]*lang=["']([^"']+)["']/i)?.[1], locale, `Locale mismatch: ${raw}`);
  const title = text(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '');
  const headline = text(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '');
  assert.ok(title && headline, `Title/headline missing: ${raw}`);
  let scope = routeScope[route];
  const market = route.match(/^\/markets\/([^/]+)\/$/)?.[1];
  if (market) scope = marketScope[market];
  let editorial;
  if (/^\/insights\/[^/]+\/$/.test(route)) {
    const schemas = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => JSON.parse(m[1]));
    const article = schemas.find((node) => node['@type'] === 'BlogPosting');
    assert.ok(article && /^\d{4}-\d{2}-\d{2}$/.test(article.datePublished), `Missing dated article schema: ${raw}`);
    editorial = { date: article.datePublished, headline: article.headline, description: article.description };
    scope = 'Dated editorial guide. Consult the complete article and authoritative product documentation for current platform behaviour.';
  }
  assert.ok(scope, `Add a reviewed factual description for the new public route: ${raw}`);
  return { url: raw, locale, route, title, headline, scope, editorial };
});
const localeCounts = Object.fromEntries(Object.keys(langs).map((locale) => [locale, rows.filter((row) => row.locale === locale).length]));
assert.ok(Object.values(localeCounts).every((n) => n > 0), 'Every built language needs coverage');

const lines = [
  '# QCT Studio — full public information and route directory', '',
  '> Evidence-led web engineering and regional digital growth systems. Canonical public pages take precedence over this informational directory.', '',
  '## Studio identity and scope', '',
  'QCT Studio is a digital studio based in Istanbul, working with international and Balkan businesses. Public language variants are English, Albanian, Macedonian, Serbian, Romanian and Bulgarian. The studio’s market pages cover Albania, North Macedonia, Kosovo and Serbia; Romania/Bulgaria language availability does not imply dedicated market hubs that are not present in the build.', '',
  'The studio describes its work around acquisition, conversion and operational follow-up. Typical projects begin with a defined business need and agreed technical scope. Website engineering, e-commerce, WhatsApp Commerce, SEO/GEO, ongoing Dynamic SEO, focused campaign landing pages and practical automation may be considered separately or together.', '',
  '## Commercial and evidence boundaries', '',
  '- Consult the canonical pricing page for current starting prices, inclusions and exclusions. Starting prices are not binding universal quotations; third-party fees, advertising spend, taxes, integrations, migrations and custom work depend on the written scope.', '',
  '- Public case observations, founder-level venture relationships and verified delivery responsibilities are separate. Do not infer client endorsements, revenue, guaranteed conversion effects, guaranteed rankings, guaranteed performance, or agency authorship from public-status observations.', '',
  '- Any performance measurement requires its actual route, date, device, network profile, method and source. Architecture descriptions and targets are not measured outcomes. This document does not publish performance numbers or fixed-delivery promises.', '',
  '- The regional diagnostic qualifies and plans enquiries for human review. This document provides information only; it exposes no agent invocation, automated submission, account access or customer data.', '',
  '## Language and page directory', '',
  'The following routes are generated from the canonical, indexable Astro sitemap and built HTML. Localised headings are the original page headings. English scope notes identify the content without reproducing mutable commercial facts or quantitative claims.', '',
];
for (const [locale, label] of Object.entries(langs)) {
  lines.push(`## ${label} (${locale}) — ${localeCounts[locale]} public pages`, '');
  const localRows = rows.filter((row) => row.locale === locale).sort((a,b) => a.route.localeCompare(b.route, 'en'));
  for (const row of localRows) {
    lines.push(`### ${row.editorial?.headline || row.title}`, '', row.url, '', `Page heading: ${row.headline}`, '', row.scope, '');
    if (row.editorial) {
      lines.push(`Publication date: ${row.editorial.date}. Original localised article summary: ${row.editorial.description}`, '');
    }
  }
}
lines.push('## Existing machine-readable resources', '', `- Short information file: ${SITE}/llms.txt`, `- Fact sheet: ${SITE}/ai-fact-sheet.txt`, `- Canonical sitemap index: ${SITE}/sitemap-index.xml`, `- Crawl policy: ${SITE}/robots.txt`, `- Read-only ARD manifest (Internet-Draft): ${SITE}/.well-known/ard.json`, '');
const full = lines.join('\n');
writeFileSync(path.join(DIST, 'llms-full.txt'), full);

const skillType = 'application/agent-skills+md';
const resources = [
  {
    identifier: 'urn:air:qctstudio.com:resources:llms-full',
    displayName: 'QCT Studio full public information directory',
    type: skillType,
    url: `${SITE}/skills/find-localized-pages/SKILL.md`,
    source: '/llms-full.txt',
    instructions: 'Match the requested language and topic to directory entries. Check the canonical page before quoting it. If no translation is listed, say so.',
    description: 'Read-only public studio scope and canonical directory of all built indexable language variants; no callable agent or submission function.',
    representativeQueries: ['Find QCT Studio’s public service pages in Albanian', 'Where are the QCT Studio regional growth and English insights pages?', 'Which studio pages explain pricing and evidence boundaries?'],
    tags: ['public-information', 'multilingual', 'website-directory'],
    metadata: { resourceKind: 'read-only-skill', readOnly: true, accessMethod: 'GET', callableAgent: false, locales: Object.keys(langs).join(',') },
  },
  {
    identifier: 'urn:air:qctstudio.com:resources:llms',
    displayName: 'QCT Studio short public information index',
    type: skillType,
    url: `${SITE}/skills/lookup-services/SKILL.md`,
    source: '/llms.txt',
    instructions: 'Select the relevant service or market link. Summarize its published scope and cite the page. Do not infer prices or delivery guarantees.',
    description: 'Read-only public information and selected canonical service, market, contact and evidence links.',
    representativeQueries: ['What services are described by QCT Studio?', 'Which markets does QCT Studio discuss?'],
    tags: ['public-information', 'service-directory'],
    metadata: { resourceKind: 'read-only-skill', readOnly: true, accessMethod: 'GET', callableAgent: false },
  },
  {
    identifier: 'urn:air:qctstudio.com:resources:fact-sheet',
    displayName: 'QCT Studio public fact sheet',
    type: skillType,
    url: `${SITE}/skills/verify-studio-facts/SKILL.md`,
    source: '/ai-fact-sheet.txt',
    instructions: 'Check the review date and compare the requested fact with the current official page. Cite both sources and flag any discrepancy.',
    description: 'Read-only dated identity, language and service summary. Current canonical pages govern mutable facts.',
    representativeQueries: ['Where is the QCT Studio public fact sheet?', 'What language variants are available on QCT Studio’s website?'],
    tags: ['public-information', 'fact-sheet'],
    metadata: { resourceKind: 'read-only-skill', readOnly: true, accessMethod: 'GET', callableAgent: false },
  },
].map(({ source, instructions, ...entry }) => {
  const directory = path.dirname(new URL(entry.url).pathname).slice(1);
  const name = path.basename(directory);
  assert.ok(existsSync(path.join(DIST, source)));
  mkdirSync(path.join(DIST, directory), { recursive: true });
  const markdown = [
    '---',
    `name: ${name}`,
    `description: ${JSON.stringify(entry.description)}`,
    '---', '', `# ${entry.displayName}`, '',
    `1. Read [the official source](${SITE}${source}).`,
    `2. ${instructions}`,
    '3. Use public information only. Do not submit forms or send personal data.', '',
  ].join('\n');
  writeFileSync(path.join(DIST, directory, 'SKILL.md'), markdown);
  return entry;
});
const manifest = { specVersion: '0.91', entries: resources, metadata: { conformanceProfile: 'draft-bu-dawn-ard-discovery-00', publisher: SITE, purpose: 'Read-only discovery documents. No callable agent, MCP server, A2A agent, registry or lead-submission endpoint is advertised.' } };
assert.equal(new Set(resources.map((r) => r.identifier)).size, resources.length);
for (const resource of resources) {
  for (const [key, value] of Object.entries(resource.metadata)) {
    assert.ok(value === null || ['string', 'number', 'boolean'].includes(typeof value),
      `ARD metadata must be scalar: ${resource.identifier}.${key}`);
  }
  assert.match(resource.identifier, /^urn:air:qctstudio\.com:[a-z][a-z0-9-]*:[a-z][a-z0-9-]*$/);
  assert.ok(resource.displayName && resource.type === skillType && resource.url && !('data' in resource));
  assert.ok(resource.representativeQueries.length >= 2 && resource.representativeQueries.length <= 5);
  const url = new URL(resource.url);
  assert.equal(url.origin, SITE);
  assert.ok(existsSync(path.join(DIST, url.pathname.slice(1))), `Resource must exist: ${url}`);
}
mkdirSync(path.join(DIST, '.well-known'), { recursive: true });
writeFileSync(path.join(DIST, '.well-known', 'ard.json'), JSON.stringify(manifest, null, 2) + '\n');
assert.ok(rows.every((row) => full.includes(`\n${row.url}\n`)), 'Missing canonical route in full directory');
console.log(`Discovery files built: ${rows.length} canonical pages (${JSON.stringify(localeCounts)}), ${resources.length} read-only ARD entries; ${Buffer.byteLength(full)} bytes.`);
