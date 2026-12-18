// Generated file, must not be edited by hand. Source: components/carousel.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.times
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfCarouselPager
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfGlass
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.tokens.WerewolfShadowLayer

@Composable
fun WerewolfCarousel(
    count: Int,
    label: String,
    index: Int,
    onIndexChange: (Int) -> Unit,
    modifier: Modifier = Modifier,
    loop: Boolean = true,
    slide: @Composable (Int) -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=viewport.border-radius
    val viewportBorderRadius = t.radiusContainer
    // werewolf:property=pill.background-color
    val pillBackgroundColor = t.colorBackgroundMaterialThin
    // werewolf:property=pill.border-radius
    val pillBorderRadius = t.radiusFull
    // werewolf:property=pill.box-shadow
    val pillBoxShadow = t.shadowMed
    // werewolf:property=pill.padding-block
    val pillPaddingBlock = t.spacingXs
    // werewolf:property=pill.padding-inline
    val pillPaddingInline = t.spacingSm
    // werewolf:property=dot.border-radius
    val dotBorderRadius = t.radiusFull
    var requestToken by remember { mutableIntStateOf(0) }
    var requestedIndex by remember { mutableIntStateOf(0) }
    val shown = if (count <= 0) 0 else if (loop) ((index % count) + count) % count else index.coerceIn(0, count - 1)
    fun commit(next: Int, animated: Boolean) {
        if (count <= 0) return
        val value = if (loop) ((next % count) + count) % count else next.coerceIn(0, count - 1)
        if (animated) {
            requestedIndex = value
            requestToken += 1
        }
        if (value != shown) onIndexChange(value)
    }
    val viewportShape = werewolfCornerShape(viewportBorderRadius)
    val pillShape = RoundedCornerShape(pillBorderRadius)
    val dotShape = RoundedCornerShape(dotBorderRadius)
    Box(modifier = modifier.semantics { contentDescription = label }) {
        Box(modifier = Modifier.fillMaxWidth().clip(viewportShape)) {
            when {
                count <= 0 -> Unit
                count == 1 -> slide(0)
                else -> WerewolfCarouselPager(
                    count = count,
                    currentIndex = shown,
                    loop = loop,
                    requestToken = requestToken,
                    requestedIndex = requestedIndex,
                    onIndexChange = { commit(it, animated = false) },
                    modifier = Modifier.fillMaxWidth(),
                    slide = slide,
                )
            }
        }
        if (count > 1) {
            Row(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = t.spacingSm)
                    .werewolfShadow(pillBoxShadow, pillShape)
                    .werewolfGlass(pillShape, pillBackgroundColor)
                    .werewolfInsetShadow(pillBoxShadow, pillShape)
                    .padding(horizontal = pillPaddingInline, vertical = pillPaddingBlock),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                repeat(count) { dotIndex ->
                    WerewolfCarouselDot(
                        current = dotIndex == shown,
                        count = count,
                        dotIndex = dotIndex,
                        dotShape = dotShape,
                        onSelect = { commit(dotIndex, animated = true) },
                    )
                }
            }
        }
    }
}

@Composable
private fun WerewolfCarouselDot(
    current: Boolean,
    count: Int,
    dotIndex: Int,
    dotShape: RoundedCornerShape,
    onSelect: () -> Unit,
) {
    val t = LocalWerewolf.current
    val slideTemplate = LocalWerewolfStrings.current.slideOf
    // werewolf:property=icon.color
    val iconColor: Color = run {
        // werewolf:state=current
        if (current) {
            return@run t.colorIconPrimary
        }
        // werewolf:state=default
        t.colorTextTertiary
    }
    Box(
        modifier = Modifier
            .size(2 * t.spacingXs)
            .clip(dotShape)
            .clickable(role = Role.Tab, onClick = onSelect)
            .semantics {
                selected = current
                contentDescription = slideTemplate.replace("{current}", (dotIndex + 1).toString()).replace("{total}", count.toString())
            },
        contentAlignment = Alignment.Center,
    ) {
        Box(
            modifier = Modifier
                .size(t.spacingXs)
                .background(iconColor ?: Color.Transparent, dotShape),
        )
    }
}

@Composable
fun WerewolfCarousel(
    count: Int,
    label: String,
    modifier: Modifier = Modifier,
    defaultIndex: Int = 0,
    onIndexChange: (Int) -> Unit = {},
    loop: Boolean = true,
    slide: @Composable (Int) -> Unit,
) {
    var index by remember { mutableIntStateOf(defaultIndex) }
    WerewolfCarousel(
        count = count,
        label = label,
        index = index,
        onIndexChange = { next ->
            if (next != index) {
                index = next
                onIndexChange(next)
            }
        },
        modifier = modifier,
        loop = loop,
        slide = slide,
    )
}
