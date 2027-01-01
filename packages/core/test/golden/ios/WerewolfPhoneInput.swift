// Generated file, must not be edited by hand. Source: components/phone-input.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfPhoneInputSize {
    case sm
    case md
    case lg
    case xl
}

public struct WerewolfPhoneInput: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var icons
    @Environment(\.werewolfStrings) private var strings
    @State private var storedValue: String
    @State private var storedCountry: String
    @State private var isSheetOpen = false
    @State private var searchQuery = ""

    private let value: String?
    private let onValueChange: ((String) -> Void)?
    private let country: String?
    private let onCountryChange: ((String) -> Void)?
    private let countries: [String]?
    private let size: WerewolfPhoneInputSize
    private let placeholder: String
    private let disabled: Bool
    private let readOnly: Bool
    private let invalid: Bool
    private let labels: WerewolfPhoneInputLabels?
    private let accessibilityLabel: String?

    public init(
        value: String? = nil,
        defaultValue: String = "",
        onValueChange: ((String) -> Void)? = nil,
        country: String? = nil,
        defaultCountry: String = "US",
        onCountryChange: ((String) -> Void)? = nil,
        countries: [String]? = nil,
        size: WerewolfPhoneInputSize = .md,
        placeholder: String = "",
        disabled: Bool = false,
        readOnly: Bool = false,
        invalid: Bool = false,
        labels: WerewolfPhoneInputLabels? = nil,
        accessibilityLabel: String? = nil
    ) {
        self.value = value
        self._storedValue = State(initialValue: defaultValue)
        self.onValueChange = onValueChange
        self.country = country
        self._storedCountry = State(initialValue: defaultCountry)
        self.onCountryChange = onCountryChange
        self.countries = countries
        self.size = size
        self.placeholder = placeholder
        self.disabled = disabled
        self.readOnly = readOnly
        self.invalid = invalid
        self.labels = labels
        self.accessibilityLabel = accessibilityLabel
    }

    public var body: some View {
        let available = WerewolfPhoneCountries.normalize(allowlist: countries)
        let currentCountry = WerewolfPhoneCountries.resolve(country ?? storedCountry, in: available)
        let currentValue = value ?? storedValue
        let resolvedLabels = labels ?? WerewolfPhoneInputLabels(strings: strings)
        let resolvedStyle = style
        WerewolfPhoneInputFieldView(
            value: currentValue,
            onValueChange: { next in
                if value == nil { storedValue = next }
                onValueChange?(next)
            },
            country: currentCountry,
            placeholder: placeholder,
            disabled: disabled,
            readOnly: readOnly,
            invalid: invalid,
            labels: resolvedLabels,
            accessibilityLabel: accessibilityLabel,
            style: resolvedStyle,
            onOpenPicker: {
                searchQuery = ""
                isSheetOpen = true
            }
        )
        .werewolfHitArea()
        .background {
            WerewolfSheet(isPresented: $isSheetOpen, title: resolvedLabels.countrySelect, size: .lg) {
                VStack(alignment: .leading, spacing: t.spacingSm) {
                    WerewolfInput(
                        value: searchQuery,
                        onValueChange: { searchQuery = $0 },
                        placeholder: resolvedLabels.searchPlaceholder,
                        leadingIcon: icons.search.resizable().scaledToFit().frame(width: t.sizeIconMd, height: t.sizeIconMd),
                        clearable: true,
                        onClear: { searchQuery = "" },
                        size: .md
                    )
                    WerewolfPhoneCountryListView(
                        countries: available,
                        selectedCode: currentCountry.code,
                        query: searchQuery,
                        labels: resolvedLabels,
                        style: resolvedStyle,
                        onSelect: { code in
                            if country == nil { storedCountry = code }
                            onCountryChange?(code)
                            isSheetOpen = false
                        }
                    )
                }
            }
        }
        .werewolfInvalid(invalid)
    }

    private var style: WerewolfPhoneInputStyle {
        let groupHeight: CGFloat
        let triggerPaddingInline: CGFloat
        let triggerGap: CGFloat
        let inputPaddingInline: CGFloat
        let flagWidth: CGFloat
        let chevronSize: CGFloat
        switch size {
        // werewolf:size=sm
        case .sm:
            groupHeight = t.sizeElementSm
            triggerPaddingInline = t.spacingSm
            triggerGap = t.spacingXs
            inputPaddingInline = t.spacingMd
            flagWidth = t.sizeIconMd
            chevronSize = t.sizeIconMd
        // werewolf:size=md
        case .md:
            groupHeight = t.sizeElementMd
            triggerPaddingInline = t.spacingSm
            triggerGap = t.spacingXs
            inputPaddingInline = t.spacingMd
            flagWidth = t.sizeIconMd
            chevronSize = t.sizeIconMd
        // werewolf:size=lg
        case .lg:
            groupHeight = t.sizeElementLg
            triggerPaddingInline = t.spacingMd
            triggerGap = t.spacingXs
            inputPaddingInline = t.spacingMd
            flagWidth = t.sizeIconMd
            chevronSize = t.sizeIconMd
        // werewolf:size=xl
        case .xl:
            groupHeight = t.sizeElementXl
            triggerPaddingInline = t.spacingLg
            triggerGap = t.spacingSm
            inputPaddingInline = t.spacingLg
            flagWidth = t.sizeIconLg
            chevronSize = t.sizeIconLg
        }
        _ = t.colorFocusRing
        return WerewolfPhoneInputStyle(
            groupBackgroundColor: t.colorBackgroundWell,
            groupFocusedBackgroundColor: t.colorBackgroundRaised,
            groupBorderColor: t.colorBorderStrong,
            groupHoverBorderColor: t.colorBorderControl,
            groupFocusedBorderColor: t.colorFocusRing,
            groupInvalidBorderColor: t.colorBorderDanger,
            groupDisabledBorderColor: t.colorBorderStrong,
            groupBorderWidth: t.borderWidth,
            groupCornerRadius: t.radiusElement,
            groupHeight: groupHeight,
            groupFocusRingColor: t.colorBorder,
            groupFocusRingWidth: t.outlineOffsetFocusRing + t.outlineWidthFocusRing,
            groupFocusShadow: t.shadowGlowAccent,
            groupFontFamily: t.fontFamilySans,
            groupFontSize: t.fontSizeInput,
            groupTextColor: t.colorTextPrimary,
            groupDisabledTextColor: t.colorTextDisabled,
            transitionDuration: t.durationFast,
            transitionEasing: t.easeStandard,
            triggerPaddingInline: triggerPaddingInline,
            triggerGap: triggerGap,
            triggerDividerColor: t.colorBorder,
            triggerHoverOverlay: t.colorOverlayHover,
            triggerPressedOverlay: t.colorOverlayPressed,
            flagWidth: flagWidth,
            chevronSize: chevronSize,
            chevronColor: t.colorIconSecondary,
            disabledChevronColor: t.colorIconDisabled,
            disabledFlagOpacity: t.opacityDisabled,
            inputPaddingInline: inputPaddingInline,
            placeholderColor: t.colorTextSecondary,
            itemMinHeight: t.sizeElementMd,
            itemCornerRadius: t.radiusItem,
            itemPaddingInline: t.spacingSm,
            itemGap: t.spacingSm,
            itemFontSize: t.fontSizeSm,
            itemTextColor: t.colorTextPrimary,
            itemDialCodeColor: t.colorTextSecondary,
            itemHoverOverlay: t.colorOverlayHover,
            itemPressedOverlay: t.colorOverlayPressed,
            indicatorColor: t.colorIconPrimary,
            indicatorSize: t.sizeIconMd,
            emptyPaddingInline: t.spacingSm,
            emptyPaddingBlock: t.spacingSm,
            emptyFontSize: t.fontSizeSm,
            emptyColor: t.colorTextSecondary,
            listFlagWidth: t.sizeIconLg,
            flagBorderColor: t.colorBorder,
            flagBorderWidth: t.borderWidth,
            flagCornerRadius: t.radiusInner,
            iconColor: t.colorIconPrimary
        )
    }
}
