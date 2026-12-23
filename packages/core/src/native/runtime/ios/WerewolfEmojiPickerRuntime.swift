// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfEmojiPickerLabels: Hashable, Sendable {
    public var picker: String
    public var search: String
    public var searchPlaceholder: String
    public var categories: String
    public var frequent: String
    public var results: String
    public var empty: String

    public init(
        picker: String = WerewolfStrings.default.emojiPicker,
        search: String = WerewolfStrings.default.emojiSearch,
        searchPlaceholder: String = WerewolfStrings.default.emojiSearchPlaceholder,
        categories: String = WerewolfStrings.default.emojiCategories,
        frequent: String = WerewolfStrings.default.emojiFrequent,
        results: String = WerewolfStrings.default.emojiResults,
        empty: String = WerewolfStrings.default.emojiEmpty
    ) {
        self.picker = picker
        self.search = search
        self.searchPlaceholder = searchPlaceholder
        self.categories = categories
        self.frequent = frequent
        self.results = results
        self.empty = empty
    }

    public init(strings: WerewolfStrings) {
        self.init(
            picker: strings.emojiPicker,
            search: strings.emojiSearch,
            searchPlaceholder: strings.emojiSearchPlaceholder,
            categories: strings.emojiCategories,
            frequent: strings.emojiFrequent,
            results: strings.emojiResults,
            empty: strings.emojiEmpty
        )
    }
}

struct WerewolfEmojiPickerStyle {
    var rootFontFamily: String
    var rootGap: CGFloat
    var navGap: CGFloat
    var categoryRadius: CGFloat
    var categoryColor: Color
    var categoryCurrentBackgroundColor: Color
    var categoryCurrentColor: Color
    var categoryHoverOverlay: Color
    var categoryPressedOverlay: Color
    var viewportRadius: CGFloat
    var sectionGap: CGFloat
    var sectionPaddingBottom: CGFloat
    var headingFontSize: CGFloat
    var headingFontWeight: Double
    var headingColor: Color
    var itemRadius: CGFloat
    var itemFontSize: CGFloat
    var itemHoverOverlay: Color
    var itemPressedOverlay: Color
    var itemScalePressed: CGFloat
    var itemTransitionDuration: Double
    var itemTransitionEasing: WerewolfEasing
    var focusRingColor: Color
    var focusRingWidth: CGFloat
    var focusRingOffset: CGFloat
    var emptyFontSize: CGFloat
    var emptyColor: Color
}

struct WerewolfEmojiPickerView: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var icons
    @Environment(\.werewolfStrings) private var strings
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.isEnabled) private var isEnabled
    @State private var query: String = ""
    @State private var currentCategory: String?
    @FocusState private var searchFocused: Bool
    private let motion = WerewolfMotion()
    private let fonts = WerewolfFonts()

    let frequent: [String]
    let categories: [WerewolfEmojiCategory]
    let columns: Int
    let autoFocus: Bool
    let labels: WerewolfEmojiPickerLabels
    let style: WerewolfEmojiPickerStyle
    let onEmojiSelect: ((String) -> Void)?

    private var byChar: [String: WerewolfEmoji] {
        var map: [String: WerewolfEmoji] = [:]
        for category in categories {
            for item in category.emojis where map[item.emoji] == nil {
                map[item.emoji] = item
            }
        }
        return map
    }

    private var normalizedQuery: String {
        Self.normalize(query)
    }

    private var sections: [WerewolfEmojiCategory] {
        if !normalizedQuery.isEmpty {
            let parts = normalizedQuery.split(whereSeparator: { $0.isWhitespace }).map(String.init)
            let found = categories.flatMap { category in
                category.emojis.filter { Self.matches($0, parts: parts) }
            }
            return [WerewolfEmojiCategory(id: "results", label: labels.results, emojis: found)]
        }
        var list: [WerewolfEmojiCategory] = []
        if !frequent.isEmpty {
            let lookup = byChar
            var seen = Set<String>()
            let recent = frequent.filter { seen.insert($0).inserted }.map { char in
                lookup[char] ?? WerewolfEmoji(emoji: char, name: char)
            }
            list.append(WerewolfEmojiCategory(id: "frequent", label: labels.frequent, emojis: recent))
        }
        list.append(contentsOf: categories)
        return list
    }

    private var shownCategory: String? {
        currentCategory ?? sections.first?.id
    }

    private var hasResults: Bool {
        sections.contains { !$0.emojis.isEmpty }
    }

    var body: some View {
        ScrollViewReader { proxy in
            VStack(alignment: .leading, spacing: style.rootGap) {
                searchField

                if normalizedQuery.isEmpty && !sections.isEmpty {
                    categoryNav(proxy: proxy)
                }

                ScrollView {
                    if !hasResults {
                        Text(labels.empty)
                            .font(fonts.font(.sans, size: style.emptyFontSize, weight: .regular, theme: t, dynamicTypeSize: dynamicTypeSize))
                            .foregroundStyle(style.emptyColor)
                            .frame(maxWidth: .infinity, minHeight: t.sizeElementMd * 3, alignment: .center)
                    } else {
                        LazyVStack(alignment: .leading, spacing: style.sectionGap) {
                            ForEach(sections) { section in
                                sectionView(section)
                                    .id(section.id)
                            }
                        }
                    }
                }
                .clipShape(RoundedRectangle(cornerRadius: style.viewportRadius))
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(labels.picker)
        .onAppear {
            if autoFocus {
                searchFocused = true
            }
        }
    }

    private var searchField: some View {
        HStack(spacing: style.rootGap) {
            Image(systemName: "magnifyingglass")
                .resizable()
                .scaledToFit()
                .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                .foregroundStyle(t.colorIconSecondary)
                .accessibilityHidden(true)

            ZStack(alignment: .leading) {
                if query.isEmpty {
                    Text(labels.searchPlaceholder)
                        .font(fonts.font(.sans, size: t.fontSizeInput, weight: .regular, theme: t, dynamicTypeSize: dynamicTypeSize))
                        .foregroundStyle(t.colorTextTertiary)
                        .accessibilityHidden(true)
                }
                TextField("", text: $query)
                    .font(fonts.font(.sans, size: t.fontSizeInput, weight: .regular, theme: t, dynamicTypeSize: dynamicTypeSize))
                    .foregroundStyle(t.colorTextPrimary)
                    .focused($searchFocused)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled(true)
                    .accessibilityLabel(labels.search)
            }

            if !query.isEmpty {
                Button {
                    query = ""
                } label: {
                    icons.clear
                        .resizable()
                        .scaledToFit()
                        .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                        .foregroundStyle(t.colorIconSecondary)
                        .werewolfHitArea()
                }
                .buttonStyle(.plain)
                .accessibilityLabel(strings.clear)
            }
        }
        .padding(.horizontal, t.spacingMd)
        .padding(.vertical, t.spacing2xs)
        .frame(minHeight: t.sizeElementSm)
        .background(
            RoundedRectangle(cornerRadius: t.radiusElement)
                .fill(t.colorBackgroundSunken)
        )
        .overlay(
            RoundedRectangle(cornerRadius: t.radiusElement)
                .strokeBorder(
                    searchFocused ? t.colorFocusRing : t.colorBorderControl,
                    lineWidth: t.borderWidth
                )
        )
    }

    private func categoryNav(proxy: ScrollViewProxy) -> some View {
        HStack(spacing: style.navGap) {
            ForEach(sections) { section in
                let isCurrent = shownCategory == section.id
                Button {
                    query = ""
                    currentCategory = section.id
                    if motion.reduced {
                        proxy.scrollTo(section.id, anchor: .top)
                    } else {
                        withAnimation(motion.animation(style.itemTransitionEasing, duration: style.itemTransitionDuration)) {
                            proxy.scrollTo(section.id, anchor: .top)
                        }
                    }
                } label: {
                    categoryIcon(for: section.id)
                        .resizable()
                        .scaledToFit()
                        .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                        .foregroundStyle(isCurrent ? style.categoryCurrentColor : style.categoryColor)
                        .frame(width: t.sizeElementSm, height: t.sizeElementSm)
                        .background(
                            RoundedRectangle(cornerRadius: style.categoryRadius)
                                .fill(isCurrent ? style.categoryCurrentBackgroundColor : .clear)
                        )
                }
                .buttonStyle(WerewolfEmojiButtonStyle(
                    radius: style.categoryRadius,
                    hoverOverlay: style.categoryHoverOverlay,
                    pressedOverlay: style.categoryPressedOverlay,
                    scalePressed: 1,
                    duration: style.itemTransitionDuration,
                    easing: style.itemTransitionEasing,
                    focusRingColor: style.focusRingColor,
                    focusRingWidth: style.focusRingWidth,
                    focusRingOffset: style.focusRingOffset
                ))
                .werewolfHitArea()
                .accessibilityLabel(section.label)
                .accessibilityAddTraits(isCurrent ? [.isSelected] : [])
                .frame(maxWidth: .infinity)
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(labels.categories)
    }

    private func sectionView(_ section: WerewolfEmojiCategory) -> some View {
        let count = max(1, columns)
        let gridColumns = Array(repeating: GridItem(.flexible(), spacing: 0), count: count)
        return VStack(alignment: .leading, spacing: style.sectionGap) {
            Text(section.label)
                .font(fonts.font(.sans, size: style.headingFontSize, weight: WerewolfFonts.weight(forToken: style.headingFontWeight), theme: t, dynamicTypeSize: dynamicTypeSize))
                .foregroundStyle(style.headingColor)
                .accessibilityAddTraits(.isHeader)

            LazyVGrid(columns: gridColumns, spacing: 0) {
                ForEach(Array(section.emojis.enumerated()), id: \.offset) { _, item in
                    Button {
                        guard isEnabled else { return }
                        onEmojiSelect?(item.emoji)
                    } label: {
                        Text(item.emoji)
                            .font(.system(size: style.itemFontSize))
                            .frame(maxWidth: .infinity)
                            .frame(minHeight: t.sizeElementMd)
                    }
                    .buttonStyle(WerewolfEmojiButtonStyle(
                        radius: style.itemRadius,
                        hoverOverlay: style.itemHoverOverlay,
                        pressedOverlay: style.itemPressedOverlay,
                        scalePressed: style.itemScalePressed,
                        duration: style.itemTransitionDuration,
                        easing: style.itemTransitionEasing,
                        focusRingColor: style.focusRingColor,
                        focusRingWidth: style.focusRingWidth,
                        focusRingOffset: style.focusRingOffset
                    ))
                    .accessibilityLabel(item.name)
                }
            }
        }
        .padding(.bottom, style.sectionPaddingBottom)
    }

    private func categoryIcon(for id: String) -> Image {
        switch id {
        case "frequent": return icons.clock
        case "smileys": return Image(systemName: "face.smiling")
        case "people": return Image(systemName: "hand.raised")
        case "animals": return Image(systemName: "pawprint")
        case "food": return Image(systemName: "fork.knife")
        case "activities": return Image(systemName: "sportscourt")
        case "travel": return Image(systemName: "airplane")
        case "objects": return Image(systemName: "lightbulb")
        case "symbols": return Image(systemName: "heart")
        default: return Image(systemName: "square.grid.2x2")
        }
    }

    private static func normalize(_ text: String) -> String {
        text
            .folding(options: [.diacriticInsensitive, .caseInsensitive], locale: .current)
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private static func matches(_ item: WerewolfEmoji, parts: [String]) -> Bool {
        let words = ([item.name] + item.keywords)
            .map { normalize($0) }
            .flatMap { $0.split(separator: " ").map(String.init) }
        return parts.allSatisfy { part in
            words.contains { $0.hasPrefix(part) }
        }
    }
}

private struct WerewolfEmojiButtonStyle: ButtonStyle {
    @State private var isHovered = false
    @FocusState private var isFocused: Bool
    private let motion = WerewolfMotion()

    let radius: CGFloat
    let hoverOverlay: Color
    let pressedOverlay: Color
    let scalePressed: CGFloat
    let duration: Double
    let easing: WerewolfEasing
    let focusRingColor: Color
    let focusRingWidth: CGFloat
    let focusRingOffset: CGFloat

    func makeBody(configuration: Configuration) -> some View {
        let overlayColor: Color = configuration.isPressed ? pressedOverlay : (isHovered ? hoverOverlay : .clear)
        return configuration.label
            .background(
                RoundedRectangle(cornerRadius: radius)
                    .fill(overlayColor)
            )
            .werewolfPressScale(configuration.isPressed && scalePressed < 1)
            .werewolfFocusRing(isFocused, in: RoundedRectangle(cornerRadius: radius))
            .onHover { hovering in
                isHovered = hovering
            }
            .focused($isFocused)
            .animation(motion.animation(easing, duration: duration), value: configuration.isPressed)
            .animation(motion.animation(easing, duration: duration), value: isHovered)
    }
}
