// Generated file, must not be edited by hand. Source: components/checklist.spec.json (werewolf-ui 0.0.0-test).
import SwiftUI

private struct WerewolfChecklistInherited {
    let readOnly: Bool
}

private struct WerewolfChecklistInheritedKey: EnvironmentKey {
    static let defaultValue = WerewolfChecklistInherited(readOnly: false)
}

extension EnvironmentValues {
    fileprivate var werewolfChecklistInherited: WerewolfChecklistInherited {
        get { self[WerewolfChecklistInheritedKey.self] }
        set { self[WerewolfChecklistInheritedKey.self] = newValue }
    }
}

public struct WerewolfChecklist<TitleContent: View, ItemsContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    private let title: TitleContent
    private let description: String
    private let showProgress: Bool
    private let progressLabel: String
    private let completedCount: Int
    private let totalCount: Int
    private let readOnly: Bool
    private let items: ItemsContent

    private var rootFontFamily: String {
        // werewolf:property=root.font-family
        return t.fontFamilySans
    }

    private var rootGap: CGFloat {
        // werewolf:property=root.gap
        return t.spacingLg
    }

    private var headerGap: CGFloat {
        // werewolf:property=header.gap
        return t.spacingMd
    }

    private var titleFontSize: CGFloat {
        // werewolf:property=title.font-size
        return t.fontSizeMd
    }

    private var titleFontWeight: Double {
        // werewolf:property=title.font-weight
        return t.fontWeightMedium
    }

    private var titleColor: Color {
        // werewolf:property=title.color
        return t.colorTextPrimary
    }

    private var descriptionFontSize: CGFloat {
        // werewolf:property=description.font-size
        return t.fontSizeSm
    }

    private var descriptionColor: Color {
        // werewolf:property=description.color
        return t.colorTextSecondary
    }

    public init(
        @ViewBuilder title: () -> TitleContent,
        description: String = "",
        showProgress: Bool = true,
        progressLabel: String = "",
        completedCount: Int = 0,
        totalCount: Int = 0,
        readOnly: Bool = false,
        @ViewBuilder items: () -> ItemsContent
    ) {
        self.title = title()
        self.description = description
        self.showProgress = showProgress
        self.progressLabel = progressLabel
        self.completedCount = completedCount
        self.totalCount = totalCount
        self.readOnly = readOnly
        self.items = items()
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: rootGap) {
            VStack(alignment: .leading, spacing: headerGap) {
                WerewolfTightVStack {
                    title
                        .werewolfFont(.sans, size: titleFontSize, weight: WerewolfFonts.weight(forToken: titleFontWeight))
                        .foregroundStyle(titleColor)
                        .fixedSize(horizontal: false, vertical: true)
                        .accessibilityAddTraits(.isHeader)
                    if !description.isEmpty {
                        Text(description)
                            .werewolfFont(.sans, size: descriptionFontSize, weight: .regular)
                            .foregroundStyle(descriptionColor)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
                if showProgress && totalCount > 0 {
                    WerewolfProgress(value: Double(completedCount), label: AnyView(Text(progressLabel.isEmpty ? "\(completedCount)/\(totalCount)" : progressLabel)), max: Double(totalCount), size: .sm)
                }
            }
            VStack(alignment: .leading, spacing: 0) {
                items
            }
        }
        .werewolfFont(.sans, weight: .regular)
        .environment(\.werewolfChecklistInherited, WerewolfChecklistInherited(readOnly: readOnly))
        .accessibilityElement(children: .contain)
    }
}

public struct WerewolfChecklistItem<LabelContent: View>: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.werewolfChecklistInherited) private var inherited
    private let motion = WerewolfMotion()
    private let first: Bool
    private let last: Bool
    private let checked: Bool
    private let onCheckedChange: ((Bool) -> Void)?
    private let disabled: Bool
    private let itemDescription: String
    private let statusLabel: String
    private let action: AnyView?
    private let label: LabelContent

    public init(
        first: Bool = false,
        last: Bool = false,
        checked: Bool = false,
        onCheckedChange: ((Bool) -> Void)? = nil,
        disabled: Bool = false,
        itemDescription: String = "",
        statusLabel: String = "",
        action: AnyView? = nil,
        @ViewBuilder label: () -> LabelContent
    ) {
        self.first = first
        self.last = last
        self.checked = checked
        self.onCheckedChange = onCheckedChange
        self.disabled = disabled
        self.itemDescription = itemDescription
        self.statusLabel = statusLabel
        self.action = action
        self.label = label()
    }

    private var statusWord: String {
        if !statusLabel.isEmpty { return statusLabel }
        return checked ? strings.done : strings.notDone
    }

    private var itemGap: CGFloat {
        // werewolf:property=item.gap
        return t.spacingMd
    }

    private var itemPaddingBlock: CGFloat {
        // werewolf:property=item.padding-block
        return t.spacingMd
    }

    private var itemBorderTopWidth: CGFloat {
        // werewolf:property=item.border-top-width
        return t.borderWidth
    }

    private var itemBorderColor: Color {
        // werewolf:property=item.border-color
        return t.colorBorder
    }

    private var iconColor: Color {
        // werewolf:property=icon.color
        // werewolf:state=completed
        if checked {
            return t.colorTextSuccess
        }
        // werewolf:state=default
        return t.colorIconSecondary
    }

    private var labelFontSize: CGFloat {
        // werewolf:property=label.font-size
        return t.fontSizeSm
    }

    private var labelFontWeight: Double {
        // werewolf:property=label.font-weight
        return t.fontWeightMedium
    }

    private var labelColor: Color {
        // werewolf:property=label.color
        // werewolf:state=completed
        if checked {
            return t.colorTextSecondary
        }
        // werewolf:state=default
        return t.colorTextPrimary
    }

    private var labelTransitionDuration: TimeInterval {
        // werewolf:property=label.transition-duration
        return t.durationFast
    }

    private var labelTransitionTimingFunction: WerewolfEasing {
        // werewolf:property=label.transition-timing-function
        return t.easeStandard
    }

    private var itemDescriptionFontSize: CGFloat {
        // werewolf:property=itemDescription.font-size
        return t.fontSizeSm
    }

    private var itemDescriptionColor: Color {
        // werewolf:property=itemDescription.color
        return t.colorTextSecondary
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if !first {
                Rectangle().fill(itemBorderColor).frame(height: itemBorderTopWidth).accessibilityHidden(true)
            }
            HStack(alignment: .center, spacing: itemGap) {
                if inherited.readOnly {
                    mainContent
                        .accessibilityElement(children: .combine)
                        .accessibilityValue(Text(statusWord))
                } else {
                    Button(action: { onCheckedChange?(!checked) }) {
                        mainContent
                            .werewolfRowHitArea()
                    }
                    .buttonStyle(.plain)
                    .disabled(disabled)
                    .accessibilityElement(children: .combine)
                    .accessibilityValue(Text(checked ? strings.checked : strings.unchecked))
                    .werewolfToggleTrait()
                }
                Spacer(minLength: 0)
                if let action, !checked {
                    action
                }
            }
            .padding(.top, first ? 0 : itemPaddingBlock)
            .padding(.bottom, last ? 0 : itemPaddingBlock)
        }
    }

    private var mainContent: some View {
        HStack(alignment: .top, spacing: itemGap) {
            if inherited.readOnly {
                Group {
                    if checked {
                        werewolfIcons.circleCheckFilled.resizable().scaledToFit().werewolfIconMdFrame().foregroundStyle(iconColor)
                    } else {
                        werewolfIcons.circleDashed.resizable().scaledToFit().werewolfIconMdFrame().foregroundStyle(iconColor)
                    }
                }
                .accessibilityHidden(true)
            } else {
                WerewolfCheckbox(checked: checked, onCheckedChange: { onCheckedChange?($0) })
                    .disabled(disabled)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
                    .werewolfCompactCheckbox()
            }
            WerewolfTightVStack(compact: true) {
                label
                    .werewolfFont(.sans, size: labelFontSize, weight: WerewolfFonts.weight(forToken: labelFontWeight))
                    .foregroundStyle(labelColor)
                    .fixedSize(horizontal: false, vertical: true)
                    .animation(motion.animation(labelTransitionTimingFunction, duration: labelTransitionDuration), value: checked)
                if !itemDescription.isEmpty {
                    Text(itemDescription)
                        .werewolfFont(.sans, size: itemDescriptionFontSize, weight: .regular)
                        .foregroundStyle(itemDescriptionColor)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
        }
    }
}

private extension View {
    @ViewBuilder
    func werewolfToggleTrait() -> some View {
        if #available(iOS 17.0, *) {
            self.accessibilityAddTraits(.isToggle)
        } else {
            self
        }
    }
}
