import SwiftUI
import WerewolfNative
import XCTest

extension WerewolfComponentSnapshotTests {
    func testCollapsible() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 12) {
                WerewolfCollapsible(defaultOpen: true) { isOpen in
                    Text("Thought for 4s")
                    Image(systemName: "chevron.down")
                        .rotationEffect(.degrees(isOpen ? 180 : 0))
                } content: {
                    Text("Checked token contrast pairs across both light and dark themes.")
                }
                WerewolfCollapsible(defaultOpen: false) { _ in
                    Text("Show advanced options")
                    Image(systemName: "chevron.down")
                } content: {
                    Text("Webhook retries run three times with exponential backoff.")
                }
                WerewolfCollapsible(disabled: true) { _ in
                    Text("Disabled section")
                } content: {
                    Text("Hidden body")
                }
            }
        }
    }

    func testCopyButton() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 12) {
                HStack(spacing: 10) {
                    WerewolfCopyButton(value: "a", variant: .ghost, size: .sm)
                    WerewolfCopyButton(value: "a", variant: .ghost, size: .md)
                    WerewolfCopyButton(value: "a", variant: .ghost, size: .lg)
                    WerewolfCopyButton(value: "a", variant: .ghost, size: .xl)
                }
                HStack(spacing: 10) {
                    WerewolfCopyButton(value: "a", variant: .secondary, size: .md)
                    WerewolfCopyButton(value: "a", variant: .soft, size: .md)
                    WerewolfCopyButton(value: "a", variant: .secondary, size: .md, disabled: true)
                }
                HStack(spacing: 10) {
                    WerewolfCopyButton(value: "https://werewolf-ui.dev", label: "Copy link", copiedLabel: "Copied", variant: .secondary, size: .md, iconOnly: false)
                    WerewolfCopyButton(value: "token", label: "Copy key", variant: .soft, size: .md, iconOnly: false)
                }
            }
        }
    }

    func testToolCall() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfToolCall(
                    title: "Search documentation",
                    tool: "search_docs",
                    status: .success,
                    duration: "420ms",
                    input: "query: color-accent",
                    output: "Found 4 matching pages.",
                    defaultOpen: true
                )
                WerewolfToolCall(
                    title: "Indexing files",
                    tool: "index_workspace",
                    status: .running
                )
                WerewolfToolCall(
                    title: "Fetch release notes",
                    tool: "fetch_url",
                    status: .error,
                    duration: "1.8s",
                    input: "https://werewolf-ui.dev/releases",
                    output: "Request timed out after 1800ms",
                    defaultOpen: true
                )
                WerewolfToolCall(
                    title: "Read tokens.css",
                    tool: "read_file",
                    status: .success,
                    duration: "18ms"
                )
            }
        }
    }

    func testCitation() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfCitation(
                    title: "Design tokens reference",
                    href: "https://www.werewolf-ui.dev/docs/tokens",
                    index: "1",
                    snippet: "Two DTCG layers hold user choices and public role tokens."
                )
                WerewolfCitation(
                    title: "Color system",
                    href: "https://www.werewolf-ui.dev/docs/foundations/colors",
                    index: "2",
                    showDomain: true
                )
                WerewolfCitation(
                    title: "CLI reference",
                    href: "https://www.werewolf-ui.dev/docs/cli"
                )
            }
        }
    }

    func testToolbar() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 14) {
                WerewolfToolbar(orientation: .horizontal, accessibilityLabel: "Text formatting") {
                    WerewolfToolbarGroup(accessibilityLabel: "Marks") {
                        WerewolfButton(iconOnly: true, accessibilityLabel: "Bold", size: .sm, variant: .secondary, action: {}) {
                            Image(systemName: "bold")
                        }
                        WerewolfButton(iconOnly: true, accessibilityLabel: "Italic", size: .sm, variant: .ghost, action: {}) {
                            Image(systemName: "italic")
                        }
                        WerewolfButton(iconOnly: true, accessibilityLabel: "Underline", size: .sm, variant: .ghost, action: {}) {
                            Image(systemName: "underline")
                        }
                    }
                    WerewolfToolbarSeparator()
                    WerewolfButton(iconOnly: true, accessibilityLabel: "Undo", size: .sm, variant: .ghost, action: {}) {
                        Image(systemName: "arrow.uturn.backward")
                    }
                    WerewolfButton(iconOnly: true, accessibilityLabel: "Redo", size: .sm, variant: .ghost, action: {}) {
                        Image(systemName: "arrow.uturn.forward")
                    }
                }
                WerewolfToolbar(orientation: .vertical, accessibilityLabel: "Tools") {
                    WerewolfButton(size: .sm, variant: .secondary, action: {}) { Text("Select") }
                    WerewolfToolbarSeparator()
                    WerewolfButton(size: .sm, variant: .ghost, action: {}) { Text("Pen") }
                }
            }
        }
    }

    func testLogo() {
        assertWerewolfSnapshot(appearances: SnapshotConfig.fullAppearances) {
            VStack(alignment: .leading, spacing: 14) {
                HStack(spacing: 12) {
                    WerewolfLogo(name: .werewolf, size: .sm, label: "Werewolf")
                    WerewolfLogo(name: .werewolf, size: .md, label: "Werewolf")
                    WerewolfLogo(name: .werewolf, size: .lg, label: "Werewolf")
                    WerewolfLogo(name: .werewolf, size: .xl, label: "Werewolf")
                }
                HStack(spacing: 12) {
                    WerewolfLogo(name: .google, size: .lg, label: "Google")
                    WerewolfLogo(name: .gemini, size: .lg, label: "Gemini")
                    WerewolfLogo(name: .chrome, size: .lg, label: "Chrome")
                    WerewolfLogo(name: .instagram, size: .lg, label: "Instagram")
                    WerewolfLogo(name: .discord, size: .lg, label: "Discord")
                    WerewolfLogo(name: .figma, size: .lg, label: "Figma")
                    WerewolfLogo(name: .github, size: .lg, label: "GitHub")
                }
                HStack(spacing: 12) {
                    WerewolfLogo(name: .anthropic, size: .lg, colored: false, label: "Anthropic")
                    WerewolfLogo(name: .claude, size: .lg, colored: false, label: "Claude")
                    WerewolfLogo(name: .gemini, size: .lg, colored: false, label: "Gemini")
                    WerewolfLogo(name: .stripe, size: .lg, colored: false, label: "Stripe")
                }
                HStack(spacing: 12) {
                    WerewolfLogo(country: .vn, size: .lg, label: "Vietnam")
                    WerewolfLogo(country: .us, size: .lg, label: "United States")
                    WerewolfLogo(country: .jp, size: .lg, label: "Japan")
                    WerewolfLogo(country: .de, size: .lg, label: "Germany")
                    WerewolfLogo(country: .ch, size: .lg, label: "Switzerland")
                    WerewolfLogo(country: .gb, size: .lg, label: "United Kingdom")
                }
            }
        }
    }

    func testPhoneInput() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfPhoneInput(
                    defaultCountry: "US",
                    size: .sm,
                    placeholder: "(415) 555-0192",
                    accessibilityLabel: "Phone sm"
                )
                WerewolfPhoneInput(
                    defaultValue: "901 234 567",
                    defaultCountry: "VN",
                    size: .md,
                    accessibilityLabel: "Phone md"
                )
                WerewolfPhoneInput(
                    defaultCountry: "JP",
                    size: .lg,
                    placeholder: "090-1234-5678",
                    accessibilityLabel: "Phone lg"
                )
                WerewolfPhoneInput(
                    defaultValue: "123",
                    defaultCountry: "US",
                    size: .md,
                    invalid: true,
                    accessibilityLabel: "Phone invalid"
                )
                WerewolfPhoneInput(
                    defaultValue: "555-0100",
                    defaultCountry: "GB",
                    size: .md,
                    disabled: true,
                    accessibilityLabel: "Phone disabled"
                )
            }
        }
    }
}
