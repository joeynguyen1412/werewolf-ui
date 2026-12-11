// Generated file, must not be edited by hand. Source: components/emoji-picker.spec.json (werewolf-ui 0.1.0-beta.9).
import SwiftUI

public struct WerewolfEmojiPicker: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfStrings) private var strings

    private let onEmojiSelect: ((String) -> Void)?
    private let frequent: [String]
    private let categories: [WerewolfEmojiCategory]
    private let columns: Int
    private let autoFocus: Bool
    private let labels: WerewolfEmojiPickerLabels?

    public init(
        onEmojiSelect: ((String) -> Void)? = nil,
        frequent: [String] = [],
        categories: [WerewolfEmojiCategory] = WerewolfEmojiData.categories,
        columns: Int = 8,
        autoFocus: Bool = false,
        labels: WerewolfEmojiPickerLabels? = nil
    ) {
        self.onEmojiSelect = onEmojiSelect
        self.frequent = frequent
        self.categories = categories
        self.columns = columns
        self.autoFocus = autoFocus
        self.labels = labels
    }

    public var body: some View {
        WerewolfEmojiPickerView(
            frequent: frequent,
            categories: categories,
            columns: columns,
            autoFocus: autoFocus,
            labels: labels ?? WerewolfEmojiPickerLabels(strings: strings),
            style: style,
            onEmojiSelect: onEmojiSelect
        )
        .werewolfPressScale(false)
    }

    private var style: WerewolfEmojiPickerStyle {
        WerewolfEmojiPickerStyle(
            rootFontFamily: t.fontFamilySans,
            rootGap: t.spacingSm,
            navGap: t.spacing2xs,
            categoryRadius: t.radiusElement,
            categoryColor: t.colorIconSecondary,
            categoryCurrentBackgroundColor: t.colorAccentMuted,
            categoryCurrentColor: t.colorIconAccent,
            categoryHoverOverlay: t.colorOverlayHover,
            categoryPressedOverlay: t.colorOverlayPressed,
            viewportRadius: t.radiusContainer,
            sectionGap: t.spacingXs,
            sectionPaddingBottom: t.spacingSm,
            headingFontSize: t.fontSizeXs,
            headingFontWeight: t.fontWeightMedium,
            headingColor: t.colorTextSecondary,
            itemRadius: t.radiusElement,
            itemFontSize: t.fontSizeXl,
            itemHoverOverlay: t.colorOverlayHover,
            itemPressedOverlay: t.colorOverlayPressed,
            itemScalePressed: t.scalePressed,
            itemTransitionDuration: t.durationFast,
            itemTransitionEasing: t.easeStandard,
            focusRingColor: t.colorFocusRing,
            focusRingWidth: t.outlineWidthFocusRing,
            focusRingOffset: t.outlineOffsetFocusRing,
            emptyFontSize: t.fontSizeSm,
            emptyColor: t.colorTextSecondary
        )
    }
}
