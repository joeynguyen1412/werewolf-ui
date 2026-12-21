// Generated file, must not be edited by hand. Source: components/composer.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public struct WerewolfComposerReply: Equatable {
    public var author: String
    public var text: String

    public init(author: String, text: String) {
        self.author = author
        self.text = text
    }
}

public struct WerewolfComposer: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.isEnabled) private var isEnabled
    @State private var internalText: String
    @State private var isHovered = false
    @FocusState private var isFocused: Bool
    private let motion = WerewolfMotion()

    private let label: String
    private let value: String?
    private let defaultValue: String
    private let onValueChange: ((String) -> Void)?
    private let onSubmit: ((String) -> Void)?
    private let placeholder: String
    private let canSubmit: Bool?
    private let pending: Bool
    private let onStop: (() -> Void)?
    private let disabled: Bool
    private let maxRows: Int
    private let autoFocus: Bool
    private let actions: AnyView?
    private let attachments: AnyView?
    private let replyTo: WerewolfComposerReply?
    private let onCancelReply: (() -> Void)?
    private let sendLabel: String?
    private let stopLabel: String?
    private let replyingToLabel: String?
    private let cancelReplyLabel: String?

    public init(
        label: String,
        value: String? = nil,
        defaultValue: String = "",
        onValueChange: ((String) -> Void)? = nil,
        onSubmit: ((String) -> Void)? = nil,
        placeholder: String = "",
        canSubmit: Bool? = nil,
        pending: Bool = false,
        onStop: (() -> Void)? = nil,
        disabled: Bool = false,
        maxRows: Int = 8,
        autoFocus: Bool = false,
        actions: AnyView? = nil,
        attachments: AnyView? = nil,
        replyTo: WerewolfComposerReply? = nil,
        onCancelReply: (() -> Void)? = nil,
        sendLabel: String? = nil,
        stopLabel: String? = nil,
        replyingToLabel: String? = nil,
        cancelReplyLabel: String? = nil
    ) {
        self.label = label
        self.value = value
        self.defaultValue = defaultValue
        self.onValueChange = onValueChange
        self.onSubmit = onSubmit
        self.placeholder = placeholder
        self.canSubmit = canSubmit
        self.pending = pending
        self.onStop = onStop
        self.disabled = disabled
        self.maxRows = maxRows
        self.autoFocus = autoFocus
        self.actions = actions
        self.attachments = attachments
        self.replyTo = replyTo
        self.onCancelReply = onCancelReply
        self.sendLabel = sendLabel
        self.stopLabel = stopLabel
        self.replyingToLabel = replyingToLabel
        self.cancelReplyLabel = cancelReplyLabel
        self._internalText = State(initialValue: defaultValue)
    }

    private var effectiveDisabled: Bool { disabled || !isEnabled }
    private var currentText: String { value ?? internalText }
    private var isControlled: Bool { value != nil }
    private var sendable: Bool { !effectiveDisabled && !pending && (canSubmit ?? !currentText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty) }
    private var stoppable: Bool { pending && onStop != nil && !effectiveDisabled }
    private var rootShape: RoundedRectangle { RoundedRectangle(cornerRadius: t.radiusContainer) }

    private var fieldBinding: Binding<String> {
        Binding(
            get: { currentText },
            set: { next in
                if !isControlled { internalText = next }
                onValueChange?(next)
            }
        )
    }

    private var rootBorderColor: Color {
        if isFocused && !effectiveDisabled { return t.colorFocusRing }
        if isHovered && !effectiveDisabled { return t.colorBorderControl }
        return t.colorBorderStrong
    }

    private var ringColor: Color? { isFocused && !effectiveDisabled ? t.colorBorder : nil }
    private var ringWidth: CGFloat? { isFocused && !effectiveDisabled ? t.outlineOffsetFocusRing + t.outlineWidthFocusRing : nil }
    private var rootFontFamily: String { t.fontFamilySans }
    private var inputColor: Color { effectiveDisabled ? t.colorTextDisabled : t.colorTextPrimary }
    private var placeholderColor: Color { effectiveDisabled ? t.colorTextDisabled : t.colorTextSecondary }
    private var stateKey: [Bool] { [isHovered, isFocused, effectiveDisabled] }
    private var rootDash: [CGFloat] { effectiveDisabled ? [t.spacing2xs, t.spacing2xs] : [] }
    private var rootShadows: [WerewolfShadowLayer]? { isFocused && !effectiveDisabled ? t.shadowGlowAccent : nil }
    private var rootFill: Color { effectiveDisabled ? .clear : (isFocused ? t.colorBackgroundRaised : t.colorBackgroundWell) }

    private func send() {
        guard sendable else { return }
        let textToSend = currentText
        onSubmit?(textToSend)
        if !isControlled { internalText = "" }
        isFocused = true
    }

    @ViewBuilder
    private func replyBanner(_ reply: WerewolfComposerReply) -> some View {
        HStack(spacing: t.spacingSm) {
            werewolfIcons.arrowBackUp
                .resizable()
                .scaledToFit()
                .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                .foregroundStyle(t.colorIconSecondary)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 0) {
                Text(reply.author)
                    .werewolfFont(.sans, size: t.fontSizeXs, weight: WerewolfFonts.weight(forToken: t.fontWeightMedium))
                    .foregroundStyle(t.colorTextSecondary)
                    .lineLimit(1)
                Text(reply.text)
                    .werewolfFont(.sans, size: t.fontSizeXs, weight: .regular)
                    .foregroundStyle(t.colorTextTertiary)
                    .lineLimit(1)
            }
            Spacer(minLength: 0)
            if let onCancelReply {
                WerewolfButton(iconOnly: true, accessibilityLabel: cancelReplyLabel ?? strings.cancelReply, size: .sm, variant: .ghost, action: onCancelReply) {
                    werewolfIcons.x
                        .resizable()
                        .scaledToFit()
                        .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                }
                .disabled(effectiveDisabled)
            }
        }
        .padding(.leading, t.spacingSm)
        .overlay(alignment: .leading) { Rectangle().fill(t.colorBorderStrong).frame(width: t.borderWidth) }
        .transition(.opacity)
    }

    @ViewBuilder
    private var textField: some View {
        ZStack(alignment: .topLeading) {
            if currentText.isEmpty && !placeholder.isEmpty {
                Text(placeholder)
                    .allowsHitTesting(false)
                    .werewolfFont(.sans, size: t.fontSizeInput, weight: .regular, lineHeight: t.bodyLeading)
                    .foregroundStyle(placeholderColor)
            }
            TextField("", text: fieldBinding, axis: .vertical)
                .textFieldStyle(.plain)
                .lineLimit(1...max(1, maxRows))
                .submitLabel(.send)
                .focused($isFocused)
                .disabled(effectiveDisabled)
                .werewolfFont(.sans, size: t.fontSizeInput, weight: .regular, lineHeight: t.bodyLeading)
                .foregroundStyle(inputColor)
                .accessibilityLabel(label)
                .accessibilityHint(replyTo.map { "\(replyingToLabel ?? strings.replyingTo) \($0.author): \($0.text)" } ?? "")
        }
    }

    @ViewBuilder
    private var toolbar: some View {
        HStack(spacing: t.spacingSm) {
            if let actions {
                actions
            }
            Spacer(minLength: 0)
            if stoppable, let onStop {
                WerewolfButton(iconOnly: true, accessibilityLabel: stopLabel ?? strings.stop, size: .sm, variant: .secondary, action: onStop) {
                    werewolfIcons.stop
                        .resizable()
                        .scaledToFit()
                        .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                }
            } else {
                WerewolfButton(iconOnly: true, accessibilityLabel: sendLabel ?? strings.send, size: .sm, variant: .solid, action: send) {
                    werewolfIcons.send
                        .resizable()
                        .scaledToFit()
                        .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                }
                .disabled(!sendable)
            }
        }
    }

    @ViewBuilder
    private var contentStack: some View {
        VStack(alignment: .leading, spacing: t.spacingSm) {
            if let replyTo {
                replyBanner(replyTo)
            }
            if let attachments {
                attachments
            }
            textField
            toolbar
        }
    }

    @ViewBuilder
    private var styledSurface: some View {
        contentStack
            .werewolfFont(.sans, size: t.fontSizeInput, weight: .regular)
            .padding(.horizontal, t.spacingMd)
            .padding(.vertical, t.spacingSm)
            .applying(rootShadows) { $0.werewolfInsetShadow($1, in: rootShape, edge: t.borderWidth) }
            .background(rootShape.fill(rootFill))
            .overlay(rootShape.strokeBorder(rootBorderColor, style: StrokeStyle(lineWidth: t.borderWidth, dash: rootDash)))
            .applying(rootShadows) { $0.applyingShadows($1) }
            .werewolfRing(ringColor, width: ringWidth, in: rootShape)
    }

    public var body: some View {
        styledSurface
            .contentShape(rootShape)
            .werewolfHitArea()
            .onTapGesture { if !effectiveDisabled { isFocused = true } }
            .onHover { isHovered = $0 }
            .animation(motion.animation(t.easeStandard, duration: t.durationFast), value: stateKey)
            .animation(motion.animation(t.easeEnter, duration: t.durationFast), value: replyTo != nil)
            .onAppear {
                if autoFocus && !effectiveDisabled { isFocused = true }
            }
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
