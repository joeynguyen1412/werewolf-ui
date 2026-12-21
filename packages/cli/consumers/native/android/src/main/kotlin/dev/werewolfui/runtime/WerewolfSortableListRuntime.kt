// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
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
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.role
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

// One drag, measured when it starts. The order stays as it is until the drop: the dragged row follows the finger and
// the rows it passes slide one slot out of its way, like the web list.
private data class WerewolfSortableDrag(
    val value: String,
    val from: Int,
    val to: Int,
    /** The dragged row's height plus the gap: how far each passed row slides. */
    val shiftPx: Float,
    /** Each row's middle, from the top of the list, in list order. */
    val centers: List<Float>,
    /** Each row's height plus the gap, in list order. */
    val steps: List<Float>,
)

// Where a dropped row starts its glide into its slot, and a fresh id so the same row can settle twice in a row.
private data class WerewolfSortableSettle(val value: String, val fromPx: Float, val id: Long)

/**
 * The index a dragged row lands on: a row after it counts once the dragged row's middle reaches that row's middle, a
 * row before it until it does.
 */
private fun sortableTarget(centers: List<Float>, from: Int, center: Float): Int {
    var to = 0
    centers.forEachIndexed { index, itemCenter ->
        if ((index < from && itemCenter < center) || (index > from && itemCenter <= center)) to += 1
    }
    return to
}

private fun WerewolfSortableDrag.offsetFor(index: Int): Float = when {
    from < to && index > from && index <= to -> -shiftPx
    to < from && index >= to && index < from -> shiftPx
    else -> 0f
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

    val reduced = rememberReduceMotion()
    var drag by remember { mutableStateOf<WerewolfSortableDrag?>(null) }
    var dragTranslationPx by remember { mutableFloatStateOf(0f) }
    var settle by remember { mutableStateOf<WerewolfSortableSettle?>(null) }
    val rowHeightsPx = remember { mutableStateMapOf<String, Float>() }
    val gapPx = with(density) { t.spacingXs.toPx() }
    val latestOrder by rememberUpdatedState(currentOrder)
    val latestValue by rememberUpdatedState(value)
    val latestOnValueChange by rememberUpdatedState(onValueChange)

    val shape = werewolfCornerShape(t.radiusContainer)
    val minHeight = if (size == WerewolfSortableListStyleSize.Sm) t.sizeElementMd else t.sizeElementXl
    val rowGap = if (size == WerewolfSortableListStyleSize.Sm) t.spacingXs else t.spacingSm
    val horizontalPadding = if (size == WerewolfSortableListStyleSize.Sm) t.spacingSm else t.spacingMd
    val verticalPadding = if (size == WerewolfSortableListStyleSize.Sm) t.spacingXs else t.spacingSm

    Column(
        modifier = modifier.semantics {
            collectionInfo = CollectionInfo(rowCount = orderedItems.size, columnCount = 1)
            if (label.isNotEmpty()) contentDescription = label
        },
        verticalArrangement = Arrangement.spacedBy(t.spacingXs),
    ) {
        orderedItems.forEachIndexed { index, item ->
            // Keyed by value, so a row keeps its gesture and its animations when the order changes under it.
            key(item.value) {
                val itemDisabled = disabled || item.disabled
                val isDragging = drag?.value == item.value
                // The rows the dragged one passes slide out of its way. The drop snaps them, since the new order puts them
                // exactly where they slid.
                val slideTarget = drag?.takeIf { !isDragging }?.offsetFor(index) ?: 0f
                val slidePx by animateFloatAsState(
                    targetValue = slideTarget,
                    animationSpec = if (drag == null || reduced) {
                        snap()
                    } else {
                        tween(durationMillis = t.durationMediumMs, easing = t.easeStandard.toCubicBezierEasing())
                    },
                    label = "sortableSlide",
                )
                // The dropped row glides from under the finger into its slot.
                val settlePx = remember { Animatable(0f) }
                // The id of the glide that started. Until the effect runs, the row is drawn at the glide's start, so
                // the first frame after the drop never shows it jump to its slot.
                var settleStarted by remember { mutableStateOf<Long?>(null) }
                val rowSettle = settle?.takeIf { it.value == item.value }
                LaunchedEffect(rowSettle?.id) {
                    if (rowSettle == null) return@LaunchedEffect
                    settlePx.snapTo(rowSettle.fromPx)
                    settleStarted = rowSettle.id
                    if (reduced) {
                        settlePx.snapTo(0f)
                    } else {
                        settlePx.animateTo(0f, tween(durationMillis = t.durationFastMs, easing = t.easeStandard.toCubicBezierEasing()))
                    }
                }

                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .zIndex(if (isDragging || settlePx.isRunning) 1f else 0f)
                        .offset {
                            val glide = if (rowSettle != null && settleStarted != rowSettle.id) rowSettle.fromPx else settlePx.value
                            val y = if (isDragging) dragTranslationPx else slidePx + glide
                            IntOffset(0, y.roundToInt())
                        }
                        .onSizeChanged { sizePx ->
                            if (sizePx.height > 0) rowHeightsPx[item.value] = sizePx.height.toFloat()
                        }
                        .werewolfShadow(if (isDragging) t.shadowMed else t.shadowPanel, shape)
                        .clip(shape)
                        .background(if (isDragging) t.colorBackgroundRaised else t.colorBackgroundSurface, shape)
                        .werewolfInsetShadow(if (isDragging) t.shadowMed else t.shadowPanel, shape, t.borderWidth)
                        .then(if (isDragging) Modifier.border(t.borderWidth, t.colorBorder, shape) else Modifier)
                        .defaultMinSize(minHeight = minHeight)
                        .padding(horizontal = horizontalPadding, vertical = verticalPadding),
                    horizontalArrangement = Arrangement.spacedBy(rowGap),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(
                        modifier = Modifier
                            .werewolfHitArea()
                            // Keyed only on the item and whether it can move: the gesture must not restart mid-drag. The
                            // order and the callbacks are read fresh through rememberUpdatedState.
                            .pointerInput(item.value, itemDisabled) {
                                if (itemDisabled) return@pointerInput
                                detectDragGestures(
                                    onDragStart = {
                                        val order = latestOrder
                                        val from = order.indexOf(item.value)
                                        if (from < 0) return@detectDragGestures
                                        val fallbackPx = minHeight.toPx()
                                        val heights = order.map { rowHeightsPx[it] ?: fallbackPx }
                                        var top = 0f
                                        val centers = heights.map { height ->
                                            val center = top + height / 2f
                                            top += height + gapPx
                                            center
                                        }
                                        settle = null
                                        dragTranslationPx = 0f
                                        drag = WerewolfSortableDrag(
                                            value = item.value,
                                            from = from,
                                            to = from,
                                            shiftPx = heights[from] + gapPx,
                                            centers = centers,
                                            steps = heights.map { it + gapPx },
                                        )
                                    },
                                    onDrag = { change, dragAmount ->
                                        val current = drag ?: return@detectDragGestures
                                        if (current.value != item.value) return@detectDragGestures
                                        change.consume()
                                        dragTranslationPx += dragAmount.y
                                        val target = sortableTarget(current.centers, current.from, current.centers[current.from] + dragTranslationPx)
                                        if (target != current.to) drag = current.copy(to = target)
                                    },
                                    onDragEnd = {
                                        val ended = drag
                                        if (ended != null && ended.value == item.value) {
                                            // Where the row is now, less where its new slot is: the glide that is left.
                                            val moved = when {
                                                ended.to > ended.from -> ended.steps.subList(ended.from + 1, ended.to + 1).sum()
                                                ended.to < ended.from -> -ended.steps.subList(ended.to, ended.from).sum()
                                                else -> 0f
                                            }
                                            settle = WerewolfSortableSettle(item.value, dragTranslationPx - moved, System.nanoTime())
                                            drag = null
                                            dragTranslationPx = 0f
                                            if (ended.to != ended.from) {
                                                val next = moveSortableValue(latestOrder, ended.from, ended.to)
                                                if (latestValue == null) internalOrder = next
                                                latestOnValueChange?.invoke(next)
                                            }
                                        }
                                    },
                                    onDragCancel = {
                                        val canceled = drag
                                        if (canceled != null && canceled.value == item.value) {
                                            settle = WerewolfSortableSettle(item.value, dragTranslationPx, System.nanoTime())
                                            drag = null
                                            dragTranslationPx = 0f
                                        }
                                    },
                                )
                            }
                            .semantics {
                                role = Role.Button
                                if (itemDisabled) disabled()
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
}
