import Foundation
import SwiftUI
import UIKit
import WerewolfNative
import XCTest

@MainActor
final class WerewolfComponentSnapshotTests: XCTestCase {
    override func setUp() {
        super.setUp()
        UIView.setAnimationsEnabled(false)
    }

    static let coveredComponentFiles: Set<String> = [
        "WerewolfAccordion.swift",
        "WerewolfAlert.swift",
        "WerewolfAlertDialog.swift",
        "WerewolfAttachmentPreview.swift",
        "WerewolfAvatar.swift",
        "WerewolfAvatarStack.swift",
        "WerewolfBadge.swift",
        "WerewolfBottomNav.swift",
        "WerewolfBreadcrumb.swift",
        "WerewolfButton.swift",
        "WerewolfButtonGroup.swift",
        "WerewolfCalendar.swift",
        "WerewolfCard.swift",
        "WerewolfCarousel.swift",
        "WerewolfChart.swift",
        "WerewolfCheckbox.swift",
        "WerewolfChecklist.swift",
        "WerewolfCitation.swift",
        "WerewolfCodeBlock.swift",
        "WerewolfCollapsible.swift",
        "WerewolfColorPicker.swift",
        "WerewolfCombobox.swift",
        "WerewolfComposer.swift",
        "WerewolfContextMenu.swift",
        "WerewolfConversationList.swift",
        "WerewolfCopyButton.swift",
        "WerewolfCounter.swift",
        "WerewolfDataTrend.swift",
        "WerewolfDatePicker.swift",
        "WerewolfDialog.swift",
        "WerewolfDropdownMenu.swift",
        "WerewolfEmojiPicker.swift",
        "WerewolfEmptyState.swift",
        "WerewolfField.swift",
        "WerewolfGroupAvatar.swift",
        "WerewolfImage.swift",
        "WerewolfInput.swift",
        "WerewolfKbd.swift",
        "WerewolfLabel.swift",
        "WerewolfLink.swift",
        "WerewolfList.swift",
        "WerewolfLogo.swift",
        "WerewolfMessageActions.swift",
        "WerewolfMessageBubble.swift",
        "WerewolfMessageList.swift",
        "WerewolfMetadata.swift",
        "WerewolfNumberInput.swift",
        "WerewolfOtpInput.swift",
        "WerewolfPagination.swift",
        "WerewolfPhoneInput.swift",
        "WerewolfPopover.swift",
        "WerewolfProgress.swift",
        "WerewolfRadioGroup.swift",
        "WerewolfRating.swift",
        "WerewolfSelect.swift",
        "WerewolfSeparator.swift",
        "WerewolfSheet.swift",
        "WerewolfSkeleton.swift",
        "WerewolfSlider.swift",
        "WerewolfSortableList.swift",
        "WerewolfSpinner.swift",
        "WerewolfStepper.swift",
        "WerewolfSwitch.swift",
        "WerewolfTable.swift",
        "WerewolfTabs.swift",
        "WerewolfTextarea.swift",
        "WerewolfTimePicker.swift",
        "WerewolfTimeline.swift",
        "WerewolfToast.swift",
        "WerewolfToggle.swift",
        "WerewolfToggleGroup.swift",
        "WerewolfToken.swift",
        "WerewolfTokenizer.swift",
        "WerewolfToolCall.swift",
        "WerewolfToolbar.swift",
        "WerewolfTooltip.swift",
    ]

    func testAllGeneratedComponentsHaveSnapshotCoverage() throws {
        let componentsDirectory = URL(fileURLWithPath: #filePath)
            .deletingLastPathComponent()
            .deletingLastPathComponent()
            .deletingLastPathComponent()
            .appendingPathComponent("Sources/Generated/Components")

        let entries = try FileManager.default.contentsOfDirectory(atPath: componentsDirectory.path)
        let generated = Set(entries.filter { $0.hasPrefix("Werewolf") && $0.hasSuffix(".swift") })

        XCTAssertFalse(generated.isEmpty, "Expected generated SwiftUI components in \(componentsDirectory.path)")
        let missing = generated.subtracting(Self.coveredComponentFiles).sorted()
        let extra = Self.coveredComponentFiles.subtracting(generated).sorted()
        XCTAssertEqual(missing, [], "Generated components missing snapshot coverage: \(missing.joined(separator: ", "))")
        XCTAssertEqual(extra, [], "Snapshot list references removed components: \(extra.joined(separator: ", "))")
    }
}
