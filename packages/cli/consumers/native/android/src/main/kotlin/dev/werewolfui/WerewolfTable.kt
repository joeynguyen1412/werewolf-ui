// Generated file, must not be edited by hand. Source: components/table.spec.json (werewolf-ui 0.1.0-beta.9).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfBottomInset
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfBarArrival
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfPending

@Composable
fun WerewolfTable(
    label: String,
    modifier: Modifier = Modifier,
    pending: Boolean = false,
    pendingLabel: String = LocalWerewolfStrings.current.loading,
    isEmpty: Boolean = false,
    selectionMode: Boolean = false,
    selectionBar: (@Composable RowScope.() -> Unit)? = null,
    empty: @Composable () -> Unit,
    content: @Composable ColumnScope.() -> Unit,
) {
    val t = LocalWerewolf.current
    val bottomInset = LocalWerewolfBottomInset.current
    val density = LocalDensity.current
    // werewolf:property=root.color
    val rootColor = t.colorTextPrimary
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.font-size
    val rootFontSize = t.fontSizeSm
    // werewolf:property=empty.color
    val emptyColor = t.colorTextSecondary
    // werewolf:property=empty.font-size
    val emptyFontSize = t.fontSizeSm
    // werewolf:property=empty.padding-block
    val emptyPaddingBlock = t.spacing2xl
    // werewolf:property=empty.padding-inline
    val emptyPaddingInline = t.spacingMd
    // werewolf:property=selectionBar.background-color
    val selectionBarBackgroundColor = t.colorBackgroundSurface
    // werewolf:property=selectionBar.border-color
    val selectionBarBorderColor = t.colorBorder
    // werewolf:property=selectionBar.border-radius
    val selectionBarBorderRadius = t.radiusContainer
    // werewolf:property=selectionBar.border-width
    val selectionBarBorderWidth = t.borderWidth
    // werewolf:property=selectionBar.gap
    val selectionBarGap = t.spacingMd
    // werewolf:property=selectionBar.padding-block
    val selectionBarPaddingBlock = t.spacingMd
    // werewolf:property=selectionBar.padding-inline
    val selectionBarPaddingInline = t.spacingLg
    val selectionBarShape = werewolfCornerShape(selectionBarBorderRadius)
    var barHeight by remember { mutableStateOf(0.dp) }
    val showsBar = selectionMode && selectionBar != null
    CompositionLocalProvider(LocalWerewolfContentColor provides rootColor) {
        Box(
            modifier = modifier.semantics { contentDescription = label },
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(bottom = if (showsBar) barHeight + bottomInset + selectionBarGap + selectionBarGap else 0.dp)
                    .werewolfPending(pending, pendingLabel),
            ) {
                if (isEmpty) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = emptyPaddingInline, end = emptyPaddingInline)
                            .padding(top = emptyPaddingBlock, bottom = emptyPaddingBlock),
                        contentAlignment = Alignment.Center,
                    ) {
                        empty()
                    }
                } else {
                    content()
                }
            }
            WerewolfBarArrival(shown = showsBar, modifier = Modifier.align(Alignment.BottomCenter)) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .windowInsetsPadding(WindowInsets.navigationBars)
                        .padding(horizontal = selectionBarGap)
                        .padding(bottom = bottomInset + selectionBarGap)
                        .onSizeChanged { barHeight = with(density) { it.height.toDp() } }
                        .background(selectionBarBackgroundColor, selectionBarShape)
                        .border(selectionBarBorderWidth, selectionBarBorderColor, selectionBarShape)
                        .padding(start = selectionBarPaddingInline, end = selectionBarPaddingInline)
                        .padding(top = selectionBarPaddingBlock, bottom = selectionBarPaddingBlock),
                    horizontalArrangement = Arrangement.spacedBy(selectionBarGap),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    selectionBar?.invoke(this)
                }
            }
        }
    }
}
