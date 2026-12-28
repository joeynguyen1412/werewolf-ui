import WerewolfNative
import XCTest

// A row's Button still fires when a finger that swiped or long pressed it lifts. A test cannot swipe, so these play the
// calls a row makes around that action.
@MainActor
final class SwipePressTests: XCTestCase {
    private let registry = WerewolfListRegistry()
    private let row = UUID()
    private var runs = 0

    private func buttonFires() {
        registry.press(row) { runs += 1 }
    }

    private func wait(_ seconds: TimeInterval) {
        RunLoop.main.run(until: Date().addingTimeInterval(seconds))
    }

    func testASwipeThatOpensTheRowLeavesItOpen() {
        registry.swallowPress(row)
        registry.open(row)
        registry.release(row)
        buttonFires()
        XCTAssertEqual(registry.openRow, row)
        XCTAssertEqual(runs, 0)
    }

    func testASwipeThatSettlesClosedRunsNothing() {
        registry.swallowPress(row)
        registry.release(row)
        buttonFires()
        XCTAssertNil(registry.openRow)
        XCTAssertEqual(runs, 0)
    }

    func testALongPressHeldOnLeavesTheRowOpen() {
        registry.open(row, suppressNextPress: true)
        wait(1)
        buttonFires()
        XCTAssertEqual(registry.openRow, row)
        XCTAssertEqual(runs, 0)
    }

    func testTheNextPressClosesTheRowAndTheOneAfterRunsIt() {
        registry.swallowPress(row)
        registry.open(row)
        registry.release(row)
        buttonFires()
        buttonFires()
        XCTAssertNil(registry.openRow)
        XCTAssertEqual(runs, 0)
        buttonFires()
        XCTAssertEqual(runs, 1)
    }

    // The list closes every row when the finger starts to scroll, with the finger still down.
    func testScrollingAwayFromALongPressRunsNothing() {
        registry.open(row, suppressNextPress: true)
        registry.closeAll()
        registry.release(row)
        buttonFires()
        XCTAssertNil(registry.openRow)
        XCTAssertEqual(runs, 0)
    }

    func testAPressAfterScrollingAwayFromALongPressRunsTheRow() {
        registry.open(row, suppressNextPress: true)
        registry.closeAll()
        registry.release(row)
        wait(1)
        buttonFires()
        XCTAssertEqual(runs, 1)
    }

    func testASwipeWithNoButtonActionDoesNotEatALaterPress() {
        registry.swallowPress(row)
        registry.release(row)
        wait(1)
        buttonFires()
        XCTAssertEqual(runs, 1)
    }
}
