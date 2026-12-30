import { IconBrandGithub } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { GITHUB_URL } from "@/lib/site-links"

/** The link to the public repository, as an icon button for the header and the footer. */
export function GithubButton({ variant }: { variant: "ghost" | "secondary" }) {
  return (
    <Button asChild variant={variant} iconOnly aria-label="GitHub">
      <a href={GITHUB_URL}>
        <IconBrandGithub size={16} />
      </a>
    </Button>
  )
}
