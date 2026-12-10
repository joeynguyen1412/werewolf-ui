// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.zIndex
import kotlin.math.roundToInt

data class WerewolfSortableItem(
    val value: String,
    val label: String,
    val disabled: Boolean = false,
)

enum class WerewolfSortableListStyleSize {
    Sm,
    Md,
}

private fun resolveSortableOrder(saved: List<String>, present: List<String>): List<String> {
    val known = present.toSet()
    val kept = saved.filter { it in known }
    val placed = kept.toSet()
    return kept + present.filter { it !in placed }
}

private fun moveSortableValue(order: List<String>, from: Int, to: Int): List<String> {
    if (from !in order.indices || to !in order.indices || from == to) return order
    val next = order.toMutableList()
    val moved = next.removeAt(from)
    next.add(to, moved)
    return next
}

@Composable
internal fun WerewolfSortableListControl(
    items: List<WerewolfSortableItem>,
    value: List<String>?,
    defaultValue: List<String>?,
    onValueChange: ((List<String>) -> Unit)?,
    size: WerewolfSortableListStyleSize,
    disabled: Boolean,
    label: String,
    modifier: Modifier = Modifier,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val icons = LocalWerewolfIcons.current
    val strings = LocalWerewolfStrings.current
    val density = LocalDensity.current

    val present = remember(items) { items.map { it.value } }
    var internalOrder by remember(present, defaultValue) {
        mutableStateOf(resolveSortableOrder(defaultValue ?: present, present))
    }
    val currentOrder = remember(value, internalOrder, present) {
        resolveSortableOrder(value ?: internalOrder, present)
    }
    val orderedItems = remember(items, currentOrder) {
        val byValue = items.associateBy { it.value }
        currentOrder.mapNotNull { byValue[it] }
    }

    var draggingValue by remember { mutableStateOf<String?>(null) }
    var dragOffsetPx by remember { mutableFloatStateOf(0f) }
    var rowHeightPx by remember { mutableFloatStateOf(0f) }
    val gapPx = with(density) { t.spacingXs.toPx() }

    val shape = RoundedCornerShape(t.radiusContainer)
    val minHeight = if (size == WerewolfSortableListStyleSize.Sm) t.sizeElementMd else t.sizeElementXl
    val rowGap = if (size == WerewolfSortableListStyleSize.Sm) t.spacingXs else t.spacingSm
    val horizontalPadding = if (size == WerewolfSortableListStyleSize.Sm) t.spacingSm else t.spacingMd
    val verticalPadding = if (size == WerewolfSortableListStyleSize.Sm) t.spacingXs else t.spacingSm

    Column(
        modifier = modifier.semantics {
            if (label.isNotEmpty()) contentDescription = label
        },
        verticalArrangement = Arrangement.spacedBy(t.spacingXs),
    ) {
        orderedItems.forEachIndexed { index, item ->
            val itemDisabled = disabled || item.disabled
            val isDragging = draggingValue == item.value
            val stepPx = (if (rowHeightPx > 0f) rowHeightPx else with(density) { minHeight.toPx() }) + gapPx

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .zIndex(if (isDragging) 1f else 0f)
                    .offset { IntOffset(0, if (isDragging) dragOffsetPx.roundToInt() else 0) }
                    .onSizeChanged { sizePx ->
                        if (sizePx.height > 0) rowHeightPx = sizePx.height.toFloat()
                    }
                    .werewolfShadow(if (isDragging) t.shadowMed else t.shadowPanel, shape)
                    .clip(shape)
                    .background(if (isDragging) t.colorBackgroundRaised else t.colorBackgroundSurface, shape)
                    .then(if (isDragging) Modifier.border(t.borderWidth, t.colorBorder, shape) else Modifier)
                    .defaultMinSize(minHeight = minHeight)
                    .padding(horizontal = horizontalPadding, vertical = verticalPadding),
                horizontalArrangement = Arrangement.spacedBy(rowGap),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(
                    modifier = Modifier
                        .werewolfHitArea()
                        .pointerInput(item.value, itemDisabled, stepPx, currentOrder) {
                            if (itemDisabled) return@pointerInput
                            detectDragGestures(
                                onDragStart = {
                                    draggingValue = item.value
                                    dragOffsetPx = 0f
                                },
                                onDrag = { change, dragAmount ->
                                    change.consume()
                                    dragOffsetPx += dragAmount.y
                                    val steps = (dragOffsetPx / stepPx).roundToInt()
                                    if (steps != 0) {
                                        val fromIndex = currentOrder.indexOf(item.value)
                                        if (fromIndex >= 0) {
                                            val targetIndex = (fromIndex + steps).coerceIn(0, currentOrder.lastIndex)
                                            if (targetIndex != fromIndex) {
                                                val next = moveSortableValue(currentOrder, fromIndex, targetIndex)
                                                if (value == null) internalOrder = next
                                                dragOffsetPx -= (targetIndex - fromIndex) * stepPx
                                            }
                                        }
                                    }
                                },
                                onDragEnd = {
                                    if (draggingValue == item.value) {
                                        draggingValue = null
                                        dragOffsetPx = 0f
                                        onValueChange?.invoke(currentOrder)
                                    }
                                },
                                onDragCancel = {
                                    if (draggingValue == item.value) {
                                        draggingValue = null
                                        dragOffsetPx = 0f
                                    }
                                },
                            )
                        }
                        .semantics {
                            contentDescription = strings.moveItem.replace("{label}", item.label)
                            stateDescription = strings.positionOf
                                .replace("{index}", (index + 1).toString())
                                .replace("{total}", orderedItems.size.toString())
                            if (!itemDisabled) {
                                customActions = buildList {
                                    if (index > 0) {
                                        add(
                                            CustomAccessibilityAction(strings.moveUp) {
                                                val next = moveSortableValue(currentOrder, index, index - 1)
                                                if (value == null) internalOrder = next
                                                onValueChange?.invoke(next)
                                                true
                                            },
                                        )
                                    }
                                    if (index < orderedItems.lastIndex) {
                                        add(
                                            CustomAccessibilityAction(strings.moveDown) {
                                                val next = moveSortableValue(currentOrder, index, index + 1)
                                                if (value == null) internalOrder = next
                                                onValueChange?.invoke(next)
                                                true
                                            },
                                        )
                                    }
                                }
                            }
                        },
                    contentAlignment = Alignment.Center,
                ) {
                    Image(
                        imageVector = icons.gripVertical,
                        contentDescription = null,
                        colorFilter = ColorFilter.tint(
                            when {
                                itemDisabled -> t.colorIconDisabled
                                isDragging -> t.colorIconPrimary
                                else -> t.colorIconSecondary
                            },
                        ),
                        modifier = Modifier.size(t.sizeIconMd),
                    )
                }

                BasicText(
                    text = item.label,
                    style = TextStyle(
                        color = t.colorTextPrimary,
                        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                        fontSize = t.fontSizeSm,
                    ),
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }
}
