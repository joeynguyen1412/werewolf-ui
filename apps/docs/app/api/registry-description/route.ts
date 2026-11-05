import { registryDescription } from "@/lib/registry-description.mjs"

// /.well-known/werewolf-registry.json (rewritten here in next.config.mjs). Rendered per request, so a change to
// WEREWOLF_RELATED_REGISTRIES takes effect without a rebuild.
export const dynamic = "force-dynamic"

export async function GET() {
  return Response.json(registryDescription(), { headers: { "cache-control": "public, max-age=3600" } })
}
