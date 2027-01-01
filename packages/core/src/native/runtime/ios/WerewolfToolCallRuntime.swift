// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfToolCallLabels: Hashable, Sendable {
    public var input: String
    public var output: String
    public var running: String
    public var success: String
    public var error: String

    public init(
        input: String = WerewolfStrings.default.toolCallInput,
        output: String = WerewolfStrings.default.toolCallOutput,
        running: String = WerewolfStrings.default.toolCallRunning,
        success: String = WerewolfStrings.default.toolCallSuccess,
        error: String = WerewolfStrings.default.toolCallError
    ) {
        self.input = input
        self.output = output
        self.running = running
        self.success = success
        self.error = error
    }

    public init(strings: WerewolfStrings) {
        self.init(
            input: strings.toolCallInput,
            output: strings.toolCallOutput,
            running: strings.toolCallRunning,
            success: strings.toolCallSuccess,
            error: strings.toolCallError
        )
    }
}

enum WerewolfToolCallKind {
    case running
    case success
    case error
}

struct WerewolfToolCallStyle {
    var rootBackgroundColor: Color
    var rootBorderColor: Color
    var rootBorderWidth: CGFloat
    var rootRadius: CGFloat
    var rootTextColor: Color
    var headerMinHeight: CGFloat
    var headerPaddingInline: CGFloat
    var headerPaddingBlock: CGFloat
    var headerGap: CGFloat
    var headerRadius: CGFloat
    var headerHoverOverlay: Color
    var headerPressedOverlay: Color
    var headerTransitionDuration: TimeInterval
    var headerTransitionEasing: WerewolfEasing
    var statusColor: Color
    var titleFontSize: CGFloat
    var titleFontWeight: Double
    var titleColor: Color
    var toolFontSize: CGFloat
    var toolColor: Color
    var durationFontSize: CGFloat
    var durationColor: Color
    var chevronColor: Color
    var chevronTransitionDuration: TimeInterval
    var chevronTransitionEasing: WerewolfEasing
    var contentFontSize: CGFloat
    var contentColor: Color
    var contentTransitionDuration: TimeInterval
    var contentTransitionEasing: WerewolfEasing
    var bodyPadding: CGFloat
    var bodyGap: CGFloat
    var bodyBorderTopWidth: CGFloat
    var bodyBorderColor: Color
    var labelFontSize: CGFloat
    var labelFontWeight: Double
    var labelColor: Color
    var payloadRadius: CGFloat
    var payloadBorderWidth: CGFloat
    var payloadBorderColor: Color
    var payloadBackgroundColor: Color
    var payloadPaddingInline: CGFloat
    var payloadPaddingBlock: CGFloat
    var payloadFontSize: CGFloat
    var payloadTextColor: Color
    var outputPayloadBorderColor: Color
    var outputPayloadBackgroundColor: Color
    var outputPayloadTextColor: Color
    var focusRingColor: Color
    var focusRingWidth: CGFloat
    var focusRingOffset: CGFloat
}

private struct WerewolfToolCallHeaderButtonStyle: ButtonStyle {
    @Environment(\.werewolfTheme) private var t

    let isOpen: Bool
    let isHovered: Bool
    let isFocused: Bool
    let style: WerewolfToolCallStyle

    func makeBody(configuration: Configuration) -> some View {
        let shape = WerewolfRoundedRectangle(cornerRadius: style.headerRadius, theme: t)
        let isPressed = configuration.isPressed
        let overlayColor: Color = isPressed ? style.headerPressedOverlay : (isHovered ? style.headerHoverOverlay : .clear)
        let overlayActive = isPressed || isHovered

        configuration.label
            .padding(.horizontal, style.headerPaddingInline)
            .padding(.vertical, style.headerPaddingBlock)
            .frame(maxWidth: .infinity, minHeight: style.headerMinHeight, alignment: .leading)
            .contentShape(Rectangle())
            .werewolfOverlay(overlayColor, in: shape, active: overlayActive)
            .werewolfFocusRing(isFocused, in: shape, inside: true)
            .werewolfHitArea()
    }
}

struct WerewolfToolCallView<Content: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var icons
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @FocusState private var isFocused: Bool
    @State private var storedOpen: Bool
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    private let title: String
    private let tool: String?
    private let kind: WerewolfToolCallKind
    private let duration: String?
    private let input: String?
    private let output: String?
    private let hasContent: Bool
    private let open: Bool?
    private let onOpenChange: ((Bool) -> Void)?
    private let labels: WerewolfToolCallLabels
    private let style: WerewolfToolCallStyle
    private let content: Content

    init(
        title: String,
        tool: String?,
        kind: WerewolfToolCallKind,
        duration: String?,
        input: String?,
        output: String?,
        hasContent: Bool,
        open: Bool?,
        defaultOpen: Bool,
        onOpenChange: ((Bool) -> Void)?,
        labels: WerewolfToolCallLabels,
        style: WerewolfToolCallStyle,
        @ViewBuilder content: () -> Content
    ) {
        self.title = title
        self.tool = tool
        self.kind = kind
        self.duration = duration
        self.input = input
        self.output = output
        self.hasContent = hasContent
        self.open = open
        self._storedOpen = State(initialValue: defaultOpen)
        self.onOpenChange = onOpenChange
        self.labels = labels
        self.style = style
        self.content = content()
    }

    private var expandable: Bool {
        input != nil || output != nil || hasContent
    }

    private var isOpen: Bool {
        expandable && (open ?? storedOpen)
    }

    private var statusWord: String {
        switch kind {
        case .running: return labels.running
        case .success: return labels.success
        case .error: return labels.error
        }
    }

    private var headerAccessibilityLabel: String {
        var parts = [statusWord, title]
        if let tool, !tool.isEmpty { parts.append(tool) }
        if let duration, !duration.isEmpty { parts.append(duration) }
        return parts.joined(separator: ", ")
    }

    private var chevronDegrees: Double {
        guard isOpen else { return 0 }
        return layoutDirection == .rightToLeft ? -90 : 90
    }

    private func toggle() {
        guard expandable else { return }
        let next = !isOpen
        let anim = isOpen
            ? motion.exitAnimation(duration: style.contentTransitionDuration, theme: t)
            : motion.animation(style.contentTransitionEasing, duration: style.contentTransitionDuration)
        withAnimation(anim) {
            if open == nil {
                storedOpen = next
            }
            onOpenChange?(next)
        }
    }

    @ViewBuilder
    private var statusMark: some View {
        switch kind {
        case .running:
            WerewolfSpinnerArc(size: t.sizeIconMd)
                .foregroundStyle(style.statusColor)
        case .success:
            icons.circleCheck
                .resizable()
                .scaledToFit()
                .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                .foregroundStyle(style.statusColor)
                .accessibilityHidden(true)
        case .error:
            icons.alertTriangle
                .resizable()
                .scaledToFit()
                .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                .foregroundStyle(style.statusColor)
                .accessibilityHidden(true)
        }
    }

    @ViewBuilder
    private var headerRow: some View {
        let chevronAnim = motion.animation(style.chevronTransitionEasing, duration: style.chevronTransitionDuration)
        HStack(alignment: .center, spacing: style.headerGap) {
            statusMark
            Group {
                if dynamicTypeSize.isAccessibilitySize {
                    VStack(alignment: .leading, spacing: t.spacing2xs) {
                        Text(title)
                            .werewolfFont(.sans, size: style.titleFontSize, weight: WerewolfFonts.weight(forToken: style.titleFontWeight))
                            .foregroundStyle(style.titleColor)
                            .fixedSize(horizontal: false, vertical: true)
                        if let tool, !tool.isEmpty {
                            Text(tool)
                                .werewolfFont(.mono, size: style.toolFontSize, weight: .regular)
                                .foregroundStyle(style.toolColor)
                                .lineLimit(1)
                                .truncationMode(.tail)
                        }
                    }
                } else {
                    HStack(alignment: .firstTextBaseline, spacing: style.headerGap) {
                        Text(title)
                            .werewolfFont(.sans, size: style.titleFontSize, weight: WerewolfFonts.weight(forToken: style.titleFontWeight))
                            .foregroundStyle(style.titleColor)
                            .fixedSize(horizontal: false, vertical: true)
                            .layoutPriority(1)
                        if let tool, !tool.isEmpty {
                            Text(tool)
                                .werewolfFont(.mono, size: style.toolFontSize, weight: .regular)
                                .foregroundStyle(style.toolColor)
                                .lineLimit(1)
                                .truncationMode(.tail)
                        }
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            if duration != nil || expandable {
                HStack(alignment: .center, spacing: style.headerGap) {
                    if let duration, !duration.isEmpty {
                        Text(duration)
                            .monospacedDigit()
                            .werewolfFont(.mono, size: style.durationFontSize, weight: .regular)
                            .foregroundStyle(style.durationColor)
                            .fixedSize(horizontal: true, vertical: false)
                    }
                    if expandable {
                        icons.chevronEnd
                            .resizable()
                            .scaledToFit()
                            .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                            .foregroundStyle(style.chevronColor)
                            .rotationEffect(.degrees(chevronDegrees))
                            .animation(chevronAnim, value: isOpen)
                            .accessibilityHidden(true)
                    }
                }
                .layoutPriority(1)
            }
        }
    }

    @ViewBuilder
    private func payloadSection(label: String, text: String, bg: Color, border: Color, fg: Color) -> some View {
        let payloadShape = WerewolfRoundedRectangle(cornerRadius: style.payloadRadius, theme: t)
        VStack(alignment: .leading, spacing: t.spacingXs) {
            Text(label)
                .werewolfFont(.sans, size: style.labelFontSize, weight: WerewolfFonts.weight(forToken: style.labelFontWeight))
                .foregroundStyle(style.labelColor)
            Text(text)
                .werewolfFont(.mono, size: style.payloadFontSize, weight: .regular)
                .foregroundStyle(fg)
                .frame(maxWidth: .infinity, alignment: .leading)
                .fixedSize(horizontal: false, vertical: true)
                .padding(.horizontal, style.payloadPaddingInline)
                .padding(.vertical, style.payloadPaddingBlock)
                .background(payloadShape.fill(bg))
                .overlay(payloadShape.strokeBorder(border, lineWidth: style.payloadBorderWidth))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    var body: some View {
        let rootShape = WerewolfRoundedRectangle(cornerRadius: style.rootRadius, theme: t)
        VStack(alignment: .leading, spacing: 0) {
            if expandable {
                Button(action: toggle) {
                    headerRow
                }
                .buttonStyle(
                    WerewolfToolCallHeaderButtonStyle(
                        isOpen: isOpen,
                        isHovered: isHovered,
                        isFocused: isFocused,
                        style: style
                    )
                )
                .onHover { isHovered = $0 }
                .focused($isFocused)
                .accessibilityElement(children: .ignore)
                .accessibilityAddTraits(.isButton)
                .accessibilityLabel(Text(headerAccessibilityLabel))
                .accessibilityValue(Text(isOpen ? strings.expanded : strings.collapsed))
            } else {
                headerRow
                    .padding(.horizontal, style.headerPaddingInline)
                    .padding(.vertical, style.headerPaddingBlock)
                    .frame(maxWidth: .infinity, minHeight: style.headerMinHeight, alignment: .leading)
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(Text(headerAccessibilityLabel))
            }

            if isOpen {
                VStack(alignment: .leading, spacing: 0) {
                    Rectangle()
                        .fill(style.bodyBorderColor)
                        .frame(height: style.bodyBorderTopWidth)
                        .accessibilityHidden(true)
                    VStack(alignment: .leading, spacing: style.bodyGap) {
                        if let input {
                            payloadSection(
                                label: labels.input,
                                text: input,
                                bg: style.payloadBackgroundColor,
                                border: style.payloadBorderColor,
                                fg: style.payloadTextColor
                            )
                        }
                        if let output {
                            payloadSection(
                                label: labels.output,
                                text: output,
                                bg: style.outputPayloadBackgroundColor,
                                border: style.outputPayloadBorderColor,
                                fg: style.outputPayloadTextColor
                            )
                        }
                        if hasContent {
                            content
                                .werewolfFont(.sans, size: style.contentFontSize, weight: .regular)
                                .foregroundStyle(style.contentColor)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                    }
                    .padding(style.bodyPadding)
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .clipped()
                .transition(motion.reduced ? .opacity : .opacity.combined(with: .move(edge: .top)))
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(rootShape.fill(style.rootBackgroundColor))
        .clipShape(rootShape)
        .overlay(rootShape.strokeBorder(style.rootBorderColor, lineWidth: style.rootBorderWidth))
    }
}
