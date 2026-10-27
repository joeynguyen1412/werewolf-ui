import type { ProAccount } from "@/lib/site-account"

// Docs and Pro share one origin, so they share this hint. Pro writes the same keys (werewolf-pro, lib/accounts/
// access-hint.ts and account-hint.ts): the header shows the last known account at once and the session check corrects it.
const ACCOUNT_KEY = "werewolf-account"
const ACCESS_KEY = "werewolf-pro-access"

type Known = Extract<ProAccount, { status: "signed-out" } | { status: "signed-in" }>

export function readAccountHint(): Known | null {
  try {
    const email = localStorage.getItem(ACCOUNT_KEY)
    if (email === null) return null
    if (!email) return { status: "signed-out" }
    return { status: "signed-in", email, access: localStorage.getItem(ACCESS_KEY) === "1" }
  } catch {
    return null
  }
}

export function writeAccountHint(account: ProAccount) {
  if (account.status !== "signed-in" && account.status !== "signed-out") return
  try {
    localStorage.setItem(ACCOUNT_KEY, account.status === "signed-in" ? account.email : "")
    if (account.status === "signed-in" && account.access) localStorage.setItem(ACCESS_KEY, "1")
    else localStorage.removeItem(ACCESS_KEY)
  } catch {
    // Storage is blocked (private mode, site data off): the header waits for the session check instead.
  }
}
