// Werewolf native runtime. Hand-written, independent of the seed.

import SwiftUI

public struct WerewolfCarouselPager<SlideContent: View>: View {
    private let motion = WerewolfMotion()
    @Environment(\.werewolfTheme) private var t

    private let count: Int
    private let currentIndex: Int
    private let loop: Bool
    private let requestToken: Int
    private let requestedIndex: Int
    private let onIndexChange: (Int) -> Void
    private let slide: (Int) -> SlideContent

    @State private var selection: Int
    @State private var handledRequestToken: Int
    @State private var settleTask: Task<Void, Never>?

    public init(
        count: Int,
        currentIndex: Int,
        loop: Bool,
        requestToken: Int,
        requestedIndex: Int,
        onIndexChange: @escaping (Int) -> Void,
        @ViewBuilder slide: @escaping (Int) -> SlideContent
    ) {
        self.count = count
        self.currentIndex = currentIndex
        self.loop = loop
        self.requestToken = requestToken
        self.requestedIndex = requestedIndex
        self.onIndexChange = onIndexChange
        self.slide = slide
        self._selection = State(initialValue: loop ? currentIndex + 1 : currentIndex)
        self._handledRequestToken = State(initialValue: requestToken)
    }

    public var body: some View {
        TabView(selection: $selection) {
            if loop {
                slide(count - 1).tag(0)
                ForEach(0..<count, id: \.self) { index in
                    slide(index).tag(index + 1)
                }
                slide(0).tag(count + 1)
            } else {
                ForEach(0..<count, id: \.self) { index in
                    slide(index).tag(index)
                }
            }
        }
        .tabViewStyle(.page(indexDisplayMode: .never))
        .onChange(of: selection) { next in
            settleTask?.cancel()
            let mapped = mappedIndex(next)
            if mapped != currentIndex {
                onIndexChange(mapped)
            }
            guard loop, next == 0 || next == count + 1 else { return }
            let target = next == 0 ? count : 1
            let settleDelay = UInt64(max(0, t.durationMedium) * 1_000_000_000)
            settleTask = Task { @MainActor in
                try? await Task.sleep(nanoseconds: settleDelay)
                guard !Task.isCancelled, selection == next else { return }
                var transaction = Transaction()
                transaction.disablesAnimations = true
                withTransaction(transaction) {
                    selection = target
                }
            }
        }
        .onChange(of: loop) { nextLoop in
            settleTask?.cancel()
            var transaction = Transaction()
            transaction.disablesAnimations = true
            withTransaction(transaction) {
                selection = nextLoop ? currentIndex + 1 : currentIndex
            }
        }
        .onChange(of: currentIndex) { next in
            if requestToken != handledRequestToken && next == requestedIndex {
                return
            }
            let target = loop ? next + 1 : next
            if mappedIndex(selection) != next {
                selection = target
            }
        }
        .onChange(of: requestToken) { token in
            handledRequestToken = token
            let target = loop ? requestedIndex + 1 : requestedIndex
            if selection != target {
                withAnimation(motion.animation(t.easeEnter, duration: t.durationMedium)) {
                    selection = target
                }
            }
        }
        .onDisappear {
            settleTask?.cancel()
        }
    }

    private func mappedIndex(_ tag: Int) -> Int {
        guard count > 0 else { return 0 }
        if !loop { return min(max(tag, 0), count - 1) }
        if tag <= 0 { return count - 1 }
        if tag >= count + 1 { return 0 }
        return tag - 1
    }
}
