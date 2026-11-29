// Generated file, must not be edited by hand. Source: components/pagination.spec.json (werewolf-ui 0.1.0-beta.5).
import SwiftUI

public struct WerewolfPagination: View {
    private let page: Int
    private let pageCount: Int
    private let siblingCount: Int
    private let label: String
    private let previousLabel: String
    private let nextLabel: String
    private let onPageChange: ((Int) -> Void)?

    public init(
        page: Int,
        pageCount: Int,
        siblingCount: Int = 1,
        label: String = "Pagination",
        previousLabel: String = "Previous",
        nextLabel: String = "Next",
        onPageChange: ((Int) -> Void)? = nil
    ) {
        self.page = page
        self.pageCount = pageCount
        self.siblingCount = siblingCount
        self.label = label
        self.previousLabel = previousLabel
        self.nextLabel = nextLabel
        self.onPageChange = onPageChange
    }

    public var body: some View {
        WerewolfPaginationControl(page: page, pageCount: pageCount, siblingCount: siblingCount, label: label, previousLabel: previousLabel, nextLabel: nextLabel, onPageChange: onPageChange)
    }
}
