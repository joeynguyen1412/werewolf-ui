// Generated file, must not be edited by hand. Source: components/otp-input.spec.json (werewolf-ui 0.1.0-beta.6).
import SwiftUI

public enum WerewolfOtpInputPattern {
    case numeric
    case alphanumeric
}

public enum WerewolfOtpInputSize {
    case md
    case lg
    case xl
}

public enum WerewolfOtpInputVariant {
    case joined
    case split
}

public struct WerewolfOtpInput: View {
    private let value: String
    private let onValueChange: (String) -> Void
    private let onComplete: ((String) -> Void)?
    private let length: Int
    private let invalid: Bool
    private let pattern: WerewolfOtpInputPattern
    private let size: WerewolfOtpInputSize
    private let variant: WerewolfOtpInputVariant

    public init(
        value: String,
        onValueChange: @escaping (String) -> Void,
        onComplete: ((String) -> Void)? = nil,
        length: Int = 6,
        invalid: Bool = false,
        pattern: WerewolfOtpInputPattern = .numeric,
        size: WerewolfOtpInputSize = .lg,
        variant: WerewolfOtpInputVariant = .joined
    ) {
        self.value = value
        self.onValueChange = onValueChange
        self.onComplete = onComplete
        self.length = length
        self.invalid = invalid
        self.pattern = pattern
        self.size = size
        self.variant = variant
    }

    public var body: some View {
        WerewolfOtpInputRendering(value: value, onValueChange: onValueChange, onComplete: onComplete, length: length, invalid: invalid, pattern: pattern, size: size, variant: variant)
    }
}

private struct WerewolfOtpInputRendering: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @FocusState private var isFocused: Bool

    let value: String
    let onValueChange: (String) -> Void
    let onComplete: ((String) -> Void)?
    let length: Int
    let invalid: Bool
    let pattern: WerewolfOtpInputPattern
    let size: WerewolfOtpInputSize
    let variant: WerewolfOtpInputVariant

    private func filterCode(_ raw: String) -> String {
        let filtered = pattern == .numeric
            ? raw.filter { $0.isASCII && $0.isNumber }

        : raw.filter { $0.isASCII && ($0.isLetter || $0.isNumber) }
        return String(filtered.prefix(max(0, length)))
    }

    var body: some View {
        let current = filterCode(value)
        let characters = Array(current)
        let count = max(0, length)
        let activeIndex = isFocused && count > 0 ? min(characters.count, count - 1) : -1
        let caretIndex = isFocused && characters.count < count ? characters.count : -1
        let splitAt = (count + 1) / 2
        let ranges: [Range<Int>] = variant == .split && count > 1 ? [0..<splitAt, splitAt..<count] : [0..<count]
        ZStack {
            HStack(spacing: rootGap ?? 0) {
                ForEach(Array(ranges.enumerated()), id: \.offset) { groupIndex, range in
                    if groupIndex > 0 {
                        Rectangle().fill(separatorBorderColor ?? .clear).frame(width: rootGap ?? 0, height: separatorBorderTopWidth ?? 0)
                    }
                    HStack(spacing: -(slotBorderWidth ?? 0)) {
                        ForEach(range, id: \.self) { index in
                            let isFirst = index == range.lowerBound
                            let isLast = index == range.upperBound - 1
                            let isActive = isFocused && index == activeIndex
                            let cellShape = UnevenRoundedRectangle(topLeadingRadius: isFirst ? (slotBorderRadius ?? 0) : 0, bottomLeadingRadius: isFirst ? (slotBorderRadius ?? 0) : 0, bottomTrailingRadius: isLast ? (slotBorderRadius ?? 0) : 0, topTrailingRadius: isLast ? (slotBorderRadius ?? 0) : 0)
                            let borderPaint = isActive || !isEnabled || invalid ? (slotBorderColor ?? .clear) : t.colorBorderStrong
                            ZStack {
                                if index < characters.count {
                                    Text(String(characters[index]))
                                        .monospacedDigit()
                                        .applying(slotFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                                        .applying(slotColor) { $0.foregroundStyle($1) }
                                } else if index == caretIndex {
                                    RoundedRectangle(cornerRadius: caretBorderRadius ?? 0).fill(caretBackgroundColor ?? .clear).frame(width: (slotBorderWidth ?? 0) * 2, height: (slotHeight ?? 0) / 2)
                                }
                            }
                                .frame(width: slotWidth, height: slotHeight)
                                .background(isEnabled ? (slotBackgroundColor ?? .clear) : .clear, in: cellShape)
                                .overlay { cellShape.strokeBorder(borderPaint, style: StrokeStyle(lineWidth: slotBorderWidth ?? 0, dash: isEnabled ? [] : [(slotBorderWidth ?? 0) * 4, (slotBorderWidth ?? 0) * 4])) }
                                .werewolfFocusRing(isActive ? slotRingColor : nil, in: cellShape)
                                .zIndex(isActive ? 1 : 0)
                        }
                    }
                        .background(Color.clear, in: RoundedRectangle(cornerRadius: groupBorderRadius ?? 0))
                        .applying(isEnabled ? groupBoxShadow : nil) { $0.applyingShadows($1) }
                }
            }
                .accessibilityHidden(true)
            TextField("", text: Binding(
                get: { current },
                set: { raw in
                    let next = filterCode(raw)
                    if next != current {
                        onValueChange(next)
                        if next.count == count && current.count < count {
                            onComplete?(next)
                        }
                    }
                }
            ))
                .focused($isFocused)
                .textContentType(.oneTimeCode)
                .keyboardType(pattern == .numeric ? .numberPad : .asciiCapable)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled(true)
                .disabled(!isEnabled)
                .foregroundStyle(.clear)
                .tint(.clear)
                .applying(inputFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
            .werewolfHitArea()
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        switch size {
        // werewolf:size=md
        case .md:
            return t.spacingSm
        // werewolf:size=lg
        case .lg:
            return t.spacingSm
        // werewolf:size=xl
        case .xl:
            return t.spacingMd
        }
    }

    private var groupBorderRadius: CGFloat? {
        // werewolf:property=group.border-radius
        return t.radiusElement
    }

    private var groupBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=group.box-shadow
        return t.shadowPanel
    }

    private var slotBackgroundColor: Color? {
        // werewolf:property=slot.background-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorBackgroundRaised
        }
        // werewolf:state=default
        return t.colorBackgroundSurface
    }

    private var slotBorderColor: Color? {
        // werewolf:property=slot.border-color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorBorderStrong
        }
        // werewolf:state=invalid
        if invalid {
            return t.colorBorderDanger
        }
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorFocusRing
        }
        // werewolf:state=default
        return t.colorBorder
    }

    private var slotBorderRadius: CGFloat? {
        // werewolf:property=slot.border-radius
        return t.radiusElement
    }

    private var slotBorderWidth: CGFloat? {
        // werewolf:property=slot.border-width
        return t.borderWidth
    }

    private var slotBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=slot.box-shadow
        // werewolf:state=focus-visible
        if isFocused {
            return t.shadowGlowAccent
        }
        // werewolf:state=default
        return nil
    }

    private var slotColor: Color? {
        // werewolf:property=slot.color
        // werewolf:state=disabled
        if !isEnabled {
            return t.colorTextDisabled
        }
        // werewolf:state=default
        return t.colorTextPrimary
    }

    private var slotFontFamily: String? {
        // werewolf:property=slot.font-family
        return t.fontFamilySans
    }

    private var slotFontSize: CGFloat? {
        // werewolf:property=slot.font-size
        return t.fontSizeInput
    }

    private var slotHeight: CGFloat? {
        // werewolf:property=slot.height
        switch size {
        // werewolf:size=md
        case .md:
            return t.sizeElementMd
        // werewolf:size=lg
        case .lg:
            return t.sizeElementLg
        // werewolf:size=xl
        case .xl:
            return t.sizeElementXl
        }
    }

    private var slotRingColor: Color? {
        // werewolf:property=slot.ring-color
        // werewolf:state=focus-visible
        if isFocused {
            return t.colorAccent
        }
        // werewolf:state=default
        return nil
    }

    private var slotTransitionDuration: TimeInterval? {
        // werewolf:property=slot.transition-duration
        return t.durationFast
    }

    private var slotTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=slot.transition-timing-function
        return t.easeStandard
    }

    private var slotWidth: CGFloat? {
        // werewolf:property=slot.width
        switch size {
        // werewolf:size=md
        case .md:
            return t.sizeElementMd
        // werewolf:size=lg
        case .lg:
            return t.sizeElementLg
        // werewolf:size=xl
        case .xl:
            return t.sizeElementXl
        }
    }

    private var caretBackgroundColor: Color? {
        // werewolf:property=caret.background-color
        return t.colorAccentHot
    }

    private var caretBorderRadius: CGFloat? {
        // werewolf:property=caret.border-radius
        return t.radiusInner
    }

    private var caretBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=caret.box-shadow
        return t.shadowGlowAccent
    }

    private var separatorBorderColor: Color? {
        // werewolf:property=separator.border-color
        return t.colorBorderStrong
    }

    private var separatorBorderTopWidth: CGFloat? {
        // werewolf:property=separator.border-top-width
        return t.borderWidth
    }

    private var inputFontFamily: String? {
        // werewolf:property=input.font-family
        return t.fontFamilySans
    }

    private var inputFontSize: CGFloat? {
        // werewolf:property=input.font-size
        return t.fontSizeInput
    }

    private var slotShape: some InsettableShape {
        RoundedRectangle(cornerRadius: slotBorderRadius ?? 0, theme: t)
    }

    private var caretShape: some InsettableShape {
        RoundedRectangle(cornerRadius: caretBorderRadius ?? 0, theme: t)
    }
}

private extension View {
    @ViewBuilder
    func applying<Value, Result: View>(_ value: Value?, _ transform: (Self, Value) -> Result) -> some View {
        if let value {
            transform(self, value)
        } else {
            self
        }
    }

    func applyingShadows(_ layers: [WerewolfShadowLayer]) -> some View {
        let outer = layers.filter { !$0.inset }
        guard !outer.isEmpty else { return AnyView(self) }
        return outer.reduce(AnyView(self.compositingGroup())) { view, layer in
            AnyView(view.shadow(color: layer.color, radius: layer.blur / 2, x: layer.x, y: layer.y))
        }
    }
}
