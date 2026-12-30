import { IconBrandGithubFilled } from "@tabler/icons-react"

import { Button } from "@/registry/werewolf/ui/button"
import { GITHUB_URL } from "@/lib/site-links"

/** The link to the public repository, as an icon button for the header. */
export function GithubButton() {
  return (
    <Button asChild variant="ghost" iconOnly aria-label="GitHub">
      <a href={GITHUB_URL}>
        <IconBrandGithubFilled size={16} />
      </a>
    </Button>
  )
}
