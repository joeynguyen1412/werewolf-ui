import registry from "../../../registry.json"
import { dependencyCounts } from "../../../packages/core/src/dependency-count.mjs"

export type DependencyCount = {
  npm: { direct: number; total: number }
  registry: { direct: number; total: number }
}

const counts: Map<string, DependencyCount> = dependencyCounts(registry.items)

export function dependencyCountFor(name: string): DependencyCount {
  const count = counts.get(name)
  if (!count) throw new Error(`Unknown registry item: ${name}`)
  return count
}

export const dependencySummary = ({ npm, registry }: DependencyCount) =>
  `Dependencies: npm ${npm.direct} direct, ${npm.total} total; registry ${registry.direct} direct, ${registry.total} total.`
