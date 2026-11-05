// Shared by the catalog tools: remote index entries, or no entries and a warning when the loader fails.
// A remote index never fails a tool.
export async function loadRemote(remote, signal) {
  try {
    const { entries, warnings } = await remote.load({ signal });
    return { entries, warnings };
  } catch {
    return { entries: [], warnings: [{ code: 'WW_REMOTE_INDEX', severity: 'warning',
      message: 'Remote registry indexes could not be read. Only the bundled catalog is shown.', suggestions: [], fix: null }] };
  }
}

export const withWarnings = (data, warnings) => warnings.length ? { ...data, warnings } : data;
