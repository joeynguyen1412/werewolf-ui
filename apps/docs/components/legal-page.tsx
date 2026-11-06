const linkClassName =
  "inline-flex min-h-(--size-target-min) items-center text-sm text-text-secondary underline outline-hidden focus-visible:focus-ring"

export type LegalSection = { id: string; title: string; body: string }

export function LegalPage({
  title,
  updated,
  sections,
  links = {},
}: {
  title: string
  updated: string
  sections: readonly LegalSection[]
  links?: Record<string, { href: string; label: string }>
}) {
  return (
    <main className="mx-auto flex max-w-[720px] flex-col items-start gap-lg py-3xl pl-[calc(var(--spacing-md)+var(--spacing-safe-left))] pr-[calc(var(--spacing-md)+var(--spacing-safe-right))] md:pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] md:pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))]">
      <h1 className="font-display text-heading-1">{title}</h1>
      <p className="text-sm text-text-secondary">{updated}</p>
      {sections.map((section) => {
        const link = links[section.id]
        return (
          <section key={section.id} aria-labelledby={section.id} className="flex flex-col items-start gap-sm">
            <h2
              id={section.id}
              className="scroll-mt-[calc(var(--site-header-height,8rem)+var(--spacing-lg))] text-heading-3 text-text-primary"
            >
              {section.title}
            </h2>
            <p className="text-text-secondary">{section.body}</p>
            {link ? (
              <a href={link.href} className={linkClassName}>
                {link.label}
              </a>
            ) : null}
          </section>
        )
      })}
    </main>
  )
}
