import SwiftUI

public struct WerewolfGallery: View {
    public init() {}

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                WerewolfRoot(colorMode: WerewolfColorMode.light) {
                    GalleryPage(title: "Light")
                }
                WerewolfRoot(colorMode: WerewolfColorMode.dark) {
                    GalleryPage(title: "Dark")
                }
                WerewolfRoot(colorMode: WerewolfColorMode.light, radius: WerewolfRadius.sharp) {
                    GalleryPage(title: "Light, sharp radius")
                }
            }
        }
    }
}

private struct GalleryPage: View {
    @Environment(\.werewolfTheme) private var theme
    let title: String

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingXl) {
            GalleryHeading(title)
            ButtonGallery()
            BadgeGallery()
            SwitchGallery()
            InputGallery()
            LabelGallery()
            SeparatorGallery()
            CardGallery()
            SpinnerGallery()
            EmptyStateGallery()
            AlertGallery()
            TokenGallery()
            KbdGallery()
            SkeletonGallery()
            LinkGallery()
            TextareaGallery()
            CheckboxGallery()
            RadioGroupGallery()
            ProgressGallery()
            AvatarGallery()
            ToggleGallery()
            TabsGallery()
            ToggleGroupGallery()
            FieldGallery()
            CounterGallery()
            NumberInputGallery()
            MetadataGallery()
            DataTrendGallery()
            ButtonGroupGallery()
            AvatarStackGallery()
            GroupAvatarGallery()
            AlertDialogGallery()
            DialogGallery()
            PopoverGallery()
            BottomNavGallery()
            ListGallery()
            SelectGallery()
            ComboboxGallery()
            DatePickerGallery()
            TimePickerGallery()
            SheetGallery()
            ToastGallery()
            TimelineGallery()
            StepperGallery()
            AccordionGallery()
            ChecklistGallery()
            OtpInputGallery()
            CodeBlockGallery()
            TooltipGallery()
            DropdownMenuGallery()
            ContextMenuGallery()
            SliderGallery()
            CalendarGallery()
            TableGallery()
            CarouselGallery()
            ImageGallery()
            RatingGallery()
            ColorPickerGallery()
            TokenizerGallery()
            BreadcrumbGallery()
            PaginationGallery()
            SortableListGallery()
            ChartGallery()
            MessageBubbleGallery()
            AttachmentPreviewGallery()
            EmojiPickerGallery()
            MessageActionsGallery()
            CollapsibleGallery()
            CopyButtonGallery()
            ToolCallGallery()
            CitationGallery()
            ToolbarGallery()
            LogoGallery()
            PhoneInputGallery()
        }
        .padding(theme.spacingLg)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(theme.colorBackgroundPage)
    }
}

private struct GalleryHeading: View {
    @Environment(\.werewolfTheme) private var theme
    let title: String

    init(_ title: String) {
        self.title = title
    }

    var body: some View {
        Text(title)
            .font(.system(size: theme.fontSizeMd, weight: WerewolfFonts.weight(forToken: theme.fontWeightMedium)))
            .foregroundStyle(theme.colorTextPrimary)
    }
}

private struct GalleryGrid<Content: View>: View {
    @Environment(\.werewolfTheme) private var theme
    let content: Content

    init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }

    var body: some View {
        LazyVGrid(
            columns: [GridItem(.adaptive(minimum: theme.sizeElementXl * 3), alignment: .leading)],
            alignment: .leading,
            spacing: theme.spacingSm
        ) {
            content
        }
    }
}

// werewolf:gallery=button
private struct ButtonGallery: View {
    @Environment(\.werewolfTheme) private var theme
    private let variants: [WerewolfButtonVariant] = [
        WerewolfButtonVariant.solid,
        WerewolfButtonVariant.secondary,
        WerewolfButtonVariant.soft,
        WerewolfButtonVariant.ghost,
        WerewolfButtonVariant.link,
        WerewolfButtonVariant.destructive,
        WerewolfButtonVariant.destructiveSoft,
        WerewolfButtonVariant.glass,
    ]
    private let sizes: [WerewolfButtonSize] = [
        WerewolfButtonSize.sm,
        WerewolfButtonSize.md,
        WerewolfButtonSize.lg,
        WerewolfButtonSize.xl,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Button")
            GalleryGrid {
                ForEach(variants, id: \.self) { variant in
                    ForEach(sizes, id: \.self) { size in
                        WerewolfButton(size: size, variant: variant, action: {}) {
                            Text("Save")
                        }
                    }
                }
                WerewolfButton(iconOnly: true, accessibilityLabel: "Back", shape: .circle, variant: .ghost, action: {}) {
                    Image(systemName: "chevron.left")
                }
                WerewolfButton(variant: .destructiveSoft, action: {}) { Text("Off") }
                    .disabled(true)
                WerewolfButton(loading: true, variant: .solid, action: {}) { Text("Saving") }
            }
        }
    }
}

// werewolf:gallery=badge
private struct BadgeGallery: View {
    @Environment(\.werewolfTheme) private var theme
    private let variants: [WerewolfBadgeVariant] = [
        WerewolfBadgeVariant.`default`,
        WerewolfBadgeVariant.accent,
        WerewolfBadgeVariant.outline,
        WerewolfBadgeVariant.destructive,
        WerewolfBadgeVariant.success,
        WerewolfBadgeVariant.warning,
        WerewolfBadgeVariant.info,
        WerewolfBadgeVariant.red,
        WerewolfBadgeVariant.orange,
        WerewolfBadgeVariant.yellow,
        WerewolfBadgeVariant.green,
        WerewolfBadgeVariant.teal,
        WerewolfBadgeVariant.blue,
        WerewolfBadgeVariant.purple,
        WerewolfBadgeVariant.pink,
    ]
    private let sizes: [WerewolfBadgeSize] = [
        WerewolfBadgeSize.sm,
        WerewolfBadgeSize.md,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Badge")
            GalleryGrid {
                ForEach(variants, id: \.self) { variant in
                    ForEach(sizes, id: \.self) { size in
                        WerewolfBadge(size: size, variant: variant) {
                            Text("New")
                        }
                    }
                }
                WerewolfBadge(accessibilityLabel: "New messages", ring: true, variant: .destructive)
            }
        }
    }
}

// werewolf:gallery=switch
private struct SwitchGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var checks: [String: Bool] = [:]
    private let sizes: [WerewolfSwitchSize] = [
        WerewolfSwitchSize.md,
        WerewolfSwitchSize.lg,
        WerewolfSwitchSize.xl,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Switch")
            ForEach(sizes, id: \.self) { size in
                WerewolfSwitch(
                    checked: checks[label(size)] ?? false,
                    onCheckedChange: { value in
                        var next = checks
                        next[label(size)] = value
                        checks = next
                    },
                    label: Text("Notifications"),
                    size: size
                )
            }
        }
    }

    private func label(_ size: WerewolfSwitchSize) -> String {
        String(describing: size)
    }
}

// werewolf:gallery=input
private struct InputGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var values: [String: String] = [:]
    private let sizes: [WerewolfInputSize] = [
        WerewolfInputSize.sm,
        WerewolfInputSize.md,
        WerewolfInputSize.lg,
        WerewolfInputSize.xl,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Input")
            ForEach(sizes, id: \.self) { size in
                WerewolfInput(
                    value: values[label(size)] ?? "",
                    onValueChange: { value in
                        var next = values
                        next[label(size)] = value
                        values = next
                    },
                    placeholder: "Name",
                    leadingIcon: nil as WerewolfInput.WerewolfAbsentSlot?,
                    leadingText: nil as WerewolfInput.WerewolfAbsentSlot?,
                    size: size,
                    trailingIcon: nil as WerewolfInput.WerewolfAbsentSlot?,
                    trailingText: nil as WerewolfInput.WerewolfAbsentSlot?
                )
            }
        }
    }

    private func label(_ size: WerewolfInputSize) -> String {
        String(describing: size)
    }
}

// werewolf:gallery=label
private struct LabelGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Label")
            WerewolfLabel { Text("Project name") }
            WerewolfLabel(required: true) { Text("Workspace name") }
        }
    }
}

// werewolf:gallery=separator
private struct SeparatorGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Separator")
            WerewolfSeparator()
            HStack(spacing: theme.spacingMd) {
                Text("Docs")
                WerewolfSeparator(orientation: .vertical)
                Text("Changelog")
            }
            .fixedSize(horizontal: false, vertical: true)
            WerewolfSeparator(label: AnyView(Text("or")))
        }
    }
}

// werewolf:gallery=card
private struct CardGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Card")
            WerewolfCard(description: AnyView(Text("Your plan and invoices.")), size: WerewolfCardSize.md, title: AnyView(Text("Billing")), variant: WerewolfCardVariant.outline) {
                Text("Pro plan")
            }
            WerewolfCard(variant: WerewolfCardVariant.sunken) {
                Text("Draft")
            }
            WerewolfCard(size: WerewolfCardSize.sm, title: AnyView(Text("Revenue")), variant: WerewolfCardVariant.outline) {
                Text("$24,800")
            }
            WerewolfCard(variant: WerewolfCardVariant.glass) {
                Text("Floating glass")
            }
        }
    }
}

// werewolf:gallery=spinner
private struct SpinnerGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Spinner")
            HStack(spacing: theme.spacingMd) {
                WerewolfSpinner(size: WerewolfSpinnerSize.sm, tone: WerewolfSpinnerTone.secondary)
                WerewolfSpinner(size: WerewolfSpinnerSize.md, tone: WerewolfSpinnerTone.accent)
                WerewolfSpinner(size: WerewolfSpinnerSize.lg, tone: WerewolfSpinnerTone.current)
            }
        }
    }
}

// werewolf:gallery=empty-state
private struct EmptyStateGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Empty State")
            WerewolfEmptyState(
                description: AnyView(Text("Create one to get started.")),
                title: AnyView(Text("No projects yet"))
            )
        }
    }
}

// werewolf:gallery=alert
private struct AlertGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Alert")
            WerewolfAlert(title: AnyView(Text("Heads up")), variant: WerewolfAlertVariant.info)
            WerewolfAlert(title: AnyView(Text("Saved")), variant: WerewolfAlertVariant.success)
            WerewolfAlert(title: AnyView(Text("Storage almost full")), variant: WerewolfAlertVariant.warning, children: AnyView(Text("Free up space soon.")))
            WerewolfAlert(title: AnyView(Text("Payment failed")), variant: WerewolfAlertVariant.danger)
        }
    }
}

// werewolf:gallery=token
private struct TokenGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Token")
            HStack(spacing: theme.spacingXs) {
                WerewolfToken(color: WerewolfTokenColor.pink) { Text("pink") }
                WerewolfToken(color: WerewolfTokenColor.red) { Text("red") }
                WerewolfToken(color: WerewolfTokenColor.orange) { Text("orange") }
                WerewolfToken(color: WerewolfTokenColor.yellow) { Text("yellow") }
                WerewolfToken(color: WerewolfTokenColor.green) { Text("green") }
                WerewolfToken(color: WerewolfTokenColor.teal) { Text("teal") }
                WerewolfToken(color: WerewolfTokenColor.blue) { Text("blue") }
                WerewolfToken(color: WerewolfTokenColor.purple) { Text("purple") }
                WerewolfToken(color: WerewolfTokenColor.gray) { Text("gray") }
            }
        }
    }
}

// werewolf:gallery=kbd
private struct KbdGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Kbd")
            HStack(spacing: theme.spacingXs) {
                WerewolfKbd(size: WerewolfKbdSize.md) { Text("⌘") }
                WerewolfKbd(size: WerewolfKbdSize.md) { Text("K") }
                WerewolfKbd(size: WerewolfKbdSize.sm) { Text("Esc") }
            }
        }
    }
}

// werewolf:gallery=skeleton
private struct SkeletonGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Skeleton")
            HStack(spacing: theme.spacingSm) {
                WerewolfSkeleton(shape: WerewolfSkeletonShape.circular, size: WerewolfSkeletonSize.lg)
                VStack(alignment: .leading, spacing: 0) {
                    WerewolfSkeleton(shape: WerewolfSkeletonShape.text, size: WerewolfSkeletonSize.md)
                        .frame(width: 128)
                    WerewolfSkeleton(shape: WerewolfSkeletonShape.text, size: WerewolfSkeletonSize.md)
                }
            }
            HStack(spacing: theme.spacingSm) {
                WerewolfSkeleton(shape: WerewolfSkeletonShape.circular, size: WerewolfSkeletonSize.sm)
                WerewolfSkeleton(shape: WerewolfSkeletonShape.circular, size: WerewolfSkeletonSize.md)
                WerewolfSkeleton(shape: WerewolfSkeletonShape.circular, size: WerewolfSkeletonSize.xl)
            }
            WerewolfSkeleton(shape: WerewolfSkeletonShape.control, size: WerewolfSkeletonSize.sm)
            WerewolfSkeleton(shape: WerewolfSkeletonShape.control, size: WerewolfSkeletonSize.md)
            WerewolfSkeleton(shape: WerewolfSkeletonShape.control, size: WerewolfSkeletonSize.lg)
            WerewolfSkeleton(shape: WerewolfSkeletonShape.control, size: WerewolfSkeletonSize.xl)
        }
    }
}

// werewolf:gallery=link
private struct LinkGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Link")
            HStack(spacing: theme.spacingMd) {
                WerewolfLink(variant: WerewolfLinkVariant.default, action: {}) { Text("Read the docs") }
                WerewolfLink(icon: AnyView(Image(systemName: "arrow.up.right")), variant: WerewolfLinkVariant.default, action: {}) { Text("External") }
                WerewolfLink(variant: WerewolfLinkVariant.subtle, action: {}) { Text("Terms") }
            }
        }
    }
}

// werewolf:gallery=textarea
private struct TextareaGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var values: [String: String] = [:]
    private let sizes: [WerewolfTextareaSize] = [
        WerewolfTextareaSize.sm,
        WerewolfTextareaSize.md,
        WerewolfTextareaSize.lg,
        WerewolfTextareaSize.xl,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Textarea")
            ForEach(sizes, id: \.self) { size in
                WerewolfTextarea(
                    value: values[String(describing: size)] ?? "",
                    onValueChange: { values[String(describing: size)] = $0 },
                    placeholder: "Add a comment",
                    size: size
                )
            }
        }
    }
}

// werewolf:gallery=checkbox
private struct CheckboxGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var subscribed = false
    @State private var digest = true

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Checkbox")
            WerewolfCheckbox(checked: subscribed, onCheckedChange: { subscribed = $0 }, label: Text("Email me product updates"))
            WerewolfCheckbox(checked: digest, onCheckedChange: { digest = $0 }, label: Text("Weekly digest"), description: Text("A summary every Monday."))
            WerewolfCheckbox(checked: false, onCheckedChange: { _ in }, label: Text("Select all rows"), indeterminate: true)
            WerewolfCheckbox(checked: true, onCheckedChange: { _ in }, label: Text("Sign in with SSO"))
                .disabled(true)
            WerewolfCheckbox(checked: false, onCheckedChange: { _ in }, label: Text("I accept the terms"), invalid: true)
        }
    }
}

// werewolf:gallery=radio-group
private struct RadioGroupGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var plan: String? = "pro"

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("RadioGroup")
            WerewolfRadioGroup(value: plan, onValueChange: { plan = $0 }) {
                WerewolfRadioGroupItem(value: "free", label: Text("Free"))
                WerewolfRadioGroupItem(value: "pro", label: Text("Pro"), description: Text("Unlimited projects."))
                WerewolfRadioGroupItem(value: "team", label: Text("Team"))
                    .disabled(true)
            }
            WerewolfRadioGroup(defaultValue: "day", orientation: .horizontal) {
                WerewolfRadioGroupItem(value: "day", label: Text("Day"))
                WerewolfRadioGroupItem(value: "week", label: Text("Week"))
            }
        }
    }
}

// werewolf:gallery=progress
private struct ProgressGallery: View {
    @Environment(\.werewolfTheme) private var theme
    private let sizes: [WerewolfProgressSize] = [
        WerewolfProgressSize.sm,
        WerewolfProgressSize.md,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Progress")
            WerewolfProgress(value: 40, label: AnyView(Text("Uploading report.pdf")), showValue: true, variant: WerewolfProgressVariant.bar)
            WerewolfProgress(label: AnyView(Text("Preparing your export")), variant: WerewolfProgressVariant.bar)
            ForEach(sizes, id: \.self) { size in
                HStack(spacing: theme.spacingLg) {
                    WerewolfProgress(value: 72, showValue: true, size: size, variant: WerewolfProgressVariant.circle)
                    WerewolfProgress(value: 72, showValue: true, size: size, variant: WerewolfProgressVariant.semicircle)
                }
            }
        }
    }
}

// werewolf:gallery=avatar
private struct AvatarGallery: View {
    @Environment(\.werewolfTheme) private var theme
    private let sizes: [WerewolfAvatarSize] = [
        WerewolfAvatarSize.xs,
        WerewolfAvatarSize.sm,
        WerewolfAvatarSize.md,
        WerewolfAvatarSize.lg,
        WerewolfAvatarSize.xl,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Avatar")
            HStack(spacing: theme.spacingSm) {
                ForEach(sizes, id: \.self) { size in
                    WerewolfAvatar(alt: "Ada Lovelace", color: WerewolfAvatarColor.blue, size: size, variant: WerewolfAvatarVariant.soft) {
                        Text("AL")
                    }
                }
            }
            HStack(spacing: theme.spacingSm) {
                WerewolfAvatar(alt: "Grace Hopper", color: WerewolfAvatarColor.green, variant: WerewolfAvatarVariant.solid) {
                    Text("GH")
                }
                WerewolfAvatar(alt: "Acme", color: WerewolfAvatarColor.purple, shape: WerewolfAvatarShape.square, variant: WerewolfAvatarVariant.solid) {
                    Text("AC")
                }
                WerewolfAvatar(alt: "", color: WerewolfAvatarColor.gray) {
                    Text("MK")
                }
            }
        }
    }
}

// werewolf:gallery=toggle
private struct ToggleGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var bold = false
    private let variants: [WerewolfToggleVariant] = [
        WerewolfToggleVariant.default,
        WerewolfToggleVariant.outline,
    ]
    private let sizes: [WerewolfToggleSize] = [
        WerewolfToggleSize.sm,
        WerewolfToggleSize.md,
        WerewolfToggleSize.lg,
        WerewolfToggleSize.xl,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Toggle")
            ForEach(variants, id: \.self) { variant in
                HStack(spacing: theme.spacingSm) {
                    ForEach(sizes, id: \.self) { size in
                        WerewolfToggle(defaultPressed: size == .md, label: Text("Bold"), size: size, variant: variant)
                    }
                }
            }
            WerewolfToggle(pressed: bold, onPressedChange: { bold = $0 }, label: Image(systemName: "bold"), accessibilityLabel: "Bold", iconOnly: true)
        }
    }
}

// werewolf:gallery=tabs
private struct TabsGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var tab: String? = "overview"
    private let variants: [WerewolfTabsVariant] = [
        WerewolfTabsVariant.underline,
        WerewolfTabsVariant.segmented,
    ]
    private let sizes: [WerewolfTabsSize] = [
        WerewolfTabsSize.sm,
        WerewolfTabsSize.md,
        WerewolfTabsSize.lg,
        WerewolfTabsSize.xl,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Tabs")
            ForEach(variants, id: \.self) { variant in
                ForEach(sizes, id: \.self) { size in
                    WerewolfTabs(value: tab, onValueChange: { tab = $0 }, size: size, variant: variant) {
                        WerewolfTabsTrigger(value: "overview", label: AnyView(Text("Overview")))
                        WerewolfTabsTrigger(value: "activity", label: AnyView(Text("Activity")))
                        WerewolfTabsTrigger(value: "settings", label: AnyView(Text("Settings")))
                            .disabled(true)
                    } content: {
                        EmptyView()
                    }
                }
            }
        }
    }
}

// werewolf:gallery=toggle-group
private struct ToggleGroupGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var align: String? = "left"
    private let variants: [WerewolfToggleGroupVariant] = [
        WerewolfToggleGroupVariant.default,
        WerewolfToggleGroupVariant.outline,
    ]
    private let sizes: [WerewolfToggleGroupSize] = [
        WerewolfToggleGroupSize.sm,
        WerewolfToggleGroupSize.md,
        WerewolfToggleGroupSize.lg,
        WerewolfToggleGroupSize.xl,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("ToggleGroup")
            ForEach(variants, id: \.self) { variant in
                ForEach(sizes, id: \.self) { size in
                    WerewolfToggleGroup(value: align, onValueChange: { align = $0.isEmpty ? nil : $0 }, orientation: WerewolfToggleGroupOrientation.horizontal, size: size, variant: variant) {
                        WerewolfToggleGroupItem(value: "left", label: Text("Left"))
                        WerewolfToggleGroupItem(value: "center", label: Text("Center"))
                        WerewolfToggleGroupItem(value: "right", label: Text("Right"))
                            .disabled(true)
                    }
                }
            }
            WerewolfToggleGroup(defaultValue: "list", orientation: WerewolfToggleGroupOrientation.vertical) {
                WerewolfToggleGroupItem(value: "list", label: Text("List"))
                WerewolfToggleGroupItem(value: "grid", label: Text("Grid"))
            }
        }
    }
}

// werewolf:gallery=field
private struct FieldGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var email = ""

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingLg) {
            GalleryHeading("Field")
            WerewolfField(description: AnyView(Text("We only use it for receipts."))) {
                WerewolfLabel { Text("Email") }
            } control: {
                WerewolfInput(value: email, onValueChange: { email = $0 }, placeholder: "you@example.com")
            }
            WerewolfField(error: AnyView(Text("Enter a valid email."))) {
                WerewolfLabel { Text("Email") }
            } control: {
                WerewolfInput(value: email, onValueChange: { email = $0 }, invalid: true)
            }
        }
    }
}

// werewolf:gallery=counter
private struct CounterGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var guests: Double = 2
    private let sizes: [WerewolfCounterSize] = [
        WerewolfCounterSize.sm,
        WerewolfCounterSize.md,
        WerewolfCounterSize.lg,
        WerewolfCounterSize.xl,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Counter")
            ForEach(sizes, id: \.self) { size in
                WerewolfCounter(value: guests, onValueChange: { guests = $0 }, min: 1, max: 8, size: size)
            }
            WerewolfCounter(defaultValue: 4, readOnly: true)
            WerewolfCounter(defaultValue: 1, step: 0.5, invalid: true)
            WerewolfCounter(defaultValue: 3)
                .disabled(true)
        }
    }
}

// werewolf:gallery=number-input
private struct NumberInputGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var quantity: Double? = 2
    private let sizes: [WerewolfNumberInputSize] = [
        WerewolfNumberInputSize.sm,
        WerewolfNumberInputSize.md,
        WerewolfNumberInputSize.lg,
        WerewolfNumberInputSize.xl,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("NumberInput")
            ForEach(sizes, id: \.self) { size in
                WerewolfNumberInput(value: quantity, onValueChange: { quantity = $0 }, min: 1, max: 10, placeholder: "Amount", size: size)
            }
            WerewolfNumberInput(defaultValue: 1.5, min: 0, max: 10, step: 0.1)
            WerewolfNumberInput(defaultValue: 4, readOnly: true)
            WerewolfNumberInput(defaultValue: 3, invalid: true, showStepButtons: false)
            WerewolfNumberInput(defaultValue: 3)
                .disabled(true)
        }
    }
}

// werewolf:gallery=metadata
private struct MetadataGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Metadata")
            WerewolfMetadata(label: AnyView(Text("Status"))) { Text("Active") }
            WerewolfMetadata(label: AnyView(Text("Owner")), leadingIcon: AnyView(Image(systemName: "person"))) { Text("Mira Chen") }
            WerewolfMetadata(label: AnyView(Text("Created")), orientation: WerewolfMetadataOrientation.vertical) { Text("Oct 6, 2026") }
        }
    }
}

// werewolf:gallery=data-trend
private struct DataTrendGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("DataTrend")
            WerewolfDataTrend(change: "12.5%", label: "Revenue", value: "$24,800", comparison: "vs. previous month", leadingIcon: AnyView(Image(systemName: "chart.line.uptrend.xyaxis")), size: WerewolfDataTrendSize.lg, trend: WerewolfDataTrendTrend.up)
            WerewolfDataTrend(change: "4.2%", label: "Active users", value: "1,240", size: WerewolfDataTrendSize.md, trend: WerewolfDataTrendTrend.down)
            WerewolfDataTrend(change: "0%", label: "Subscribers", value: "480", size: WerewolfDataTrendSize.sm, trend: WerewolfDataTrendTrend.flat)
        }
    }
}

// werewolf:gallery=button-group
private struct ButtonGroupGallery: View {
    @Environment(\.werewolfTheme) private var theme
    private let variants: [(String, WerewolfButtonGroupVariant)] = [
        ("Secondary", WerewolfButtonGroupVariant.secondary),
        ("Solid", WerewolfButtonGroupVariant.solid),
        ("Soft", WerewolfButtonGroupVariant.soft),
        ("Ghost", WerewolfButtonGroupVariant.ghost),
        ("Destructive", WerewolfButtonGroupVariant.destructive),
        ("Destructive Soft", WerewolfButtonGroupVariant.destructiveSoft),
    ]
    private let sizes: [(String, WerewolfButtonGroupSize)] = [
        ("sm", WerewolfButtonGroupSize.sm),
        ("md", WerewolfButtonGroupSize.md),
        ("lg", WerewolfButtonGroupSize.lg),
        ("xl", WerewolfButtonGroupSize.xl),
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("ButtonGroup")
            ForEach(variants.indices, id: \.self) { index in
                let entry = variants[index]
                WerewolfButtonGroup(variant: entry.1) {
                    WerewolfButton(action: {}) { Text(entry.0) }
                    WerewolfButton(action: {}) { Text("Action") }
                }
            }
            ForEach(sizes.indices, id: \.self) { index in
                let entry = sizes[index]
                WerewolfButtonGroup(size: entry.1) {
                    WerewolfButton(action: {}) { Text(entry.0) }
                    WerewolfButton(action: {}) { Text("Item") }
                }
            }
            WerewolfButtonGroup(variant: WerewolfButtonGroupVariant.solid) {
                WerewolfButton(action: {}) { Text("Publish") }
                WerewolfButtonGroupSeparator()
                WerewolfButton(iconOnly: true, accessibilityLabel: "More", action: {}) { Image(systemName: "chevron.down") }
            }
            WerewolfButtonGroup(attached: false) {
                WerewolfButton(action: {}) { Text("Previous") }
                WerewolfButton(action: {}) { Text("Next") }
            }
            WerewolfButtonGroup(orientation: WerewolfButtonGroupOrientation.vertical) {
                WerewolfButton(action: {}) { Text("Rename") }
                WerewolfButton(variant: WerewolfButtonVariant.destructive, action: {}) { Text("Delete") }
            }
        }
    }
}

// werewolf:gallery=alert-dialog
private struct AlertDialogGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var confirming = false

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("AlertDialog")
            WerewolfButton(variant: WerewolfButtonVariant.destructiveSoft, action: { confirming = true }) { Text("Delete project") }
            WerewolfAlertDialog(
                isPresented: $confirming,
                title: "Delete project?",
                description: "This removes the project and all its files. You can't undo it.",
                size: WerewolfAlertDialogSize.md
            ) {
                WerewolfButton(fullWidth: true, variant: WerewolfButtonVariant.destructive, action: { confirming = false }) { Text("Delete project") }
            } cancel: {
                WerewolfButton(fullWidth: true, variant: WerewolfButtonVariant.secondary, action: { confirming = false }) { Text("Cancel") }
            }
        }
    }
}

// werewolf:gallery=dialog
private struct DialogGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var renaming = false

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Dialog")
            WerewolfButton(variant: WerewolfButtonVariant.secondary, action: { renaming = true }) { Text("Rename project") }
            WerewolfDialog(
                isPresented: $renaming,
                title: "Rename project",
                description: "Pick a name your team will recognize.",
                footer: AnyView(
                    WerewolfButtonGroup(attached: false, orientation: WerewolfButtonGroupOrientation.vertical) {
                        WerewolfButton(fullWidth: true, variant: WerewolfButtonVariant.solid, action: { renaming = false }) { Text("Save") }
                        WerewolfButton(fullWidth: true, variant: WerewolfButtonVariant.secondary, action: { renaming = false }) { Text("Cancel") }
                    }
                )
            )
        }
    }
}

// werewolf:gallery=bottom-nav
private struct BottomNavGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var destination: String? = "home"

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("BottomNav")
            WerewolfBottomNav(label: "Main", selectedValue: destination, onSelect: { destination = $0 }) {
                WerewolfBottomNavItem(destination: "home", icon: AnyView(Image(systemName: "house")), activeIcon: AnyView(Image(systemName: "house.fill")), label: "Home")
                WerewolfBottomNavItem(destination: "search", icon: AnyView(Image(systemName: "magnifyingglass")), activeIcon: AnyView(Image(systemName: "magnifyingglass")), label: "Search", dot: true)
                WerewolfBottomNavItem(destination: "inbox", icon: AnyView(Image(systemName: "envelope")), activeIcon: AnyView(Image(systemName: "envelope.fill")), label: "Inbox", count: 3)
            }
        }
    }
}

// werewolf:gallery=list
private struct ListGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var picked = Set<String>()

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("List")
            WerewolfList(label: "Account", variant: WerewolfListVariant.grouped) {
                WerewolfListItem(action: {}, chevron: true, supporting: AnyView(Text("Name, photo and email"))) { Text("Profile") }
                WerewolfListItem(action: {}, chevron: true, supporting: AnyView(Text("Plan and invoices"))) { Text("Billing") }
                WerewolfListItem(trailing: AnyView(Text("English"))) { Text("Language") }
            }
            WerewolfList(label: "Customers", variant: WerewolfListVariant.cards) {
                WerewolfListItem(
                    action: {},
                    chevron: true,
                    selected: true,
                    supporting: AnyView(Text("Pro plan, $1,240 MRR")),
                    trailing: AnyView(WerewolfBadge(variant: WerewolfBadgeVariant.success) { Text("Active") }),
                    trailingActions: [WerewolfListAction(label: "Delete", tone: WerewolfListActionTone.danger, action: {}, icon: { Image(systemName: "trash") })]
                ) { Text("Acme Inc") }
                WerewolfListItem(action: {}, supporting: AnyView(Text("Team plan, $890 MRR"))) { Text("Globex") }
                WerewolfListItem(supporting: AnyView(Text("Off"))) { Text("Disabled row") }
                    .disabled(true)
            }
            WerewolfList(label: "Pick customers", selectionMode: true) {
                WerewolfListItem(onSelectedChange: { on in if on { picked.insert("acme") } else { picked.remove("acme") } }, selected: picked.contains("acme")) { Text("Acme Inc") }
                WerewolfListItem(onSelectedChange: { on in if on { picked.insert("globex") } else { picked.remove("globex") } }, selected: picked.contains("globex")) { Text("Globex") }
            }
        }
    }
}

// werewolf:gallery=select
private struct SelectGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var role = "editor"
    private let roles = [
        WerewolfSelectOption(value: "viewer", label: "Viewer"),
        WerewolfSelectOption(value: "editor", label: "Editor"),
        WerewolfSelectOption(value: "admin", label: "Admin"),
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Select")
            WerewolfSelect(options: roles, sheetTitle: "Role", value: role, onValueChange: { role = $0 }, placeholder: "Choose a role")
            WerewolfSelect(options: roles, sheetTitle: "Role", placeholder: "Choose a role", invalid: true)
            WerewolfSelect(options: roles, sheetTitle: "Role", value: role, onValueChange: { role = $0 }, size: WerewolfSelectSize.sm)
            WerewolfSelect(options: roles, sheetTitle: "Role", value: role, onValueChange: { role = $0 }, size: WerewolfSelectSize.md)
            WerewolfSelect(options: roles, sheetTitle: "Role", value: role, onValueChange: { role = $0 }, size: WerewolfSelectSize.lg)
            WerewolfSelect(options: roles, sheetTitle: "Role", value: role, onValueChange: { role = $0 }, size: WerewolfSelectSize.xl)
            WerewolfSelect(options: roles, sheetTitle: "Role", value: "viewer").disabled(true)
        }
    }
}

// werewolf:gallery=combobox
private struct ComboboxGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var country = "vn"
    private let countries = [
        WerewolfComboboxOption(value: "de", label: "Germany"),
        WerewolfComboboxOption(value: "jp", label: "Japan"),
        WerewolfComboboxOption(value: "vn", label: "Vietnam"),
        WerewolfComboboxOption(value: "us", label: "United States", disabled: true),
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Combobox")
            WerewolfCombobox(options: countries, sheetTitle: "Country", emptyText: "No country found.", value: country, onValueChange: { country = $0 }, placeholder: "Search countries")
            WerewolfCombobox(options: countries, sheetTitle: "Country", emptyText: "No country found.", placeholder: "Search countries", invalid: true)
            WerewolfCombobox(options: countries, sheetTitle: "Country", emptyText: "No country found.", value: country, onValueChange: { country = $0 }, size: WerewolfComboboxSize.sm)
            WerewolfCombobox(options: countries, sheetTitle: "Country", emptyText: "No country found.", value: country, onValueChange: { country = $0 }, size: WerewolfComboboxSize.md)
            WerewolfCombobox(options: countries, sheetTitle: "Country", emptyText: "No country found.", value: country, onValueChange: { country = $0 }, size: WerewolfComboboxSize.lg)
            WerewolfCombobox(options: countries, sheetTitle: "Country", emptyText: "No country found.", value: country, onValueChange: { country = $0 }, size: WerewolfComboboxSize.xl)
            WerewolfCombobox(options: countries, sheetTitle: "Country", emptyText: "No country found.", value: "vn").disabled(true)
        }
    }
}

// werewolf:gallery=date-picker
private struct DatePickerGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var single: WerewolfDatePickerValue? = .single("2026-11-19")
    @State private var range: WerewolfDatePickerValue? = .range(from: "2026-11-05", to: "2026-11-10")

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("DatePicker")
            WerewolfDatePicker(sheetTitle: "Start date", value: single, onValueChange: { single = $0 })
            WerewolfDatePicker(sheetTitle: "Booking dates", mode: .range, value: range, onValueChange: { range = $0 }, placeholder: "Check-in to check-out")
            WerewolfDatePicker(sheetTitle: "Start date", placeholder: "Pick a date", invalid: true)
            WerewolfDatePicker(sheetTitle: "Start date", value: single, onValueChange: { single = $0 }, size: WerewolfDatePickerSize.sm)
            WerewolfDatePicker(sheetTitle: "Start date", value: single, onValueChange: { single = $0 }, size: WerewolfDatePickerSize.md)
            WerewolfDatePicker(sheetTitle: "Start date", value: single, onValueChange: { single = $0 }, size: WerewolfDatePickerSize.lg)
            WerewolfDatePicker(sheetTitle: "Start date", value: single, onValueChange: { single = $0 }, size: WerewolfDatePickerSize.xl)
            WerewolfDatePicker(sheetTitle: "Start date", value: .single("2026-11-19")).disabled(true)
        }
    }
}

// werewolf:gallery=time-picker
private struct TimePickerGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var time: String? = "09:30"

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("TimePicker")
            WerewolfTimePicker(sheetTitle: "Check-in time", value: time, onValueChange: { time = $0 })
            WerewolfTimePicker(sheetTitle: "Check-in time", placeholder: "Pick a time", invalid: true)
            WerewolfTimePicker(sheetTitle: "Check-in time", value: time, onValueChange: { time = $0 }, minuteStep: .fifteen, size: WerewolfTimePickerSize.sm)
            WerewolfTimePicker(sheetTitle: "Check-in time", value: time, onValueChange: { time = $0 }, size: WerewolfTimePickerSize.md)
            WerewolfTimePicker(sheetTitle: "Check-in time", value: time, onValueChange: { time = $0 }, size: WerewolfTimePickerSize.lg)
            WerewolfTimePicker(sheetTitle: "Check-in time", value: time, onValueChange: { time = $0 }, size: WerewolfTimePickerSize.xl)
            WerewolfTimePicker(sheetTitle: "Check-in time", value: "09:30").disabled(true)
        }
    }
}

// werewolf:gallery=sheet
private struct SheetGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var opened: WerewolfSheetSize?

    private func binding(_ size: WerewolfSheetSize) -> Binding<Bool> {
        Binding(get: { opened == size }, set: { if !$0 { opened = nil } })
    }

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Sheet")
            HStack(spacing: theme.spacingSm) {
                WerewolfButton(variant: WerewolfButtonVariant.secondary, action: { opened = WerewolfSheetSize.sm }) { Text("Small") }
                WerewolfButton(variant: WerewolfButtonVariant.secondary, action: { opened = WerewolfSheetSize.md }) { Text("Medium") }
                WerewolfButton(variant: WerewolfButtonVariant.secondary, action: { opened = WerewolfSheetSize.lg }) { Text("Large") }
                WerewolfButton(variant: WerewolfButtonVariant.secondary, action: { opened = WerewolfSheetSize.full }) { Text("Full") }
            }
            WerewolfSheet(isPresented: binding(WerewolfSheetSize.sm), title: "Sort projects", description: AnyView(Text("Choose how the list is ordered.")), footer: AnyView(WerewolfButton(action: { opened = nil }) { Text("Done") }), size: WerewolfSheetSize.sm) {
                Text("Recently edited")
            }
            WerewolfSheet(isPresented: binding(WerewolfSheetSize.md), title: "Edit project", description: AnyView(Text("Changes are visible to everyone on your team.")), footer: AnyView(WerewolfButton(action: { opened = nil }) { Text("Save") }), size: WerewolfSheetSize.md) {
                WerewolfInput(value: "Werewolf", onValueChange: { _ in })
            }
            WerewolfSheet(isPresented: binding(WerewolfSheetSize.lg), title: "Filters", size: WerewolfSheetSize.lg) {
                Text("Status, owner and date")
            }
            WerewolfSheet(isPresented: binding(WerewolfSheetSize.full), title: "Details", footer: AnyView(WerewolfButton(action: { opened = nil }) { Text("Close") }), size: WerewolfSheetSize.full, swipeToDismiss: false) {
                Text("The whole screen")
            }
        }
    }
}

// werewolf:gallery=toast
private struct ToastGallery: View {
    @Environment(\.werewolfTheme) private var theme
    private let variants: [WerewolfToastVariant] = [
        WerewolfToastVariant.`default`,
        WerewolfToastVariant.success,
        WerewolfToastVariant.danger,
        WerewolfToastVariant.warning,
        WerewolfToastVariant.info,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Toast")
            ForEach(variants, id: \.self) { variant in
                WerewolfToast(onDismiss: {}, title: AnyView(Text("Changes saved")), variant: variant)
            }
            WerewolfToast(action: AnyView(Text("Undo")), description: AnyView(Text("It moved to History.")), onDismiss: {}, title: AnyView(Text("Project archived")))
            WerewolfToast(dismissible: false, title: AnyView(Text("Link copied")))
        }
    }
}

// werewolf:gallery=avatar-stack
private struct AvatarStackGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var opened = false
    private let people: [(initials: String, color: WerewolfAvatarColor)] = [
        (initials: "LT", color: WerewolfAvatarColor.blue),
        (initials: "AP", color: WerewolfAvatarColor.green),
        (initials: "MK", color: WerewolfAvatarColor.purple),
        (initials: "BN", color: WerewolfAvatarColor.orange),
        (initials: "HV", color: WerewolfAvatarColor.teal),
    ]

    private func avatar(_ index: Int, _ size: WerewolfAvatarSize) -> some View {
        WerewolfAvatar(alt: "", color: people[index].color, size: size) { Text(people[index].initials) }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("AvatarStack")
            WerewolfAvatarStack(count: 3, label: "Linh, An and Minh") { index in
                avatar(index, WerewolfAvatarSize.md)
            }
            WerewolfAvatarStack(count: 5, label: "Linh, An, Minh and 2 others", max: 3, size: WerewolfAvatarStackSize.md) { index in
                avatar(index, WerewolfAvatarSize.md)
            }
            WerewolfAvatarStack(count: 5, label: "Linh, An and 3 others", max: 2, size: WerewolfAvatarStackSize.sm) { index in
                avatar(index, WerewolfAvatarSize.sm)
            }
            WerewolfAvatarStack(count: 5, label: "Linh, An, Minh, Bao and 1 other", max: 4, size: WerewolfAvatarStackSize.lg) { index in
                avatar(index, WerewolfAvatarSize.lg)
            }
            WerewolfAvatarStack(count: 5, label: "5 people on this file", action: { opened.toggle() }) { index in
                avatar(index, WerewolfAvatarSize.md)
            }
            Text(opened ? "The list of people is open" : "Press the stack to open the list")
        }
    }
}

// werewolf:gallery=group-avatar
private struct GroupAvatarGallery: View {
    @Environment(\.werewolfTheme) private var theme
    private let people: [(initials: String, color: WerewolfAvatarColor)] = [
        (initials: "L", color: WerewolfAvatarColor.blue),
        (initials: "A", color: WerewolfAvatarColor.green),
        (initials: "M", color: WerewolfAvatarColor.purple),
        (initials: "B", color: WerewolfAvatarColor.orange),
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("GroupAvatar")
            HStack(spacing: theme.spacingMd) {
                WerewolfGroupAvatar(count: 1, alt: "Linh", size: WerewolfGroupAvatarSize.md) { index in
                    WerewolfAvatar(alt: "", color: people[index].color) { Text(people[index].initials) }
                }
                WerewolfGroupAvatar(count: 2, alt: "Linh and An", size: WerewolfGroupAvatarSize.md) { index in
                    WerewolfAvatar(alt: "", color: people[index].color) { Text(people[index].initials) }
                }
                WerewolfGroupAvatar(count: 3, alt: "Launch crew", size: WerewolfGroupAvatarSize.md) { index in
                    WerewolfAvatar(alt: "", color: people[index].color) { Text(people[index].initials) }
                }
                WerewolfGroupAvatar(count: 4, alt: "Design team", size: WerewolfGroupAvatarSize.md) { index in
                    WerewolfAvatar(alt: "", color: people[index].color) { Text(people[index].initials) }
                }
                WerewolfGroupAvatar(count: 6, alt: "Company", size: WerewolfGroupAvatarSize.lg) { index in
                    WerewolfAvatar(alt: "", color: people[index].color) { Text(people[index].initials) }
                }
                WerewolfGroupAvatar(count: 6, alt: "Small group", size: WerewolfGroupAvatarSize.sm) { index in
                    WerewolfAvatar(alt: "", color: people[index].color, size: WerewolfAvatarSize.sm) { Text("") }
                }
            }
        }
    }
}

// werewolf:gallery=timeline
private struct TimelineGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Timeline")
            WerewolfTimeline(label: "Order history", size: WerewolfTimelineSize.md) {
                WerewolfTimelineItem(description: AnyView(Text("Left at the front desk.")), status: WerewolfTimelineItemStatus.success, time: AnyView(Text("Oct 24"))) { Text("Delivered") }
                WerewolfTimelineItem(description: AnyView(Text("Weather on the route.")), status: WerewolfTimelineItemStatus.warning, time: AnyView(Text("Oct 23"))) { Text("Delivery delayed") }
                WerewolfTimelineItem(status: WerewolfTimelineItemStatus.danger, time: AnyView(Text("Oct 22"))) { Text("Payment retried") }
                WerewolfTimelineItem(time: AnyView(Text("Oct 21"))) { Text("Shipped") }
                WerewolfTimelineItem(last: true, status: WerewolfTimelineItemStatus.info, statusLabel: "queued", time: AnyView(Text("Oct 20"))) { Text("Order placed") }
            }
            WerewolfTimeline(label: "Agent run", size: WerewolfTimelineSize.lg) {
                WerewolfTimelineItem(icon: AnyView(Image(systemName: "magnifyingglass")), status: WerewolfTimelineItemStatus.success, time: AnyView(Text("10:42"))) { Text("Searched the docs") }
                WerewolfTimelineItem(content: AnyView(Text("Retry")), icon: AnyView(Image(systemName: "xmark")), last: true, status: WerewolfTimelineItemStatus.danger, time: AnyView(Text("10:43"))) { Text("Deploy") }
            }
            WerewolfTimeline(label: "Activity", size: WerewolfTimelineSize.sm) {
                WerewolfTimelineItem(avatar: AnyView(WerewolfAvatar(alt: "", color: .blue, size: .sm) { Text("LT") }), time: AnyView(Text("2 hours ago"))) { Text("Linh commented") }
                WerewolfTimelineItem(avatar: AnyView(WerewolfAvatar(alt: "", color: .green, size: .sm) { Text("AP") }), last: true, time: AnyView(Text("Yesterday"))) { Text("An opened the pull request") }
            }
        }
    }
}

// werewolf:gallery=stepper
private struct StepperGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var step = 1

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Stepper")
            WerewolfStepper(label: "Checkout", orientation: WerewolfStepperOrientation.horizontal, size: WerewolfStepperSize.md) {
                WerewolfStepperItem(previousStep: WerewolfStepperItemPreviousStep.none, status: WerewolfStepperItemStatus.completed, action: { step = 0 }) { Text("Cart") }
                WerewolfStepperItem(number: "2", previousStep: WerewolfStepperItemPreviousStep.completed, status: WerewolfStepperItemStatus.current) { Text("Shipping") }
                WerewolfStepperItem(last: true, number: "3", previousStep: WerewolfStepperItemPreviousStep.incomplete, status: WerewolfStepperItemStatus.upcoming) { Text("Pay") }
            }
            WerewolfStepper(label: "Setup", orientation: WerewolfStepperOrientation.vertical, size: WerewolfStepperSize.lg) {
                WerewolfStepperItem(status: WerewolfStepperItemStatus.completed, action: { step = 0 }) { Text("Account") }
                WerewolfStepperItem(description: AnyView(Text("Check card details.")), status: WerewolfStepperItemStatus.error) { Text("Billing") }
                WerewolfStepperItem(last: true, number: "3", status: WerewolfStepperItemStatus.upcoming) { Text("Launch") }
            }
            WerewolfStepper(label: "Order", orientation: WerewolfStepperOrientation.horizontal, size: WerewolfStepperSize.sm) {
                WerewolfStepperItem(previousStep: WerewolfStepperItemPreviousStep.none, status: WerewolfStepperItemStatus.completed) { Text("Placed") }
                WerewolfStepperItem(icon: AnyView(Image(systemName: "shippingbox")), last: true, previousStep: WerewolfStepperItemPreviousStep.completed, status: WerewolfStepperItemStatus.current) { Text("Shipped") }
            }
            Text("Step \(step + 1)")
        }
    }
}

// werewolf:gallery=accordion
private struct AccordionGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var openSection = "refunds"

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Accordion")
            WerewolfAccordion(value: openSection, onValueChange: { openSection = $0 }) {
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
            WerewolfAccordion(defaultValue: "billing", collapsible: false) {
                WerewolfAccordionItem(value: "billing", title: "Billing cycle") {
                    Text("Monthly or annual.")
                }
                WerewolfAccordionItem(value: "invoices", title: "Invoices") {
                    Text("Emailed on the first of each month.")
                }
            }
        }
    }
}

// werewolf:gallery=checklist
private struct ChecklistGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var photoDone = true
    @State private var teamDone = false

    var body: some View {
        let done = (photoDone ? 1 : 0) + (teamDone ? 1 : 0)
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Checklist")
            WerewolfChecklist(
                title: { Text("Set up your workspace") },
                description: "Finish these to get the most out of your dashboard.",
                progressLabel: "\(done) of 2 done",
                completedCount: done,
                totalCount: 2
            ) {
                WerewolfChecklistItem(
                    first: true,
                    checked: photoDone,
                    onCheckedChange: { photoDone = $0 },
                    itemDescription: "Helps your team recognize you."
                ) {
                    Text("Add a profile photo")
                }
                WerewolfChecklistItem(
                    checked: teamDone,
                    onCheckedChange: { teamDone = $0 }
                ) {
                    Text("Invite your team")
                }
            }
            WerewolfChecklist(
                title: { Text("Read only") },
                progressLabel: "1 of 2 done",
                completedCount: 1,
                totalCount: 2,
                readOnly: true
            ) {
                WerewolfChecklistItem(first: true, checked: true) {
                    Text("Connect billing")
                }
                WerewolfChecklistItem(
                    checked: false,
                    action: AnyView(WerewolfButton(size: .sm, variant: .secondary, action: {}) { Text("Upload") })
                ) {
                    Text("Upload logo")
                }
            }
        }
    }
}

// werewolf:gallery=otp-input
private struct OtpInputGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var code = "12"
    @State private var splitCode = "A1B2"

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("OtpInput")
            WerewolfOtpInput(value: code, onValueChange: { code = $0 }, onComplete: { _ in }, size: WerewolfOtpInputSize.lg, variant: WerewolfOtpInputVariant.joined)
            WerewolfOtpInput(value: splitCode, onValueChange: { splitCode = $0 }, length: 8, pattern: WerewolfOtpInputPattern.alphanumeric, size: WerewolfOtpInputSize.md, variant: WerewolfOtpInputVariant.split)
            WerewolfOtpInput(value: "123456", onValueChange: { _ in }, invalid: true)
            WerewolfOtpInput(value: "12", onValueChange: { _ in }, length: 4, size: WerewolfOtpInputSize.xl)
                .disabled(true)
        }
    }
}

// werewolf:gallery=code-block
private struct CodeBlockGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("CodeBlock")
            WerewolfCodeBlock(
                code: "let theme = WerewolfTokens.dark\nprint(theme.colorAccent)",
                language: "swift",
                filename: "Theme.swift",
                size: WerewolfCodeBlockSize.md,
                variant: WerewolfCodeBlockVariant.`default`
            )
            WerewolfCodeBlock(
                code: "border-radius: var(--radius-container);\nborder-width: var(--border-width);",
                language: "css",
                filename: "tokens.css",
                size: WerewolfCodeBlockSize.sm,
                variant: WerewolfCodeBlockVariant.surface,
                showLineNumbers: true,
                startLine: 42
            )
            WerewolfCodeBlock(
                code: "npx werewolf-ui add code-block",
                size: WerewolfCodeBlockSize.lg,
                variant: WerewolfCodeBlockVariant.plain,
                showCopyButton: true
            )
        }
    }
}

// werewolf:gallery=tooltip
private struct TooltipGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Tooltip")
            HStack(spacing: theme.spacingMd) {
                WerewolfTooltip("Copy link") {
                    WerewolfButton(iconOnly: true, accessibilityLabel: "Copy link", variant: .secondary, action: {}) {
                        Image(systemName: "link")
                    }
                }
                WerewolfTooltip("6 October 2026, 14:32", side: .bottom) {
                    WerewolfButton(size: .sm, variant: .ghost, action: {}) {
                        Text("Edited 2 hours ago")
                    }
                }
            }
        }
    }
}

// werewolf:gallery=popover
private struct PopoverGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var sharing = false
    @State private var filtering = false
    @State private var link = "https://example.com/p/42"

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Popover")
            HStack(spacing: theme.spacingSm) {
                WerewolfPopover(
                    isPresented: $sharing,
                    trigger: {
                        WerewolfButton(variant: WerewolfButtonVariant.secondary, action: { sharing = true }) { Text("Share") }
                    }
                ) {
                    VStack(alignment: .leading, spacing: theme.spacingSm) {
                        Text("Share this project")
                        WerewolfInput(value: link, onValueChange: { link = $0 })
                        WerewolfButton(action: { sharing = false }) { Text("Done") }
                    }
                }
                WerewolfPopover(
                    isPresented: $filtering,
                    align: WerewolfOverlayAlign.end,
                    modal: true,
                    side: WerewolfOverlaySide.top,
                    trigger: {
                        WerewolfButton(variant: WerewolfButtonVariant.secondary, action: { filtering = true }) { Text("Filters") }
                    }
                ) {
                    VStack(alignment: .leading, spacing: theme.spacingSm) {
                        Text("Filter projects")
                        WerewolfButton(variant: WerewolfButtonVariant.secondary, action: { filtering = false }) { Text("Apply") }
                    }
                }
            }
        }
    }
}

// werewolf:gallery=dropdown-menu
private struct DropdownMenuGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("DropdownMenu")
            WerewolfDropdownMenu(sections: [
                WerewolfMenuSection(title: "Project", items: [
                    WerewolfMenuItem(id: "rename", label: "Rename", leadingIcon: { Image(systemName: "pencil") }) {},
                    WerewolfMenuItem(id: "move", label: "Move", disabled: true) {}
                ]),
                WerewolfMenuSection(items: [
                    WerewolfMenuItem(id: "delete", label: "Delete project", destructive: true, leadingIcon: { Image(systemName: "trash") }) {}
                ])
            ]) {
                WerewolfButton(variant: .secondary, action: {}) {
                    Text("Options")
                }
            }
        }
    }
}

// werewolf:gallery=context-menu
private struct ContextMenuGallery: View {
    @Environment(\.werewolfTheme) private var theme
    private let sections: [WerewolfMenuSection] = [
        WerewolfMenuSection(
            title: "File",
            items: [
                WerewolfMenuItem(
                    id: "rename",
                    label: "Rename",
                    leadingIcon: { Image(systemName: "pencil") },
                    action: {}
                ),
                WerewolfMenuItem(
                    id: "duplicate",
                    label: "Duplicate",
                    disabled: true,
                    action: {}
                ),
            ]
        ),
        WerewolfMenuSection(
            items: [
                WerewolfMenuItem(
                    id: "delete",
                    label: "Delete",
                    destructive: true,
                    leadingIcon: { Image(systemName: "trash") },
                    action: {}
                ),
            ]
        ),
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("ContextMenu")
            WerewolfContextMenu(sections: sections) {
                WerewolfCard {
                    Text("report.pdf")
                        .font(.system(size: theme.fontSizeSm))
                        .foregroundStyle(theme.colorTextPrimary)
                }
            }
            WerewolfContextMenu(sections: sections, disabled: true) {
                WerewolfCard {
                    Text("locked.pdf")
                        .font(.system(size: theme.fontSizeSm))
                        .foregroundStyle(theme.colorTextSecondary)
                }
            }
        }
    }
}

// werewolf:gallery=slider
private struct SliderGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var volume = 60.0
    @State private var committed = 40.0

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingLg) {
            GalleryHeading("Slider")
            WerewolfSlider(label: "Volume", value: volume, onValueChange: { volume = $0 }, variant: WerewolfSliderVariant.default)
            WerewolfSlider(label: "Brightness", defaultValue: committed, onValueCommit: { committed = $0 })
            WerewolfSlider(label: "Zoom", defaultValue: 50, step: 25, variant: WerewolfSliderVariant.steps)
            WerewolfSlider(label: "Zoom without a haptic", defaultValue: 50, step: 25, variant: WerewolfSliderVariant.steps, haptics: false)
            WerewolfSlider(label: "Disabled", defaultValue: 30)
                .disabled(true)
        }
    }
}

// werewolf:gallery=calendar
private struct CalendarGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var single: WerewolfDatePickerValue? = .single("2026-11-19")
    @State private var range: WerewolfDatePickerValue? = .range(from: "2026-11-05", to: "2026-11-10")

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingLg) {
            GalleryHeading("Calendar")
            WerewolfCalendar(
                mode: WerewolfCalendarMode.single,
                value: single,
                onValueChange: { single = $0 }
            )
            WerewolfCalendar(
                mode: WerewolfCalendarMode.range,
                value: range,
                onValueChange: { range = $0 },
                weekStartsOn: 1
            )
            WerewolfCalendar(
                minDate: "2026-11-01",
                maxDate: "2026-11-30"
            )
            .disabled(true)
        }
    }
}

// werewolf:gallery=table
private struct TableGalleryCustomer: Identifiable {
    let id: String
    let name: String
    let detail: String
    let mrr: String
    let status: String

    var badge: WerewolfBadgeVariant {
        switch status {
        case "Active": return WerewolfBadgeVariant.success
        case "Overdue": return WerewolfBadgeVariant.destructive
        default: return WerewolfBadgeVariant.warning
        }
    }
}

private struct TableGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var query = ""
    @State private var onlyActive = false
    @State private var showFilters = false
    @State private var pending = false
    @State private var picking = false
    @State private var picked = Set<String>()
    @State private var opened: TableGalleryCustomer?
    private let customers = [
        TableGalleryCustomer(id: "acme", name: "Acme Inc", detail: "Pro plan, renews 12 Dec", mrr: "$1,240", status: "Active"),
        TableGalleryCustomer(id: "globex", name: "Globex", detail: "Team plan, renews 3 Jan", mrr: "$890", status: "Overdue"),
        TableGalleryCustomer(id: "initech", name: "Initech", detail: "Team plan, trial ends in 4 days", mrr: "$0", status: "Trial"),
        TableGalleryCustomer(id: "umbrella", name: "Umbrella", detail: "Pro plan, renews 30 Nov", mrr: "$2,100", status: "Active"),
        TableGalleryCustomer(id: "hooli", name: "Hooli", detail: "Pro plan, renews 8 Dec", mrr: "$640", status: "Active"),
    ]

    private var visible: [TableGalleryCustomer] {
        customers.filter { customer in
            (query.isEmpty || customer.name.localizedCaseInsensitiveContains(query)) && (!onlyActive || customer.status == "Active")
        }
    }

    private func toggle(_ id: String, _ on: Bool) {
        if on { picked.insert(id) } else { picked.remove(id) }
    }

    private func sections(for customer: TableGalleryCustomer) -> [WerewolfMenuSection] {
        [
            WerewolfMenuSection(items: [
                WerewolfMenuItem(id: "open", label: "Open", leadingIcon: { Image(systemName: "arrow.up.right") }) { opened = customer },
                WerewolfMenuItem(id: "select", label: "Select", leadingIcon: { Image(systemName: "checkmark.circle") }) { picking = true; picked.insert(customer.id) },
            ]),
            WerewolfMenuSection(items: [
                WerewolfMenuItem(id: "delete", label: "Delete", destructive: true, leadingIcon: { Image(systemName: "trash") }) {},
            ]),
        ]
    }

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Table")
            WerewolfInput(
                value: query,
                onValueChange: { query = $0 },
                placeholder: "Search customers",
                leadingIcon: Image(systemName: "magnifyingglass"),
                leadingText: nil as WerewolfInput.WerewolfAbsentSlot?,
                size: WerewolfInputSize.sm,
                trailingIcon: nil as WerewolfInput.WerewolfAbsentSlot?,
                trailingText: nil as WerewolfInput.WerewolfAbsentSlot?
            )
            HStack(spacing: theme.spacingSm) {
                WerewolfButton(size: WerewolfButtonSize.sm, variant: WerewolfButtonVariant.secondary, action: { showFilters = true }) { Text("Filters") }
                WerewolfButton(size: WerewolfButtonSize.sm, variant: WerewolfButtonVariant.secondary, action: { picking.toggle(); picked = [] }) { Text(picking ? "Done" : "Select") }
                WerewolfButton(size: WerewolfButtonSize.sm, variant: WerewolfButtonVariant.ghost, action: { pending.toggle() }) { Text(pending ? "Stop loading" : "Reload") }
            }
            WerewolfTable(
                label: "Customers",
                pending: pending,
                isEmpty: visible.isEmpty,
                selectionMode: picking,
                empty: {
                    WerewolfEmptyState(
                        action: AnyView(WerewolfButton(size: WerewolfButtonSize.sm, variant: WerewolfButtonVariant.secondary, action: { query = ""; onlyActive = false }) { Text("Clear filters") }),
                        description: AnyView(Text("Try another search.")),
                        title: AnyView(Text("No customers found"))
                    )
                },
                selectionBar: {
                    Text("\(picked.count) selected")
                    WerewolfButton(size: WerewolfButtonSize.sm, variant: WerewolfButtonVariant.secondary, action: { picked = Set(visible.map { $0.id }) }) { Text("Select all") }
                    WerewolfButton(size: WerewolfButtonSize.sm, variant: WerewolfButtonVariant.ghost, action: { picked = [] }) { Text("Clear") }
                }
            ) {
                WerewolfList(label: "Customers", variant: WerewolfListVariant.cards, selectionMode: picking) {
                    ForEach(visible) { customer in
                        WerewolfContextMenu(sections: sections(for: customer)) {
                            WerewolfListItem(
                                action: { opened = customer },
                                chevron: true,
                                onSelectedChange: { on in toggle(customer.id, on) },
                                selected: picked.contains(customer.id),
                                supporting: AnyView(Text(customer.detail)),
                                trailing: AnyView(
                                    HStack(spacing: theme.spacingSm) {
                                        Text(customer.mrr).monospacedDigit()
                                        WerewolfBadge(variant: customer.badge) { Text(customer.status) }
                                        WerewolfDropdownMenu(sections: sections(for: customer)) {
                                            WerewolfButton(iconOnly: true, accessibilityLabel: "More for \(customer.name)", shape: WerewolfButtonShape.circle, size: WerewolfButtonSize.sm, variant: WerewolfButtonVariant.ghost, action: {}) {
                                                Image(systemName: "ellipsis")
                                            }
                                        }
                                    }
                                )
                            ) { Text(customer.name) }
                        }
                    }
                }
            }
            .frame(height: theme.sizePanelSm)
            WerewolfSheet(isPresented: $showFilters, title: "Filters", footer: AnyView(WerewolfButton(action: { showFilters = false }) { Text("Done") }), size: WerewolfSheetSize.sm) {
                WerewolfSwitch(isOn: $onlyActive, label: Text("Active customers only"))
            }
            WerewolfSheet(isPresented: Binding(get: { opened != nil }, set: { if !$0 { opened = nil } }), title: opened?.name ?? "Customer", description: AnyView(Text(opened?.detail ?? "")), size: WerewolfSheetSize.md) {
                Text("\(opened?.status ?? ""), \(opened?.mrr ?? "") a month")
            }
        }
    }
}

// werewolf:gallery=carousel
private struct CarouselGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var index: Int = 0
    private let slides = ["Coast", "Ridge", "Lake", "Cabin"]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Carousel")
            WerewolfCarousel(count: slides.count, label: "Places", index: index, onIndexChange: { index = $0 }) { slideIndex in
                ZStack {
                    theme.colorBackgroundRaised
                    Text(slides[slideIndex])
                        .foregroundStyle(theme.colorTextPrimary)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            .frame(height: theme.sizePanelSm)
            WerewolfCarousel(count: 3, label: "Looping places", loop: true) { slideIndex in
                ZStack {
                    theme.colorBackgroundSurface
                    Text(slides[slideIndex])
                        .foregroundStyle(theme.colorTextPrimary)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            .frame(height: theme.sizePanelSm)
            Text("Slide \(index + 1) of \(slides.count)")
        }
    }
}

// werewolf:gallery=image
private struct ImageGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Image")
            WerewolfImage(alt: "Waves breaking against coastal rocks at dusk", ratio: .ratio16x9) {
                theme.colorAccentMuted
            }
            WerewolfImage(alt: "Handmade ceramics", radius: .full, ratio: .ratio1x1) {
                theme.colorBackgroundBlue
            }
            .frame(width: theme.spacing5xl)
        }
    }
}

// werewolf:gallery=rating
private struct RatingGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var rating = 3

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Rating")
            WerewolfRating(value: rating, onValueChange: { rating = $0 }, size: WerewolfRatingSize.sm, label: "Small rating")
            WerewolfRating(value: rating, onValueChange: { rating = $0 }, size: WerewolfRatingSize.md, label: "Your rating")
            WerewolfRating(value: 4, size: WerewolfRatingSize.lg, readOnly: true)
        }
    }
}

// werewolf:gallery=color-picker
private struct ColorPickerGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var accent = "#7c5cff"

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("ColorPicker")
            WerewolfColorPicker(label: "Accent color", value: accent, onValueChange: { accent = $0 }, variant: WerewolfColorPickerVariant.input, size: WerewolfColorPickerSize.sm)
            WerewolfColorPicker(label: "Medium color", value: accent, onValueChange: { accent = $0 }, variant: WerewolfColorPickerVariant.swatch, size: WerewolfColorPickerSize.md)
            WerewolfColorPicker(label: "Large color", value: accent, onValueChange: { accent = $0 }, variant: WerewolfColorPickerVariant.input, size: WerewolfColorPickerSize.lg)
            WerewolfColorPicker(label: "XL color", value: accent, onValueChange: { accent = $0 }, variant: WerewolfColorPickerVariant.swatch, size: WerewolfColorPickerSize.xl)
            WerewolfColorPicker(label: "Inline color", value: accent, onValueChange: { accent = $0 }, variant: WerewolfColorPickerVariant.inline, swatches: ["#d93a3a", "#2a9d5c", "#7c5cff"])
        }
    }
}

// werewolf:gallery=tokenizer
private struct TokenizerGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var tags = ["design", "tokens"]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Tokenizer")
            WerewolfTokenizer(label: "Small tags", value: tags, onValueChange: { tags = $0 }, placeholder: "Add a tag", size: WerewolfTokenizerSize.sm)
            WerewolfTokenizer(label: "Tags", value: tags, onValueChange: { tags = $0 }, placeholder: "Add a tag", size: WerewolfTokenizerSize.md)
            WerewolfTokenizer(label: "Large tags", value: tags, onValueChange: { tags = $0 }, placeholder: "Add a tag", size: WerewolfTokenizerSize.lg)
            WerewolfTokenizer(label: "XL tags", value: tags, onValueChange: { tags = $0 }, placeholder: "Add a tag", size: WerewolfTokenizerSize.xl)
        }
    }
}

// werewolf:gallery=breadcrumb
private struct BreadcrumbGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Breadcrumb")
            WerewolfBreadcrumb(items: [
                WerewolfBreadcrumbItem(label: "Projects", onPress: {}),
                WerewolfBreadcrumbItem(label: "Werewolf", onPress: {}),
                WerewolfBreadcrumbItem(label: "Settings")
            ])
        }
    }
}

// werewolf:gallery=pagination
private struct PaginationGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var page = 4

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Pagination")
            WerewolfPagination(page: page, pageCount: 10, onPageChange: { page = $0 })
        }
    }
}

// werewolf:gallery=sortable-list
private struct SortableListGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("SortableList")
            WerewolfSortableList(
                label: "Dashboard widgets",
                items: [
                    WerewolfSortableItem(value: "revenue", label: "Revenue"),
                    WerewolfSortableItem(value: "signups", label: "Sign-ups"),
                    WerewolfSortableItem(value: "churn", label: "Churn", disabled: true)
                ],
                size: WerewolfSortableListSize.md
            )
            WerewolfSortableList(
                label: "Compact widgets",
                items: [
                    WerewolfSortableItem(value: "a", label: "Alpha"),
                    WerewolfSortableItem(value: "b", label: "Beta")
                ],
                size: WerewolfSortableListSize.sm
            )
        }
    }
}

// werewolf:gallery=chart
private struct ChartGallery: View {
    @Environment(\.werewolfTheme) private var theme

    private let rows = [
        WerewolfChartRow(id: "mon", label: "Mon", values: ["views": 120, "visits": 84]),
        WerewolfChartRow(id: "tue", label: "Tue", values: ["views": 180, "visits": 112]),
        WerewolfChartRow(id: "wed", label: "Wed", values: ["views": 150, "visits": 96]),
        WerewolfChartRow(id: "thu", label: "Thu", values: ["views": 210, "visits": 140])
    ]
    private let series = [
        WerewolfChartSeries(id: "views", label: "Views"),
        WerewolfChartSeries(id: "visits", label: "Visits")
    ]
    private let parts = [
        WerewolfChartItem(id: "direct", label: "Direct", value: 420),
        WerewolfChartItem(id: "search", label: "Search", value: 310),
        WerewolfChartItem(id: "other", label: "Other", value: 120, role: .other)
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingMd) {
            GalleryHeading("Chart")
            WerewolfChart(type: .line, label: "Weekly activity", data: .rows(rows, series: series))
            WerewolfChart(type: .area, label: "Audience over time", data: .rows(rows, series: series), stack: .normal)
            WerewolfChart(type: .bar, label: "Grouped activity", data: .rows(rows, series: series))
            WerewolfChart(type: .sparkline, label: "Views this week", data: .rows(rows, series: [WerewolfChartSeries(id: "views", label: "Views")]))
            WerewolfChart(type: .composition, label: "Traffic sources", data: .parts(parts))
            WerewolfChart(type: .donut, label: "Traffic share", data: .parts(parts))
        }
    }
}

// werewolf:gallery=message-bubble
private struct MessageBubbleGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("MessageBubble")
            WerewolfMessageBubble(
                variant: WerewolfMessageBubbleVariant.default,
                author: AnyView(Text("Linh Tran")),
                avatar: AnyView(WerewolfAvatar(alt: "", color: .blue) { Text("LT") }),
                time: AnyView(Text("10:41")),
                forwarded: true,
                reactions: [WerewolfMessageReaction(emoji: "👍", count: 2, reacted: true)],
                onReactionToggle: { _ in }
            ) {
                Text("Can you send the brief before the call?")
            }
            WerewolfMessageBubble(
                avatar: AnyView(WerewolfAvatar(alt: "", color: .blue) { Text("LT") }),
                grouped: true
            ) {
                Text("One question about the timeline.")
            }
            WerewolfMessageBubble(
                side: .end,
                variant: WerewolfMessageBubbleVariant.accent,
                time: AnyView(Text("10:42")),
                status: .read,
                edited: true,
                pinned: true
            ) {
                Text("Sure, sending it now.")
            }
            WerewolfMessageBubble(
                side: .end,
                variant: WerewolfMessageBubbleVariant.accent,
                time: AnyView(Text("10:43")),
                status: .failed,
                onRetry: {}
            ) {
                Text("See you at 3.")
            }
            WerewolfMessageBubble(
                variant: WerewolfMessageBubbleVariant.plain,
                author: AnyView(Text("Assistant"))
            ) {
                Text("The report covers three regions.")
            }
        }
    }
}

// werewolf:gallery=attachment-preview
private struct AttachmentPreviewGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingMd) {
            GalleryHeading("AttachmentPreview")
            WerewolfAttachmentPreview(name: "brief.pdf", type: "application/pdf", sizeLabel: "482 KB", onRemove: {})
            WerewolfAttachmentPreview(name: "photo.jpg", type: "image/jpeg", progress: 40, onRemove: {})
            WerewolfAttachmentPreview(name: "recording.mov", type: "video/quicktime", error: "File is larger than 25 MB", onRemove: {})
            WerewolfAttachmentPreview(name: "invoice-0042.pdf", type: "application/pdf", sizeLabel: "96 KB", action: {})
        }
    }
}

// werewolf:gallery=conversation-list
private struct ConversationListGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("ConversationList")
            WerewolfConversationList(label: "Conversations") {
                WerewolfConversationListItem(
                    active: true,
                    avatar: AnyView(WerewolfAvatar(alt: "", color: .blue, size: .lg) { Text("LT") }),
                    preview: AnyView(Text("Got it, thanks!")),
                    time: AnyView(Text("10:44")),
                    action: {}
                ) { Text("Linh Tran") }
                WerewolfConversationListItem(
                    avatar: AnyView(WerewolfAvatar(alt: "", color: .purple, size: .lg) { Text("DT") }),
                    time: AnyView(Text("09:12")),
                    typing: true,
                    typingLabel: "Minh is typing",
                    unread: 3,
                    action: {},
                    trailingActions: [WerewolfListAction(label: "Archive", action: {}, icon: { Image(systemName: "archivebox") })]
                ) { Text("Design team") }
                WerewolfConversationListItem(
                    preview: AnyView(Text("Here is a shorter version.")),
                    time: AnyView(Text("Yesterday")),
                    unreadDot: true,
                    action: {}
                ) { Text("Onboarding email draft") }
            }
        }
    }
}

// werewolf:gallery=emoji-picker
private struct EmojiPickerGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var pickedEmoji: String = "👍"

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingMd) {
            GalleryHeading("EmojiPicker")
            WerewolfEmojiPicker(
                onEmojiSelect: { emoji in pickedEmoji = emoji },
                frequent: ["👍", "❤️", "😂", "🎉", "🙏", "🔥"]
            )
            .frame(height: theme.sizeElementXl * 6)
            Text("Picked: \(pickedEmoji)")
                .font(.system(size: theme.fontSizeSm))
                .foregroundStyle(theme.colorTextSecondary)
        }
    }
}

// werewolf:gallery=message-list
private struct MessageListGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("MessageList")
            WerewolfMessageList(
                label: "Messages with Linh",
                typing: true,
                typingUsers: [WerewolfMessageListTypingUser(name: "Linh", avatar: AnyView(WerewolfAvatar(alt: "", color: .blue, size: .sm) { Text("LT") }))]
            ) {
                WerewolfSeparator(label: AnyView(Text("Today")))
                WerewolfMessageBubble(
                    author: AnyView(Text("Linh Tran")),
                    avatar: AnyView(WerewolfAvatar(alt: "", color: .blue) { Text("LT") }),
                    time: AnyView(Text("10:41"))
                ) {
                    Text("Can you send the brief before the call?")
                }
                WerewolfMessageBubble(
                    side: .end,
                    variant: .accent,
                    time: AnyView(Text("10:42")),
                    status: .read
                ) {
                    Text("Sure, sending it now.")
                }
            }
            .frame(height: theme.sizeElementXl * 6)
        }
    }
}

// werewolf:gallery=composer
private struct ComposerGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.werewolfIcons) private var werewolfIcons
    @State private var draft = ""
    @State private var replyTo: WerewolfComposerReply? = WerewolfComposerReply(author: "Linh Tran", text: "See you at 3?")

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingMd) {
            GalleryHeading("Composer")
            WerewolfComposer(
                label: "Message",
                value: draft,
                onValueChange: { draft = $0 },
                onSubmit: { _ in draft = "" },
                placeholder: "Write a message",
                actions: AnyView(
                    WerewolfButton(iconOnly: true, accessibilityLabel: "Attach", size: .sm, variant: .ghost, action: {}) {
                        werewolfIcons.plus
                            .resizable()
                            .scaledToFit()
                            .frame(width: theme.sizeIconSm, height: theme.sizeIconSm)
                    }
                ),
                replyTo: replyTo,
                onCancelReply: { replyTo = nil }
            )
            WerewolfComposer(
                label: "Message",
                placeholder: "Ask anything",
                pending: true,
                onStop: {}
            )
        }
    }
}

// werewolf:gallery=message-actions
private struct MessageActionsGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var lastAction: String = "Long press the bubble"
    @State private var pinned: Bool = false

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingMd) {
            GalleryHeading("MessageActions")
            WerewolfMessageActions(
                onReact: { emoji in lastAction = "Reacted \(emoji)" },
                onReply: { lastAction = "Reply" },
                onForward: { lastAction = "Forward" },
                pinned: pinned,
                onPinnedChange: { next in
                    pinned = next
                    lastAction = next ? "Pinned" : "Unpinned"
                },
                onSelect: { lastAction = "Select" },
                sections: [
                    WerewolfMenuSection(items: [
                        WerewolfMenuItem(id: "copy", label: "Copy text", action: { lastAction = "Copied" }),
                        WerewolfMenuItem(id: "delete", label: "Delete", destructive: true, action: { lastAction = "Deleted" })
                    ])
                ]
            ) {
                WerewolfMessageBubble(side: .start, time: AnyView(Text("10:24")), pinned: pinned) {
                    Text("Long press or use VoiceOver actions.")
                }
            }
            Text(lastAction)
                .font(.system(size: theme.fontSizeSm))
                .foregroundStyle(theme.colorTextSecondary)
        }
    }
}

// werewolf:gallery=collapsible
private struct CollapsibleGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.werewolfIcons) private var icons

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingMd) {
            GalleryHeading("Collapsible")
            WerewolfCollapsible(defaultOpen: true) { isOpen in
                Text("Thought for 4s")
                icons.chevronDown
                    .resizable()
                    .scaledToFit()
                    .frame(width: theme.sizeIconMd, height: theme.sizeIconMd)
                    .rotationEffect(.degrees(isOpen ? 180 : 0))
            } content: {
                Text("Checked token contrast pairs across both light and dark themes.")
            }
            WerewolfCollapsible(disabled: true) { _ in
                Text("Disabled section")
            } content: {
                Text("Hidden body")
            }
        }
    }
}

// werewolf:gallery=copy-button
private struct CopyButtonGallery: View {
    @Environment(\.werewolfTheme) private var theme
    private let variants: [WerewolfCopyButtonVariant] = [
        WerewolfCopyButtonVariant.ghost,
        WerewolfCopyButtonVariant.secondary,
        WerewolfCopyButtonVariant.soft,
    ]
    private let sizes: [WerewolfCopyButtonSize] = [
        WerewolfCopyButtonSize.sm,
        WerewolfCopyButtonSize.md,
        WerewolfCopyButtonSize.lg,
        WerewolfCopyButtonSize.xl,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("CopyButton")
            ForEach(variants, id: \.self) { variant in
                HStack(spacing: theme.spacingSm) {
                    ForEach(sizes, id: \.self) { size in
                        WerewolfCopyButton(
                            value: "npx werewolf-ui add copy-button",
                            label: "Copy",
                            variant: variant,
                            size: size
                        )
                    }
                }
            }
            WerewolfCopyButton(
                value: "https://www.werewolf-ui.dev",
                label: "Copy link",
                copiedLabel: "Link copied",
                variant: WerewolfCopyButtonVariant.secondary,
                size: WerewolfCopyButtonSize.md,
                iconOnly: false
            )
            WerewolfCopyButton(
                value: "disabled",
                variant: WerewolfCopyButtonVariant.secondary,
                size: WerewolfCopyButtonSize.md,
                iconOnly: false,
                disabled: true
            )
        }
    }
}

// werewolf:gallery=tool-call
private struct ToolCallGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("ToolCall")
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
        }
    }
}

// werewolf:gallery=citation
private struct CitationGallery: View {
    @Environment(\.werewolfTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Citation")
            HStack(spacing: theme.spacingSm) {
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
}

// werewolf:gallery=toolbar
private struct ToolbarGallery: View {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.werewolfIcons) private var icons

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Toolbar")
            WerewolfToolbar(orientation: .horizontal, accessibilityLabel: "Text formatting") {
                WerewolfToolbarGroup(accessibilityLabel: "Marks") {
                    WerewolfButton(size: .sm, variant: .ghost, action: {}) { Text("B") }
                    WerewolfButton(size: .sm, variant: .ghost, action: {}) { Text("I") }
                    WerewolfButton(size: .sm, variant: .ghost, action: {}) { Text("U") }
                }
                WerewolfToolbarSeparator()
                WerewolfButton(iconOnly: true, accessibilityLabel: "Undo", size: .sm, variant: .ghost, action: {}) {
                    icons.arrowBackUp.resizable().scaledToFit().frame(width: theme.sizeIconMd, height: theme.sizeIconMd)
                }
                WerewolfButton(iconOnly: true, accessibilityLabel: "Redo", size: .sm, variant: .ghost, action: {}) {
                    icons.arrowForwardUp.resizable().scaledToFit().frame(width: theme.sizeIconMd, height: theme.sizeIconMd)
                }
            }
            WerewolfToolbar(orientation: .vertical, accessibilityLabel: "Tools") {
                WerewolfButton(size: .sm, variant: .ghost, action: {}) { Text("Select") }
                WerewolfToolbarSeparator()
                WerewolfButton(size: .sm, variant: .ghost, action: {}) { Text("Pen") }
            }
        }
    }
}

// werewolf:gallery=logo
private struct LogoGallery: View {
    @Environment(\.werewolfTheme) private var theme
    private let sizes: [WerewolfLogoSize] = [
        WerewolfLogoSize.sm,
        WerewolfLogoSize.md,
        WerewolfLogoSize.lg,
        WerewolfLogoSize.xl,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("Logo")
            HStack(spacing: theme.spacingMd) {
                ForEach(sizes, id: \.self) { size in
                    WerewolfLogo(name: .werewolf, size: size, label: "Werewolf")
                }
            }
            HStack(spacing: theme.spacingMd) {
                WerewolfLogo(name: .google, size: WerewolfLogoSize.lg, label: "Google")
                WerewolfLogo(name: .gemini, size: WerewolfLogoSize.lg, label: "Gemini")
                WerewolfLogo(name: .instagram, size: WerewolfLogoSize.lg, label: "Instagram")
                WerewolfLogo(name: .chrome, size: WerewolfLogoSize.lg, label: "Chrome")
                WerewolfLogo(name: .github, size: WerewolfLogoSize.lg, label: "GitHub")
                WerewolfLogo(name: .claude, size: WerewolfLogoSize.lg, colored: false, label: "Claude")
            }
            HStack(spacing: theme.spacingMd) {
                WerewolfLogo(country: .vn, size: WerewolfLogoSize.lg, label: "Vietnam")
                WerewolfLogo(country: .us, size: WerewolfLogoSize.lg, label: "United States")
                WerewolfLogo(country: .jp, size: WerewolfLogoSize.lg, label: "Japan")
                WerewolfLogo(country: .de, size: WerewolfLogoSize.lg, label: "Germany")
                WerewolfLogo(country: .ch, size: WerewolfLogoSize.lg, label: "Switzerland")
            }
        }
    }
}

// werewolf:gallery=phone-input
private struct PhoneInputGallery: View {
    @Environment(\.werewolfTheme) private var theme
    private let sizes: [WerewolfPhoneInputSize] = [
        WerewolfPhoneInputSize.sm,
        WerewolfPhoneInputSize.md,
        WerewolfPhoneInputSize.lg,
        WerewolfPhoneInputSize.xl,
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: theme.spacingSm) {
            GalleryHeading("PhoneInput")
            ForEach(sizes, id: \.self) { size in
                WerewolfPhoneInput(
                    defaultCountry: "US",
                    size: size,
                    placeholder: "(415) 555-0192",
                    accessibilityLabel: "Phone number"
                )
            }
            WerewolfPhoneInput(
                defaultValue: "901 234 567",
                defaultCountry: "VN",
                countries: ["VN", "SG", "TH", "JP", "US"],
                size: WerewolfPhoneInputSize.md,
                accessibilityLabel: "Delivery phone"
            )
            WerewolfPhoneInput(
                defaultValue: "123",
                defaultCountry: "US",
                invalid: true,
                accessibilityLabel: "Invalid phone"
            )
            WerewolfPhoneInput(
                defaultValue: "555-0100",
                defaultCountry: "US",
                disabled: true,
                accessibilityLabel: "Disabled phone"
            )
        }
    }
}
