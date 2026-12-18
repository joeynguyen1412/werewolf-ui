// Generated file, must not be edited by hand. Source: components/calendar.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfCalendarMode {
    case single
    case range
}

public struct WerewolfCalendar: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.isEnabled) private var isEnabled
    @State private var current: WerewolfDatePickerValue?
    @State private var latch = WerewolfControlLatch()

    private let mode: WerewolfCalendarMode
    private let value: WerewolfDatePickerValue?
    private let onValueChange: ((WerewolfDatePickerValue?) -> Void)?
    private let minDate: String?
    private let maxDate: String?
    private let weekStartsOn: Int?
    private let rangeStartLabel: String?
    private let rangeEndLabel: String?

    public init(
        mode: WerewolfCalendarMode = .single,
        value: WerewolfDatePickerValue? = nil,
        defaultValue: WerewolfDatePickerValue? = nil,
        onValueChange: ((WerewolfDatePickerValue?) -> Void)? = nil,
        minDate: String? = nil,
        maxDate: String? = nil,
        weekStartsOn: Int? = nil,
        rangeStartLabel: String? = nil,
        rangeEndLabel: String? = nil
    ) {
        self.mode = mode
        self.value = value
        self._current = State(initialValue: defaultValue)
        self.onValueChange = onValueChange
        self.minDate = minDate
        self.maxDate = maxDate
        self.weekStartsOn = weekStartsOn
        self.rangeStartLabel = rangeStartLabel
        self.rangeEndLabel = rangeEndLabel
    }

    public var body: some View {
        WerewolfCalendarGrid(
            isRange: mode == .range,
            value: latch.see(value != nil) ? value : current,
            minDate: minDate,
            maxDate: maxDate,
            weekStartsOn: weekStartsOn,
            rangeStartLabel: rangeStartLabel ?? strings.rangeStart,
            rangeEndLabel: rangeEndLabel ?? strings.rangeEnd,
            style: style,
            onChange: change
        )
        .werewolfPressScale(false)
        .werewolfHitArea()
    }

    private func change(_ next: WerewolfDatePickerValue?) {
        if !latch.see(value != nil) { current = next }
        onValueChange?(next)
    }

    private var style: WerewolfCalendarStyle {
        WerewolfCalendarStyle(
            rootFontFamily: t.fontFamilySans,
            rootColor: t.colorTextPrimary,
            rootPadding: t.spacingMd,
            labelFontSize: t.fontSizeSm,
            labelFontWeight: t.fontWeightMedium,
            labelHeight: t.sizeElementMd,
            headFontSize: t.fontSizeXs,
            headFontWeight: t.fontWeightMedium,
            headColor: t.colorTextSecondary,
            itemHeight: t.sizeElementMd,
            itemBorderWidth: t.borderWidth,
            itemRadius: t.radiusElement,
            itemFontSize: t.fontSizeSm,
            itemFontWeight: t.fontWeightMedium,
            itemHoverOverlay: t.colorOverlayHover,
            itemPressedOverlay: t.colorOverlayPressed,
            itemDisabledColor: t.colorTextDisabled,
            selectedBackgroundColor: t.colorAccent,
            selectedColor: t.colorTextOnAccent,
            iconColor: t.colorIconSecondary,
            rangeBackgroundColor: t.colorAccentMuted,
            rangeColor: t.colorTextOnMuted,
            focusRingColor: t.colorFocusRing,
            focusRingWidth: t.outlineWidthFocusRing,
            focusRingOffset: t.outlineOffsetFocusRing,
            itemTransitionDuration: t.durationFast,
            itemTransitionEasing: t.easeStandard,
            itemScalePressed: t.scalePressed
        )
    }
}
