import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getPitwareArchivePosts, type PitwarePostSummary } from '../src/lib/pitware';
import { formatPitwareDate, pitwareImageUrl, renderPitwareBody, type PitwarePostBody } from '../src/lib/pitware-render';

const posts: PitwarePostSummary[] = [
  { _id: 'older', title: 'Older note', slug: 'older-note', publishedAt: '2025-04-02' },
  { _id: 'featured', title: 'Featured note', slug: 'featured-note', publishedAt: '2025-06-10' },
  { _id: 'newer', title: 'Newer note', slug: 'newer-note', publishedAt: '2025-08-21' },
];

test('the archive is newest first and does not repeat the featured post', () => {
  const archive = getPitwareArchivePosts(posts, posts[1]);
  assert.deepEqual(archive.map((post) => post._id), ['newer', 'older']);
});

test('without a featured post, the archive is the full newest-first list', () => {
  const archive = getPitwareArchivePosts(posts, null);
  assert.deepEqual(archive.map((post) => post._id), ['newer', 'featured', 'older']);
});

test('a writing-only post renders its text body', () => {
  const textOnlyBody: PitwarePostBody = [
    {
      _type: 'block',
      _key: 'paragraph',
      style: 'normal',
      markDefs: [],
      children: [{ _type: 'span', _key: 'sentence', text: 'A practical garage note.', marks: [] }],
    },
  ];

  assert.match(renderPitwareBody(textOnlyBody), /A practical garage note\./);
});

test('a media post renders accessible images, video, and an earlier-post link', () => {
  const mediaBody: PitwarePostBody = [
    {
      _type: 'block',
      _key: 'intro',
      style: 'normal',
      markDefs: [{ _key: 'earlier', _type: 'link', href: '/pitware/earlier-note/' }],
      children: [{ _type: 'span', _key: 'link-text', text: 'earlier note', marks: ['earlier'] }],
    },
    {
      _type: 'image',
      _key: 'photo',
      asset: { _ref: 'image-0123456789abcdef-640x480-jpg' },
      alt: 'A labeled wiring diagram on a workbench',
      caption: 'The harness diagram before tracing the fault.',
      hotspot: { x: 0.5, y: 0.35 },
    },
    {
      _type: 'pitwareVideo',
      _key: 'video',
      url: 'https://youtu.be/AbCdEf12345',
      caption: 'Bench test',
    },
  ];

  const html = renderPitwareBody(mediaBody);
  assert.match(html, /href="\/pitware\/earlier-note\/"/);
  assert.match(html, /alt="A labeled wiring diagram on a workbench"/);
  assert.match(html, /aria-label="Open full image: A labeled wiring diagram on a workbench"/);
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /object-position: 50% 35%/);
  assert.match(html, /Open full image ↗/);
  assert.match(html, /The harness diagram before tracing the fault\./);
  assert.match(html, /youtube-nocookie\.com\/embed\/AbCdEf12345/);
  assert.match(html, /title="Bench test"/);
});

test('a post image uses its Sanity asset reference and ignores missing assets', () => {
  assert.equal(pitwareImageUrl({ alt: 'Unselected image' }), null);
  assert.match(
    pitwareImageUrl({ asset: { _ref: 'image-0123456789abcdef-640x480-jpg' }, alt: 'Workshop shelf' }, 900) ?? '',
    /0123456789abcdef-640x480\.jpg\?w=900/,
  );
});

test('relative links remain clickable and unsafe schemes are discarded', () => {
  const body: PitwarePostBody = [{
    _type: 'block',
    _key: 'links',
    style: 'normal',
    markDefs: [
      { _key: 'earlier', _type: 'link', href: '../earlier-note/' },
      { _key: 'unsafe', _type: 'link', href: 'javascript:alert(1)' },
      { _key: 'external', _type: 'link', href: '//example.com/elsewhere' },
    ],
    children: [
      { _type: 'span', _key: 'one', text: 'Earlier note', marks: ['earlier'] },
      { _type: 'span', _key: 'two', text: 'Unsafe link', marks: ['unsafe'] },
      { _type: 'span', _key: 'three', text: 'Protocol-relative link', marks: ['external'] },
    ],
  }];

  const html = renderPitwareBody(body);
  assert.match(html, /href="\.\.\/earlier-note\/"/);
  assert.doesNotMatch(html, /javascript:|href="\/\/example\.com/);
});

test('publication dates render on the same calendar day in positive-offset timezones', () => {
  const originalTimezone = process.env.TZ;
  process.env.TZ = 'Asia/Tokyo';
  try {
    assert.equal(formatPitwareDate('2025-06-10'), 'June 10, 2025');
  } finally {
    if (originalTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimezone;
  }
});

test('unlisted Vimeo videos retain the access hash in their embed URL', () => {
  const body: PitwarePostBody = [
    { _type: 'pitwareVideo', _key: 'embed', url: 'https://player.vimeo.com/video/123456789?h=abcdef1234' },
    { _type: 'pitwareVideo', _key: 'share', url: 'https://vimeo.com/123456789/abcdef1234' },
  ];

  const html = renderPitwareBody(body);
  assert.equal((html.match(/player\.vimeo\.com\/video\/123456789\?h=abcdef1234/g) ?? []).length, 2);
});
