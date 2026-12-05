import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getPitwareArchivePosts, type PitwarePostSummary } from '../src/lib/pitware';
import { renderPitwareBody, type PitwarePostBody } from '../src/lib/pitware-render';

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
  assert.match(html, /The harness diagram before tracing the fault\./);
  assert.match(html, /youtube-nocookie\.com\/embed\/AbCdEf12345/);
  assert.match(html, /title="Bench test"/);
});
