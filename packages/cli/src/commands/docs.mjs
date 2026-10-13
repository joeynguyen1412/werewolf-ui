/** JSON, non-TTY and adapter-free sessions return the URL; an interactive session also opens it. */
export async function docs({ core, name, json }, io) {
  const url = core.docsUrl({ name });
  if (json || !io.isTTY || !io.openUrl) return { url, opened: false, diagnostics: [] };
  try {
    await io.openUrl(url);
    return { url, opened: true, diagnostics: [] };
  } catch (cause) {
    return { url, opened: false, diagnostics: [{ code: 'WW_OPEN', severity: 'warning',
      message: `Cannot open a browser (${String(cause?.message ?? cause).replace(/\.$/, '')}). Open the URL yourself.` }] };
  }
}
