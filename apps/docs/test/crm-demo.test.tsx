import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import { CrmAfterScreen } from "@/components/home/crm-demo/after"
import { CRM_CONTACTS, CRM_STATS, crmCopy } from "@/components/home/crm-demo/data"
import { locales } from "@/lib/i18n"

describe("CRM demo, after side", () => {
  test("shows every shared contact and the list it is on, in both languages", () => {
    for (const lang of locales) {
      const copy = crmCopy(lang)
      const html = renderToStaticMarkup(<CrmAfterScreen lang={lang} />)
      for (const contact of CRM_CONTACTS) expect(html, contact.name).toContain(contact.name)
      expect(html).toContain(copy.lists[copy.current])
      expect(html).toContain(copy.addPerson)
      for (const label of Object.values(copy.stats)) expect(html, label).toContain(label)
    }
  })

  test("is built from Werewolf components, with no hardcoded colors", () => {
    const html = renderToStaticMarkup(<CrmAfterScreen lang="en" />)
    for (const slot of ["sidebar", "sidebar-inset", "breadcrumb-page", "button", "badge", "data-trend", "avatar", "checkbox"]) {
      expect(html, slot).toContain(`data-slot="${slot}"`)
    }
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|oklch\(/i)
  })

  test("the stat cards count the shared rows, like the before page", () => {
    expect(CRM_STATS).toEqual({ total: 30, customers: 4, proposal: 3, unassigned: 7 })
  })
})
