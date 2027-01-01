// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI
import UIKit

struct WerewolfCopyButtonStyle {
    var borderRadius: CGFloat
    var borderWidth: CGFloat
    var fontSize: CGFloat
    var fontWeight: Double
    var height: CGFloat
    var paddingInline: CGFloat
    var gap: CGFloat
    var iconWidth: CGFloat
    var iconHeight: CGFloat
    var backgroundColor: Color
    var isSeated: Bool
    var shadow: [WerewolfShadowLayer]?
    var textColor: Color
    var hoverTextColor: Color
    var iconColor: Color
    var hoverIconColor: Color
    var successColor: Color
    var disabledBackgroundColor: Color
    var disabledTextColor: Color
    var disabledIconColor: Color
    var hoverOverlay: Color
    var pressedOverlay: Color
    var scalePressed: CGFloat
    var transitionDuration: TimeInterval
    var transitionEasing: WerewolfEasing
    var focusRingColor: Color
    var focusRingWidth: CGFloat
    var focusRingOffset: CGFloat
}

private struct WerewolfCopyButtonBodyStyle: ButtonStyle {
    @Environment(\.werewolfTheme) private var t
    private let motion = WerewolfMotion()

    let iconOnly: Bool
    let isDisabled: Bool
    let isHovered: Bool
    let isFocused: Bool
    let style: WerewolfCopyButtonStyle

    func makeBody(configuration: Configuration) -> some View {
        let shape = WerewolfRoundedRectangle(cornerRadius: style.borderRadius, theme: t)
        let isPressed = configuration.isPressed && !isDisabled
        let seated = style.isSeated && !isDisabled
        let activeShadow = isDisabled ? nil : style.shadow
        let bgColor = isDisabled ? style.disabledBackgroundColor : style.backgroundColor
        let overlayColor: Color = isPressed ? style.pressedOverlay : (isHovered && !isDisabled ? style.hoverOverlay : .clear)
        let overlayActive = !isDisabled && (isPressed || isHovered)

        configuration.label
            .padding(.horizontal, iconOnly ? 0 : style.paddingInline)
            .werewolfDynamicVerticalPadding(!iconOnly)
            .frame(minWidth: iconOnly ? style.height : nil, minHeight: style.height)
            .werewolfInsetShadow(activeShadow ?? [], in: shape)
            .werewolfSeatBackground(shape, color: bgColor, seated: seated, theme: t)
            .werewolfOverlay(overlayColor, in: shape, active: overlayActive)
            .werewolfOuterShadows(activeShadow)
            .scaleEffect(isPressed && !motion.reduced ? style.scalePressed : 1)
            .animation(motion.animation(style.transitionEasing, duration: style.transitionDuration), value: isPressed)
            .werewolfFocusRing(isFocused && !isDisabled ? style.focusRingColor : nil, in: shape)
            .contentShape(shape)
            .werewolfHitArea()
    }
}

struct WerewolfCopyButtonView: View {
    @Environment(\.werewolfIcons) private var icons
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.isEnabled) private var isEnabled
    @FocusState private var isFocused: Bool
    @State private var copied = false
    @State private var isHovered = false
    @State private var resetTask: Task<Void, Never>?
    private let motion = WerewolfMotion()

    let value: String
    let label: String?
    let copiedLabel: String?
    let iconOnly: Bool
    let timeout: Int
    let disabled: Bool
    let onCopy: ((String) -> Void)?
    let style: WerewolfCopyButtonStyle

    private var isDisabled: Bool { disabled || !isEnabled }
    private var resolvedLabel: String { label ?? strings.copy }
    private var resolvedCopiedLabel: String { copiedLabel ?? strings.copied }

    private var activeTextColor: Color {
        if isDisabled { return style.disabledTextColor }
        return isHovered ? style.hoverTextColor : style.textColor
    }

    private var activeIconColor: Color {
        if isDisabled { return style.disabledIconColor }
        return isHovered ? style.hoverIconColor : style.iconColor
    }

    private var checkIconColor: Color {
        isDisabled ? style.disabledIconColor : style.successColor
    }

    private func performCopy() {
        guard !isDisabled else { return }
        UIPasteboard.general.string = value
        copied = true
        onCopy?(value)
        UIAccessibility.post(notification: .announcement, argument: resolvedCopiedLabel)
        resetTask?.cancel()
        if timeout > 0 {
            let delayNs = UInt64(timeout) * 1_000_000
            resetTask = Task {
                try? await Task.sleep(nanoseconds: delayNs)
                guard !Task.isCancelled else { return }
                await MainActor.run {
                    copied = false
                }
            }
        }
    }

    var body: some View {
        let swapAnimation = motion.animation(style.transitionEasing, duration: style.transitionDuration)
        Button(action: performCopy) {
            HStack(alignment: .center, spacing: style.gap) {
                ZStack {
                    icons.copy
                        .resizable()
                        .scaledToFit()
                        .frame(width: style.iconWidth, height: style.iconHeight)
                        .foregroundStyle(activeIconColor)
                        .opacity(copied ? 0 : 1)
                        .scaleEffect(copied && !motion.reduced ? 0.75 : 1)
                    icons.check
                        .resizable()
                        .scaledToFit()
                        .frame(width: style.iconWidth, height: style.iconHeight)
                        .foregroundStyle(checkIconColor)
                        .opacity(copied ? 1 : 0)
                        .scaleEffect(!copied && !motion.reduced ? 0.75 : 1)
                }
                .animation(swapAnimation, value: copied)
                .accessibilityHidden(true)

                if !iconOnly {
                    ZStack(alignment: .leading) {
                        Text(resolvedLabel)
                            .opacity(copied ? 0 : 1)
                        Text(resolvedCopiedLabel)
                            .opacity(copied ? 1 : 0)
                    }
                    .werewolfFont(.sans, size: style.fontSize, weight: WerewolfFonts.weight(forToken: style.fontWeight))
                    .foregroundStyle(activeTextColor)
                    .fixedSize(horizontal: false, vertical: true)
                    .animation(swapAnimation, value: copied)
                    .accessibilityHidden(true)
                }
            }
        }
        .buttonStyle(
            WerewolfCopyButtonBodyStyle(
                iconOnly: iconOnly,
                isDisabled: isDisabled,
                isHovered: isHovered,
                isFocused: isFocused,
                style: style
            )
        )
        .onHover { isHovered = $0 }
        .disabled(isDisabled)
        .focused($isFocused)
        .accessibilityLabel(copied ? resolvedCopiedLabel : resolvedLabel)
        .onDisappear { resetTask?.cancel() }
    }
}
