// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfSortableItem: Identifiable, Hashable {
    public let value: String
    public let label: String
    public let disabled: Bool

    public var id: String { value }

    public init(value: String, label: String, disabled: Bool = false) {
        self.value = value
        self.label = label
        self.disabled = disabled
    }
}

public enum WerewolfSortableListStyleSize {
    case sm
    case md
}

private extension View {
    func werewolfSortableShadow(_ layers: [WerewolfShadowLayer]) -> some View {
        layers.reduce(AnyView(self)) { view, layer in
            AnyView(view.shadow(color: layer.color, radius: layer.blur, x: layer.x, y: layer.y))
        }
    }
}

private func resolveSortableOrder(saved: [String], present: [String]) -> [String] {
    let known = Set(present)
    let kept = saved.filter { known.contains($0) }
    let placed = Set(kept)
    return kept + present.filter { !placed.contains($0) }
}

private func moveSortableValue(_ order: [String], from: Int, to: Int) -> [String] {
    guard order.indices.contains(from), order.indices.contains(to), from != to else { return order }
    var next = order
    let item = next.remove(at: from)
    next.insert(item, at: to)
    return next
}

struct WerewolfSortableListControl: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @Environment(\.werewolfStrings) private var strings

    let items: [WerewolfSortableItem]
    let value: [String]?
    let defaultValue: [String]?
    let onValueChange: (([String]) -> Void)?
    let size: WerewolfSortableListStyleSize
    let disabled: Bool
    let label: String

    @State private var internalOrder: [String]
    @State private var draggingValue: String?
    @State private var dragOffset: CGFloat = 0

    init(
        items: [WerewolfSortableItem],
        value: [String]?,
        defaultValue: [String]?,
        onValueChange: (([String]) -> Void)?,
        size: WerewolfSortableListStyleSize,
        disabled: Bool,
        label: String
    ) {
        self.items = items
        self.value = value
        self.defaultValue = defaultValue
        self.onValueChange = onValueChange
        self.size = size
        self.disabled = disabled
        self.label = label
        let present = items.map(\.value)
        _internalOrder = State(initialValue: resolveSortableOrder(saved: defaultValue ?? present, present: present))
    }

    private var currentOrder: [String] {
        let present = items.map(\.value)
        return resolveSortableOrder(saved: value ?? internalOrder, present: present)
    }

    private var orderedItems: [WerewolfSortableItem] {
        let byValue = Dictionary(uniqueKeysWithValues: items.map { ($0.value, $0) })
        return currentOrder.compactMap { byValue[$0] }
    }

    private var rowMinHeight: CGFloat {
        size == .sm ? t.sizeElementMd : t.sizeElementXl
    }

    private var rowStepHeight: CGFloat {
        rowMinHeight + t.spacingXs
    }

    private var rowGap: CGFloat {
        size == .sm ? t.spacingXs : t.spacingSm
    }

    private var rowHorizontalPadding: CGFloat {
        size == .sm ? t.spacingSm : t.spacingMd
    }

    private var rowVerticalPadding: CGFloat {
        size == .sm ? t.spacingXs : t.spacingSm
    }

    var body: some View {
        VStack(alignment: .leading, spacing: t.spacingXs) {
            ForEach(Array(orderedItems.enumerated()), id: \.element.value) { index, item in
                let itemDisabled = disabled || item.disabled
                let isDragging = draggingValue == item.value
                let shape = RoundedRectangle(cornerRadius: t.radiusContainer, style: .continuous)

                HStack(spacing: rowGap) {
                    werewolfIcons.gripVertical
                        .resizable()
                        .scaledToFit()
                        .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                        .foregroundStyle(
                            itemDisabled
                                ? t.colorIconDisabled
                                : (isDragging ? t.colorIconPrimary : t.colorIconSecondary)
                        )
                        .werewolfHitArea()
                        .gesture(
                            DragGesture(minimumDistance: 2)
                                .onChanged { gesture in
                                    guard !itemDisabled else { return }
                                    if draggingValue == nil {
                                        draggingValue = item.value
                                    }
                                    dragOffset = gesture.translation.height
                                    let steps = Int((dragOffset / rowStepHeight).rounded())
                                    if steps != 0, let fromIndex = currentOrder.firstIndex(of: item.value) {
                                        let targetIndex = min(max(fromIndex + steps, 0), currentOrder.count - 1)
                                        if targetIndex != fromIndex {
                                            let next = moveSortableValue(currentOrder, from: fromIndex, to: targetIndex)
                                            if value == nil { internalOrder = next }
                                            dragOffset -= CGFloat(targetIndex - fromIndex) * rowStepHeight
                                        }
                                    }
                                }
                                .onEnded { _ in
                                    guard draggingValue == item.value else { return }
                                    draggingValue = nil
                                    dragOffset = 0
                                    onValueChange?(currentOrder)
                                }
                        )
                        .accessibilityElement(children: .ignore)
                        .accessibilityLabel(strings.format(strings.moveItem, ["label": item.label]))
                        .accessibilityAddTraits(.isButton)
                        .accessibilityValue(strings.format(strings.positionOf, ["index": "\(index + 1)", "total": "\(orderedItems.count)"]))
                        .accessibilityAction(named: strings.moveUp) {
                            guard !itemDisabled, index > 0 else { return }
                            moveItem(from: index, to: index - 1)
                        }
                        .accessibilityAction(named: strings.moveDown) {
                            guard !itemDisabled, index < orderedItems.count - 1 else { return }
                            moveItem(from: index, to: index + 1)
                        }

                    Text(item.label)
                        .werewolfFont(.sans, size: t.fontSizeSm, weight: WerewolfFonts.weight(forToken: t.fontWeightRegular))
                        .foregroundStyle(t.colorTextPrimary)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                .padding(.horizontal, rowHorizontalPadding)
                .padding(.vertical, rowVerticalPadding)
                .frame(minHeight: rowMinHeight)
                .background(isDragging ? t.colorBackgroundRaised : t.colorBackgroundSurface, in: shape)
                .overlay(shape.stroke(isDragging ? t.colorBorder : Color.clear, lineWidth: t.borderWidth))
                .werewolfSortableShadow(isDragging ? t.shadowMed : t.shadowPanel)
                .offset(y: isDragging ? dragOffset : 0)
                .zIndex(isDragging ? 1 : 0)
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    private func moveItem(from: Int, to: Int) {
        let next = moveSortableValue(currentOrder, from: from, to: to)
        if value == nil { internalOrder = next }
        onValueChange?(next)
    }
}
