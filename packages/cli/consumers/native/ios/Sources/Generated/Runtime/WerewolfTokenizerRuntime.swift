// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

struct WerewolfFlowLayout: Layout {
    var spacing: CGFloat
    var verticalSpacing: CGFloat

    init(spacing: CGFloat = 0, verticalSpacing: CGFloat? = nil) {
        self.spacing = spacing
        self.verticalSpacing = verticalSpacing ?? spacing
    }

    private struct Row {
        var items: [(index: Int, size: CGSize)] = []
        var width: CGFloat = 0
        var height: CGFloat = 0
    }

    // An item wider than the row is offered the row's width, so a long token wraps or truncates
    // inside the layout instead of running past its edge.
    private func rows(for subviews: Subviews, maxWidth: CGFloat) -> [Row] {
        var rows: [Row] = []
        var row = Row()
        for (index, subview) in subviews.enumerated() {
            var size = subview.sizeThatFits(.unspecified)
            if size.width > maxWidth {
                size = subview.sizeThatFits(ProposedViewSize(width: maxWidth, height: nil))
                size.width = min(size.width, maxWidth)
            }
            let needed = row.items.isEmpty ? size.width : row.width + spacing + size.width
            if !row.items.isEmpty && needed > maxWidth {
                rows.append(row)
                row = Row()
            }
            row.width = row.items.isEmpty ? size.width : row.width + spacing + size.width
            row.height = max(row.height, size.height)
            row.items.append((index, size))
        }
        if !row.items.isEmpty { rows.append(row) }
        return rows
    }

    private func limit(_ proposal: ProposedViewSize) -> CGFloat {
        guard let width = proposal.width, width.isFinite else { return .infinity }
        return max(width, 0)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let maxWidth = limit(proposal)
        let laidOut = rows(for: subviews, maxWidth: maxWidth)
        let contentWidth = laidOut.map(\.width).max() ?? 0
        let height = laidOut.map(\.height).reduce(0, +) + verticalSpacing * CGFloat(max(laidOut.count - 1, 0))
        return CGSize(width: maxWidth.isFinite ? maxWidth : contentWidth, height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var y = bounds.minY
        for row in rows(for: subviews, maxWidth: bounds.width) {
            var x = bounds.minX
            for item in row.items {
                subviews[item.index].place(
                    at: CGPoint(x: x, y: y + (row.height - item.size.height) / 2),
                    proposal: ProposedViewSize(item.size)
                )
                x += item.size.width + spacing
            }
            y += row.height + verticalSpacing
        }
    }
}

enum WerewolfTokenizerSizeStep {
    case sm
    case md
    case lg
    case xl
}

struct WerewolfTokenizerControl<TokenView: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @Environment(\.isEnabled) private var isEnabled
    @FocusState private var isFocused: Bool

    let label: String
    let value: [String]?
    let defaultValue: [String]
    let onValueChange: (([String]) -> Void)?
    let placeholder: String
    let size: WerewolfTokenizerSizeStep
    let maxCount: Int?
    let disabled: Bool
    let invalid: Bool
    let renderToken: (String, @escaping () -> Void, Bool) -> TokenView

    @State private var internalValues: [String]
    @State private var draft = ""
    @State private var isHovered = false

    init(
        label: String,
        value: [String]?,
        defaultValue: [String],
        onValueChange: (([String]) -> Void)?,
        placeholder: String,
        size: WerewolfTokenizerSizeStep,
        maxCount: Int?,
        disabled: Bool,
        invalid: Bool,
        @ViewBuilder renderToken: @escaping (String, @escaping () -> Void, Bool) -> TokenView
    ) {
        self.label = label
        self.value = value
        self.defaultValue = defaultValue
        self.onValueChange = onValueChange
        self.placeholder = placeholder
        self.size = size
        self.maxCount = maxCount
        self.disabled = disabled
        self.invalid = invalid
        self.renderToken = renderToken
        _internalValues = State(initialValue: defaultValue)
    }

    private var effectiveDisabled: Bool { disabled || !isEnabled }
    private var currentValues: [String] { value ?? internalValues }
    private var isFull: Bool { maxCount.map { currentValues.count >= $0 } ?? false }

    private var minHeight: CGFloat {
        switch size {
        case .sm: return t.sizeElementSm
        case .md: return t.sizeElementMd
        case .lg: return t.sizeElementLg
        case .xl: return t.sizeElementXl
        }
    }

    private var groupFocusVisible: Bool { isFocused && !effectiveDisabled }

    private var groupGlow: [WerewolfShadowLayer]? { groupFocusVisible ? t.shadowGlowAccent : nil }

    private var groupBackground: Color {
        if effectiveDisabled { return .clear }
        return groupFocusVisible ? t.colorBackgroundRaised : t.colorBackgroundWell
    }

    private var groupBorder: Color {
        if effectiveDisabled { return t.colorBorderStrong }
        if invalid { return t.colorBorderDanger }
        if groupFocusVisible { return t.colorFocusRing }
        if isHovered { return t.colorBorderControl }
        return t.colorBorderStrong
    }

    var body: some View {
        let shape = WerewolfRoundedRectangle(cornerRadius: t.radiusContainer, theme: t)
        WerewolfFlowLayout(spacing: t.spacingXs) {
            ForEach(Array(currentValues.enumerated()), id: \.offset) { index, token in
                renderToken(token, { remove(at: index) }, effectiveDisabled)
            }
            TextField(currentValues.isEmpty ? placeholder : "", text: $draft)
                .werewolfFont(.sans, size: t.fontSizeInput, weight: WerewolfFonts.weight(forToken: t.fontWeightRegular))
                .foregroundStyle(effectiveDisabled ? t.colorTextDisabled : t.colorTextPrimary)
                .focused($isFocused)
                .disabled(effectiveDisabled)
                .frame(minWidth: t.spacing5xl)
                .onChange(of: draft) { next in
                    if isFull {
                        if !next.isEmpty { draft = "" }
                        return
                    }
                    if next.contains(",") {
                        let parts = next.split(separator: ",", omittingEmptySubsequences: false)
                        add(parts.dropLast().map(String.init))
                        draft = String(parts.last ?? "")
                    }
                }
                .onSubmit {
                    add([draft])
                }
                .accessibilityLabel(label)
        }
        .padding(.vertical, t.spacingXs)
        .padding(.leading, t.spacingSm)
        .padding(.trailing, t.spacingMd)
        .frame(maxWidth: .infinity, minHeight: minHeight, alignment: .leading)
        .werewolfInsetShadow(groupGlow ?? [], in: shape, edge: t.borderWidth)
        .background(shape.fill(groupBackground))
        .werewolfBorder(groupBorder, width: t.borderWidth, dashed: effectiveDisabled, in: shape)
        .werewolfOuterShadows(groupGlow)
        .werewolfRing(groupFocusVisible ? t.colorBorder : nil, width: t.outlineOffsetFocusRing + t.outlineWidthFocusRing, in: shape)
        .onHover { isHovered = $0 }
        .contentShape(Rectangle())
        .onTapGesture {
            if !effectiveDisabled { isFocused = true }
        }
    }

    // Pasting "a,b,c" adds every part in one change: a controlled value only updates after the parent renders,
    // so adding one part at a time would keep only the last.
    private func add(_ raws: [String]) {
        var next = currentValues
        for raw in raws {
            let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
            if let maxCount, next.count >= maxCount { break }
            guard !trimmed.isEmpty, !next.contains(trimmed) else { continue }
            next.append(trimmed)
        }
        guard next.count > currentValues.count else { return }
        if value == nil { internalValues = next }
        onValueChange?(next)
        draft = ""
    }

    private func remove(at index: Int) {
        guard !effectiveDisabled, currentValues.indices.contains(index) else { return }
        var next = currentValues
        next.remove(at: index)
        if value == nil { internalValues = next }
        onValueChange?(next)
        isFocused = true
    }
}

struct WerewolfTokenizerChipContent: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @Environment(\.werewolfStrings) private var strings

    let label: String
    let canRemove: Bool
    let onRemove: () -> Void

    var body: some View {
        HStack(spacing: t.spacing2xs) {
            Text(label)
            if canRemove {
                Button(action: onRemove) {
                    werewolfIcons.x
                        .resizable()
                        .scaledToFit()
                        .frame(width: t.sizeIconSm, height: t.sizeIconSm)
                }
                .buttonStyle(.plain)
                .contentShape(Rectangle().inset(by: min(0, (t.sizeIconSm - t.sizeTargetMin) / 2)))
                .accessibilityLabel(strings.format(strings.removeItem, ["label": label]))
            }
        }
    }
}
