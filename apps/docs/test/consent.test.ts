import { describe, expect, test } from "vitest"

import { CONSENT_COOKIE, CONSENT_MAX_AGE, consentCookie, parseConsent } from "@/lib/consent"

describe("cookie consent", () => {
  test("no cookie, another cookie, an old version or a made-up value reads as pending", () => {
    for (const header of ["", "werewolf-lang=en", `${CONSENT_COOKIE}=`, `${CONSENT_COOKIE}=v0.analytics`, `${CONSENT_COOKIE}=analytics`, `${CONSENT_COOKIE}=v1.marketing`])
      expect(parseConsent(header), header).toBe("pending")
  })

  test("the stored choice is read back among other cookies", () => {
    expect(parseConsent(`werewolf-lang=vi; ${consentCookie(true, false).split(";")[0]}; other=1`)).toBe("granted")
    expect(parseConsent(consentCookie(false, false).split(";")[0])).toBe("denied")
  })

  test("the cookie is first-party on path /, lax, about six months, and secure on https", () => {
    const http = consentCookie(true, false)
    expect(http).toContain("path=/")
    expect(http).toContain("samesite=lax")
    expect(http).toContain(`max-age=${CONSENT_MAX_AGE}`)
    expect(http).not.toContain("secure")
    expect(consentCookie(false, true)).toContain("; secure")
    expect(CONSENT_MAX_AGE).toBeLessThanOrEqual(60 * 60 * 24 * 183)
  })
})
