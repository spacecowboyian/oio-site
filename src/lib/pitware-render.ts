import { toHTML } from '@portabletext/to-html';
import { createImageUrlBuilder } from '@sanity/image-url';
import type { ArbitraryTypedObject, PortableTextBlock } from '@portabletext/types';
import { sanityClient, type PitwareImage } from './pitware';

const imageBuilder = createImageUrlBuilder(sanityClient);

interface VideoValue {
  url?: string;
  caption?: string;
}

interface LinkValue {
  href?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function safeLink(value?: string): string | null {
  if (!value) return null;
  const href = value.trim();
  if (!href) return null;

  try {
    const url = new URL(href, 'https://oioracing.com/');
    if (!['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol)) return null;
    if (/^[a-z][a-z\d+.-]*:/i.test(href)) return url.href;
    return url.origin === 'https://oioracing.com' ? href : null;
  } catch {
    return null;
  }
}

function videoEmbedUrl(value?: string): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;

    if (url.hostname === 'youtu.be') {
      const id = url.pathname.slice(1);
      return /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }

    if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(url.hostname)) {
      const id = url.searchParams.get('v') ?? url.pathname.match(/^\/(?:embed|shorts)\/([\w-]{11})/)?.[1];
      return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }

    if (['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(url.hostname)) {
      const match = url.pathname.match(/^\/(?:video\/)?(\d+)(?:\/([a-z\d]+))?\/?$/i);
      if (!match) return null;
      const hash = url.searchParams.get('h') ?? match[2];
      if (hash && !/^[a-z\d]+$/i.test(hash)) return null;
      return `https://player.vimeo.com/video/${match[1]}${hash ? `?h=${hash}` : ''}`;
    }

    return null;
  } catch {
    return null;
  }
}

export function pitwareImageUrl(value?: PitwareImage, width = 1400): string | null {
  return value?.asset?._ref ? imageBuilder.image(value).width(width).auto('format').url() : null;
}

export function pitwareImagePosition(value?: PitwareImage): string {
  const { x, y } = value?.hotspot ?? {};
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return '50% 50%';
  return `${Math.max(0, Math.min(100, x * 100))}% ${Math.max(0, Math.min(100, y * 100))}%`;
}

function renderImage(value: PitwareImage): string {
  if (!value?.asset?._ref) return '';

  const src = pitwareImageUrl(value);
  const fullSrc = pitwareImageUrl(value, 2400);
  if (!src) return '';
  const alt = escapeHtml(value.alt ?? '');
  const caption = `<figcaption>${value.caption ? `${escapeHtml(value.caption)} ` : ''}<span class="pitware-prose__image-hint">View larger ↗</span></figcaption>`;
  const position = ` style="object-position: ${pitwareImagePosition(value)}"`;
  const thumbnailClass = value.thumbnailFit === 'contain' ? ' pitware-prose__image--contain' : '';

  return `<div class="pitware-prose__clear" aria-hidden="true"></div><figure class="pitware-prose__image${thumbnailClass}"><button type="button" class="pitware-prose__image-trigger" data-lightbox-src="${escapeHtml(fullSrc ?? src)}" data-lightbox-alt="${alt}" data-lightbox-caption="${escapeHtml(value.caption ?? '')}" aria-label="View larger image: ${alt}"><img src="${escapeHtml(src)}" alt="${alt}" loading="lazy" decoding="async"${position} /></button>${caption}</figure>`;
}

function renderVideo(value: VideoValue): string {
  if (!value) return '';

  const embedUrl = videoEmbedUrl(value.url);
  const caption = value.caption ? `<figcaption>${escapeHtml(value.caption)}</figcaption>` : '';

  if (embedUrl) {
    const title = escapeHtml(value.caption || 'Pitware video');
    return `<figure class="pitware-prose__video"><iframe src="${escapeHtml(embedUrl)}" title="${title}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>${caption}</figure>`;
  }

  const href = safeLink(value.url);
  return href
    ? `<p><a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">Watch video</a></p>`
    : '';
}

export type PitwarePostBody = Array<PortableTextBlock | ArbitraryTypedObject>;

export function renderPitwareBody(blocks: PitwarePostBody): string {
  if (!blocks || (Array.isArray(blocks) && blocks.length === 0)) return '';

  return toHTML(blocks, {
    components: {
      types: {
        image: ({ value }) => renderImage(value as PitwareImage),
        pitwareVideo: ({ value }) => renderVideo(value as VideoValue),
      },
      marks: {
        link: ({ children, value }) => {
          const href = safeLink((value as LinkValue | undefined)?.href);
          if (!href) return children;

          const external = /^https?:/.test(href);
          return `<a href="${escapeHtml(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${children}</a>`;
        },
      },
    },
  });
}

export function formatPitwareDate(value: string): string {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
