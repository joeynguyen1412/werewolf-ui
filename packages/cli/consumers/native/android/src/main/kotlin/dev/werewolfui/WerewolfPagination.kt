// Generated file, must not be edited by hand. Source: components/pagination.spec.json (werewolf-ui 0.1.0-beta.5).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.WerewolfPaginationControl

@Composable
fun WerewolfPagination(
    page: Int,
    pageCount: Int,
    modifier: Modifier = Modifier,
    onPageChange: ((Int) -> Unit)? = null,
    siblingCount: Int = 1,
    label: String = "Pagination",
    previousLabel: String = "Previous",
    nextLabel: String = "Next",
) {
    WerewolfPaginationControl(
        page = page,
        pageCount = pageCount,
        onPageChange = onPageChange,
        siblingCount = siblingCount,
        label = label,
        previousLabel = previousLabel,
        nextLabel = nextLabel,
        modifier = modifier,
    )
}
