// Rendered code lives inside colored spans, so text assertions on markup must strip tags and
// decode entities first. Every test that greps rendered code text uses this.
export const visibleText = (markup: string) =>
  markup
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
