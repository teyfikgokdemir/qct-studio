import fs from 'node:fs';
import path from 'node:path';

const DIST = 'dist';
const SITE = 'https://qctstudio.com';
const coreHreflangs = ['en', 'sq', 'mk', 'sr', 'ro', 'bg', 'x-default'];
const regionalHreflangs = ['en', 'sq', 'mk', 'sr', 'ro', 'bg', 'x-default'];
const founderId = `${SITE}/about/#teyfik-gokdemir`;
const organizationId = `${SITE}/#organization`;
const founderImage = `${SITE}/images/teyfik-gokdemir-qct-studio.webp`;
const founderExpertise = [
  'E-commerce infrastructure and store architecture',
  'Web design and development',
  'User experience and conversion optimisation',
  'Technical SEO and search visibility',
  'GEO, AEO and AIO foundations',
  'Campaign landing pages',
  'WhatsApp sales systems',
  'AI-supported business automation',
  'Analytics and measurement',
  'Marketplace and independent-store strategy',
];
const genericLinkTexts = new Set([
  'learn more',
  'read more',
  'click here',
  'more',
  'mësoni më shumë',
  'lexo më shumë',
  'дознајте повеќе',
  'прочитајте повеќе',
  'saznajte više',
  'pročitajte više',
]);
const pageSchemaTypes = new Set([
  'WebPage',
  'AboutPage',
  'ContactPage',
  'CollectionPage',
]);
const htmlFiles = [];

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name.endsWith('.html')) htmlFiles.push(file);
  }
}

function attribute(tag, name) {
  return tag.match(new RegExp(`\\b${name}=["']([^"']+)["']`, 'i'))?.[1] ?? null;
}

function tags(html, name) {
  return html.match(new RegExp(`<${name}\\s+[^>]*>`, 'gi')) ?? [];
}

function metaContent(html, attributeName, attributeValue) {
  const matches = tags(html, 'meta').filter(
    (tag) => attribute(tag, attributeName)?.toLowerCase() === attributeValue.toLowerCase(),
  );
  return {
    count: matches.length,
    content: matches.length === 1 ? attribute(matches[0], 'content') : null,
  };
}

function expectedUrl(file) {
  const relative = path.relative(DIST, file).split(path.sep).join('/');
  if (relative === 'index.html') return `${SITE}/`;
  if (relative === '404.html') return `${SITE}/404/`;
  if (relative.endsWith('/index.html')) {
    return `${SITE}/${relative.slice(0, -'index.html'.length)}`;
  }
  return `${SITE}/${relative}`;
}

function expectedLanguage(file) {
  const relative = path.relative(DIST, file).split(path.sep).join('/');
  return relative.match(/^(sq|mk|sr|ro|bg)\//)?.[1] ?? 'en';
}

function localPageExists(pathname) {
  const clean = decodeURIComponent(pathname).replace(/^\/+/, '');
  if (!clean) return fs.existsSync(path.join(DIST, 'index.html'));

  const candidates = pathname.endsWith('/')
    ? [path.join(DIST, clean, 'index.html')]
    : [path.join(DIST, clean), path.join(DIST, `${clean}.html`), path.join(DIST, clean, 'index.html')];

  return candidates.some((candidate) => fs.existsSync(candidate));
}

function schemaNodes(value) {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) return value.flatMap(schemaNodes);

  const current = value['@type'] ? [value] : [];
  const graph = Array.isArray(value['@graph']) ? value['@graph'].flatMap(schemaNodes) : [];
  return [...current, ...graph];
}

function visibleText(html) {
  return html
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#(?:x0*27|39);/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

walk(DIST);

const errors = [];
for (const asset of ['styles/v2-foundation.css', 'scripts/v2-foundation.js']) {
  if (!fs.existsSync(path.join(DIST, asset))) errors.push(`dist: ${asset} is missing; V2 pages would render broken.`);
}
const v2FoundationCssPath = path.join(DIST, 'styles/v2-foundation.css');
if (fs.existsSync(v2FoundationCssPath) && /scroll-snap-type\s*:/i.test(fs.readFileSync(v2FoundationCssPath, 'utf8'))) {
  errors.push('dist: V2 foundation must not force scroll snapping; it breaks natural scrolling and full-page visual QA.');
}
let indexable = 0;
let noindex = 0;
let internalLinks = 0;
let jsonLdBlocks = 0;
let redirects = 0;
const indexableCanonicals = new Set();

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const isRedirect = /<meta\s+[^>]*http-equiv=["']refresh["'][^>]*>/i.test(html);
  if (isRedirect) {
    redirects += 1;
    continue;
  }
  const canonicalTags = tags(html, 'link').filter(
    (tag) => attribute(tag, 'rel')?.toLowerCase() === 'canonical',
  );
  const alternateTags = tags(html, 'link').filter(
    (tag) => attribute(tag, 'rel')?.toLowerCase() === 'alternate' && attribute(tag, 'hreflang'),
  );
  const robotsTags = tags(html, 'meta').filter(
    (tag) => attribute(tag, 'name')?.toLowerCase() === 'robots',
  );
  const robots = robotsTags.map((tag) => attribute(tag, 'content') ?? '').join(',').toLowerCase();
  const isNoindex = robots.includes('noindex');
  const expectedCanonical = expectedUrl(file);
  const expectedLang = expectedLanguage(file);
  const relativeFile = path.relative(DIST, file).split(path.sep).join('/');

  const isV2Page = html.includes('data-v2-home');
  if (isV2Page) {
    if (!/<body\b[^>]*class=["'][^"']*\bv2-body\b/i.test(html)) errors.push(`${file}: V2 page is missing v2-body foundation class.`);
    if (!html.includes('/styles/v2-foundation.css?v=20261007-1')) errors.push(`${file}: V2 page is missing shared foundation stylesheet.`);
    if (!html.includes('/scripts/v2-foundation.js?v=20260928-1')) errors.push(`${file}: V2 page is missing shared interaction script.`);
  }

  const htmlLang = html.match(/<html\s+[^>]*lang=["']([^"']+)["']/i)?.[1] ?? null;
  if (htmlLang !== expectedLang) {
    errors.push(`${file}: html lang ${htmlLang} does not match ${expectedLang}.`);
  }

  const titleTags = html.match(/<title>([\s\S]*?)<\/title>/gi) ?? [];
  if (titleTags.length !== 1 || !titleTags[0].replace(/<\/?title>/gi, '').trim()) {
    errors.push(`${file}: expected one non-empty title, found ${titleTags.length}.`);
  }

  const h1Tags = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) ?? [];
  if (h1Tags.length !== 1 || !visibleText(h1Tags[0])) {
    errors.push(`${file}: expected one non-empty H1, found ${h1Tags.length}.`);
  }

  const description = metaContent(html, 'name', 'description');
  if (description.count !== 1 || !description.content?.trim()) {
    errors.push(`${file}: expected one non-empty meta description, found ${description.count}.`);
  }

  if (canonicalTags.length !== 1) {
    errors.push(`${file}: expected one canonical tag, found ${canonicalTags.length}.`);
  } else {
    const canonical = attribute(canonicalTags[0], 'href');
    if (canonical !== expectedCanonical) {
      errors.push(`${file}: canonical ${canonical} does not match ${expectedCanonical}.`);
    }
    if (/\/(sq|mk|sr|ro|bg)\/\1(?:\/|$)/.test(canonical ?? '')) {
      errors.push(`${file}: canonical contains a repeated locale segment: ${canonical}.`);
    }
  }

  const requiredOg = ['og:type', 'og:site_name', 'og:title', 'og:description', 'og:url', 'og:image'];
  for (const property of requiredOg) {
    const meta = metaContent(html, 'property', property);
    if (meta.count !== 1 || !meta.content?.trim()) {
      errors.push(`${file}: expected one non-empty ${property} meta tag, found ${meta.count}.`);
    }
  }

  const ogUrl = metaContent(html, 'property', 'og:url').content;
  if (ogUrl && ogUrl !== expectedCanonical) {
    errors.push(`${file}: og:url ${ogUrl} does not match ${expectedCanonical}.`);
  }

  const ogImage = metaContent(html, 'property', 'og:image').content;
  if (ogImage) {
    try {
      const imageUrl = new URL(ogImage);
      if (imageUrl.origin !== SITE || !fs.existsSync(path.join(DIST, imageUrl.pathname.replace(/^\//, '')))) {
        errors.push(`${file}: og:image does not resolve to a generated local asset: ${ogImage}.`);
      }
    } catch {
      errors.push(`${file}: og:image is not a valid absolute URL: ${ogImage}.`);
    }
  }

  const requiredTwitter = ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image'];
  for (const name of requiredTwitter) {
    const meta = metaContent(html, 'name', name);
    if (meta.count !== 1 || !meta.content?.trim()) {
      errors.push(`${file}: expected one non-empty ${name} meta tag, found ${meta.count}.`);
    }
  }

  const hreflangs = alternateTags.map((tag) => attribute(tag, 'hreflang')).filter(Boolean).sort();

  if (isNoindex) {
    noindex += 1;
    if (alternateTags.length !== 0) {
      errors.push(`${file}: noindex page must not emit hreflang alternates.`);
    }
  } else {
    indexable += 1;
    indexableCanonicals.add(expectedCanonical);
    const routeWithoutLocale = relativeFile.replace(/^(?:sq|mk|sr|ro|bg)\//, '');
    const regionalOnly = /^(?:insights|markets|work|regional-growth-diagnostic)(?:\/|$)/.test(routeWithoutLocale);
    const expectedHreflangs = regionalOnly ? regionalHreflangs : coreHreflangs;
    if (JSON.stringify(hreflangs) !== JSON.stringify([...expectedHreflangs].sort())) {
      errors.push(`${file}: expected hreflang set ${expectedHreflangs.join(', ')}, found ${hreflangs.join(', ')}.`);
    }

    for (const tag of alternateTags) {
      const href = attribute(tag, 'href') ?? '';
      if (/\/(sq|mk|sr|ro|bg)\/\1(?:\/|$)/.test(href)) {
        errors.push(`${file}: hreflang contains a repeated locale segment: ${href}.`);
      }
    }
  }

  const jsonLdMatches = [...html.matchAll(/<script\s+[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  jsonLdBlocks += jsonLdMatches.length;
  if (!jsonLdMatches.length) {
    errors.push(`${file}: expected at least one JSON-LD block.`);
  } else {
    const nodes = [];
    for (const match of jsonLdMatches) {
      try {
        nodes.push(...schemaNodes(JSON.parse(match[1].trim())));
      } catch (error) {
        errors.push(`${file}: invalid JSON-LD (${error.message}).`);
      }
    }

    for (const type of ['Organization', 'WebSite']) {
      if (!nodes.some((node) => node['@type'] === type)) {
        errors.push(`${file}: JSON-LD is missing ${type}.`);
      }
    }
    if (!nodes.some((node) => pageSchemaTypes.has(node['@type']))) {
      errors.push(`${file}: JSON-LD is missing a WebPage-compatible node.`);
    }

    const organizations = nodes.filter((node) => node['@type'] === 'Organization' && node['@id'] === organizationId);
    if (organizations.length !== 1 || organizations[0]?.founder?.['@id'] !== founderId) {
      errors.push(`${file}: QCT Studio Organization must reference the canonical founder @id.`);
    }

    const people = nodes.filter((node) => node['@type'] === 'Person');
    const founder = people.find((node) => node['@id'] === founderId);
    if (people.length !== 1 || !founder) {
      errors.push(`${file}: expected one Person with canonical @id ${founderId}.`);
    } else {
      if (founder.name !== 'Teyfik Gökdemir' || founder.jobTitle !== 'Founder, QCT Studio') {
        errors.push(`${file}: founder name or job title is incorrect.`);
      }
      if (founder.worksFor?.['@id'] !== organizationId || founder.image !== founderImage) {
        errors.push(`${file}: founder worksFor or image relationship is incorrect.`);
      }
      if (JSON.stringify(founder.knowsLanguage) !== JSON.stringify(['Turkish', 'English'])) {
        errors.push(`${file}: founder knowsLanguage must contain only Turkish and English.`);
      }
      if (JSON.stringify(founder.knowsAbout) !== JSON.stringify(founderExpertise)) {
        errors.push(`${file}: founder knowsAbout differs from the verified expertise list.`);
      }
      for (const forbiddenField of ['address', 'alumniOf', 'award', 'hasCredential']) {
        if (forbiddenField in founder) errors.push(`${file}: founder contains unverified ${forbiddenField}.`);
      }
    }
  }

  if (/^(?:sq\/|mk\/|sr\/)?about\/index\.html$/.test(relativeFile)) {
    const founderSection = html.match(/<section\b[^>]*id=["']teyfik-gokdemir["'][^>]*>[\s\S]*?<\/section>/i)?.[0];
    if (!founderSection) {
      errors.push(`${file}: visible founder section is missing.`);
    } else {
      const portrait = tags(founderSection, 'img').find(
        (tag) => attribute(tag, 'src') === '/images/teyfik-gokdemir-qct-studio.webp',
      );
      if (!portrait) {
        errors.push(`${file}: founder portrait is missing.`);
      } else if (
        !attribute(portrait, 'alt')?.trim()
        || attribute(portrait, 'width') !== '900'
        || attribute(portrait, 'height') !== '1213'
        || attribute(portrait, 'loading') !== 'lazy'
        || attribute(portrait, 'decoding') !== 'async'
      ) {
        errors.push(`${file}: founder portrait accessibility or intrinsic-size attributes are incorrect.`);
      }
    }
  }

  for (const match of html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)) {
    const text = visibleText(match[1]).toLocaleLowerCase('en');
    if (genericLinkTexts.has(text)) {
      errors.push(`${file}: non-descriptive visible link text "${visibleText(match[1])}".`);
    }
  }

  const anchorTags = tags(html, 'a');
  for (const tag of anchorTags) {
    const href = attribute(tag, 'href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) continue;

    let url;
    try {
      url = new URL(href, SITE);
    } catch {
      errors.push(`${file}: invalid link URL ${href}.`);
      continue;
    }

    if (['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'].includes(url.hostname)) {
      const target = url.hostname === 'wa.me' ? url.pathname.slice(1) : url.searchParams.get('phone');
      if (target !== '908502410889' || !url.searchParams.get('text')?.includes('qctstudio.com')) {
        errors.push(`${file}: WhatsApp contact must target the approved number and preserve its site source: ${href}.`);
      }
    }

    if (url.origin !== SITE) continue;
    internalLinks += 1;
    if (!localPageExists(url.pathname)) {
      errors.push(`${file}: internal link does not resolve to a generated page: ${href}.`);
    }
  }
}

if (!fs.existsSync(path.join(DIST, 'images', 'teyfik-gokdemir-qct-studio.webp'))) {
  errors.push('dist: optimized founder portrait is missing.');
}

const originalPortraitMatches = [];
function findOriginalPortrait(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) findOriginalPortrait(file);
    else if (entry.name === 'teyfik-gokdemir-original.png') originalPortraitMatches.push(file);
  }
}
findOriginalPortrait(DIST);
if (originalPortraitMatches.length) {
  errors.push(`dist: source founder PNG must not be published (${originalPortraitMatches.join(', ')}).`);
}

const sitemapFiles = fs.readdirSync(DIST)
  .filter((file) => /^sitemap-\d+\.xml$/.test(file))
  .map((file) => path.join(DIST, file));
const sitemapXml = sitemapFiles.map((file) => fs.readFileSync(file, 'utf8')).join('\n');
const sitemapLocations = new Set(
  [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]),
);
for (const canonical of indexableCanonicals) {
  if (!sitemapLocations.has(canonical)) {
    errors.push(`sitemap: missing indexable canonical ${canonical}.`);
  }
}
for (const location of sitemapLocations) {
  if (/\/(?:sq\/|mk\/|sr\/)?work\/(?:artman|misima|phiaderm)\/$/.test(new URL(location).pathname)) {
    errors.push(`sitemap: noindex or redirect URL must not be listed (${location}).`);
  }
}

console.log(`HTML SEO audit: ${htmlFiles.length} files, ${indexable} indexable, ${noindex} noindex, ${redirects} redirects.`);
console.log(`Rendered metadata audit: ${jsonLdBlocks} JSON-LD blocks, ${internalLinks} internal links checked, ${sitemapLocations.size} sitemap URLs.`);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Canonical, hreflang, metadata, structured data and internal-link audit passed.');
}
