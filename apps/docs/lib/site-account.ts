import { PRO_ACCESS_URL, PRO_SESSION_URL, PRO_SIGN_OUT_URL } from "@/lib/site-zone"

export type ProAccount =
  | { status: "loading" }
  | { status: "off" }
  | { status: "signed-out" }
  | { status: "signed-in"; email: string; access: boolean }

export type Fetcher = (input: string, init?: RequestInit) => Promise<Response>

const read: RequestInit = { credentials: "same-origin", cache: "no-store" }
const browserFetch: Fetcher = (input, init) => fetch(input, init)

export async function loadProAccount(fetcher: Fetcher = browserFetch): Promise<ProAccount> {
  try {
    // Ask for the session and access together, so the header waits for one round trip instead of two.
    const [session, access] = await Promise.all([fetcher(PRO_SESSION_URL, read), loadAccess(fetcher)])
    if (!session.ok) return { status: "off" }
    const body = (await session.json()) as {
      user?: { email?: unknown }
    } | null
    const email = typeof body?.user?.email === "string" ? body.user.email : ""
    if (!email) return { status: "signed-out" }
    return { status: "signed-in", email, access }
  } catch {
    return { status: "off" }
  }
}

async function loadAccess(fetcher: Fetcher) {
  try {
    const res = await fetcher(PRO_ACCESS_URL, read)
    if (!res.ok) return false
    return ((await res.json()) as { access?: unknown }).access === true
  } catch {
    return false
  }
}

export async function signOutOfPro(fetcher: Fetcher = browserFetch) {
  const res = await fetcher(PRO_SIGN_OUT_URL, {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: "{}",
  })
  if (!res.ok) throw new Error("Sign out failed")
}

export const initials = (email: string) => (email.trim()[0] ?? "?").toUpperCase()
