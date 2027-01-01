// Generated file, must not be edited by hand. Source: components/tool-call.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfToolCallStatus {
    case running
    case success
    case error
}

public struct WerewolfToolCall<Content: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfStrings) private var strings

    private let title: String
    private let tool: String?
    private let status: WerewolfToolCallStatus
    private let duration: String?
    private let input: String?
    private let output: String?
    private let open: Bool?
    private let defaultOpen: Bool
    private let onOpenChange: ((Bool) -> Void)?
    private let labels: WerewolfToolCallLabels?
    private let content: Content

    public init(
        title: String,
        tool: String? = nil,
        status: WerewolfToolCallStatus = .success,
        duration: String? = nil,
        input: String? = nil,
        output: String? = nil,
        open: Bool? = nil,
        defaultOpen: Bool = false,
        onOpenChange: ((Bool) -> Void)? = nil,
        labels: WerewolfToolCallLabels? = nil,
        @ViewBuilder content: () -> Content
    ) {
        self.title = title
        self.tool = tool
        self.status = status
        self.duration = duration
        self.input = input
        self.output = output
        self.open = open
        self.defaultOpen = defaultOpen
        self.onOpenChange = onOpenChange
        self.labels = labels
        self.content = content()
    }

    public var body: some View {
        WerewolfToolCallView(
            title: title,
            tool: tool,
            kind: kind,
            duration: duration,
            input: input,
            output: output,
            hasContent: Content.self != EmptyView.self,
            open: open,
            defaultOpen: defaultOpen,
            onOpenChange: onOpenChange,
            labels: labels ?? WerewolfToolCallLabels(strings: strings),
            style: style,
            content: { content }
        )
    }

    private var kind: WerewolfToolCallKind {
        switch status {
        // werewolf:status=running
        case .running:
            return .running
        // werewolf:status=success
        case .success:
            return .success
        // werewolf:status=error
        case .error:
            return .error
        }
    }

    private var style: WerewolfToolCallStyle {
        _ = t.fontFamilySans
        _ = t.fontFamilyMono
        let statusColor: Color
        let outputPayloadBorderColor: Color
        let outputPayloadBackgroundColor: Color
        let outputPayloadTextColor: Color
        switch status {
        // werewolf:status=running
        case .running:
            statusColor = t.colorIconSecondary
            outputPayloadBorderColor = t.colorBorder
            outputPayloadBackgroundColor = t.colorBackgroundPage
            outputPayloadTextColor = t.colorTextSecondary
        // werewolf:status=success
        case .success:
            statusColor = t.colorTextSuccess
            outputPayloadBorderColor = t.colorBorder
            outputPayloadBackgroundColor = t.colorBackgroundPage
            outputPayloadTextColor = t.colorTextSecondary
        // werewolf:status=error
        case .error:
            statusColor = t.colorTextDanger
            outputPayloadBorderColor = t.colorBorderDanger
            outputPayloadBackgroundColor = t.colorBackgroundDanger
            outputPayloadTextColor = t.colorTextDanger
        }
        return WerewolfToolCallStyle(
            rootBackgroundColor: t.colorBackgroundSunken,
            rootBorderColor: t.colorBorder,
            rootBorderWidth: t.borderWidth,
            rootRadius: t.radiusContainer,
            rootTextColor: t.colorTextPrimary,
            headerMinHeight: t.sizeElementMd,
            headerPaddingInline: t.spacingMd,
            headerPaddingBlock: t.spacingSm,
            headerGap: t.spacingSm,
            headerRadius: t.radiusContainer,
            headerHoverOverlay: t.colorOverlayHover,
            headerPressedOverlay: t.colorOverlayPressed,
            headerTransitionDuration: t.durationFast,
            headerTransitionEasing: t.easeStandard,
            statusColor: statusColor,
            titleFontSize: t.fontSizeSm,
            titleFontWeight: t.fontWeightMedium,
            titleColor: t.colorTextPrimary,
            toolFontSize: t.fontSizeXs,
            toolColor: t.colorTextTertiary,
            durationFontSize: t.fontSizeXs,
            durationColor: t.colorTextTertiary,
            chevronColor: t.colorIconSecondary,
            chevronTransitionDuration: t.durationMedium,
            chevronTransitionEasing: t.easeStandard,
            contentFontSize: t.fontSizeSm,
            contentColor: t.colorTextSecondary,
            contentTransitionDuration: t.durationMedium,
            contentTransitionEasing: t.easeEnter,
            bodyPadding: t.spacingMd,
            bodyGap: t.spacingSm,
            bodyBorderTopWidth: t.borderWidth,
            bodyBorderColor: t.colorBorder,
            labelFontSize: t.fontSizeXs,
            labelFontWeight: t.fontWeightMedium,
            labelColor: t.colorTextSecondary,
            payloadRadius: t.radiusInner,
            payloadBorderWidth: t.borderWidth,
            payloadBorderColor: t.colorBorder,
            payloadBackgroundColor: t.colorBackgroundPage,
            payloadPaddingInline: t.spacingSm,
            payloadPaddingBlock: t.spacingXs,
            payloadFontSize: t.fontSizeXs,
            payloadTextColor: t.colorTextSecondary,
            outputPayloadBorderColor: outputPayloadBorderColor,
            outputPayloadBackgroundColor: outputPayloadBackgroundColor,
            outputPayloadTextColor: outputPayloadTextColor,
            focusRingColor: t.colorFocusRing,
            focusRingWidth: t.outlineWidthFocusRing,
            focusRingOffset: t.outlineOffsetFocusRing
        )
    }
}

public extension WerewolfToolCall where Content == EmptyView {
    init(
        title: String,
        tool: String? = nil,
        status: WerewolfToolCallStatus = .success,
        duration: String? = nil,
        input: String? = nil,
        output: String? = nil,
        open: Bool? = nil,
        defaultOpen: Bool = false,
        onOpenChange: ((Bool) -> Void)? = nil,
        labels: WerewolfToolCallLabels? = nil
    ) {
        self.init(
            title: title,
            tool: tool,
            status: status,
            duration: duration,
            input: input,
            output: output,
            open: open,
            defaultOpen: defaultOpen,
            onOpenChange: onOpenChange,
            labels: labels,
            content: { EmptyView() }
        )
    }
}
