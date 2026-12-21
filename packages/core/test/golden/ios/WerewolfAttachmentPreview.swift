// Generated file, must not be edited by hand. Source: components/attachment-preview.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public struct WerewolfAttachmentPreview: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @Environment(\.werewolfStrings) private var strings
    private let motion = WerewolfMotion()
    @State private var appeared = false

    private let name: String
    private let type: String?
    private let sizeLabel: String?
    private let thumbnail: AnyView?
    private let progress: Double?
    private let indeterminate: Bool
    private let error: String?
    private let removeLabel: String?
    private let uploadingLabel: String?
    private let onRemove: (() -> Void)?
    private let action: (() -> Void)?

    public init(
        name: String,
        type: String? = nil,
        sizeLabel: String? = nil,
        thumbnail: AnyView? = nil,
        progress: Double? = nil,
        indeterminate: Bool = false,
        error: String? = nil,
        removeLabel: String? = nil,
        uploadingLabel: String? = nil,
        onRemove: (() -> Void)? = nil,
        action: (() -> Void)? = nil
    ) {
        self.name = name
        self.type = type
        self.sizeLabel = sizeLabel
        self.thumbnail = thumbnail
        self.progress = progress
        self.indeterminate = indeterminate
        self.error = error
        self.removeLabel = removeLabel
        self.uploadingLabel = uploadingLabel
        self.onRemove = onRemove
        self.action = action
    }

    private var invalid: Bool { !(error?.isEmpty ?? true) }
    private var loading: Bool { (progress != nil || indeterminate) && !invalid }
    private var resolvedRemoveLabel: String { (removeLabel ?? strings.removeAttachment).replacingOccurrences(of: "{name}", with: name) }
    private var resolvedUploadingLabel: String { (uploadingLabel ?? strings.uploadingItem).replacingOccurrences(of: "{name}", with: name) }

    private var fileTypeIcon: Image {
        let mime = (type ?? "").lowercased()
        let ext = name.lowercased().split(separator: ".").last.map(String.init) ?? ""
        if mime.hasPrefix("image/") { return werewolfIcons.photo }
        if mime.hasPrefix("video/") { return werewolfIcons.video }
        if mime.hasPrefix("audio/") { return werewolfIcons.music }
        if mime == "application/pdf" || ext == "pdf" { return werewolfIcons.filePdf }
        if mime.contains("zip") || mime.contains("compressed") || mime.contains("tar") || mime.contains("gzip") || ["zip", "gz", "tar", "rar", "7z"].contains(ext) { return werewolfIcons.fileZip }
        if mime.hasPrefix("text/") || ["txt", "md", "csv", "json", "doc", "docx"].contains(ext) { return werewolfIcons.fileText }
        return werewolfIcons.file
    }

    @ViewBuilder
    private var thumbnailView: some View {
        ZStack {
            if let thumbnail {
                thumbnail
                    .opacity(imageOpacity ?? 1)
                    .animation(motion.animation(imageTransitionTimingFunction ?? t.easeStandard, duration: rootTransitionDuration ?? t.durationMedium), value: loading)
            } else {
                fileTypeIcon
                    .resizable()
                    .scaledToFit()
                    .frame(width: iconWidth ?? t.sizeIconLg, height: iconHeight ?? t.sizeIconLg)
                    .foregroundStyle(thumbnailColor ?? t.colorIconSecondary)
            }
        }
        .frame(width: thumbnailWidth ?? (t.spacing2xl + t.spacingSm), height: thumbnailHeight ?? (t.spacing2xl + t.spacingSm))
        .background(thumbnailBackgroundColor ?? t.colorBackgroundWell)
        .clipShape(thumbnailShape)
        .accessibilityHidden(true)
    }

    @ViewBuilder
    private var bodyColumn: some View {
        VStack(alignment: .leading, spacing: bodyGap ?? t.spacingXs) {
            Text(name)
                .applying(nameFontSize) { $0.werewolfFont(.sans, size: $1, weight: nameFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                .applying(nameColor) { $0.foregroundStyle($1) }
                .lineLimit(1)
                .truncationMode(.tail)
            if invalid, let error {
                Text(error)
                    .applying(errorFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                    .applying(errorColor) { $0.foregroundStyle($1) }
                    .lineLimit(1)
                    .truncationMode(.tail)
            } else if loading {
                WerewolfProgress(value: indeterminate ? nil : progress, size: .sm, variant: .bar)
                    .accessibilityLabel(resolvedUploadingLabel)
            } else if let sizeLabel, !sizeLabel.isEmpty {
                Text(sizeLabel)
                    .applying(metaFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                    .applying(metaColor) { $0.foregroundStyle($1) }
                    .lineLimit(1)
                    .truncationMode(.tail)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    public var body: some View {
        let tile = HStack(alignment: .center, spacing: rootGap ?? t.spacingSm) {
            thumbnailView
            bodyColumn
            if let onRemove {
                WerewolfButton(iconOnly: true, accessibilityLabel: resolvedRemoveLabel, size: .sm, variant: .ghost, action: onRemove) {
                    werewolfIcons.x
                        .resizable()
                        .scaledToFit()
                        .frame(width: removeWidth ?? t.sizeIconMd, height: removeHeight ?? t.sizeIconMd)
                }
            }
        }
        .padding(rootPadding ?? t.spacingSm)
        .frame(maxWidth: rootWidth ?? (t.spacing4xl * (1 + 1 + 1 + 1)), alignment: .leading)
        .applying(rootBoxShadow) { $0.werewolfInsetShadow($1, in: rootShape, edge: rootBorderWidth ?? t.borderWidth) }
        .background(rootBackgroundColor ?? t.colorBackgroundSurface, in: rootShape)
        .overlay(rootShape.strokeBorder(rootBorderColor ?? Color.clear, lineWidth: rootBorderWidth ?? t.borderWidth))
        .applying(rootBoxShadow) { $0.applyingShadows($1) }
        .opacity(appeared ? 1 : 0)
        .animation(motion.animation(rootTransitionTimingFunction ?? t.easeEnter, duration: rootTransitionDuration ?? t.durationMedium), value: appeared)
        .animation(motion.animation(rootTransitionTimingFunction ?? t.easeEnter, duration: rootTransitionDuration ?? t.durationMedium), value: invalid)
        .onAppear { appeared = true }

        return Group {
            if let action {
                tile
                    .contentShape(rootShape)
                    .werewolfHitArea()
                    .onTapGesture(perform: action)
                    .accessibilityAddTraits(.isButton)
                    .accessibilityAction(named: Text(name), action)
            } else {
                tile
            }
        }
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        return t.colorBackgroundSurface
    }

    private var rootBorderColor: Color? {
        // werewolf:property=root.border-color
        // werewolf:state=invalid
        if invalid {
            return t.colorBorderDanger
        }
        // werewolf:state=default
        return nil
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        return t.radiusContainer
    }

    private var rootBorderWidth: CGFloat? {
        // werewolf:property=root.border-width
        return t.borderWidth
    }

    private var rootBoxShadow: [WerewolfShadowLayer]? {
        // werewolf:property=root.box-shadow
        return t.shadowPanel
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootGap: CGFloat? {
        // werewolf:property=root.gap
        return t.spacingSm
    }

    private var rootPadding: CGFloat? {
        // werewolf:property=root.padding
        return t.spacingSm
    }

    private var rootTransitionDuration: TimeInterval? {
        // werewolf:property=root.transition-duration
        return t.durationMedium
    }

    private var rootTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=root.transition-timing-function
        return t.easeEnter
    }

    private var rootWidth: CGFloat? {
        // werewolf:property=root.width
        return t.spacing4xl * 4
    }

    private var thumbnailBackgroundColor: Color? {
        // werewolf:property=thumbnail.background-color
        return t.colorBackgroundWell
    }

    private var thumbnailBorderRadius: CGFloat? {
        // werewolf:property=thumbnail.border-radius
        return t.radiusInner
    }

    private var thumbnailColor: Color? {
        // werewolf:property=thumbnail.color
        return t.colorIconSecondary
    }

    private var thumbnailHeight: CGFloat? {
        // werewolf:property=thumbnail.height
        return t.spacing2xl + t.spacingSm
    }

    private var thumbnailWidth: CGFloat? {
        // werewolf:property=thumbnail.width
        return t.spacing2xl + t.spacingSm
    }

    private var imageOpacity: Double? {
        // werewolf:property=image.opacity
        // werewolf:state=loading
        if loading {
            return t.opacityPending
        }
        // werewolf:state=default
        return nil
    }

    private var imageTransitionTimingFunction: WerewolfEasing? {
        // werewolf:property=image.transition-timing-function
        return t.easeStandard
    }

    private var iconHeight: CGFloat? {
        // werewolf:property=icon.height
        return t.sizeIconLg
    }

    private var iconWidth: CGFloat? {
        // werewolf:property=icon.width
        return t.sizeIconLg
    }

    private var bodyGap: CGFloat? {
        // werewolf:property=body.gap
        return t.spacingXs
    }

    private var nameColor: Color? {
        // werewolf:property=name.color
        return t.colorTextPrimary
    }

    private var nameFontSize: CGFloat? {
        // werewolf:property=name.font-size
        return t.fontSizeSm
    }

    private var nameFontWeight: Double? {
        // werewolf:property=name.font-weight
        return t.fontWeightMedium
    }

    private var errorColor: Color? {
        // werewolf:property=error.color
        return t.colorTextDanger
    }

    private var errorFontSize: CGFloat? {
        // werewolf:property=error.font-size
        return t.fontSizeXs
    }

    private var metaColor: Color? {
        // werewolf:property=meta.color
        return t.colorTextSecondary
    }

    private var metaFontSize: CGFloat? {
        // werewolf:property=meta.font-size
        return t.fontSizeXs
    }

    private var removeHeight: CGFloat? {
        // werewolf:property=remove.height
        return t.sizeIconMd
    }

    private var removeWidth: CGFloat? {
        // werewolf:property=remove.width
        return t.sizeIconMd
    }

    private var rootShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t)
    }

    private var thumbnailShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: thumbnailBorderRadius ?? 0, theme: t)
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
