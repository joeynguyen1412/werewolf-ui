// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public enum WerewolfRatingStyleSize {
    case sm
    case md
    case lg
}

struct WerewolfRatingControl: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.isEnabled) private var isEnabled
    private let motion = WerewolfMotion()

    let value: Int?
    let defaultValue: Int
    let onValueChange: ((Int) -> Void)?
    let maxCount: Int
    let size: WerewolfRatingStyleSize
    let readOnly: Bool
    let disabled: Bool
    let label: String

    @State private var internalValue: Int

    init(
        value: Int?,
        defaultValue: Int,
        onValueChange: ((Int) -> Void)?,
        maxCount: Int,
        size: WerewolfRatingStyleSize,
        readOnly: Bool,
        disabled: Bool,
        label: String
    ) {
        self.value = value
        self.defaultValue = defaultValue
        self.onValueChange = onValueChange
        self.maxCount = maxCount
        self.size = size
        self.readOnly = readOnly
        self.disabled = disabled
        self.label = label
        _internalValue = State(initialValue: defaultValue)
    }

    private var starSize: CGFloat {
        switch size {
        case .sm: return t.sizeIconMd
        case .md: return t.sizeIconMd
        case .lg: return t.sizeIconLg
        }
    }

    var body: some View {
        let clampedMax = Swift.max(maxCount, 1)
        let current = Swift.min(Swift.max(value ?? internalValue, 0), clampedMax)
        let effectiveDisabled = disabled || !isEnabled
        HStack(spacing: t.spacingXs) {
            ForEach(1...clampedMax, id: \.self) { star in
                let filled = star <= current
                let glyphColor: Color = effectiveDisabled ? t.colorIconDisabled : (filled ? t.colorWarning : t.colorIconSecondary)
                if readOnly {
                    (filled ? werewolfIcons.starFilled : werewolfIcons.star)
                        .resizable()
                        .scaledToFit()
                        .frame(width: starSize, height: starSize)
                        .foregroundStyle(glyphColor)
                        .frame(minWidth: t.sizeTargetMin, minHeight: t.sizeTargetMin)
                        .clipShape(WerewolfRoundedRectangle(cornerRadius: t.radiusInner, theme: t))
                } else {
                    Button {
                        guard !effectiveDisabled else { return }
                        if star != current {
                            if value == nil { internalValue = star }
                            onValueChange?(star)
                        }
                    } label: {
                        (filled ? werewolfIcons.starFilled : werewolfIcons.star)
                            .resizable()
                            .scaledToFit()
                            .frame(width: starSize, height: starSize)
                            .foregroundStyle(glyphColor)
                            .animation(motion.animation(t.easeStandard, duration: t.durationFast), value: current)
                            .werewolfHitArea()
                            .clipShape(WerewolfRoundedRectangle(cornerRadius: t.radiusInner, theme: t))
                    }
                    .buttonStyle(.plain)
                    .disabled(effectiveDisabled)
                    .accessibilityLabel(strings.format(strings.ratingStarOfMax, ["star": "\(star)", "max": "\(clampedMax)"]))
                    .accessibilityAddTraits(star == current ? [.isSelected] : [])
                }
            }
        }
        .accessibilityElement(children: readOnly ? .ignore : .contain)
        .accessibilityLabel(readOnly ? (current == 0 ? strings.ratingEmpty : strings.format(strings.ratingValue, ["current": "\(current)", "max": "\(clampedMax)"])) : label)
        .accessibilityAddTraits(readOnly ? .isImage : [])
    }
}
