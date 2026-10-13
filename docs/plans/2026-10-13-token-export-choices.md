# E1 implementation choices

All choices land on 2026-10-13. The approved E1 task is in
2026-10-11-mcp-release.md. Inline review finds no unsound choice.

| Choice and concrete behavior | Plan gap and reach | Verdict | Confidence |
| --- | --- | --- | --- |
| Reuse supported app detection and require initialization. A user exports iOS constants from the seed in their initialized React app; a bare native folder requires preparing a supported app first. | E1 consumes a project seed but does not specify a standalone native config format. Avoids introducing an unreviewed config/init contract; documented limitation. | sound | medium |
| Expose private core renderTokens to return artifacts in memory. A failed format cannot write into consumer output before preflight. | E1 calls for staged writes; A3 buildTokens writes directly. Reuses one serializer and preserves the existing writer API instead of adding a second transaction system. | sound | high |
| Accept one platform per command, default web, with required out and repeated exact overwrite paths. Building iOS never refreshes Android files already present. | E1 names a singular platform flag; the reusable writer still accepts platform subsets. Keeps CLI argument and overwrite behavior explicit. | sound | high |
| Preserve JSON base maps while changing Swift/Compose to the approved touch values. JSON md remains 32px while native md becomes 36 points/dp. | Joey's decision covers Swift/Compose. Existing JSON is a cross-platform base map consumed by docs/MCP and remains unchanged; documented with exact tests. | sound | high |
| Include seed/config/app-CSS/stylesheet read guards and use the existing managed hash record. An output collision with app CSS fails even when explicitly selected for overwrite. | E1 requires seed preservation, staging and conflicts. Prevents unrelated consumer roles from becoming export artifacts; keeps existing rollback limits. | sound | high |
| Keep A3 hashes and normalize only five approved native lines in tests. A changed color, unit or unrelated byte still fails. | Native semantics change, while the established format contract must be preserved. Separate exact touch assertions retain both proofs without replacing historical evidence. | sound | high |
