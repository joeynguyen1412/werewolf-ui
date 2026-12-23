// Generated file, must not be edited by hand. Source: components/code-block.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

public enum WerewolfCodeBlockSize {
    case sm
    case md
    case lg
}

public enum WerewolfCodeBlockVariant {
    case `default`
    case surface
    case plain
}

public struct WerewolfCodeBlock: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @Environment(\.werewolfStrings) private var strings

    private let code: String
    private let language: String
    private let filename: String
    private let size: WerewolfCodeBlockSize
    private let variant: WerewolfCodeBlockVariant
    private let showLineNumbers: Bool
    private let startLine: Int
    private let showCopyButton: Bool
    private let copyLabel: String?
    private let onCopy: () -> Void

    public init(
        code: String,
        language: String = "",
        filename: String = "",
        size: WerewolfCodeBlockSize = .md,
        variant: WerewolfCodeBlockVariant = .default,
        showLineNumbers: Bool = false,
        startLine: Int = 1,
        showCopyButton: Bool = true,
        copyLabel: String? = nil,
        onCopy: @escaping () -> Void = {}
    ) {
        self.code = code
        self.language = language
        self.filename = filename
        self.size = size
        self.variant = variant
        self.showLineNumbers = showLineNumbers
        self.startLine = startLine
        self.showCopyButton = showCopyButton
        self.copyLabel = copyLabel
        self.onCopy = onCopy
    }

    public var body: some View {
        let trimmed = code.hasSuffix("\n") ? String(code.dropLast(1)) : code
        let lines = trimmed.components(separatedBy: "\n")
        let hasHeader = !filename.isEmpty || !language.isEmpty
        let lastNumber = startLine + max(0, lines.count - 1)
        let numberTemplate = String(repeating: "0", count: String(lastNumber).count)
        return VStack(alignment: .leading, spacing: 0) {
            if hasHeader {
                HStack(alignment: .center, spacing: headerGap ?? t.spacingSm) {
                    if !filename.isEmpty {
                        Text(filename)
                            .applying(nameFontSize) { $0.werewolfFont(.mono, size: $1, weight: nameFontWeight.map(WerewolfFonts.weight(forToken:)) ?? .regular) }
                            .applying(nameColor) { $0.foregroundStyle($1) }
                            .lineLimit(1)
                            .truncationMode(.tail)
                    }
                    if !language.isEmpty {
                        Text(language)
                            .applying(labelFontSize) { $0.werewolfFont(.sans, size: $1, weight: .regular) }
                            .applying(labelColor) { $0.foregroundStyle($1) }
                            .lineLimit(1)
                            .layoutPriority(1)
                    }
                    Spacer(minLength: 0)
                    if showCopyButton && hasHeader {
                        Button(action: onCopy) {
                            werewolfIcons.copy
                                .resizable()
                                .scaledToFit()
                                .frame(width: copyIconWidth ?? 0, height: copyIconHeight ?? 0)
                                .foregroundStyle(copyIconColor ?? .clear)
                                .accessibilityHidden(true)
                            .werewolfHitArea()
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel((copyLabel ?? strings.copyCode))
                        .werewolfCompactVerticalHitArea(iconHeight: copyIconHeight ?? 0)
                    }
                }
                .padding(.vertical, headerPaddingBlock ?? 0)
                .padding(.leading, linePaddingInline ?? 0)
                .padding(.trailing, showCopyButton ? (size == .lg ? t.spacingSm : t.spacingXs) : (linePaddingInline ?? 0))
                .overlay(alignment: .bottom) {
                    Rectangle()
                        .fill(headerBorderColor ?? .clear)
                        .frame(height: headerBorderBottomWidth ?? 0)
                        .accessibilityHidden(true)
                }
            }
            ZStack(alignment: .topTrailing) {
                ScrollView(.horizontal) {
                    VStack(alignment: .leading, spacing: 0) {
                        ForEach(Array(lines.enumerated()), id: \.offset) { index, lineText in
                            HStack(alignment: .firstTextBaseline, spacing: lineGap ?? 0) {
                                if showLineNumbers {
                                    ZStack(alignment: .trailing) {
                                        Text(numberTemplate)
                                            .hidden()
                                            .accessibilityHidden(true)
                                        Text("\(startLine + index)")
                                    }
                                        .monospacedDigit()
                                        .applying(lineNumberColor) { $0.foregroundStyle($1) }
                                        .accessibilityHidden(true)
                                }
                                Text(lineText.isEmpty ? " " : lineText)
                                    .fixedSize(horizontal: true, vertical: false)
                            }
                            .padding(.horizontal, linePaddingInline ?? 0)
                        }
                    }
                    .padding(.vertical, contentPaddingBlock ?? 0)
                    .padding(.trailing, !hasHeader && showCopyButton ? (t.sizeIconMd + t.spacingLg + t.spacingLg) : 0)
                    .applying(rootFontSize) { $0.werewolfFont(.mono, size: $1, weight: .regular, lineHeight: rootLineHeight) }
                    .applying(rootColor) { $0.foregroundStyle($1) }
                }
                if showCopyButton && !hasHeader {
                    Button(action: onCopy) {
                        werewolfIcons.copy
                            .resizable()
                            .scaledToFit()
                            .frame(width: copyIconWidth ?? 0, height: copyIconHeight ?? 0)
                            .foregroundStyle(copyIconColor ?? .clear)
                            .accessibilityHidden(true)
                        .werewolfHitArea()
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel((copyLabel ?? strings.copyCode))
                    .padding(t.spacingXs)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .applying(rootFontSize) { $0.werewolfFont(.mono, size: $1, weight: .regular, lineHeight: rootLineHeight) }
        .applying(rootColor) { $0.foregroundStyle($1) }
        .background(rootShape.fill(rootBackgroundColor ?? .clear))
        .clipShape(rootShape)
        .overlay(rootShape.strokeBorder(rootBorderColor ?? .clear, lineWidth: rootBorderWidth ?? 0))
    }

    private var rootBackgroundColor: Color? {
        // werewolf:property=root.background-color
        switch variant {
        // werewolf:variant=default
        case .default:
            return t.colorBackgroundSunken
        // werewolf:variant=surface
        case .surface:
            return t.colorBackgroundSurface
        // werewolf:variant=plain
        case .plain:
            return nil
        }
    }

    private var rootBorderColor: Color? {
        // werewolf:property=root.border-color
        switch variant {
        // werewolf:variant=default
        case .default:
            return t.colorBorder
        // werewolf:variant=surface
        case .surface:
            return t.colorBorder
        // werewolf:variant=plain
        case .plain:
            return nil
        }
    }

    private var rootBorderRadius: CGFloat? {
        // werewolf:property=root.border-radius
        switch variant {
        // werewolf:variant=default
        case .default:
            return t.radiusContainer
        // werewolf:variant=surface
        case .surface:
            return t.radiusContainer
        // werewolf:variant=plain
        case .plain:
            return nil
        }
    }

    private var rootBorderWidth: CGFloat? {
        // werewolf:property=root.border-width
        switch variant {
        // werewolf:variant=default
        case .default:
            return t.borderWidth
        // werewolf:variant=surface
        case .surface:
            return t.borderWidth
        // werewolf:variant=plain
        case .plain:
            return nil
        }
    }

    private var rootColor: Color? {
        // werewolf:property=root.color
        return t.colorTextPrimary
    }

    private var rootFontFamily: String? {
        // werewolf:property=root.font-family
        return t.fontFamilyMono
    }

    private var rootFontSize: CGFloat? {
        // werewolf:property=root.font-size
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

    private var rootLineHeight: CGFloat? {
        // werewolf:property=root.line-height
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.lineHeightXs
        // werewolf:size=md
        case .md:
            return t.lineHeightSm
        // werewolf:size=lg
        case .lg:
            return t.lineHeightMd
        }
    }

    private var headerBorderBottomWidth: CGFloat? {
        // werewolf:property=header.border-bottom-width
        return t.borderWidth
    }

    private var headerBorderColor: Color? {
        // werewolf:property=header.border-color
        return t.colorBorder
    }

    private var headerFontFamily: String? {
        // werewolf:property=header.font-family
        return t.fontFamilySans
    }

    private var headerGap: CGFloat? {
        // werewolf:property=header.gap
        return t.spacingSm
    }

    private var headerPaddingBlock: CGFloat? {
        // werewolf:property=header.padding-block
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingXs
        // werewolf:size=md
        case .md:
            return t.spacingXs
        // werewolf:size=lg
        case .lg:
            return t.spacingSm
        }
    }

    private var nameColor: Color? {
        // werewolf:property=name.color
        return t.colorTextPrimary
    }

    private var nameFontFamily: String? {
        // werewolf:property=name.font-family
        return t.fontFamilyMono
    }

    private var nameFontSize: CGFloat? {
        // werewolf:property=name.font-size
        return t.fontSizeXs
    }

    private var nameFontWeight: Double? {
        // werewolf:property=name.font-weight
        return t.fontWeightMedium
    }

    private var labelColor: Color? {
        // werewolf:property=label.color
        return t.colorTextSecondary
    }

    private var labelFontSize: CGFloat? {
        // werewolf:property=label.font-size
        return t.fontSizeXs
    }

    private var actionsGap: CGFloat? {
        // werewolf:property=actions.gap
        return t.spacing2xs
    }

    private var copyIconColor: Color? {
        // werewolf:property=copyIcon.color
        return t.colorIconSecondary
    }

    private var copyIconHeight: CGFloat? {
        // werewolf:property=copyIcon.height
        return t.sizeIconMd
    }

    private var copyIconWidth: CGFloat? {
        // werewolf:property=copyIcon.width
        return t.sizeIconMd
    }

    private var contentBorderRadius: CGFloat? {
        // werewolf:property=content.border-radius
        return t.radiusInner
    }

    private var contentPaddingBlock: CGFloat? {
        // werewolf:property=content.padding-block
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

    private var lineGap: CGFloat? {
        // werewolf:property=line.gap
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingMd
        // werewolf:size=md
        case .md:
            return t.spacingLg
        // werewolf:size=lg
        case .lg:
            return t.spacingLg
        }
    }

    private var linePaddingInline: CGFloat? {
        // werewolf:property=line.padding-inline
        switch size {
        // werewolf:size=sm
        case .sm:
            return t.spacingMd
        // werewolf:size=md
        case .md:
            return t.spacingLg
        // werewolf:size=lg
        case .lg:
            return t.spacingXl
        }
    }

    private var lineNumberColor: Color? {
        // werewolf:property=lineNumber.color
        return t.colorTextSecondary
    }

    private var rootShape: some InsettableShape {
        WerewolfRoundedRectangle(cornerRadius: rootBorderRadius ?? 0, theme: t)
    }

    private var headerShape: some InsettableShape {
        RoundedRectangle(cornerRadius: 0)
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
