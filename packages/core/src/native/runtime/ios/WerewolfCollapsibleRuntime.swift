// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

struct WerewolfCollapsibleStyle {
    var triggerMinHeight: CGFloat
    var triggerPaddingInline: CGFloat
    var triggerPaddingBlock: CGFloat
    var triggerGap: CGFloat
    var triggerRadius: CGFloat
    var triggerFontSize: CGFloat
    var triggerFontWeight: Double
    var triggerColor: Color
    var triggerDisabledColor: Color
    var triggerHoverOverlay: Color
    var triggerPressedOverlay: Color
    var triggerScalePressed: CGFloat
    var triggerTransitionDuration: TimeInterval
    var triggerTransitionEasing: WerewolfEasing
    var iconColor: Color
    var iconDisabledColor: Color
    var focusRingColor: Color
    var focusRingWidth: CGFloat
    var focusRingOffset: CGFloat
    var contentFontSize: CGFloat
    var contentColor: Color
    var contentTransitionDuration: TimeInterval
    var contentTransitionEasing: WerewolfEasing
    var bodyPaddingBlock: CGFloat
}

private struct WerewolfCollapsibleTriggerButtonStyle: ButtonStyle {
    @Environment(\.werewolfTheme) private var t
    private let motion = WerewolfMotion()

    let isDisabled: Bool
    let isHovered: Bool
    let isFocused: Bool
    let style: WerewolfCollapsibleStyle

    func makeBody(configuration: Configuration) -> some View {
        let shape = WerewolfRoundedRectangle(cornerRadius: style.triggerRadius, theme: t)
        let isPressed = configuration.isPressed && !isDisabled
        let overlayColor: Color = isPressed ? style.triggerPressedOverlay : (isHovered && !isDisabled ? style.triggerHoverOverlay : .clear)
        let overlayActive = !isDisabled && (isPressed || isHovered)

        configuration.label
            .werewolfFont(.sans, size: style.triggerFontSize, weight: WerewolfFonts.weight(forToken: style.triggerFontWeight))
            .foregroundStyle(isDisabled ? style.triggerDisabledColor : style.triggerColor)
            .tint(isDisabled ? style.iconDisabledColor : style.iconColor)
            .padding(.horizontal, style.triggerPaddingInline)
            .padding(.vertical, style.triggerPaddingBlock)
            .frame(minHeight: style.triggerMinHeight)
            .contentShape(shape)
            .werewolfOverlay(overlayColor, in: shape, active: overlayActive)
            .scaleEffect(isPressed && !motion.reduced ? style.triggerScalePressed : 1)
            .animation(motion.animation(style.triggerTransitionEasing, duration: style.triggerTransitionDuration), value: isPressed)
            .werewolfFocusRing(isFocused && !isDisabled ? style.focusRingColor : nil, in: shape)
            .werewolfHitArea()
    }
}

struct WerewolfCollapsibleView<TriggerContent: View, ContentContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.isEnabled) private var isEnabled
    @FocusState private var isFocused: Bool
    @State private var storedOpen: Bool
    @State private var isHovered = false
    private let motion = WerewolfMotion()

    private let open: Bool?
    private let onOpenChange: ((Bool) -> Void)?
    private let disabled: Bool
    private let style: WerewolfCollapsibleStyle
    private let trigger: (Bool) -> TriggerContent
    private let content: ContentContent

    init(
        open: Bool?,
        defaultOpen: Bool,
        onOpenChange: ((Bool) -> Void)?,
        disabled: Bool,
        style: WerewolfCollapsibleStyle,
        @ViewBuilder trigger: @escaping (Bool) -> TriggerContent,
        @ViewBuilder content: () -> ContentContent
    ) {
        self.open = open
        self._storedOpen = State(initialValue: defaultOpen)
        self.onOpenChange = onOpenChange
        self.disabled = disabled
        self.style = style
        self.trigger = trigger
        self.content = content()
    }

    private var isOpen: Bool { open ?? storedOpen }
    private var isDisabled: Bool { disabled || !isEnabled }

    private func toggle() {
        guard !isDisabled else { return }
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

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Button(action: toggle) {
                HStack(alignment: .center, spacing: style.triggerGap) {
                    trigger(isOpen)
                }
            }
            .buttonStyle(
                WerewolfCollapsibleTriggerButtonStyle(
                    isDisabled: isDisabled,
                    isHovered: isHovered,
                    isFocused: isFocused,
                    style: style
                )
            )
            .onHover { isHovered = $0 }
            .disabled(isDisabled)
            .focused($isFocused)
            .accessibilityValue(Text(isOpen ? strings.expanded : strings.collapsed))

            if isOpen {
                VStack(alignment: .leading, spacing: 0) {
                    content
                        .werewolfFont(.sans, size: style.contentFontSize, weight: .regular)
                        .foregroundStyle(style.contentColor)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.vertical, style.bodyPaddingBlock)
                }
                .clipped()
                .transition(motion.reduced ? .opacity : .opacity.combined(with: .move(edge: .top)))
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
