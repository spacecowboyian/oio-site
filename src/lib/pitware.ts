import { createClient } from '@sanity/client';
import type { ArbitraryTypedObject, PortableTextBlock } from '@portabletext/types';

const projectId = import.meta.env?.PUBLIC_SANITY_PROJECT_ID || 'mxtdl2ha';
const dataset = import.meta.env?.PUBLIC_SANITY_DATASET || 'production';

export const sanityClient = createClient({
  projectId,
  dataset,
  apiVersion: '2024-01-01',
  useCdn: false,
  perspective: 'published',
});

export interface PitwarePostSummary {
  _id: string;
  title: string;
  slug: string;
  publishedAt: string;
  excerpt?: string;
  topics?: string[];
  coverImage?: PitwareImage;
}

export interface PitwareImage {
  alt?: string;
  caption?: string;
  thumbnailFit?: 'contain' | 'cover';
  asset?: { _ref?: string };
  crop?: Record<string, number>;
  hotspot?: Record<string, number>;
}

export interface PitwareRelatedPost {
  _id: string;
  title: string;
  slug: string;
  publishedAt: string;
}

export interface PitwarePost extends PitwarePostSummary {
  body: Array<PortableTextBlock | ArbitraryTypedObject>;
  primaryLink?: { label?: string; url?: string };
  relatedPosts?: Array<PitwareRelatedPost | null>;
}

export function getPitwareArchivePosts(
  posts: PitwarePostSummary[],
  featuredPost: PitwarePostSummary | null,
): PitwarePostSummary[] {
  return [...posts]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .filter((post) => post._id !== featuredPost?._id);
}

const summaryFields = `
  _id,
  title,
  "slug": slug.current,
  publishedAt,
  excerpt,
  topics,
  coverImage
`;

const detailFields = `
  ${summaryFields},
  body,
  primaryLink,
  "relatedPosts": relatedPosts[]->{ _id, title, "slug": slug.current, publishedAt }
`;

export async function getPublishedPitwarePosts(): Promise<PitwarePostSummary[]> {
  return sanityClient.fetch(
    `*[_type == "pitwarePost" && defined(slug.current) && defined(publishedAt)]
      | order(publishedAt desc, _createdAt desc) { ${summaryFields} }`,
  );
}

export async function getPublishedPitwareSlugs(): Promise<string[]> {
  const posts: Array<{ slug?: string }> = await sanityClient.fetch(
    `*[_type == "pitwarePost" && defined(slug.current) && defined(publishedAt)]{
      "slug": slug.current
    }`,
  );
  return posts.map((post) => post.slug).filter((slug): slug is string => Boolean(slug));
}

export async function getPublishedPitwarePost(slug: string): Promise<PitwarePost | null> {
  return sanityClient.fetch(
    `*[_type == "pitwarePost" && slug.current == $slug && defined(publishedAt)][0]{
      ${detailFields}
    }`,
    { slug },
  );
}

export async function getFeaturedPitwarePost(): Promise<PitwarePost | null> {
  const post = await sanityClient.fetch<PitwarePost | null>(
    `*[_type == "pitwareSettings" && _id == "pitwareSettings"][0].featuredPost->{
      ${detailFields}
    }`,
  );

  return post?.slug && post.publishedAt ? post : null;
}
