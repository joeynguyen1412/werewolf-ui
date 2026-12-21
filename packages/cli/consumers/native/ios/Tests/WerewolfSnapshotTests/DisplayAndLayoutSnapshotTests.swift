import SwiftUI
import WerewolfNative
import XCTest

extension WerewolfComponentSnapshotTests {
    func testAccordion() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 12) {
                WerewolfAccordion(value: "refunds", onValueChange: { _ in }) {
                    WerewolfAccordionItem(value: "refunds", title: "Can I get a refund?") {
                        Text("Yes, within 14 days of your purchase.")
                    }
                    WerewolfAccordionItem(value: "seats", title: "Can I add more people later?") {
                        Text("Add or remove seats at any time from Billing.")
                    }
                    WerewolfAccordionItem(value: "sms", title: "Text messages", disabled: true) {
                        Text("Not available on your plan.")
                    }
                }
            }
        }
    }

    func testAlert() {
        assertWerewolfSnapshot(appearances: SnapshotConfig.fullAppearances) {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfAlert(title: AnyView(Text("Heads up")), variant: .info)
                WerewolfAlert(title: AnyView(Text("Saved")), variant: .success)
                WerewolfAlert(title: AnyView(Text("Storage almost full")), variant: .warning, children: AnyView(Text("Free up space soon.")))
                WerewolfAlert(title: AnyView(Text("Payment failed")), variant: .danger)
                WerewolfAlert(iconHidden: true, title: AnyView(Text("Draft saved")), variant: .info)
            }
        }
    }

    func testAttachmentPreview() {
        assertWerewolfSnapshot(inWindow: true, settleDuration: 0.6) {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfAttachmentPreview(name: "brief.pdf", type: "application/pdf", sizeLabel: "482 KB", onRemove: {})
                WerewolfAttachmentPreview(name: "photo.jpg", type: "image/jpeg", progress: 40, onRemove: {})
                WerewolfAttachmentPreview(name: "recording.mov", type: "video/quicktime", error: "File is larger than 25 MB", onRemove: {})
                WerewolfAttachmentPreview(name: "invoice-0042.pdf", type: "application/pdf", sizeLabel: "96 KB", action: {})
            }
        }
    }

    func testAvatar() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                HStack(spacing: 8) {
                    WerewolfAvatar(alt: "Ada Lovelace", color: .blue, size: .xs, variant: .soft) { Text("AL") }
                    WerewolfAvatar(alt: "Ada Lovelace", color: .blue, size: .sm, variant: .soft) { Text("AL") }
                    WerewolfAvatar(alt: "Ada Lovelace", color: .blue, size: .md, variant: .soft) { Text("AL") }
                    WerewolfAvatar(alt: "Ada Lovelace", color: .blue, size: .lg, variant: .soft) { Text("AL") }
                    WerewolfAvatar(alt: "Ada Lovelace", color: .blue, size: .xl, variant: .soft) { Text("AL") }
                }
                HStack(spacing: 8) {
                    WerewolfAvatar(alt: "Grace Hopper", color: .green, variant: .solid) { Text("GH") }
                    WerewolfAvatar(alt: "Acme", color: .purple, shape: .square, variant: .solid) { Text("AC") }
                    WerewolfAvatar(alt: "", color: .gray) { Text("MK") }
                }
            }
        }
    }

    func testAvatarStack() {
        let people: [(String, WerewolfAvatarColor)] = [
            ("LT", .blue), ("AP", .green), ("MK", .purple), ("BN", .orange), ("HV", .teal),
        ]
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfAvatarStack(count: 3, label: "Linh, An and Minh") { index in
                    WerewolfAvatar(alt: "", color: people[index].1, size: .md) { Text(people[index].0) }
                }
                WerewolfAvatarStack(count: 5, label: "Linh, An, Minh and 2 others", max: 3, size: .md) { index in
                    WerewolfAvatar(alt: "", color: people[index].1, size: .md) { Text(people[index].0) }
                }
                WerewolfAvatarStack(count: 5, label: "Linh, An and 3 others", max: 2, size: .sm) { index in
                    WerewolfAvatar(alt: "", color: people[index].1, size: .sm) { Text(people[index].0) }
                }
                WerewolfAvatarStack(count: 5, label: "5 people", max: 4, size: .lg, action: {}) { index in
                    WerewolfAvatar(alt: "", color: people[index].1, size: .lg) { Text(people[index].0) }
                }
            }
        }
    }

    func testBadge() {
        assertWerewolfSnapshot(appearances: SnapshotConfig.fullAppearances) {
            VStack(alignment: .leading, spacing: 8) {
                HStack(spacing: 8) {
                    WerewolfBadge(size: .sm, variant: .default) { Text("Default") }
                    WerewolfBadge(size: .md, variant: .accent) { Text("Accent") }
                    WerewolfBadge(size: .md, variant: .outline) { Text("Outline") }
                }
                HStack(spacing: 8) {
                    WerewolfBadge(size: .md, variant: .success) { Text("Active") }
                    WerewolfBadge(size: .md, variant: .warning) { Text("Trial") }
                    WerewolfBadge(size: .md, variant: .destructive) { Text("Failed") }
                    WerewolfBadge(size: .md, variant: .info) { Text("Info") }
                }
                HStack(spacing: 8) {
                    WerewolfBadge(size: .md, variant: .purple) { Text("Purple") }
                    WerewolfBadge(size: .md, variant: .teal) { Text("Teal") }
                    WerewolfBadge(accessibilityLabel: "New messages", ring: true, variant: .destructive)
                }
            }
        }
    }

    func testBreadcrumb() {
        assertWerewolfSnapshot {
            WerewolfBreadcrumb(items: [
                WerewolfBreadcrumbItem(label: "Projects", onPress: {}),
                WerewolfBreadcrumbItem(label: "Werewolf", onPress: {}),
                WerewolfBreadcrumbItem(label: "Settings"),
            ])
        }
    }

    func testCalendar() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 16) {
                WerewolfCalendar(
                    mode: .single,
                    value: .single("2026-11-19"),
                    onValueChange: { _ in }
                )
                WerewolfCalendar(
                    mode: .range,
                    value: .range(from: "2026-11-05", to: "2026-11-10"),
                    onValueChange: { _ in },
                    weekStartsOn: 1
                )
            }
        }
    }

    func testCard() {
        assertWerewolfSnapshot(appearances: SnapshotConfig.fullAppearances) {
            VStack(alignment: .leading, spacing: 12) {
                WerewolfCard(
                    description: AnyView(Text("Your plan and invoices.")),
                    title: AnyView(Text("Billing")),
                    variant: .outline
                ) {
                    Text("Active workspace")
                }
                WerewolfCard(variant: .sunken) {
                    Text("Draft workspace")
                }
                WerewolfCard(
                    description: AnyView(Text("Up 12% from last month.")),
                    size: .sm,
                    title: AnyView(Text("Revenue"))
                ) {
                    Text("$24,800")
                }
                WerewolfCard(variant: .glass) {
                    Text("Floating glass")
                }
            }
        }
    }

    func testCarousel() {
        assertWerewolfSnapshot {
            CarouselSnapshotSample()
        }
    }

    func testChart() {
        let rows = [
            WerewolfChartRow(id: "mon", label: "Mon", values: ["views": 120, "visits": 84]),
            WerewolfChartRow(id: "tue", label: "Tue", values: ["views": 180, "visits": 112]),
            WerewolfChartRow(id: "wed", label: "Wed", values: ["views": 150, "visits": 96]),
            WerewolfChartRow(id: "thu", label: "Thu", values: ["views": 210, "visits": 140]),
        ]
        let series = [
            WerewolfChartSeries(id: "views", label: "Views"),
            WerewolfChartSeries(id: "visits", label: "Visits"),
        ]
        let parts = [
            WerewolfChartItem(id: "direct", label: "Direct", value: 420),
            WerewolfChartItem(id: "search", label: "Search", value: 310),
            WerewolfChartItem(id: "other", label: "Other", value: 120, role: .other),
        ]
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 16) {
                WerewolfChart(type: .line, label: "Weekly activity", data: .rows(rows, series: series))
                WerewolfChart(type: .bar, label: "Grouped activity", data: .rows(rows, series: series))
                WerewolfChart(type: .donut, label: "Traffic share", data: .parts(parts))
            }
        }
    }

    func testChecklist() {
        assertWerewolfSnapshot {
            WerewolfChecklist(
                title: { Text("Set up your workspace") },
                description: "Finish these to get the most out of your dashboard.",
                progressLabel: "1 of 2 done",
                completedCount: 1,
                totalCount: 2
            ) {
                WerewolfChecklistItem(
                    first: true,
                    checked: true,
                    onCheckedChange: { _ in },
                    itemDescription: "Helps your team recognize you."
                ) {
                    Text("Add a profile photo")
                }
                WerewolfChecklistItem(
                    checked: false,
                    onCheckedChange: { _ in },
                    action: AnyView(WerewolfButton(size: .sm, variant: .secondary, action: {}) { Text("Invite") })
                ) {
                    Text("Invite your team")
                }
            }
        }
    }

    func testCodeBlock() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 12) {
                WerewolfCodeBlock(
                    code: "let theme = WerewolfTokens.dark\nprint(theme.colorAccent)",
                    language: "swift",
                    filename: "Theme.swift",
                    size: .md,
                    variant: .default
                )
                WerewolfCodeBlock(
                    code: "npx werewolf-ui add button",
                    size: .sm,
                    variant: .surface,
                    showLineNumbers: true,
                    startLine: 1
                )
            }
        }
    }

    func testDataTrend() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 12) {
                WerewolfDataTrend(
                    change: "12.5%",
                    label: "Revenue",
                    value: "$24,800",
                    comparison: "vs. previous month",
                    leadingIcon: AnyView(Image(systemName: "chart.line.uptrend.xyaxis")),
                    size: .lg,
                    trend: .up
                )
                WerewolfDataTrend(change: "4.2%", label: "Active users", value: "1,240", size: .md, trend: .down)
                WerewolfDataTrend(change: "0%", label: "Subscribers", value: "480", size: .sm, trend: .flat)
            }
        }
    }

    func testEmptyState() {
        assertWerewolfSnapshot {
            WerewolfEmptyState(
                action: AnyView(WerewolfButton(size: .md, variant: .solid, action: {}) { Text("New project") }),
                description: AnyView(Text("Create one to get started.")),
                title: AnyView(Text("No projects yet"))
            )
        }
    }

    func testGroupAvatar() {
        let people: [(String, WerewolfAvatarColor)] = [
            ("L", .blue), ("A", .green), ("M", .purple), ("B", .orange),
        ]
        assertWerewolfSnapshot {
            HStack(spacing: 12) {
                WerewolfGroupAvatar(count: 2, alt: "Linh and An", size: .md) { index in
                    WerewolfAvatar(alt: "", color: people[index].1) { Text(people[index].0) }
                }
                WerewolfGroupAvatar(count: 3, alt: "Launch crew", size: .md) { index in
                    WerewolfAvatar(alt: "", color: people[index].1) { Text(people[index].0) }
                }
                WerewolfGroupAvatar(count: 6, alt: "Company", size: .lg) { index in
                    WerewolfAvatar(alt: "", color: people[index].1) { Text(people[index].0) }
                }
            }
        }
    }

    func testImage() {
        assertWerewolfSnapshot {
            ImageSnapshotSample()
        }
    }

    func testKbd() {
        assertWerewolfSnapshot {
            HStack(spacing: 8) {
                WerewolfKbd(size: .md) { Text("⌘") }
                WerewolfKbd(size: .md) { Text("K") }
                WerewolfKbd(size: .sm) { Text("Esc") }
            }
        }
    }

    func testLink() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfLink(variant: .default, action: {}) { Text("Read the docs") }
                WerewolfLink(icon: AnyView(Image(systemName: "arrow.up.right")), variant: .default, action: {}) { Text("External docs") }
                WerewolfLink(variant: .subtle, action: {}) { Text("Terms of service") }
            }
        }
    }

    func testList() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 14) {
                WerewolfList(label: "Account", variant: .grouped) {
                    WerewolfListItem(action: {}, chevron: true, supporting: AnyView(Text("Name, photo and email"))) { Text("Profile") }
                    WerewolfListItem(action: {}, chevron: true, supporting: AnyView(Text("Plan and invoices"))) { Text("Billing") }
                    WerewolfListItem(trailing: AnyView(Text("English"))) { Text("Language") }
                }
                WerewolfList(label: "Customers", variant: .cards) {
                    WerewolfListItem(
                        action: {},
                        chevron: true,
                        selected: true,
                        supporting: AnyView(Text("Pro plan, $1,240 MRR")),
                        trailing: AnyView(WerewolfBadge(variant: .success) { Text("Active") })
                    ) { Text("Acme Inc") }
                    WerewolfListItem(supporting: AnyView(Text("Off"))) { Text("Disabled row") }
                        .disabled(true)
                }
            }
        }
    }

    func testMetadata() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfMetadata(label: AnyView(Text("Status"))) { Text("Active") }
                WerewolfMetadata(label: AnyView(Text("Owner")), leadingIcon: AnyView(Image(systemName: "person"))) { Text("Mira Chen") }
                WerewolfMetadata(label: AnyView(Text("Created")), orientation: .vertical) { Text("Oct 6, 2026") }
            }
        }
    }

    func testPagination() {
        assertWerewolfSnapshot {
            WerewolfPagination(page: 4, pageCount: 10, onPageChange: { _ in })
        }
    }

    func testProgress() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 12) {
                WerewolfProgress(value: 40, label: AnyView(Text("Uploading report.pdf")), showValue: true, variant: .bar)
                WerewolfProgress(value: 64, showValue: true, variant: .bar)
                HStack(spacing: 16) {
                    WerewolfProgress(value: 72, showValue: true, size: .md, variant: .circle)
                    WerewolfProgress(value: 72, showValue: true, size: .md, variant: .semicircle)
                }
            }
        }
    }

    func testSeparator() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 12) {
                WerewolfSeparator()
                HStack(spacing: 12) {
                    Text("Docs")
                    WerewolfSeparator(orientation: .vertical)
                    Text("Changelog")
                }
                .fixedSize(horizontal: false, vertical: true)
                WerewolfSeparator(label: AnyView(Text("or")))
            }
        }
    }

    func testSkeleton() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                HStack(spacing: 10) {
                    WerewolfSkeleton(shape: .circular, size: .lg)
                    VStack(alignment: .leading, spacing: 4) {
                        WerewolfSkeleton(shape: .text, size: .md)
                            .frame(width: 128)
                        WerewolfSkeleton(shape: .text, size: .md)
                    }
                }
                WerewolfSkeleton(shape: .control, size: .md)
                WerewolfSkeleton(shape: .control, size: .lg)
            }
        }
    }

    func testSortableList() {
        assertWerewolfSnapshot {
            WerewolfSortableList(
                label: "Dashboard widgets",
                items: [
                    WerewolfSortableItem(value: "revenue", label: "Revenue"),
                    WerewolfSortableItem(value: "signups", label: "Sign-ups"),
                    WerewolfSortableItem(value: "churn", label: "Churn", disabled: true),
                ],
                size: .md
            )
        }
    }

    func testSpinner() {
        assertWerewolfSnapshot {
            HStack(spacing: 16) {
                WerewolfSpinner(size: .sm, tone: .secondary)
                WerewolfSpinner(size: .md, tone: .accent)
                WerewolfSpinner(size: .lg, tone: .current)
            }
        }
    }

    func testStepper() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 16) {
                WerewolfStepper(label: "Checkout", orientation: .horizontal, size: .md) {
                    WerewolfStepperItem(previousStep: .none, status: .completed, action: {}) { Text("Cart") }
                    WerewolfStepperItem(number: "2", previousStep: .completed, status: .current) { Text("Shipping") }
                    WerewolfStepperItem(last: true, number: "3", previousStep: .incomplete, status: .upcoming) { Text("Pay") }
                }
                WerewolfStepper(label: "Setup", orientation: .vertical, size: .md) {
                    WerewolfStepperItem(status: .completed, action: {}) { Text("Account") }
                    WerewolfStepperItem(description: AnyView(Text("Check card details.")), status: .error) { Text("Billing") }
                    WerewolfStepperItem(last: true, number: "3", status: .upcoming) { Text("Launch") }
                }
            }
        }
    }

    func testTable() {
        assertWerewolfSnapshot {
            WerewolfTable(
                label: "Customers",
                pending: false,
                isEmpty: false,
                selectionMode: false,
                empty: {
                    WerewolfEmptyState(title: AnyView(Text("No customers found")))
                },
                selectionBar: {
                    Text("0 selected")
                }
            ) {
                WerewolfList(label: "Customers", variant: .cards) {
                    WerewolfListItem(
                        action: {},
                        chevron: true,
                        supporting: AnyView(Text("Pro plan, renews 12 Dec")),
                        trailing: AnyView(WerewolfBadge(variant: .success) { Text("Active") })
                    ) { Text("Acme Inc") }
                    WerewolfListItem(
                        action: {},
                        chevron: true,
                        supporting: AnyView(Text("Team plan, renews 3 Jan")),
                        trailing: AnyView(WerewolfBadge(variant: .destructive) { Text("Overdue") })
                    ) { Text("Globex") }
                }
            }
            .frame(height: 220)
        }
    }

    func testTabs() {
        assertWerewolfSnapshot(appearances: SnapshotConfig.fullAppearances) {
            VStack(alignment: .leading, spacing: 12) {
                WerewolfTabs(value: "overview", onValueChange: { _ in }, size: .md, variant: .underline) {
                    WerewolfTabsTrigger(value: "overview", label: AnyView(Text("Overview")))
                    WerewolfTabsTrigger(value: "activity", label: AnyView(Text("Activity")))
                    WerewolfTabsTrigger(value: "settings", label: AnyView(Text("Settings")))
                        .disabled(true)
                } content: {
                    EmptyView()
                }
                WerewolfTabs(value: "overview", onValueChange: { _ in }, size: .md, variant: .segmented) {
                    WerewolfTabsTrigger(value: "overview", label: AnyView(Text("Overview")))
                    WerewolfTabsTrigger(value: "activity", label: AnyView(Text("Activity")))
                } content: {
                    EmptyView()
                }
            }
        }
    }

    func testTimeline() {
        assertWerewolfSnapshot {
            WerewolfTimeline(label: "Order history", size: .md) {
                WerewolfTimelineItem(description: AnyView(Text("Left at the front desk.")), status: .success, time: AnyView(Text("Oct 24"))) { Text("Delivered") }
                WerewolfTimelineItem(description: AnyView(Text("Weather on the route.")), status: .warning, time: AnyView(Text("Oct 23"))) { Text("Delivery delayed") }
                WerewolfTimelineItem(status: .danger, time: AnyView(Text("Oct 22"))) { Text("Payment retried") }
                WerewolfTimelineItem(last: true, status: .info, statusLabel: "queued", time: AnyView(Text("Oct 20"))) { Text("Order placed") }
            }
        }
    }

    func testToast() {
        assertWerewolfSnapshot(appearances: SnapshotConfig.fullAppearances) {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfToast(onDismiss: {}, title: AnyView(Text("Changes saved")), variant: .success)
                WerewolfToast(onDismiss: {}, title: AnyView(Text("Connection lost")), variant: .danger)
                WerewolfToast(
                    action: AnyView(WerewolfButton(size: .sm, variant: .secondary, action: {}) { Text("Undo") }),
                    description: AnyView(Text("It moved to History.")),
                    onDismiss: {},
                    title: AnyView(Text("Project archived"))
                )
            }
        }
    }

    func testToken() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 8) {
                HStack(spacing: 6) {
                    WerewolfToken(color: .pink) { Text("pink") }
                    WerewolfToken(color: .red) { Text("red") }
                    WerewolfToken(color: .orange) { Text("orange") }
                    WerewolfToken(color: .yellow) { Text("yellow") }
                }
                HStack(spacing: 6) {
                    WerewolfToken(color: .green) { Text("green") }
                    WerewolfToken(color: .teal) { Text("teal") }
                    WerewolfToken(color: .blue) { Text("blue") }
                    WerewolfToken(color: .purple) { Text("purple") }
                    WerewolfToken(color: .gray) { Text("gray") }
                }
            }
        }
    }
}

private struct ImageSnapshotSample: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingMd) {
            WerewolfImage(alt: "Coastal rocks at dusk", ratio: .ratio16x9) {
                theme.colorAccentMuted
            }
            WerewolfImage(alt: "Handmade ceramics", radius: .full, ratio: .ratio1x1) {
                theme.colorBackgroundBlue
            }
            .frame(width: theme.spacing5xl)
        }
    }
}

private struct CarouselSnapshotSample: View {
    @Environment(\.werewolfTheme) private var theme
    private let slides = ["Coast", "Ridge", "Lake", "Cabin"]

    var body: some View {
        WerewolfCarousel(count: slides.count, label: "Places", index: 0, onIndexChange: { _ in }) { slideIndex in
            ZStack {
                theme.colorBackgroundRaised
                Text(slides[slideIndex])
                    .foregroundStyle(theme.colorTextPrimary)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .frame(height: theme.sizePanelSm)
    }
}
