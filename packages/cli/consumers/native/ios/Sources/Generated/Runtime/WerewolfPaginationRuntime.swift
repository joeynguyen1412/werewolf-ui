// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

private extension View {
    func werewolfPaginationShadow(_ layers: [WerewolfShadowLayer]) -> some View {
        layers.reduce(AnyView(self)) { view, layer in
            AnyView(view.shadow(color: layer.color, radius: layer.blur / 2, x: layer.x, y: layer.y))
        }
    }
}

struct WerewolfPaginationControl: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @Environment(\.werewolfStrings) private var strings

    let page: Int
    let pageCount: Int
    let siblingCount: Int
    let label: String
    let previousLabel: String
    let nextLabel: String
    let onPageChange: ((Int) -> Void)?

    private enum PageItem: Hashable {
        case page(Int)
        case ellipsis(Int)
    }

    private var rangeItems: [PageItem] {
        guard pageCount >= 1 else { return [] }
        let current = min(max(page, 1), pageCount)
        let siblings = max(siblingCount, 0)
        let start = max(min(current - siblings, pageCount - siblings * 2 - 2), 3)
        let end = min(max(current + siblings, siblings * 2 + 3), pageCount - 2)

        var result: [PageItem] = [.page(1)]
        if start > 3 {
            result.append(.ellipsis(0))
        } else if pageCount - 1 > 2 {
            result.append(.page(2))
        }
        if start <= end {
            for value in start...end {
                result.append(.page(value))
            }
        }
        if end < pageCount - 2 {
            result.append(.ellipsis(1))
        } else if pageCount - 1 > 1 {
            result.append(.page(pageCount - 1))
        }
        if pageCount > 1 {
            result.append(.page(pageCount))
        }
        return result
    }

    private var canGoPrevious: Bool {
        page > 1 && pageCount > 1
    }

    private var canGoNext: Bool {
        page < pageCount
    }

    var body: some View {
        WerewolfFlowLayout(spacing: t.spacingXs) {
            Button {
                if canGoPrevious {
                    onPageChange?(page - 1)
                }
            } label: {
                HStack(spacing: t.spacingXs) {
                    werewolfIcons.chevronStart
                        .resizable()
                        .scaledToFit()
                        .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                    Text(previousLabel)
                        .werewolfFont(.sans, size: t.fontSizeSm, weight: WerewolfFonts.weight(forToken: t.fontWeightMedium))
                }
                .foregroundStyle(canGoPrevious ? t.colorTextSecondary : t.colorTextDisabled)
                .padding(.horizontal, t.spacingSm)
                .padding(.vertical, t.spacing2xs)
                .frame(minWidth: t.sizeElementSm, minHeight: t.sizeElementSm)
                .background(
                    canGoPrevious ? Color.clear : t.colorBackgroundDisabled,
                    in: RoundedRectangle(cornerRadius: t.radiusElement, style: .continuous)
                )
            }
            .buttonStyle(.plain)
            .disabled(!canGoPrevious)
            .werewolfHitArea()
            .accessibilityLabel(previousLabel)

            ForEach(rangeItems, id: \.self) { item in
                switch item {
                case .page(let number):
                    let isCurrent = number == page
                    Button {
                        onPageChange?(number)
                    } label: {
                        Text("\(number)")
                            .monospacedDigit()
                            .werewolfFont(.sans, size: t.fontSizeSm, weight: WerewolfFonts.weight(forToken: t.fontWeightMedium))
                            .foregroundStyle(isCurrent ? t.colorTextPrimary : t.colorTextSecondary)
                            .padding(.horizontal, t.spacingSm)
                            .padding(.vertical, t.spacing2xs)
                            .frame(minWidth: t.sizeElementSm, minHeight: t.sizeElementSm)
                            .werewolfInsetShadow(isCurrent ? t.shadowSeat : [], in: RoundedRectangle(cornerRadius: t.radiusElement, style: .continuous))
                            .background(
                                isCurrent ? t.colorBackgroundSeatTop : Color.clear,
                                in: RoundedRectangle(cornerRadius: t.radiusElement, style: .continuous)
                            )
                            .werewolfPaginationShadow(isCurrent ? t.shadowSeat : [])
                    }
                    .buttonStyle(.plain)
                    .werewolfHitArea()
                    .accessibilityLabel(strings.format(strings.page, ["page": "\(number)"]))
                    .accessibilityAddTraits(isCurrent ? [.isSelected] : [])
                case .ellipsis:
                    werewolfIcons.ellipsis
                        .resizable()
                        .scaledToFit()
                        .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                        .foregroundStyle(t.colorIconSecondary)
                        .frame(minWidth: t.sizeElementSm, minHeight: t.sizeElementSm)
                        .accessibilityHidden(true)
                }
            }

            Button {
                if canGoNext {
                    onPageChange?(page + 1)
                }
            } label: {
                HStack(spacing: t.spacingXs) {
                    Text(nextLabel)
                        .werewolfFont(.sans, size: t.fontSizeSm, weight: WerewolfFonts.weight(forToken: t.fontWeightMedium))
                    werewolfIcons.chevronEnd
                        .resizable()
                        .scaledToFit()
                        .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                }
                .foregroundStyle(canGoNext ? t.colorTextSecondary : t.colorTextDisabled)
                .padding(.horizontal, t.spacingSm)
                .padding(.vertical, t.spacing2xs)
                .frame(minWidth: t.sizeElementSm, minHeight: t.sizeElementSm)
                .background(
                    canGoNext ? Color.clear : t.colorBackgroundDisabled,
                    in: RoundedRectangle(cornerRadius: t.radiusElement, style: .continuous)
                )
            }
            .buttonStyle(.plain)
            .disabled(!canGoNext)
            .werewolfHitArea()
            .accessibilityLabel(nextLabel)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }
}
