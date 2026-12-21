// Generated file, must not be edited by hand. Source: components/stepper.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfStepperOrientation {
    case horizontal
    case vertical
}

public enum WerewolfStepperSize {
    case sm
    case md
    case lg
}

public enum WerewolfStepperItemPreviousStep {
    case none
    case incomplete
    case completed
}

public enum WerewolfStepperItemStatus {
    case upcoming
    case current
    case completed
    case error
}

fileprivate struct WerewolfStepperInherited {
    let orientation: WerewolfStepperOrientation
    let size: WerewolfStepperSize
}

private struct WerewolfStepperInheritedKey: EnvironmentKey {
    static let defaultValue = WerewolfStepperInherited(orientation: .horizontal, size: .md)
}

private extension EnvironmentValues {
    var werewolfStepperInherited: WerewolfStepperInherited {
        get { self[WerewolfStepperInheritedKey.self] }
        set { self[WerewolfStepperInheritedKey.self] = newValue }
    }
}

public struct WerewolfStepper<ItemsContent: View>: View {
    private let label: String
    private let orientation: WerewolfStepperOrientation
    private let size: WerewolfStepperSize
    private let items: ItemsContent

    public init(
        label: String = "",
        orientation: WerewolfStepperOrientation = .horizontal,
        size: WerewolfStepperSize = .md,
        @ViewBuilder items: () -> ItemsContent
    ) {
        self.label = label
        self.orientation = orientation
        self.size = size
        self.items = items()
    }

    public var body: some View {
        WerewolfStepperRendering(orientation: orientation, size: size, isPressed: false, items: items)
            .environment(\.werewolfStepperInherited, WerewolfStepperInherited(orientation: orientation, size: size))
            .accessibilityElement(children: .contain)
            .applying(label.isEmpty ? nil : label) { $0.accessibilityLabel($1) }
    }
}

private struct WerewolfStepperRendering<ItemsContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let orientation: WerewolfStepperOrientation
    let size: WerewolfStepperSize
    let isPressed: Bool
    let items: ItemsContent

    var body: some View {
        VStack(alignment: .center, spacing: 0) {
            if orientation == .horizontal {
                HStack(alignment: .top, spacing: 0) {
                    items
                }
                .frame(maxWidth: .infinity)
            }
            if orientation == .vertical {
                VStack(alignment: .leading, spacing: 0) {
                    items
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }
}

public struct WerewolfStepperItem<TitleContent: View>: View {
    @Environment(\.werewolfStepperInherited) private var inherited
    @Environment(\.werewolfStrings) private var strings
    private let description: AnyView?
    private let goBackLabel: String?
    private let icon: AnyView?
    private let last: Bool
    private let number: String
    private let previousStep: WerewolfStepperItemPreviousStep
    private let status: WerewolfStepperItemStatus
    private let statusLabel: String
    private let action: (() -> Void)?
    private let title: TitleContent

    public init(
        description: AnyView? = nil,
        goBackLabel: String? = nil,
        icon: AnyView? = nil,
        last: Bool = false,
        number: String = "",
        previousStep: WerewolfStepperItemPreviousStep = .none,
        status: WerewolfStepperItemStatus = .upcoming,
        statusLabel: String = "",
        action: (() -> Void)? = nil,
        @ViewBuilder title: () -> TitleContent
    ) {
        self.description = description
        self.goBackLabel = goBackLabel
        self.icon = icon
        self.last = last
        self.number = number
        self.previousStep = previousStep
        self.status = status
        self.statusLabel = statusLabel
        self.action = action
        self.title = title()
    }

    private var statusWord: String {
        if !statusLabel.isEmpty { return statusLabel }
        switch status {
        case .upcoming: return strings.stepUpcoming
        case .current: return strings.stepCurrent
        case .completed: return strings.stepCompleted
        case .error: return strings.stepError
        default: return ""
        }
    }

    private var accessibleStatus: String {
        let resolvedActionLabel = goBackLabel ?? strings.stepGoBack
        if resolvedActionLabel.isEmpty { return statusWord }
        if statusWord.isEmpty { return resolvedActionLabel }
        return "\(statusWord), \(resolvedActionLabel)"
    }

    public var body: some View {
        if let action, status == .completed {
            Button(action: action) {
                WerewolfStepperItemRendering(description: description, icon: icon, last: last, number: number, orientation: inherited.orientation, previousStep: previousStep, size: inherited.size, status: status, statusLabel: statusLabel, isPressed: false, title: title)
            }
            .buttonStyle(WerewolfStepperItemButtonStyle())
            .werewolfHitArea()
            .accessibilityElement(children: .combine)
            .accessibilityValue(accessibleStatus)
        } else {
            WerewolfStepperItemRendering(description: description, icon: icon, last: last, number: number, orientation: inherited.orientation, previousStep: previousStep, size: inherited.size, status: status, statusLabel: statusLabel, isPressed: false, title: title)
                .accessibilityElement(children: .combine)
                .accessibilityValue(statusWord)
        }
    }
}

private struct WerewolfStepperItemButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.werewolfPressScale(configuration.isPressed)
    }
}

private struct WerewolfStepperItemRendering<TitleContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons

    let description: AnyView?
    let icon: AnyView?
    let last: Bool
    let number: String
    let orientation: WerewolfStepperOrientation
    let previousStep: WerewolfStepperItemPreviousStep
    let size: WerewolfStepperSize
    let status: WerewolfStepperItemStatus
    let statusLabel: String
    let isPressed: Bool
    let title: TitleContent

    var body: some View {
        VStack(alignment: .center, spacing: 0) {
            if orientation == .horizontal {
                VStack(alignment: .center, spacing: horizontalStepGap ?? 0) {
                    HStack(alignment: .center, spacing: horizontalRailGap ?? 0) {
                        if previousStep == .none {
                            Spacer()
                        }
                        if previousStep == .incomplete {
                            beforeConnectorShape
                                .fill(beforeConnectorBackgroundColor ?? .clear)
                                .frame(height: beforeConnectorHeight)
                        }
                        if previousStep == .completed {
                            beforeConnectorShape
                                .fill(beforeConnectorBackgroundColor ?? .clear)
                                .frame(height: beforeConnectorHeight)
                        }
                        ZStack(alignment: .center) {
                            if status == .completed {
                                werewolfIcons.check
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: iconWidth ?? 0, height: iconHeight ?? 0)
                                    .foregroundStyle(iconColor ?? .clear)
                                    .accessibilityHidden(true)
                            }
                            if status == .error {
                                werewolfIcons.alertTriangle
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: iconWidth ?? 0, height: iconHeight ?? 0)
                                    .foregroundStyle(iconColor ?? .clear)
                                    .accessibilityHidden(true)
                            }
                            if status == .current {
                                ZStack(alignment: .center) {
                                    if let icon {
                                        icon
                                            .applying(iconColor) { $0.foregroundStyle($1) }
                                            .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                                            .applying(iconHeight) { $0.frame(height: $1) }
                                    }
                                    if icon == nil {
                                        Text(number)
                                            .applying(indicatorTextFontSize) { $0.werewolfFont(.sans, size: $1, weight: indicatorTextFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                                            .applying(indicatorTextColor) { $0.foregroundStyle($1) }
                                            .monospacedDigit()
                                    }
                                }
                            }
                            if status == .upcoming {
                                ZStack(alignment: .center) {
                                    if let icon {
                                        icon
                                            .applying(iconColor) { $0.foregroundStyle($1) }
                                            .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                                            .applying(iconHeight) { $0.frame(height: $1) }
                                    }
                                    if icon == nil {
                                        Text(number)
                                            .applying(indicatorTextFontSize) { $0.werewolfFont(.sans, size: $1, weight: indicatorTextFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                                            .applying(indicatorTextColor) { $0.foregroundStyle($1) }
                                            .monospacedDigit()
                                    }
                                }
                            }
                        }
                        .applying(indicatorColor) { $0.foregroundStyle($1) }
                        .applying(indicatorWidth) { $0.frame(width: $1) }
                        .applying(indicatorHeight) { $0.frame(height: $1) }
                        .frame(maxWidth: indicatorWidth == nil ? .infinity : nil)
                        .background(indicatorShape.fill(indicatorBackgroundColor ?? .clear))
                        if last == false {
                            afterConnectorShape
                                .fill(afterConnectorBackgroundColor ?? .clear)
                                .frame(height: afterConnectorHeight)
                        }
                        if last {
                            Spacer()
                        }
                    }
                    .accessibilityHidden(true)
                    VStack(alignment: .center, spacing: horizontalBodyGap ?? 0) {
                        title
                            .applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: labelFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                            .applying(labelColor) { $0.foregroundStyle($1) }
                        if let description {
                            description
                                .applying(descriptionFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                                .applying(descriptionColor) { $0.foregroundStyle($1) }
                        }
                    }
                    .applying(horizontalBodyPaddingInline) { $0.padding(.horizontal, $1) }
                    .multilineTextAlignment(.center)
                }
                .frame(maxWidth: .infinity)
                .multilineTextAlignment(.center)
            }
            if orientation == .vertical {
                HStack(alignment: .top, spacing: verticalStepGap ?? 0) {
                    VStack(alignment: .center, spacing: railGap ?? 0) {
                        ZStack(alignment: .center) {
                            if status == .completed {
                                werewolfIcons.check
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: iconWidth ?? 0, height: iconHeight ?? 0)
                                    .foregroundStyle(iconColor ?? .clear)
                                    .accessibilityHidden(true)
                            }
                            if status == .error {
                                werewolfIcons.alertTriangle
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: iconWidth ?? 0, height: iconHeight ?? 0)
                                    .foregroundStyle(iconColor ?? .clear)
                                    .accessibilityHidden(true)
                            }
                            if status == .current {
                                ZStack(alignment: .center) {
                                    if let icon {
                                        icon
                                            .applying(iconColor) { $0.foregroundStyle($1) }
                                            .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                                            .applying(iconHeight) { $0.frame(height: $1) }
                                    }
                                    if icon == nil {
                                        Text(number)
                                            .applying(indicatorTextFontSize) { $0.werewolfFont(.sans, size: $1, weight: indicatorTextFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                                            .applying(indicatorTextColor) { $0.foregroundStyle($1) }
                                            .monospacedDigit()
                                    }
                                }
                            }
                            if status == .upcoming {
                                ZStack(alignment: .center) {
                                    if let icon {
                                        icon
                                            .applying(iconColor) { $0.foregroundStyle($1) }
                                            .applying(iconWidth) { $0.font(.system(size: $1)).frame(width: $1) }
                                            .applying(iconHeight) { $0.frame(height: $1) }
                                    }
                                    if icon == nil {
                                        Text(number)
                                            .applying(indicatorTextFontSize) { $0.werewolfFont(.sans, size: $1, weight: indicatorTextFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                                            .applying(indicatorTextColor) { $0.foregroundStyle($1) }
                                            .monospacedDigit()
                                    }
                                }
                            }
                        }
                        .applying(indicatorColor) { $0.foregroundStyle($1) }
                        .applying(indicatorWidth) { $0.frame(width: $1) }
                        .applying(indicatorHeight) { $0.frame(height: $1) }
                        .frame(maxWidth: indicatorWidth == nil ? .infinity : nil)
                        .background(indicatorShape.fill(indicatorBackgroundColor ?? .clear))
                        if last == false {
                            connectorShape
                                .fill(connectorBackgroundColor ?? .clear)
                                .frame(width: connectorWidth)
                                .frame(maxHeight: .infinity)
                        }
                    }
                    .applying(last ? nil : railPaddingBottom) { $0.padding(.bottom, $1) }
                    .accessibilityHidden(true)
                    .multilineTextAlignment(.center)
                    VStack(alignment: .leading, spacing: 0) {
                        HStack(alignment: .center, spacing: 0) {
                            title
                                .applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: labelFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                                .applying(labelColor) { $0.foregroundStyle($1) }
                        }
                        .applying(labelRowMinHeight) { $0.frame(minHeight: $1) }
                        if let description {
                            description
                                .applying(descriptionFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                                .applying(descriptionColor) { $0.foregroundStyle($1) }
                        }
                    }
                    .applying(last ? nil : bodyPaddingBottom) { $0.padding(.bottom, $1) }
                    Spacer(minLength: 0)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    private var horizontalStepGap: CGFloat? {
        // werewolf:property=horizontalStep.gap
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXs
        // werewolf:size=md
        case .md:
            return t.spacingSm
        // werewolf:size=lg
        case .lg:
            return t.spacingSm
        }
    }

    private var horizontalRailGap: CGFloat? {
        // werewolf:property=horizontalRail.gap
        return t.spacingXs
    }

    private var beforeConnectorBackgroundColor: Color? {
        // werewolf:property=beforeConnector.background-color
        switch previousStep {
        // werewolf:previousStep=none
        case .none:
            return t.colorBackgroundGray
        // werewolf:previousStep=incomplete
        case .incomplete:
            return t.colorBackgroundGray
        // werewolf:previousStep=completed
        case .completed:
            return t.colorAccent
        }
    }

    private var beforeConnectorBorderRadius: CGFloat? {
        // werewolf:property=beforeConnector.border-radius
        return t.radiusFull
    }

    private var beforeConnectorHeight: CGFloat? {
        // werewolf:property=beforeConnector.height
        return t.spacing2xs
    }

    private var indicatorBackgroundColor: Color? {
        // werewolf:property=indicator.background-color
        switch status {
        // werewolf:status=upcoming
        case .upcoming:
            return t.colorBackgroundGray
        // werewolf:status=current
        case .current:
            return t.colorAccent
        // werewolf:status=completed
        case .completed:
            return t.colorAccent
        // werewolf:status=error
        case .error:
            return t.colorBackgroundDanger
        }
    }

    private var indicatorBorderRadius: CGFloat? {
        // werewolf:property=indicator.border-radius
        return t.radiusFull
    }

    private var indicatorColor: Color? {
        // werewolf:property=indicator.color
        switch status {
        // werewolf:status=upcoming
        case .upcoming:
            return t.colorTextGray
        // werewolf:status=current
        case .current:
            return t.colorTextOnAccent
        // werewolf:status=completed
        case .completed:
            return t.colorTextOnAccent
        // werewolf:status=error
        case .error:
            return t.colorTextDanger
        }
    }

    private var indicatorHeight: CGFloat? {
        // werewolf:property=indicator.height
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXl
        // werewolf:size=md
        case .md:
            return t.spacing2xl
        // werewolf:size=lg
        case .lg:
            return t.spacing2xl + t.spacingSm
        }
    }

    private var indicatorWidth: CGFloat? {
        // werewolf:property=indicator.width
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXl
        // werewolf:size=md
        case .md:
            return t.spacing2xl
        // werewolf:size=lg
        case .lg:
            return t.spacing2xl + t.spacingSm
        }
    }

    private var iconColor: Color? {
        // werewolf:property=icon.color
        switch status {
        // werewolf:status=upcoming
        case .upcoming:
            return t.colorTextGray
        // werewolf:status=current
        case .current:
            return t.colorIconOnAccent
        // werewolf:status=completed
        case .completed:
            return t.colorIconOnAccent
        // werewolf:status=error
        case .error:
            return t.colorTextDanger
        }
    }

    private var iconHeight: CGFloat? {
        // werewolf:property=icon.height
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeIconSm
        // werewolf:size=md
        case .md:
            return t.sizeIconMd
        // werewolf:size=lg
        case .lg:
            return t.sizeIconLg
        }
    }

    private var iconWidth: CGFloat? {
        // werewolf:property=icon.width
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.sizeIconSm
        // werewolf:size=md
        case .md:
            return t.sizeIconMd
        // werewolf:size=lg
        case .lg:
            return t.sizeIconLg
        }
    }

    private var indicatorTextColor: Color? {
        // werewolf:property=indicatorText.color
        switch status {
        // werewolf:status=upcoming
        case .upcoming:
            return t.colorTextGray
        // werewolf:status=current
        case .current:
            return t.colorTextOnAccent
        // werewolf:status=completed
        case .completed:
            return t.colorTextOnAccent
        // werewolf:status=error
        case .error:
            return t.colorTextDanger
        }
    }

    private var indicatorTextFontSize: CGFloat? {
        // werewolf:property=indicatorText.font-size
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.fontSizeXs
        // werewolf:size=md
        case .md:
            return t.fontSizeSm
        // werewolf:size=lg
        case .lg:
            return t.fontSizeMd
        }
    }

    private var indicatorTextFontWeight: Double? {
        // werewolf:property=indicatorText.font-weight
        return t.fontWeightMedium
    }

    private var afterConnectorBackgroundColor: Color? {
        // werewolf:property=afterConnector.background-color
        switch status {
        // werewolf:status=upcoming
        case .upcoming:
            return t.colorBackgroundGray
        // werewolf:status=current
        case .current:
            return t.colorBackgroundGray
        // werewolf:status=completed
        case .completed:
            return t.colorAccent
        // werewolf:status=error
        case .error:
            return t.colorBackgroundGray
        }
    }

    private var afterConnectorBorderRadius: CGFloat? {
        // werewolf:property=afterConnector.border-radius
        return t.radiusFull
    }

    private var afterConnectorHeight: CGFloat? {
        // werewolf:property=afterConnector.height
        return t.spacing2xs
    }

    private var horizontalBodyGap: CGFloat? {
        // werewolf:property=horizontalBody.gap
        return t.spacing2xs
    }

    private var horizontalBodyPaddingInline: CGFloat? {
        // werewolf:property=horizontalBody.padding-inline
        return t.spacingXs
    }

    private var labelColor: Color? {
        // werewolf:property=label.color
        switch status {
        // werewolf:status=upcoming
        case .upcoming:
            return t.colorTextSecondary
        // werewolf:status=current
        case .current:
            return t.colorTextPrimary
        // werewolf:status=completed
        case .completed:
            return t.colorTextPrimary
        // werewolf:status=error
        case .error:
            return t.colorTextDanger
        }
    }

    private var labelFontSize: CGFloat? {
        // werewolf:property=label.font-size
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.fontSizeSm
        // werewolf:size=md
        case .md:
            return t.fontSizeMd
        // werewolf:size=lg
        case .lg:
            return t.fontSizeLg
        }
    }

    private var labelFontWeight: Double? {
        // werewolf:property=label.font-weight
        switch status {
        // werewolf:status=upcoming
        case .upcoming:
            return nil
        // werewolf:status=current
        case .current:
            return t.fontWeightMedium
        // werewolf:status=completed
        case .completed:
            return nil
        // werewolf:status=error
        case .error:
            return nil
        }
    }

    private var descriptionColor: Color? {
        // werewolf:property=description.color
        return t.colorTextTertiary
    }

    private var descriptionFontSize: CGFloat? {
        // werewolf:property=description.font-size
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.fontSizeXs
        // werewolf:size=md
        case .md:
            return t.fontSizeSm
        // werewolf:size=lg
        case .lg:
            return t.fontSizeMd
        }
    }

    private var verticalStepGap: CGFloat? {
        // werewolf:property=verticalStep.gap
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingSm
        // werewolf:size=md
        case .md:
            return t.spacingMd
        // werewolf:size=lg
        case .lg:
            return t.spacingLg
        }
    }

    private var railGap: CGFloat? {
        // werewolf:property=rail.gap
        return t.spacingXs
    }

    private var railPaddingBottom: CGFloat? {
        // werewolf:property=rail.padding-bottom
        return t.spacingXs
    }

    private var connectorBackgroundColor: Color? {
        // werewolf:property=connector.background-color
        switch status {
        // werewolf:status=upcoming
        case .upcoming:
            return t.colorBackgroundGray
        // werewolf:status=current
        case .current:
            return t.colorBackgroundGray
        // werewolf:status=completed
        case .completed:
            return t.colorAccent
        // werewolf:status=error
        case .error:
            return t.colorBackgroundGray
        }
    }

    private var connectorBorderRadius: CGFloat? {
        // werewolf:property=connector.border-radius
        return t.radiusFull
    }

    private var connectorWidth: CGFloat? {
        // werewolf:property=connector.width
        return t.spacing2xs
    }

    private var bodyPaddingBottom: CGFloat? {
        // werewolf:property=body.padding-bottom
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXl
        // werewolf:size=md
        case .md:
            return t.spacing2xl
        // werewolf:size=lg
        case .lg:
            return t.spacing3xl
        }
    }

    private var labelRowMinHeight: CGFloat? {
        // werewolf:property=labelRow.min-height
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXl
        // werewolf:size=md
        case .md:
            return t.spacing2xl
        // werewolf:size=lg
        case .lg:
            return t.spacing2xl + t.spacingSm
        }
    }

    private var beforeConnectorShape: some InsettableShape {
        Capsule()
    }

    private var indicatorShape: some InsettableShape {
        Capsule()
    }

    private var afterConnectorShape: some InsettableShape {
        Capsule()
    }

    private var connectorShape: some InsettableShape {
        Capsule()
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
}
