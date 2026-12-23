// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfBreadcrumbItem {
    public let label: String
    public let onPress: (() -> Void)?

    public init(label: String, onPress: (() -> Void)? = nil) {
        self.label = label
        self.onPress = onPress
    }
}

struct WerewolfBreadcrumbControl: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @Environment(\.werewolfStrings) private var strings

    let items: [WerewolfBreadcrumbItem]
    let label: String
    let maxItems: Int?

    private enum Segment {
        case item(WerewolfBreadcrumbItem, isCurrent: Bool)
        case ellipsis([WerewolfBreadcrumbItem])
    }

    private var segments: [Segment] {
        guard let maxItems, maxItems >= 2, items.count > maxItems else {
            return items.enumerated().map { index, item in
                .item(item, isCurrent: index == items.count - 1)
            }
        }
        let tailCount = max(maxItems - 1, 1)
        let first = items[0]
        let hidden = Array(items[1..<(items.count - tailCount)])
        let tail = items[(items.count - tailCount)...]
        var result: [Segment] = [.item(first, isCurrent: false)]
        if !hidden.isEmpty {
            result.append(.ellipsis(hidden))
        }
        for (offset, item) in tail.enumerated() {
            result.append(.item(item, isCurrent: offset == tail.count - 1))
        }
        return result
    }

    var body: some View {
        WerewolfFlowLayout(spacing: t.spacingSm) {
            ForEach(Array(segments.enumerated()), id: \.offset) { index, segment in
                if index > 0 {
                    werewolfIcons.chevronEnd
                        .resizable()
                        .scaledToFit()
                        .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                        .foregroundStyle(t.colorIconSecondary)
                        .accessibilityHidden(true)
                }
                switch segment {
                case .item(let item, let isCurrent):
                    if isCurrent || item.onPress == nil {
                        Text(item.label)
                            .werewolfFont(.sans, size: t.fontSizeSm, weight: WerewolfFonts.weight(forToken: t.fontWeightRegular))
                            .foregroundStyle(isCurrent ? t.colorTextPrimary : t.colorTextSecondary)
                            .accessibilityAddTraits(isCurrent ? .isHeader : [])
                    } else if let action = item.onPress {
                        Button(action: action) {
                            Text(item.label)
                                .werewolfFont(.sans, size: t.fontSizeSm, weight: WerewolfFonts.weight(forToken: t.fontWeightRegular))
                                .foregroundStyle(t.colorTextSecondary)
                                .werewolfHitArea()
                        }
                        .buttonStyle(.plain)
                    }
                case .ellipsis(let hidden):
                    Menu {
                        ForEach(Array(hidden.enumerated()), id: \.offset) { _, item in
                            if let action = item.onPress {
                                Button(item.label, action: action)
                            } else {
                                Text(item.label)
                            }
                        }
                    } label: {
                        werewolfIcons.ellipsis
                            .resizable()
                            .scaledToFit()
                            .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                            .foregroundStyle(t.colorIconSecondary)
                            .werewolfHitArea()
                    }
                    .accessibilityLabel(strings.showFullPath)
                }
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }
}
