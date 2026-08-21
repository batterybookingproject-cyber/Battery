import Link from "next/link";
import { Icon, Eyebrow, Breadcrumb } from "@/components/ui";
import type { BlogPostData } from "@/lib/blog-data";

export function BlogPost({ post }: { post: BlogPostData }) {
  return (
    <main className="content-page">
      <Breadcrumb items={["Battery notes", post.title]} />

      <article className="blog-article">
        <header className="blog-article-header">
          <Eyebrow>{post.category}</Eyebrow>
          <h1>{post.title}</h1>
          <div className="blog-article-meta">
            <span>{post.date}</span>
            <span>·</span>
            <span>{post.readTime}</span>
          </div>
          <p className="blog-article-excerpt">{post.excerpt}</p>
        </header>

        <img
          className="blog-article-cover"
          src={post.image}
          alt={post.title}
          loading="eager"
        />

        <div className="blog-article-body">
          {post.sections.map((section, i) => (
            <section key={i}>
              <h2>{section.heading}</h2>
              {section.body.split("\n\n").map((paragraph, j) => {
                // Handle markdown-style bold
                const parts = paragraph.split(/\*\*(.*?)\*\*/g);
                return (
                  <p key={j}>
                    {parts.map((part, k) =>
                      k % 2 === 1 ? <strong key={k}>{part}</strong> : part
                    )}
                  </p>
                );
              })}
            </section>
          ))}
        </div>

        <footer className="blog-article-footer">
          <div className="blog-cta">
            <h3>Need a battery?</h3>
            <p>Find the exact match for your vehicle in under 30 seconds.</p>
            <div>
              <Link className="button button-lime" href="/battery-finder">
                Find your battery <Icon name="arrow" />
              </Link>
              <a className="button button-dark" href="https://wa.me/918061004100" target="_blank" rel="noopener noreferrer">
                <Icon name="whatsapp" size={16} /> WhatsApp us
              </a>
            </div>
          </div>
          <Link href="/blog" className="text-link blog-back">
            <Icon name="arrow" size={15} /> Back to all guides
          </Link>
        </footer>
      </article>
    </main>
  );
}
