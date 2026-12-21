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

// The row heights, by item value, so a drag knows where each row's middle is.
private struct WerewolfSortableRowHeightsKey: PreferenceKey {
    static let defaultValue: [String: CGFloat] = [:]
    static func reduce(value: inout [String: CGFloat], nextValue: () -> [String: CGFloat]) {
        value.merge(nextValue(), uniquingKeysWith: { _, next in next })
    }
}

// One drag, measured when it starts. The order stays as it is until the drop: the dragged row follows the finger and
// the rows it passes slide one slot out of its way, like the web list.
private struct WerewolfSortableDrag {
    let value: String
    let from: Int
    var to: Int
    var translation: CGFloat
    /// The dragged row's height plus the gap: how far each passed row slides.
    let shift: CGFloat
    /// Each row's middle, from the top of the list, in list order.
    let centers: [CGFloat]
}

/// The index a dragged row lands on: a row after it counts once the dragged row's middle reaches that row's middle, a
/// row before it until it does.
private func sortableTarget(centers: [CGFloat], from: Int, center: CGFloat) -> Int {
    var to = 0
    for (index, itemCenter) in centers.enumerated() {
        if (index < from && itemCenter < center) || (index > from && itemCenter <= center) { to += 1 }
    }
    return to
}

private let werewolfSortableSpace = "werewolfSortableList"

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

    private let motion = WerewolfMotion()

    @State private var internalOrder: [String]
    @State private var drag: WerewolfSortableDrag?
    @State private var rowHeights: [String: CGFloat] = [:]
    @GestureState private var gestureActive = false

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
        let byValue = Dictionary(items.map { ($0.value, $0) }, uniquingKeysWith: { _, last in last })
        return currentOrder.compactMap { byValue[$0] }
    }

    private var rowMinHeight: CGFloat {
        size == .sm ? t.sizeElementMd : t.sizeElementXl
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
                let isDragging = drag?.value == item.value
                let shape = WerewolfRoundedRectangle(cornerRadius: t.radiusContainer, theme: t)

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
                        .padding(.vertical, -max(0, t.sizeTargetMin - t.spacingXl) / 2)
                        .padding(.horizontal, -max(0, t.sizeTargetMin - t.spacingXl) / 2)
                        .gesture(
                            // Measured in the list's own space: the row moves under the finger, so its local space
                            // would shift with every frame and the drag would feed back on itself.
                            DragGesture(minimumDistance: 2, coordinateSpace: .named(werewolfSortableSpace))
                                .updating($gestureActive) { _, active, _ in active = true }
                                .onChanged { gesture in
                                    guard !itemDisabled else { return }
                                    dragChanged(item.value, translation: gesture.translation.height)
                                }
                                .onEnded { _ in
                                    dragEnded(item.value)
                                }
                        )
                        .accessibilityElement(children: .ignore)
                        .accessibilityLabel(strings.format(strings.moveItem, ["label": item.label]))
                        .accessibilityAddTraits(itemDisabled ? [] : .isButton)
                        .accessibilityValue(strings.format(strings.positionOf, ["index": "\(index + 1)", "total": "\(orderedItems.count)"]))
                        .modifier(WerewolfSortableAccessibilityActions(
                            enabled: !itemDisabled,
                            canMoveUp: index > 0,
                            canMoveDown: index < orderedItems.count - 1,
                            moveUpLabel: strings.moveUp,
                            moveDownLabel: strings.moveDown,
                            onMoveUp: { moveItem(from: index, to: index - 1) },
                            onMoveDown: { moveItem(from: index, to: index + 1) }
                        ))

                    Text(item.label)
                        .werewolfFont(.sans, size: t.fontSizeSm, weight: WerewolfFonts.weight(forToken: t.fontWeightRegular))
                        .foregroundStyle(t.colorTextPrimary)
                        .fixedSize(horizontal: false, vertical: true)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                .padding(.horizontal, rowHorizontalPadding)
                .padding(.vertical, rowVerticalPadding)
                .frame(minHeight: rowMinHeight)
                .werewolfInsetShadow(isDragging ? t.shadowMed : t.shadowPanel, in: shape, edge: t.borderWidth)
                .background(isDragging ? t.colorBackgroundRaised : t.colorBackgroundSurface, in: shape)
                .werewolfRing(isDragging ? t.colorBorder : nil, width: t.borderWidth, in: shape)
                .werewolfOuterShadows(isDragging ? t.shadowMed : t.shadowPanel)
                .background(
                    GeometryReader { proxy in
                        Color.clear.preference(key: WerewolfSortableRowHeightsKey.self, value: [item.value: proxy.size.height])
                    }
                )
                .offset(y: rowOffset(index: index, value: item.value))
                .zIndex(isDragging ? 1 : 0)
                // The row under the finger never animates while it is dragged, so it cannot trail the finger. The drop
                // is not a drag any more, so the row glides into its slot.
                .transaction { transaction in
                    if isDragging { transaction.animation = nil }
                }
            }
        }
        .coordinateSpace(name: werewolfSortableSpace)
        .onPreferenceChange(WerewolfSortableRowHeightsKey.self) { rowHeights = $0 }
        .onChange(of: gestureActive) { active in
            // The system took the gesture away: put the rows back where they were.
            guard !active, drag != nil else { return }
            withAnimation(motion.animation(t.easeStandard, duration: t.durationFast)) { drag = nil }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    private func rowOffset(index: Int, value: String) -> CGFloat {
        guard let drag = drag else { return 0 }
        if value == drag.value { return drag.translation }
        if drag.from < drag.to && index > drag.from && index <= drag.to { return -drag.shift }
        if drag.to < drag.from && index >= drag.to && index < drag.from { return drag.shift }
        return 0
    }

    private func dragChanged(_ itemValue: String, translation: CGFloat) {
        if drag == nil {
            let order = currentOrder
            guard let from = order.firstIndex(of: itemValue) else { return }
            let heights = order.map { rowHeights[$0] ?? rowMinHeight }
            var centers: [CGFloat] = []
            var top: CGFloat = 0
            for height in heights {
                centers.append(top + height / 2)
                top += height + t.spacingXs
            }
            drag = WerewolfSortableDrag(value: itemValue, from: from, to: from, translation: 0, shift: heights[from] + t.spacingXs, centers: centers)
        }
        guard var next = drag, next.value == itemValue else { return }
        // The dragged row follows the finger with no animation.
        next.translation = translation
        let target = sortableTarget(centers: next.centers, from: next.from, center: next.centers[next.from] + translation)
        if target == next.to {
            drag = next
            return
        }
        // The rows it passes slide out of its way. The dragged row drops this animation through its .transaction modifier.
        next.to = target
        withAnimation(motion.animation(t.easeStandard, duration: t.durationMedium)) { drag = next }
    }

    private func dragEnded(_ itemValue: String) {
        guard let ended = drag, ended.value == itemValue else { return }
        // One change: the new order, and every row back to no offset. The rows that slid are already at their new
        // place, so they stay still; the dropped row glides from under the finger into its slot.
        withAnimation(motion.animation(t.easeStandard, duration: t.durationFast)) {
            drag = nil
            if ended.to != ended.from {
                let next = moveSortableValue(currentOrder, from: ended.from, to: ended.to)
                if value == nil { internalOrder = next }
                onValueChange?(next)
            }
        }
    }

    private func moveItem(from: Int, to: Int) {
        let next = moveSortableValue(currentOrder, from: from, to: to)
        if value == nil { internalOrder = next }
        onValueChange?(next)
    }
}

private struct WerewolfSortableAccessibilityActions: ViewModifier {
    let enabled: Bool
    let canMoveUp: Bool
    let canMoveDown: Bool
    let moveUpLabel: String
    let moveDownLabel: String
    let onMoveUp: () -> Void
    let onMoveDown: () -> Void

    @ViewBuilder
    func body(content: Content) -> some View {
        let withUp = Group {
            if enabled && canMoveUp {
                content.accessibilityAction(named: moveUpLabel, onMoveUp)
            } else {
                content
            }
        }
        if enabled && canMoveDown {
            withUp.accessibilityAction(named: moveDownLabel, onMoveDown)
        } else {
            withUp
        }
    }
}
