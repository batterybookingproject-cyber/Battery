import type { Metadata } from "next";
import { StoreShell } from "@/components/store-shell";
import { BlogPost } from "@/components/blog-post";
import { notFound } from "next/navigation";
import { BLOG_POSTS } from "@/lib/blog-data";

export async function generateStaticParams() {
  return Object.keys(BLOG_POSTS).map(slug => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = BLOG_POSTS[slug];
  if (!post) return { title: "Post not found" };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${slug}` },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = BLOG_POSTS[slug];
  if (!post) notFound();
  return <StoreShell><BlogPost post={post} /></StoreShell>;
}
