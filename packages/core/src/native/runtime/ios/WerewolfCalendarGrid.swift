// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

struct WerewolfCalendarStyle {
    var rootFontFamily: String
    var rootColor: Color
    var rootPadding: CGFloat
    var labelFontSize: CGFloat
    var labelFontWeight: Double
    var labelHeight: CGFloat
    var headFontSize: CGFloat
    var headFontWeight: Double
    var headColor: Color
    var itemHeight: CGFloat
    var itemBorderWidth: CGFloat
    var itemRadius: CGFloat
    var itemFontSize: CGFloat
    var itemFontWeight: Double
    var itemHoverOverlay: Color
    var itemPressedOverlay: Color
    var itemDisabledColor: Color
    var selectedBackgroundColor: Color
    var selectedColor: Color
    var iconColor: Color
    var rangeBackgroundColor: Color
    var rangeColor: Color
    var focusRingColor: Color
    var focusRingWidth: CGFloat
    var focusRingOffset: CGFloat
    var itemTransitionDuration: Double
    var itemTransitionEasing: WerewolfEasing
    var itemScalePressed: CGFloat
}

/// Token-driven 7-column month grid for single and range date picking on iOS 16+.
struct WerewolfCalendarGrid: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var icons
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.isEnabled) private var isEnabled
    private let motion = WerewolfMotion()

    let isRange: Bool
    let value: WerewolfDatePickerValue?
    let minDate: String?
    let maxDate: String?
    let weekStartsOn: Int?
    let rangeStartLabel: String
    let rangeEndLabel: String
    let style: WerewolfCalendarStyle
    let onChange: (WerewolfDatePickerValue?) -> Void

    @State private var displayedMonth: WerewolfYearMonth

    init(
        isRange: Bool,
        value: WerewolfDatePickerValue?,
        minDate: String?,
        maxDate: String?,
        weekStartsOn: Int?,
        rangeStartLabel: String,
        rangeEndLabel: String,
        style: WerewolfCalendarStyle,
        onChange: @escaping (WerewolfDatePickerValue?) -> Void
    ) {
        self.isRange = isRange
        self.value = value
        self.minDate = minDate
        self.maxDate = maxDate
        self.weekStartsOn = weekStartsOn
        self.rangeStartLabel = rangeStartLabel
        self.rangeEndLabel = rangeEndLabel
        self.style = style
        self.onChange = onChange
        let today = WerewolfCalendarMath.todayIsoDate()
        self._displayedMonth = State(initialValue: WerewolfCalendarMath.initialMonth(value: value, todayIso: today, minDate: minDate, maxDate: maxDate))
    }

    private var resolvedWeekStart: Int {
        weekStartsOn ?? WerewolfCalendarMath.defaultWeekStartsOn()
    }

    private var todayIso: String {
        WerewolfCalendarMath.todayIsoDate()
    }

    private var canPrev: Bool {
        isEnabled && WerewolfCalendarMath.canNavigateMonth(
            year: displayedMonth.year,
            month: displayedMonth.month,
            delta: -1,
            minDate: minDate,
            maxDate: maxDate
        )
    }

    private var canNext: Bool {
        isEnabled && WerewolfCalendarMath.canNavigateMonth(
            year: displayedMonth.year,
            month: displayedMonth.month,
            delta: 1,
            minDate: minDate,
            maxDate: maxDate
        )
    }

    var body: some View {
        let cells = WerewolfCalendarMath.monthGridDays(
            year: displayedMonth.year,
            month: displayedMonth.month,
            weekStartsOn: resolvedWeekStart
        )
        let rows = stride(from: 0, to: cells.count, by: 7).map { index in
            Array(cells[index..<Swift.min(index + 7, cells.count)])
        }
        let weekdays = WerewolfCalendarMath.weekdaySymbols(weekStartsOn: resolvedWeekStart)

        VStack(spacing: t.spacingSm) {
            captionRow
            weekdayHeader(weekdays)
            VStack(spacing: t.spacing2xs) {
                ForEach(rows.indices, id: \.self) { rowIndex in
                    HStack(spacing: 0) {
                        ForEach(rows[rowIndex], id: \.iso) { cell in
                            dayCell(cell)
                        }
                    }
                }
            }
        }
        .padding(style.rootPadding)
    }

    private var captionRow: some View {
        let title = WerewolfCalendarMath.monthYearTitle(year: displayedMonth.year, month: displayedMonth.month)
        return HStack(spacing: t.spacingXs) {
            navButton(isNext: false, enabled: canPrev, label: strings.previousMonth) {
                stepMonth(-1)
            }
            Spacer(minLength: t.spacingXs)
            Text(title)
                .werewolfFont(.sans, size: style.labelFontSize, weight: WerewolfFonts.weight(forToken: style.labelFontWeight))
                .foregroundColor(style.rootColor)
                .multilineTextAlignment(.center)
                .accessibilityAddTraits(.isHeader)
            Spacer(minLength: t.spacingXs)
            navButton(isNext: true, enabled: canNext, label: strings.nextMonth) {
                stepMonth(1)
            }
        }
        .frame(minHeight: style.labelHeight)
    }

    private func navButton(isNext: Bool, enabled: Bool, label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            icons.chevronEnd
                .resizable()
                .renderingMode(.template)
                .aspectRatio(contentMode: .fit)
                .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                .scaleEffect(x: isNext ? 1 : -1, y: 1)
                .foregroundColor(enabled ? style.iconColor : style.itemDisabledColor)
                .frame(width: t.sizeElementSm, height: t.sizeElementSm)
        }
        .buttonStyle(WerewolfCalendarButtonStyle(
            hoverOverlay: style.itemHoverOverlay,
            pressedOverlay: style.itemPressedOverlay,
            cornerRadius: style.itemRadius
        ))
        .disabled(!enabled)
        .accessibilityLabel(label)
    }

    private func weekdayHeader(_ weekdays: [String]) -> some View {
        HStack(spacing: 0) {
            ForEach(weekdays.indices, id: \.self) { index in
                Text(weekdays[index])
                    .werewolfFont(.sans, size: style.headFontSize, weight: WerewolfFonts.weight(forToken: style.headFontWeight))
                    .foregroundColor(style.headColor)
                    .frame(maxWidth: .infinity)
                    .padding(.bottom, t.spacingXs)
                    .accessibilityHidden(true)
            }
        }
    }

    @ViewBuilder
    private func dayCell(_ cell: WerewolfCalendarDay) -> some View {
        let cellMinHeight = Swift.max(style.itemHeight, t.sizeTargetMin)
        if !cell.inMonth {
            Color.clear
                .frame(maxWidth: .infinity, minHeight: cellMinHeight)
        } else {
            let disabled = WerewolfCalendarMath.isDateDisabled(
                cell.iso,
                minDate: minDate,
                maxDate: maxDate,
                disabled: !isEnabled
            )
            let state = selectionState(for: cell.iso)
            let isToday = cell.iso == todayIso
            let textColor = dayTextColor(state: state, disabled: disabled)
            let a11yLabel = WerewolfCalendarMath.dayAccessibilityLabel(
                year: cell.year,
                month: cell.month,
                day: cell.day,
                isSelected: state.isSelected,
                isRangeStart: state.isStart,
                isRangeEnd: state.isEnd,
                rangeStartLabel: rangeStartLabel,
                rangeEndLabel: rangeEndLabel,
                selectedLabel: strings.selected
            )

            Button {
                handleDayTap(cell.iso)
            } label: {
                Text("\(cell.day)")
                    .monospacedDigit()
                    .werewolfFont(.sans, size: style.itemFontSize, weight: WerewolfFonts.weight(forToken: style.itemFontWeight))
                    .foregroundColor(textColor)
                    .frame(maxWidth: .infinity, minHeight: style.itemHeight)
                    .padding(.vertical, t.spacing2xs)
                    .background(dayBackground(state: state))
                    .overlay(
                        WerewolfRoundedRectangle(cornerRadius: style.itemRadius, theme: t)
                            .strokeBorder(isToday ? textColor : Color.clear, lineWidth: style.itemBorderWidth)
                    )
            }
            .buttonStyle(WerewolfCalendarDayButtonStyle(
                hoverOverlay: state.isSolidEnd ? t.colorOverlayHoverOnAccent : style.itemHoverOverlay,
                pressedOverlay: state.isSolidEnd ? t.colorOverlayPressedOnAccent : style.itemPressedOverlay,
                cornerRadius: style.itemRadius,
                roundLeading: state.roundLeading,
                roundTrailing: state.roundTrailing
            ))
            .frame(maxWidth: .infinity, minHeight: cellMinHeight)
            .disabled(disabled)
            .accessibilityLabel(a11yLabel)
            .accessibilityAddTraits(state.isSelected ? .isSelected : [])
        }
    }

    private func stepMonth(_ delta: Int) {
        let next = WerewolfCalendarMath.shiftMonth(year: displayedMonth.year, month: displayedMonth.month, delta: delta)
        withAnimation(motion.animation(t.easeEnter, duration: t.durationMedium)) {
            displayedMonth = next
        }
        let title = WerewolfCalendarMath.monthYearTitle(year: next.year, month: next.month)
        UIAccessibility.post(notification: .announcement, argument: title)
    }

    private func handleDayTap(_ iso: String) {
        if isRange {
            let current = value?.rangeValue
            let next = WerewolfCalendarMath.selectRange(
                current: current,
                tapped: iso,
                minDate: minDate,
                maxDate: maxDate,
                disabled: !isEnabled
            )
            onChange(next.map { .range(from: $0.from, to: $0.to) })
        } else {
            let current = value?.singleValue
            if let next = WerewolfCalendarMath.selectSingle(
                current: current,
                tapped: iso,
                minDate: minDate,
                maxDate: maxDate,
                disabled: !isEnabled
            ) {
                onChange(.single(next))
            }
        }
    }

    private struct DaySelectionState {
        let isSelected: Bool
        let isSolidEnd: Bool
        let isRangeMiddle: Bool
        let isStart: Bool
        let isEnd: Bool
        let roundLeading: Bool
        let roundTrailing: Bool
    }

    private func selectionState(for iso: String) -> DaySelectionState {
        if !isRange {
            let picked = value?.singleValue == iso
            return DaySelectionState(
                isSelected: picked,
                isSolidEnd: picked,
                isRangeMiddle: false,
                isStart: false,
                isEnd: false,
                roundLeading: true,
                roundTrailing: true
            )
        }
        guard let range = value?.rangeValue else {
            return DaySelectionState(
                isSelected: false,
                isSolidEnd: false,
                isRangeMiddle: false,
                isStart: false,
                isEnd: false,
                roundLeading: true,
                roundTrailing: true
            )
        }
        if let to = range.to {
            if range.from == to && iso == range.from {
                return DaySelectionState(
                    isSelected: true,
                    isSolidEnd: true,
                    isRangeMiddle: false,
                    isStart: true,
                    isEnd: true,
                    roundLeading: true,
                    roundTrailing: true
                )
            }
            if iso == range.from {
                return DaySelectionState(
                    isSelected: true,
                    isSolidEnd: true,
                    isRangeMiddle: false,
                    isStart: true,
                    isEnd: false,
                    roundLeading: true,
                    roundTrailing: false
                )
            }
            if iso == to {
                return DaySelectionState(
                    isSelected: true,
                    isSolidEnd: true,
                    isRangeMiddle: false,
                    isStart: false,
                    isEnd: true,
                    roundLeading: false,
                    roundTrailing: true
                )
            }
            if iso > range.from && iso < to {
                return DaySelectionState(
                    isSelected: true,
                    isSolidEnd: false,
                    isRangeMiddle: true,
                    isStart: false,
                    isEnd: false,
                    roundLeading: false,
                    roundTrailing: false
                )
            }
            return DaySelectionState(
                isSelected: false,
                isSolidEnd: false,
                isRangeMiddle: false,
                isStart: false,
                isEnd: false,
                roundLeading: true,
                roundTrailing: true
            )
        }
        let isAnchor = iso == range.from
        return DaySelectionState(
            isSelected: isAnchor,
            isSolidEnd: isAnchor,
            isRangeMiddle: false,
            isStart: isAnchor,
            isEnd: false,
            roundLeading: true,
            roundTrailing: true
        )
    }

    private func dayTextColor(state: DaySelectionState, disabled: Bool) -> Color {
        if disabled { return style.itemDisabledColor }
        if state.isSolidEnd { return style.selectedColor }
        if state.isRangeMiddle { return style.rangeColor }
        return style.rootColor
    }

    @ViewBuilder
    private func dayBackground(state: DaySelectionState) -> some View {
        let fill: Color = state.isSolidEnd ? style.selectedBackgroundColor : (state.isRangeMiddle ? style.rangeBackgroundColor : .clear)
        if state.roundLeading && state.roundTrailing {
            WerewolfRoundedRectangle(cornerRadius: style.itemRadius, theme: t).fill(fill)
        } else {
            let leadingRadius = state.roundLeading ? style.itemRadius : 0
            let trailingRadius = state.roundTrailing ? style.itemRadius : 0
            let cornerStyle: RoundedCornerStyle = t.cornerSmoothing > 0 ? .continuous : .circular
            UnevenRoundedRectangle(
                topLeadingRadius: leadingRadius,
                bottomLeadingRadius: leadingRadius,
                bottomTrailingRadius: trailingRadius,
                topTrailingRadius: trailingRadius,
                style: cornerStyle
            )
            .fill(fill)
        }
    }
}

private struct WerewolfCalendarButtonStyle: ButtonStyle {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled

    let hoverOverlay: Color
    let pressedOverlay: Color
    let cornerRadius: CGFloat

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .background(
                WerewolfRoundedRectangle(cornerRadius: cornerRadius, theme: t)
                    .fill(configuration.isPressed && isEnabled ? pressedOverlay : .clear)
            )
            .werewolfPressScale(configuration.isPressed && isEnabled)
            .werewolfHitArea()
    }
}

private struct WerewolfCalendarDayButtonStyle: ButtonStyle {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled

    let hoverOverlay: Color
    let pressedOverlay: Color
    let cornerRadius: CGFloat
    let roundLeading: Bool
    let roundTrailing: Bool

    func makeBody(configuration: Configuration) -> some View {
        let overlayColor: Color = configuration.isPressed && isEnabled ? pressedOverlay : .clear
        let leadingRadius = roundLeading ? cornerRadius : 0
        let trailingRadius = roundTrailing ? cornerRadius : 0
        let cornerStyle: RoundedCornerStyle = t.cornerSmoothing > 0 ? .continuous : .circular

        configuration.label
            .overlay(
                UnevenRoundedRectangle(
                    topLeadingRadius: leadingRadius,
                    bottomLeadingRadius: leadingRadius,
                    bottomTrailingRadius: trailingRadius,
                    topTrailingRadius: trailingRadius,
                    style: cornerStyle
                )
                .fill(overlayColor)
            )
            .werewolfPressScale(configuration.isPressed && isEnabled)
    }
}
