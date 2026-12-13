// The blog's paths, without the file reading of lib/blog.ts, so client components (the header nav) can import them.
export const BLOG_PATH = "/blog"
export const blogPostPath = (slug: string) => `${BLOG_PATH}/${slug}`
