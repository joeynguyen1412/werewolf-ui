// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

struct WerewolfFlowLayout: Layout {
    var spacing: CGFloat

    init(spacing: CGFloat = 0) {
        self.spacing = spacing
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let maxWidth = proposal.width ?? .infinity
        var x: CGFloat = 0
        var y: CGFloat = 0
        var rowHeight: CGFloat = 0
        var totalWidth: CGFloat = 0

        for subview in subviews {
            let size = subview.sizeThatFits(.unspecified)
            if x > 0 && x + size.width > maxWidth {
                totalWidth = max(totalWidth, x - spacing)
                x = 0
                y += rowHeight + spacing
                rowHeight = 0
            }
            x += size.width + spacing
            rowHeight = max(rowHeight, size.height)
        }
        totalWidth = max(totalWidth, x > 0 ? x - spacing : 0)
        return CGSize(width: proposal.width ?? totalWidth, height: y + rowHeight)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX
        var y = bounds.minY
        var rowHeight: CGFloat = 0

        for subview in subviews {
            let size = subview.sizeThatFits(.unspecified)
            if x > bounds.minX && x + size.width > bounds.maxX {
                x = bounds.minX
                y += rowHeight + spacing
                rowHeight = 0
            }
            subview.place(at: CGPoint(x: x, y: y + max(0, (rowHeight - size.height) / 2)), proposal: ProposedViewSize(size))
            x += size.width + spacing
            rowHeight = max(rowHeight, size.height)
        }
    }
}

enum WerewolfTokenizerSizeStep {
    case sm
    case md
    case lg
    case xl
}

private extension View {
    func werewolfTokenizerShadow(_ layers: [WerewolfShadowLayer]) -> some View {
        let outer = layers.filter { !$0.inset }
        guard !outer.isEmpty else { return AnyView(self) }
        return outer.reduce(AnyView(self.compositingGroup())) { view, layer in
            AnyView(view.shadow(color: layer.color, radius: layer.blur / 2, x: layer.x, y: layer.y))
        }
    }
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

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: t.radiusContainer, theme: t)
        let borderColor = invalid ? t.colorBorderDanger : (isFocused ? t.colorFocusRing : t.colorBorderStrong)
        WerewolfFlowLayout(spacing: t.spacingXs) {
            ForEach(Array(currentValues.enumerated()), id: \.offset) { index, token in
                renderToken(token, { remove(at: index) }, effectiveDisabled)
            }
            TextField(currentValues.isEmpty ? placeholder : "", text: $draft)
                .werewolfFont(.sans, size: t.fontSizeInput, weight: WerewolfFonts.weight(forToken: t.fontWeightRegular))
                .foregroundStyle(effectiveDisabled ? t.colorTextDisabled : t.colorTextPrimary)
                .focused($isFocused)
                .disabled(effectiveDisabled)
                .frame(minWidth: t.spacing5xl * 2)
                .onChange(of: draft) { next in
                    if isFull {
                        if !next.isEmpty { draft = "" }
                        return
                    }
                    if next.contains(",") {
                        let parts = next.split(separator: ",", omittingEmptySubsequences: false)
                        for part in parts.dropLast() {
                            add(String(part))
                        }
                        draft = String(parts.last ?? "")
                    }
                }
                .onSubmit {
                    add(draft)
                }
                .accessibilityLabel(label)
        }
        .padding(.vertical, t.spacingXs)
        .padding(.leading, t.spacingSm)
        .padding(.trailing, t.spacingMd)
        .frame(maxWidth: .infinity, minHeight: minHeight, alignment: .leading)
        .background(shape.fill(effectiveDisabled ? t.colorBackgroundDisabled : t.colorBackgroundRaised))
        .overlay(shape.strokeBorder(borderColor, lineWidth: t.borderWidth))
        .werewolfTokenizerShadow(effectiveDisabled ? [] : t.shadowLow)
        .contentShape(Rectangle())
        .onTapGesture {
            if !effectiveDisabled { isFocused = true }
        }
    }

    private func add(_ raw: String) {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, !isFull, !currentValues.contains(trimmed) else { return }
        let next = currentValues + [trimmed]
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
                .werewolfHitArea()
                .accessibilityLabel("Remove \(label)")
            }
        }
    }
}
