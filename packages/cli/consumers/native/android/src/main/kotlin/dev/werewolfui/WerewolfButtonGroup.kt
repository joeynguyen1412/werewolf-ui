// Generated file, must not be edited by hand. Source: components/button-group.spec.json (werewolf-ui 0.1.0-beta.5).
package dev.werewolfui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp
import dev.werewolfui.runtime.LocalWerewolf

enum class WerewolfButtonGroupOrientation {
    Horizontal,
    Vertical,
}

@Composable
fun WerewolfButtonGroup(
    modifier: Modifier = Modifier,
    fullWidth: Boolean = false,
    orientation: WerewolfButtonGroupOrientation = WerewolfButtonGroupOrientation.Horizontal,
    children: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=row.gap
    val rowGap = t.spacingSm
    // werewolf:property=column.gap
    val columnGap = t.spacingSm
    Column(
        modifier = modifier
            .then(if (fullWidth) Modifier.fillMaxWidth() else Modifier),
        verticalArrangement = Arrangement.Top,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        if (orientation == WerewolfButtonGroupOrientation.Horizontal) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(rowGap, Alignment.CenterHorizontally),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                children()
            }
        }
        if (orientation == WerewolfButtonGroupOrientation.Vertical) {
            Column(
                verticalArrangement = Arrangement.spacedBy(columnGap, Alignment.CenterVertically),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                children()
            }
        }
    }
}
