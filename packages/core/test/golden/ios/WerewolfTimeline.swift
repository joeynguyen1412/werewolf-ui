// Generated file, must not be edited by hand. Source: components/timeline.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfTimelineSize {
    case sm
    case md
    case lg
}

public enum WerewolfTimelineItemStatus {
    case `default`
    case success
    case warning
    case danger
    case info
}

fileprivate struct WerewolfTimelineInherited {
    let size: WerewolfTimelineSize
}

private struct WerewolfTimelineInheritedKey: EnvironmentKey {
    static let defaultValue = WerewolfTimelineInherited(size: .md)
}

private extension EnvironmentValues {
    var werewolfTimelineInherited: WerewolfTimelineInherited {
        get { self[WerewolfTimelineInheritedKey.self] }
        set { self[WerewolfTimelineInheritedKey.self] = newValue }
    }
}

public struct WerewolfTimeline<EventsContent: View>: View {
    private let label: String
    private let size: WerewolfTimelineSize
    private let events: EventsContent

    public init(
        label: String = "",
        size: WerewolfTimelineSize = .md,
        @ViewBuilder events: () -> EventsContent
    ) {
        self.label = label
        self.size = size
        self.events = events()
    }

    public var body: some View {
        WerewolfTimelineRendering(size: size, isPressed: false, events: events)
            .environment(\.werewolfTimelineInherited, WerewolfTimelineInherited(size: size))
            .accessibilityElement(children: .contain)
            .applying(label.isEmpty ? nil : label) { $0.accessibilityLabel($1) }
    }
}

private struct WerewolfTimelineRendering<EventsContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let size: WerewolfTimelineSize
    let isPressed: Bool
    let events: EventsContent

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            events
        }
        .werewolfFont(.sans, weight: .regular)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }
}

public struct WerewolfTimelineItem<TitleContent: View>: View {
    @Environment(\.werewolfTimelineInherited) private var inherited
    @Environment(\.werewolfStrings) private var strings
    private let avatar: AnyView?
    private let content: AnyView?
    private let description: AnyView?
    private let icon: AnyView?
    private let last: Bool
    private let status: WerewolfTimelineItemStatus
    private let statusLabel: String
    private let time: AnyView?
    private let title: TitleContent

    public init(
        avatar: AnyView? = nil,
        content: AnyView? = nil,
        description: AnyView? = nil,
        icon: AnyView? = nil,
        last: Bool = false,
        status: WerewolfTimelineItemStatus = .default,
        statusLabel: String = "",
        time: AnyView? = nil,
        @ViewBuilder title: () -> TitleContent
    ) {
        self.avatar = avatar
        self.content = content
        self.description = description
        self.icon = icon
        self.last = last
        self.status = status
        self.statusLabel = statusLabel
        self.time = time
        self.title = title()
    }

    private var statusWord: String {
        if !statusLabel.isEmpty { return statusLabel }
        switch status {
        case .success: return strings.timelineSuccess
        case .warning: return strings.timelineWarning
        case .danger: return strings.timelineDanger
        case .info: return strings.timelineInfo
        default: return ""
        }
    }

    public var body: some View {
        WerewolfTimelineItemRendering(avatar: avatar, content: content, description: description, icon: icon, last: last, size: inherited.size, status: status, statusLabel: statusLabel, time: time, isPressed: false, title: title)
            .accessibilityElement(children: .combine)
            .accessibilityValue(statusWord)
    }
}

private struct WerewolfTimelineItemRendering<TitleContent: View>: View {
    @Environment(\.werewolfTheme) private var t

    let avatar: AnyView?
    let content: AnyView?
    let description: AnyView?
    let icon: AnyView?
    let last: Bool
    let size: WerewolfTimelineSize
    let status: WerewolfTimelineItemStatus
    let statusLabel: String
    let time: AnyView?
    let isPressed: Bool
    let title: TitleContent

    var body: some View {
        HStack(alignment: .top, spacing: itemGap ?? 0) {
            VStack(alignment: .center, spacing: railGap ?? 0) {
                ZStack(alignment: .center) {
                    if let avatar {
                        avatar
                    }
                    if avatar == nil {
                        ZStack(alignment: .center) {
                            if let icon {
                                ZStack(alignment: .center) {
                                    icon
                                        .werewolfIconMdFrame()
                                }
                                .applying(markerIconColor) { $0.foregroundStyle($1) }
                                .applying(markerIconWidth) { $0.frame(width: $1) }
                                .applying(markerIconHeight) { $0.frame(height: $1) }
                                .background(markerIconShape.fill(markerIconBackgroundColor ?? .clear))
                            }
                            if icon == nil {
                                ZStack(alignment: .center) {
                                    Circle()
                                        .fill(dotBackgroundColor ?? .clear)
                                        .applying(dotWidth) { $0.frame(width: $1) }
                                        .applying(dotHeight) { $0.frame(height: $1) }
                                }
                            }
                        }
                    }
                }
                .applying(markerWidth) { $0.frame(width: $1) }
                .applying(markerHeight) { $0.frame(height: $1) }
                if last == false {
                    Rectangle()
                        .fill(connectorBorderColor ?? .clear)
                        .frame(width: connectorBorderInlineStartWidth)
                        .frame(maxHeight: .infinity)
                }
            }
            .applying(last ? nil : railPaddingBottom) { $0.padding(.bottom, $1) }
            .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .center, spacing: headerGap ?? 0) {
                    HStack(alignment: .center, spacing: 0) {
                        title
                            .applying(titleFontSize) { $0.werewolfFont(.sans, size: $1, weight: titleFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                            .applying(titleColor) { $0.foregroundStyle($1) }
                        Spacer(minLength: 0)
                    }
                    .fixedSize(horizontal: false, vertical: true)
                    if let time {
                        time
                            .applying(timeFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                            .applying(timeColor) { $0.foregroundStyle($1) }
                            .layoutPriority(1)
                            .monospacedDigit()
                    }
                }
                .applying(headerMinHeight) { $0.frame(minHeight: $1) }
                if let description {
                    description
                        .applying(descriptionFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                        .applying(descriptionColor) { $0.foregroundStyle($1) }
                }
                if let content {
                    content
                        .applying(contentPaddingTop) { $0.padding(.top, $1) }
                }
            }
            .applying(last ? nil : bodyPaddingBottom) { $0.padding(.bottom, $1) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .fixedSize(horizontal: false, vertical: true)
    }

    private var itemGap: CGFloat? {
        // werewolf:property=item.gap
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

    private var markerHeight: CGFloat? {
        // werewolf:property=marker.height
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

    private var markerWidth: CGFloat? {
        // werewolf:property=marker.width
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

    private var markerIconBackgroundColor: Color? {
        // werewolf:property=markerIcon.background-color
        switch status {
        // werewolf:status=default
        case .default:
            return t.colorBackgroundGray
        // werewolf:status=success
        case .success:
            return t.colorBackgroundSuccess
        // werewolf:status=warning
        case .warning:
            return t.colorBackgroundWarning
        // werewolf:status=danger
        case .danger:
            return t.colorBackgroundDanger
        // werewolf:status=info
        case .info:
            return t.colorBackgroundInfo
        }
    }

    private var markerIconBorderRadius: CGFloat? {
        // werewolf:property=markerIcon.border-radius
        return t.radiusFull
    }

    private var markerIconColor: Color? {
        // werewolf:property=markerIcon.color
        switch status {
        // werewolf:status=default
        case .default:
            return t.colorTextGray
        // werewolf:status=success
        case .success:
            return t.colorTextSuccess
        // werewolf:status=warning
        case .warning:
            return t.colorTextWarning
        // werewolf:status=danger
        case .danger:
            return t.colorTextDanger
        // werewolf:status=info
        case .info:
            return t.colorTextInfo
        }
    }

    private var markerIconHeight: CGFloat? {
        // werewolf:property=markerIcon.height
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

    private var markerIconWidth: CGFloat? {
        // werewolf:property=markerIcon.width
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

    private var dotBackgroundColor: Color? {
        // werewolf:property=dot.background-color
        switch status {
        // werewolf:status=default
        case .default:
            return t.colorGray
        // werewolf:status=success
        case .success:
            return t.colorSuccess
        // werewolf:status=warning
        case .warning:
            return t.colorWarning
        // werewolf:status=danger
        case .danger:
            return t.colorDanger
        // werewolf:status=info
        case .info:
            return t.colorInfo
        }
    }

    private var dotBorderRadius: CGFloat? {
        // werewolf:property=dot.border-radius
        return t.radiusFull
    }

    private var dotHeight: CGFloat? {
        // werewolf:property=dot.height
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingSm
        // werewolf:size=md
        case .md:
            return t.spacingSm + t.spacing2xs
        // werewolf:size=lg
        case .lg:
            return t.spacingMd
        }
    }

    private var dotWidth: CGFloat? {
        // werewolf:property=dot.width
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingSm
        // werewolf:size=md
        case .md:
            return t.spacingSm + t.spacing2xs
        // werewolf:size=lg
        case .lg:
            return t.spacingMd
        }
    }

    private var connectorBorderColor: Color? {
        // werewolf:property=connector.border-color
        return t.colorBorderStrong
    }

    private var connectorBorderInlineStartWidth: CGFloat? {
        // werewolf:property=connector.border-inline-start-width
        return t.borderWidth
    }

    private var bodyPaddingBottom: CGFloat? {
        // werewolf:property=body.padding-bottom
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingLg
        // werewolf:size=md
        case .md:
            return t.spacingXl
        // werewolf:size=lg
        case .lg:
            return t.spacing2xl
        }
    }

    private var headerGap: CGFloat? {
        // werewolf:property=header.gap
        return t.spacingSm
    }

    private var headerMinHeight: CGFloat? {
        // werewolf:property=header.min-height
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

    private var titleColor: Color? {
        // werewolf:property=title.color
        return t.colorTextPrimary
    }

    private var titleFontSize: CGFloat? {
        // werewolf:property=title.font-size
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

    private var titleFontWeight: Double? {
        // werewolf:property=title.font-weight
        return t.fontWeightMedium
    }

    private var timeColor: Color? {
        // werewolf:property=time.color
        return t.colorTextSecondary
    }

    private var timeFontSize: CGFloat? {
        // werewolf:property=time.font-size
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.fontSizeXs
        // werewolf:size=md
        case .md:
            return t.fontSizeXs
        // werewolf:size=lg
        case .lg:
            return t.fontSizeSm
        }
    }

    private var descriptionColor: Color? {
        // werewolf:property=description.color
        return t.colorTextSecondary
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

    private var contentPaddingTop: CGFloat? {
        // werewolf:property=content.padding-top
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXs
        // werewolf:size=md
        case .md:
            return t.spacingSm
        // werewolf:size=lg
        case .lg:
            return t.spacingMd
        }
    }

    private var markerIconShape: some InsettableShape {
        Capsule()
    }

    private var dotShape: some InsettableShape {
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
