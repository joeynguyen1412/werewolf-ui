// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfPhoneCountry: Hashable, Sendable, Identifiable {
    public let code: String
    public let name: String
    public let dialCode: String

    public var id: String { code }

    public init(code: String, name: String, dialCode: String) {
        self.code = code
        self.name = name
        self.dialCode = dialCode
    }
}

public enum WerewolfPhoneCountries {
    public static let all: [WerewolfPhoneCountry] = [
        WerewolfPhoneCountry(code: "AR", name: "Argentina", dialCode: "+54"),
        WerewolfPhoneCountry(code: "AU", name: "Australia", dialCode: "+61"),
        WerewolfPhoneCountry(code: "AT", name: "Austria", dialCode: "+43"),
        WerewolfPhoneCountry(code: "BD", name: "Bangladesh", dialCode: "+880"),
        WerewolfPhoneCountry(code: "BE", name: "Belgium", dialCode: "+32"),
        WerewolfPhoneCountry(code: "BR", name: "Brazil", dialCode: "+55"),
        WerewolfPhoneCountry(code: "BG", name: "Bulgaria", dialCode: "+359"),
        WerewolfPhoneCountry(code: "KH", name: "Cambodia", dialCode: "+855"),
        WerewolfPhoneCountry(code: "CA", name: "Canada", dialCode: "+1"),
        WerewolfPhoneCountry(code: "CL", name: "Chile", dialCode: "+56"),
        WerewolfPhoneCountry(code: "CN", name: "China", dialCode: "+86"),
        WerewolfPhoneCountry(code: "CO", name: "Colombia", dialCode: "+57"),
        WerewolfPhoneCountry(code: "CZ", name: "Czechia", dialCode: "+420"),
        WerewolfPhoneCountry(code: "DK", name: "Denmark", dialCode: "+45"),
        WerewolfPhoneCountry(code: "EG", name: "Egypt", dialCode: "+20"),
        WerewolfPhoneCountry(code: "ET", name: "Ethiopia", dialCode: "+251"),
        WerewolfPhoneCountry(code: "FI", name: "Finland", dialCode: "+358"),
        WerewolfPhoneCountry(code: "FR", name: "France", dialCode: "+33"),
        WerewolfPhoneCountry(code: "DE", name: "Germany", dialCode: "+49"),
        WerewolfPhoneCountry(code: "GH", name: "Ghana", dialCode: "+233"),
        WerewolfPhoneCountry(code: "GR", name: "Greece", dialCode: "+30"),
        WerewolfPhoneCountry(code: "HK", name: "Hong Kong", dialCode: "+852"),
        WerewolfPhoneCountry(code: "HU", name: "Hungary", dialCode: "+36"),
        WerewolfPhoneCountry(code: "IS", name: "Iceland", dialCode: "+354"),
        WerewolfPhoneCountry(code: "IN", name: "India", dialCode: "+91"),
        WerewolfPhoneCountry(code: "ID", name: "Indonesia", dialCode: "+62"),
        WerewolfPhoneCountry(code: "IQ", name: "Iraq", dialCode: "+964"),
        WerewolfPhoneCountry(code: "IE", name: "Ireland", dialCode: "+353"),
        WerewolfPhoneCountry(code: "IL", name: "Israel", dialCode: "+972"),
        WerewolfPhoneCountry(code: "IT", name: "Italy", dialCode: "+39"),
        WerewolfPhoneCountry(code: "JP", name: "Japan", dialCode: "+81"),
        WerewolfPhoneCountry(code: "KE", name: "Kenya", dialCode: "+254"),
        WerewolfPhoneCountry(code: "LA", name: "Laos", dialCode: "+856"),
        WerewolfPhoneCountry(code: "MY", name: "Malaysia", dialCode: "+60"),
        WerewolfPhoneCountry(code: "MA", name: "Morocco", dialCode: "+212"),
        WerewolfPhoneCountry(code: "MM", name: "Myanmar", dialCode: "+95"),
        WerewolfPhoneCountry(code: "NP", name: "Nepal", dialCode: "+977"),
        WerewolfPhoneCountry(code: "NL", name: "Netherlands", dialCode: "+31"),
        WerewolfPhoneCountry(code: "NZ", name: "New Zealand", dialCode: "+64"),
        WerewolfPhoneCountry(code: "NG", name: "Nigeria", dialCode: "+234"),
        WerewolfPhoneCountry(code: "NO", name: "Norway", dialCode: "+47"),
        WerewolfPhoneCountry(code: "PK", name: "Pakistan", dialCode: "+92"),
        WerewolfPhoneCountry(code: "PE", name: "Peru", dialCode: "+51"),
        WerewolfPhoneCountry(code: "PH", name: "Philippines", dialCode: "+63"),
        WerewolfPhoneCountry(code: "PL", name: "Poland", dialCode: "+48"),
        WerewolfPhoneCountry(code: "PT", name: "Portugal", dialCode: "+351"),
        WerewolfPhoneCountry(code: "QA", name: "Qatar", dialCode: "+974"),
        WerewolfPhoneCountry(code: "RO", name: "Romania", dialCode: "+40"),
        WerewolfPhoneCountry(code: "RU", name: "Russia", dialCode: "+7"),
        WerewolfPhoneCountry(code: "SG", name: "Singapore", dialCode: "+65"),
        WerewolfPhoneCountry(code: "SK", name: "Slovakia", dialCode: "+421"),
        WerewolfPhoneCountry(code: "SI", name: "Slovenia", dialCode: "+386"),
        WerewolfPhoneCountry(code: "ZA", name: "South Africa", dialCode: "+27"),
        WerewolfPhoneCountry(code: "KR", name: "South Korea", dialCode: "+82"),
        WerewolfPhoneCountry(code: "SE", name: "Sweden", dialCode: "+46"),
        WerewolfPhoneCountry(code: "CH", name: "Switzerland", dialCode: "+41"),
        WerewolfPhoneCountry(code: "TW", name: "Taiwan", dialCode: "+886"),
        WerewolfPhoneCountry(code: "TZ", name: "Tanzania", dialCode: "+255"),
        WerewolfPhoneCountry(code: "TH", name: "Thailand", dialCode: "+66"),
        WerewolfPhoneCountry(code: "TR", name: "Turkey", dialCode: "+90"),
        WerewolfPhoneCountry(code: "UA", name: "Ukraine", dialCode: "+380"),
        WerewolfPhoneCountry(code: "AE", name: "United Arab Emirates", dialCode: "+971"),
        WerewolfPhoneCountry(code: "GB", name: "United Kingdom", dialCode: "+44"),
        WerewolfPhoneCountry(code: "US", name: "United States", dialCode: "+1"),
        WerewolfPhoneCountry(code: "UY", name: "Uruguay", dialCode: "+598"),
        WerewolfPhoneCountry(code: "VE", name: "Venezuela", dialCode: "+58"),
        WerewolfPhoneCountry(code: "VN", name: "Vietnam", dialCode: "+84"),
    ]

    private static let byCode: [String: WerewolfPhoneCountry] = Dictionary(uniqueKeysWithValues: all.map { ($0.code, $0) })

    public static func normalize(allowlist: [String]?) -> [WerewolfPhoneCountry] {
        guard let allowlist, !allowlist.isEmpty else { return all }
        var seen = Set<String>()
        var filtered: [WerewolfPhoneCountry] = []
        for raw in allowlist {
            let code = raw.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
            guard seen.insert(code).inserted, let entry = byCode[code] else { continue }
            filtered.append(entry)
        }
        return filtered.isEmpty ? all : filtered
    }

    public static func resolve(_ raw: String?, in available: [WerewolfPhoneCountry]) -> WerewolfPhoneCountry {
        if let raw {
            let normalized = raw.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
            if let match = available.first(where: { $0.code == normalized }) {
                return match
            }
        }
        return available.first(where: { $0.code == "US" }) ?? available[0]
    }

    public static func fold(_ text: String) -> String {
        let lower = text.lowercased().decomposedStringWithCanonicalMapping
        var result = String.UnicodeScalarView()
        var afterLatin = false
        for scalar in lower.unicodeScalars {
            if scalar == "\u{0111}" {
                result.append("d")
                afterLatin = true
            } else if afterLatin && scalar.value >= 0x0300 && scalar.value <= 0x036F {
                continue
            } else {
                result.append(scalar)
                afterLatin = (scalar.value >= 0x0061 && scalar.value <= 0x007A)
                    || (scalar.value >= 0x00C0 && scalar.value <= 0x024F)
            }
        }
        return String(result).precomposedStringWithCanonicalMapping
    }

    public static func filter(_ countries: [WerewolfPhoneCountry], query: String) -> [WerewolfPhoneCountry] {
        let trimmed = fold(query.trimmingCharacters(in: .whitespacesAndNewlines))
        if trimmed.isEmpty { return countries }
        let normalizedDial = trimmed.hasPrefix("+") ? String(trimmed.dropFirst()) : trimmed
        return countries.filter { item in
            let dialDigits = String(item.dialCode.dropFirst())
            return fold(item.name).contains(trimmed)
                || item.code.lowercased().contains(trimmed)
                || item.dialCode.contains(trimmed)
                || (!normalizedDial.isEmpty && dialDigits.contains(normalizedDial))
        }
    }
}

public func werewolfFormatPhone(dialCode: String, nationalValue: String) -> String {
    let trimmed = nationalValue.trimmingCharacters(in: .whitespacesAndNewlines)
    if trimmed.isEmpty { return "" }
    if trimmed.hasPrefix("+") {
        return String(trimmed.filter { $0 == "+" || ($0 >= "0" && $0 <= "9") })
    }
    let digits = String(trimmed.filter { $0 >= "0" && $0 <= "9" })
    return digits.isEmpty ? "\(dialCode)\(trimmed)" : "\(dialCode)\(digits)"
}

public struct WerewolfPhoneInputLabels: Hashable, Sendable {
    public var countrySelect: String
    public var searchPlaceholder: String
    public var emptyText: String

    public init(
        countrySelect: String = WerewolfStrings.default.phoneCountrySelect,
        searchPlaceholder: String = WerewolfStrings.default.phoneSearchPlaceholder,
        emptyText: String = WerewolfStrings.default.phoneEmpty
    ) {
        self.countrySelect = countrySelect
        self.searchPlaceholder = searchPlaceholder
        self.emptyText = emptyText
    }

    public init(strings: WerewolfStrings) {
        self.init(
            countrySelect: strings.phoneCountrySelect,
            searchPlaceholder: strings.phoneSearchPlaceholder,
            emptyText: strings.phoneEmpty
        )
    }
}

struct WerewolfPhoneInputStyle {
    var groupBackgroundColor: Color
    var groupFocusedBackgroundColor: Color
    var groupBorderColor: Color
    var groupHoverBorderColor: Color
    var groupFocusedBorderColor: Color
    var groupInvalidBorderColor: Color
    var groupDisabledBorderColor: Color
    var groupBorderWidth: CGFloat
    var groupCornerRadius: CGFloat
    var groupHeight: CGFloat
    var groupFocusRingColor: Color
    var groupFocusRingWidth: CGFloat
    var groupFocusShadow: [WerewolfShadowLayer]
    var groupFontFamily: String
    var groupFontSize: CGFloat
    var groupTextColor: Color
    var groupDisabledTextColor: Color
    var transitionDuration: TimeInterval
    var transitionEasing: WerewolfEasing

    var triggerPaddingInline: CGFloat
    var triggerGap: CGFloat
    var triggerDividerColor: Color
    var triggerHoverOverlay: Color
    var triggerPressedOverlay: Color
    var flagWidth: CGFloat
    var chevronSize: CGFloat
    var chevronColor: Color
    var disabledChevronColor: Color
    var disabledFlagOpacity: Double

    var inputPaddingInline: CGFloat
    var placeholderColor: Color

    var itemMinHeight: CGFloat
    var itemCornerRadius: CGFloat
    var itemPaddingInline: CGFloat
    var itemGap: CGFloat
    var itemFontSize: CGFloat
    var itemTextColor: Color
    var itemDialCodeColor: Color
    var itemHoverOverlay: Color
    var itemPressedOverlay: Color
    var indicatorColor: Color
    var indicatorSize: CGFloat
    var emptyPaddingInline: CGFloat
    var emptyPaddingBlock: CGFloat
    var emptyFontSize: CGFloat
    var emptyColor: Color
    var listFlagWidth: CGFloat
    var flagBorderColor: Color
    var flagBorderWidth: CGFloat
    var flagCornerRadius: CGFloat
    var iconColor: Color
}

struct WerewolfPhoneInputFieldView: View {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.werewolfIcons) private var icons
    @Environment(\.isEnabled) private var envEnabled
    @State private var isHovered = false
    @State private var isTriggerHovered = false
    @FocusState private var isTriggerFocused: Bool
    @FocusState private var isInputFocused: Bool
    private let motion = WerewolfMotion()

    let value: String
    let onValueChange: (String) -> Void
    let country: WerewolfPhoneCountry
    let placeholder: String
    let disabled: Bool
    let readOnly: Bool
    let invalid: Bool
    let labels: WerewolfPhoneInputLabels
    let accessibilityLabel: String?
    let style: WerewolfPhoneInputStyle
    let onOpenPicker: () -> Void

    private var effectiveEnabled: Bool {
        envEnabled && !disabled
    }

    private var groupShape: WerewolfRoundedRectangle {
        WerewolfRoundedRectangle(cornerRadius: style.groupCornerRadius, theme: theme)
    }

    private var groupBackground: Color {
        if !effectiveEnabled { return .clear }
        if isInputFocused { return style.groupFocusedBackgroundColor }
        return style.groupBackgroundColor
    }

    private var groupBorder: Color {
        if !effectiveEnabled { return style.groupDisabledBorderColor }
        if invalid { return style.groupInvalidBorderColor }
        if isInputFocused { return style.groupFocusedBorderColor }
        if isHovered { return style.groupHoverBorderColor }
        return style.groupBorderColor
    }

    private var textColor: Color {
        effectiveEnabled ? style.groupTextColor : style.groupDisabledTextColor
    }

    private var groupShadow: [WerewolfShadowLayer] {
        isInputFocused && effectiveEnabled ? style.groupFocusShadow : []
    }

    private var flagStyle: WerewolfLogoStyle {
        WerewolfLogoStyle(
            width: style.flagWidth,
            iconColor: style.iconColor,
            borderColor: style.flagBorderColor,
            borderWidth: style.flagBorderWidth,
            flagCornerRadius: style.flagCornerRadius
        )
    }

    private var textBinding: Binding<String> {
        Binding(
            get: { value },
            set: { next in
                guard effectiveEnabled, !readOnly else { return }
                onValueChange(next)
            }
        )
    }

    var body: some View {
        HStack(spacing: 0) {
            countryTrigger
            phoneField
        }
        .werewolfFont(.sans, size: style.groupFontSize, weight: .regular)
        .foregroundStyle(textColor)
        .frame(minHeight: style.groupHeight)
        .fixedSize(horizontal: false, vertical: true)
        .werewolfInsetShadow(groupShadow, in: groupShape, edge: style.groupBorderWidth)
        .background(groupShape.fill(groupBackground))
        .clipShape(groupShape)
        .werewolfBorder(groupBorder, width: style.groupBorderWidth, dashed: !effectiveEnabled, in: groupShape)
        .werewolfOuterShadows(groupShadow)
        .werewolfRing(isInputFocused && effectiveEnabled ? style.groupFocusRingColor : nil, width: isInputFocused && effectiveEnabled ? style.groupFocusRingWidth : nil, in: groupShape)
        .onHover { isHovered = $0 }
        .animation(motion.animation(style.transitionEasing, duration: style.transitionDuration), value: [isHovered, isInputFocused, effectiveEnabled, invalid])
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var countryTrigger: some View {
        Button {
            guard effectiveEnabled, !readOnly else { return }
            onOpenPicker()
        } label: {
            HStack(alignment: .center, spacing: style.triggerGap) {
                if let flagCountry = WerewolfLogoCountry(code: country.code) {
                    WerewolfLogoFlagView(country: flagCountry, label: nil, style: flagStyle)
                        .opacity(effectiveEnabled ? 1 : style.disabledFlagOpacity)
                }
                Text("\u{2066}\(country.dialCode)\u{2069}")
                    .monospacedDigit()
                    .lineLimit(1)
                    .foregroundStyle(textColor)
                icons.chevronDown
                    .resizable()
                    .scaledToFit()
                    .frame(width: style.chevronSize, height: style.chevronSize)
                    .foregroundStyle(effectiveEnabled ? style.chevronColor : style.disabledChevronColor)
                    .accessibilityHidden(true)
            }
            .padding(.horizontal, style.triggerPaddingInline)
            .werewolfDynamicVerticalPadding()
            .frame(maxHeight: .infinity)
            .contentShape(Rectangle())
        }
        .buttonStyle(WerewolfPhoneTriggerButtonStyle(
            hoverOverlay: style.triggerHoverOverlay,
            pressedOverlay: style.triggerPressedOverlay,
            isHovered: isTriggerHovered,
            isFocused: isTriggerFocused,
            interactive: effectiveEnabled && !readOnly
        ))
        .focused($isTriggerFocused)
        .disabled(!effectiveEnabled)
        .onHover { isTriggerHovered = $0 }
        .overlay(alignment: .trailing) {
            Rectangle()
                .fill(style.triggerDividerColor)
                .frame(width: style.groupBorderWidth)
                .allowsHitTesting(false)
        }
        .accessibilityLabel(Text("\(labels.countrySelect), \(country.name) (\(country.dialCode))"))
    }

    private var phoneField: some View {
        ZStack(alignment: .leading) {
            if value.isEmpty && !placeholder.isEmpty {
                Text(placeholder)
                    .foregroundStyle(effectiveEnabled ? style.placeholderColor : style.groupDisabledTextColor)
                    .lineLimit(1)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
            TextField("", text: textBinding)
                .focused($isInputFocused)
                .disabled(!effectiveEnabled)
                .keyboardType(.phonePad)
                .textContentType(.telephoneNumber)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled(true)
                .foregroundStyle(textColor)
                .modifier(WerewolfPhoneFieldA11yLabelModifier(label: accessibilityLabel))
        }
        .padding(.horizontal, style.inputPaddingInline)
        .werewolfDynamicVerticalPadding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .contentShape(Rectangle())
        .onTapGesture {
            if effectiveEnabled { isInputFocused = true }
        }
    }
}

private struct WerewolfPhoneTriggerButtonStyle: ButtonStyle {
    let hoverOverlay: Color
    let pressedOverlay: Color
    let isHovered: Bool
    let isFocused: Bool
    let interactive: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .werewolfOverlay(hoverOverlay, in: Rectangle(), active: interactive && isHovered && !configuration.isPressed)
            .werewolfOverlay(pressedOverlay, in: Rectangle(), active: interactive && configuration.isPressed)
            .werewolfFocusRing(isFocused && interactive, in: Rectangle(), inside: true)
            .werewolfHitArea()
    }
}

private struct WerewolfPhoneFieldA11yLabelModifier: ViewModifier {
    let label: String?

    func body(content: Content) -> some View {
        if let label, !label.isEmpty {
            content.accessibilityLabel(Text(label))
        } else {
            content
        }
    }
}

struct WerewolfPhoneCountryListView: View {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.werewolfIcons) private var icons

    let countries: [WerewolfPhoneCountry]
    let selectedCode: String
    let query: String
    let labels: WerewolfPhoneInputLabels
    let style: WerewolfPhoneInputStyle
    let onSelect: (String) -> Void

    private var filtered: [WerewolfPhoneCountry] {
        WerewolfPhoneCountries.filter(countries, query: query)
    }

    private var flagStyle: WerewolfLogoStyle {
        WerewolfLogoStyle(
            width: style.listFlagWidth,
            iconColor: style.iconColor,
            borderColor: style.flagBorderColor,
            borderWidth: style.flagBorderWidth,
            flagCornerRadius: style.flagCornerRadius
        )
    }

    var body: some View {
        if filtered.isEmpty {
            Text(labels.emptyText)
                .werewolfFont(.sans, size: style.emptyFontSize, weight: .regular)
                .foregroundStyle(style.emptyColor)
                .padding(.horizontal, style.emptyPaddingInline)
                .padding(.vertical, style.emptyPaddingBlock)
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityAddTraits(.isStaticText)
        } else {
            LazyVStack(alignment: .leading, spacing: 0) {
                ForEach(filtered) { item in
                    WerewolfPhoneCountryRow(
                        item: item,
                        isSelected: item.code == selectedCode,
                        flagStyle: flagStyle,
                        style: style,
                        checkIcon: icons.check,
                        onSelect: { onSelect(item.code) }
                    )
                }
            }
        }
    }
}

private struct WerewolfPhoneCountryRow: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var isHovered = false

    let item: WerewolfPhoneCountry
    let isSelected: Bool
    let flagStyle: WerewolfLogoStyle
    let style: WerewolfPhoneInputStyle
    let checkIcon: Image
    let onSelect: () -> Void

    var body: some View {
        let shape = WerewolfRoundedRectangle(cornerRadius: style.itemCornerRadius, theme: theme)
        Button(action: onSelect) {
            HStack(alignment: .center, spacing: style.itemGap) {
                if let flagCountry = WerewolfLogoCountry(code: item.code) {
                    WerewolfLogoFlagView(country: flagCountry, label: nil, style: flagStyle)
                }
                Text(item.name)
                    .werewolfFont(.sans, size: style.itemFontSize, weight: .regular)
                    .foregroundStyle(style.itemTextColor)
                    .lineLimit(2)
                    .frame(maxWidth: .infinity, alignment: .leading)
                Text("\u{2066}\(item.dialCode)\u{2069}")
                    .werewolfFont(.sans, size: style.itemFontSize, weight: .regular)
                    .monospacedDigit()
                    .foregroundStyle(style.itemDialCodeColor)
                    .lineLimit(1)
                if isSelected {
                    checkIcon
                        .resizable()
                        .scaledToFit()
                        .frame(width: style.indicatorSize, height: style.indicatorSize)
                        .foregroundStyle(style.indicatorColor)
                        .accessibilityHidden(true)
                }
            }
            .padding(.horizontal, style.itemPaddingInline)
            .werewolfDynamicVerticalPadding()
            .frame(minHeight: max(style.itemMinHeight, theme.sizeTargetMin))
            .frame(maxWidth: .infinity, alignment: .leading)
            .contentShape(Rectangle())
        }
        .buttonStyle(WerewolfPhoneRowButtonStyle(
            shape: shape,
            hoverOverlay: style.itemHoverOverlay,
            pressedOverlay: style.itemPressedOverlay,
            isHovered: isHovered
        ))
        .onHover { isHovered = $0 }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text("\(item.name), \(item.dialCode)"))
        .accessibilityAddTraits(isSelected ? [.isButton, .isSelected] : .isButton)
    }
}

private struct WerewolfPhoneRowButtonStyle: ButtonStyle {
    let shape: WerewolfRoundedRectangle
    let hoverOverlay: Color
    let pressedOverlay: Color
    let isHovered: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .werewolfOverlay(hoverOverlay, in: shape, active: isHovered && !configuration.isPressed)
            .werewolfOverlay(pressedOverlay, in: shape, active: configuration.isPressed)
            .werewolfHitArea()
    }
}
