const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
export const exampleId = (title: string) => `example-${slug(title)}`
export const variantId = (prop: string) => `variants-${slug(prop)}`
