// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlinx.coroutines.launch

enum class WerewolfListActionTone {
    Default,
    Danger,
}

class WerewolfListAction(
    val label: String,
    val onClick: () -> Unit,
    val tone: WerewolfListActionTone = WerewolfListActionTone.Default,
    val icon: (@Composable () -> Unit)? = null,
)

object WerewolfSwipe {
    const val minimumDistance = 16f
    const val edgeGuard = 20f
    const val settleFraction = 0.5f
    const val settleSpeed = 500f
    const val resistance = 1.0 / 3.0
    const val longPressMillis = 500L

    fun settle(position: Float, velocity: Float, leading: Float, trailing: Float): Float {
        val towardLeading = velocity >= settleSpeed
        val towardTrailing = velocity <= -settleSpeed
        if (position > 0f) {
            val passed = position >= leading * settleFraction && !towardTrailing
            return if (leading > 0f && (passed || towardLeading)) leading else 0f
        }
        if (position < 0f) {
            val passed = -position >= trailing * settleFraction && !towardLeading
            return if (trailing > 0f && (passed || towardTrailing)) -trailing else 0f
        }
        return 0f
    }

    fun follow(raw: Float, leading: Float, trailing: Float): Float {
        if (raw > leading) return leading + (raw - leading) * WerewolfSwipe.resistance.toFloat()
        if (raw < -trailing) return -trailing + (raw + trailing) * WerewolfSwipe.resistance.toFloat()
        return raw
    }
}

class WerewolfListContext(
    val cards: Boolean = false,
    val selectionMode: Boolean = false,
)

val LocalWerewolfList = compositionLocalOf { WerewolfListContext() }

class WerewolfListRegistry {
    var openRow: Any? by mutableStateOf(null)
        private set

    fun open(id: Any) {
        if (openRow !== id) openRow = id
    }

    fun close(id: Any) {
        if (openRow === id) openRow = null
    }

    fun closeAll() {
        if (openRow != null) openRow = null
    }

    fun press(id: Any, perform: () -> Unit) {
        if (openRow != null) {
            closeAll()
            return
        }
        perform()
    }
}

val LocalWerewolfListRegistry = staticCompositionLocalOf { WerewolfListRegistry() }

val LocalWerewolfLineLimit = compositionLocalOf { Int.MAX_VALUE }

val LocalWerewolfRowClipped = compositionLocalOf { false }

val LocalWerewolfRowPress = staticCompositionLocalOf<(() -> Unit) -> Unit> { { perform -> perform() } }

@Composable
fun rememberLargeText(): Boolean = LocalDensity.current.fontScale >= 1.5f

@Composable
fun WerewolfListScope(cards: Boolean, selectionMode: Boolean, content: @Composable () -> Unit) {
    val registry = remember { WerewolfListRegistry() }
    val context = remember(cards, selectionMode) { WerewolfListContext(cards = cards, selectionMode = selectionMode) }
    CompositionLocalProvider(
        LocalWerewolfList provides context,
        LocalWerewolfListRegistry provides registry,
        content = content,
    )
}

fun Modifier.werewolfCropTop(height: Dp): Modifier = layout { measurable, constraints ->
    val crop = height.roundToPx()
    val placeable = measurable.measure(constraints.offset(vertical = crop))
    layout(placeable.width, (placeable.height - crop).coerceAtLeast(0)) { placeable.place(0, -crop) }
}

@Composable
fun Modifier.werewolfListClosesOnScroll(): Modifier {
    val registry = LocalWerewolfListRegistry.current
    return this.pointerInput(registry) {
        awaitEachGesture {
            awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
            var dx = 0f
            var dy = 0f
            do {
                val event = awaitPointerEvent(PointerEventPass.Initial)
                val change = event.changes.firstOrNull() ?: break
                dx += change.position.x - change.previousPosition.x
                dy += change.position.y - change.previousPosition.y
                if (abs(dy) > abs(dx) && abs(dy) > WerewolfSwipe.minimumDistance) registry.closeAll()
            } while (event.changes.any { it.pressed })
        }
    }
}

@Stable
class WerewolfSwipeState {
    val offset = Animatable(0f)
    var live: Float? by mutableStateOf(null)
    var leadingWidth by mutableStateOf(0f)
    var trailingWidth by mutableStateOf(0f)
    var restTarget by mutableStateOf(0f)
}

@Composable
fun rememberWerewolfSwipeState(): WerewolfSwipeState = remember { WerewolfSwipeState() }

@Composable
private fun settleSpec(): androidx.compose.animation.core.TweenSpec<Float> {
    val theme = LocalWerewolf.current
    return tween(durationMillis = theme.durationMediumMs, easing = theme.easeStandard.toCubicBezierEasing())
}

@Composable
fun WerewolfSwipeTiles(
    leading: List<WerewolfListAction>,
    trailing: List<WerewolfListAction>,
    state: WerewolfSwipeState,
    modifier: Modifier = Modifier,
) {
    val registry = LocalWerewolfListRegistry.current
    val open = registry.openRow === state
    val close = { registry.closeAll() }
    val hidden = if (!open) Modifier.clearAndSetSemantics { } else Modifier
    Row(modifier = modifier.then(hidden), verticalAlignment = Alignment.CenterVertically) {
        // A covered tile bleeds through the edges of its row, so a side is drawn only while the row has slid off it.
        Row(
            modifier = Modifier.fillMaxHeight().onSizeChanged { state.leadingWidth = it.width.toFloat() }
                .drawWithContent { if ((state.live ?: state.offset.value) > 0f) drawContent() },
        ) {
            for (action in leading) WerewolfSwipeTile(action, close)
        }
        Spacer(modifier = Modifier.weight(1f))
        Row(
            modifier = Modifier.fillMaxHeight().onSizeChanged { state.trailingWidth = it.width.toFloat() }
                .drawWithContent { if ((state.live ?: state.offset.value) < 0f) drawContent() },
        ) {
            for (action in trailing) WerewolfSwipeTile(action, close)
        }
    }
}

@Composable
private fun WerewolfSwipeTile(action: WerewolfListAction, close: () -> Unit) {
    val theme = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val danger = action.tone == WerewolfListActionTone.Danger
    val fill = if (danger) theme.colorDanger else theme.colorAccent
    val text = if (danger) theme.colorTextOnDanger else theme.colorTextOnAccent
    val iconColor = if (danger) theme.colorIconOnDanger else theme.colorIconOnAccent
    val overlay = if (danger) theme.colorOverlayPressedOnDanger else theme.colorOverlayPressedOnAccent
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    Column(
        modifier = Modifier
            .fillMaxHeight()
            .widthIn(min = theme.sizeTargetMin)
            .background(fill)
            .drawWithContent {
                drawContent()
                if (pressed) drawRect(overlay)
            }
            .clickable(interactionSource = interaction, indication = null, role = Role.Button, onClickLabel = action.label) {
                close()
                action.onClick()
            }
            .padding(horizontal = theme.spacingMd),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(theme.spacing2xs, Alignment.CenterVertically),
    ) {
        if (action.icon != null) {
            CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                Box(modifier = Modifier.size(theme.sizeIconMd), contentAlignment = Alignment.Center) { action.icon.invoke() }
            }
        }
        BasicText(
            text = action.label,
            style = TextStyle(
                fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                fontSize = theme.fontSizeXs,
                fontWeight = werewolfFontWeight(theme.fontWeightMedium),
                color = text,
            ),
            maxLines = 1,
        )
    }
}

/** Moves a row with a horizontal drag, opens the tiles on a long press, and lists every action as a custom action. */
@Composable
fun Modifier.werewolfSwipeActions(
    leading: List<WerewolfListAction>,
    trailing: List<WerewolfListAction>,
    state: WerewolfSwipeState,
): Modifier {
    if (leading.isEmpty() && trailing.isEmpty()) return this
    val theme = LocalWerewolf.current
    val list = LocalWerewolfList.current
    val registry = LocalWerewolfListRegistry.current
    val scope = rememberCoroutineScope()
    val reduced = rememberReduceMotion()
    val direction = if (LocalLayoutDirection.current == LayoutDirection.Rtl) -1f else 1f
    val density = LocalDensity.current
    val screenWidth = with(density) { LocalConfiguration.current.screenWidthDp.dp.toPx() }
    val spec = settleSpec()
    val shape = WerewolfCornerShape(if (list.cards) theme.radiusContainer else 0.dp, theme.cornerSmoothing)
    val open = registry.openRow === state
    var rootX by remember { mutableStateOf(0f) }
    var accumulated by remember { mutableStateOf(0f) }
    var base by remember { mutableStateOf(0f) }
    var engaged by remember { mutableStateOf(false) }
    var ignoring by remember { mutableStateOf(false) }
    val minimumDistance = with(density) { WerewolfSwipe.minimumDistance.dp.toPx() }
    val edgeGuard = with(density) { WerewolfSwipe.edgeGuard.dp.toPx() }

    suspend fun settleTo(target: Float) {
        state.restTarget = target
        if (reduced) state.offset.snapTo(target) else state.offset.animateTo(target, spec)
    }

    LaunchedEffect(open) {
        if (!open && state.restTarget != 0f) settleTo(0f)
    }

    val dragState = rememberDraggableState { delta ->
        if (ignoring) return@rememberDraggableState
        accumulated += delta * direction
        if (!engaged) {
            if (abs(accumulated) < minimumDistance) return@rememberDraggableState
            engaged = true
            if (registry.openRow !== state) registry.closeAll()
        }
        state.live = WerewolfSwipe.follow(base + accumulated, state.leadingWidth, state.trailingWidth)
    }

    return this
        .onGloballyPositioned { rootX = it.positionInRoot().x }
        // The swipe offset is in start-to-end terms, and offset {} already mirrors it in RTL.
        .offset { IntOffset((state.live ?: state.offset.value).roundToInt(), 0) }
        .background(theme.colorBackgroundSurface, shape)
        .draggable(
            state = dragState,
            orientation = Orientation.Horizontal,
            onDragStarted = { start: Offset ->
                state.offset.stop()
                accumulated = 0f
                base = state.offset.value
                engaged = false
                val fromLeadingEdge = if (direction < 0f) screenWidth - (rootX + start.x) else rootX + start.x
                ignoring = fromLeadingEdge < edgeGuard
            },
            onDragStopped = { velocity: Float ->
                val position = state.live
                if (engaged && position != null) {
                    val target = WerewolfSwipe.settle(position, velocity * direction, state.leadingWidth, state.trailingWidth)
                    if (target == 0f) registry.close(state) else registry.open(state)
                    state.offset.snapTo(position)
                    state.live = null
                    settleTo(target)
                }
                engaged = false
                ignoring = false
            },
        )
        .pointerInput(state, trailing.isEmpty()) {
            // The row's clickable sits inside this modifier and takes the press on the Main pass, so the long press is
            // read on the Initial pass, and the rest of the gesture is consumed there to keep the row from clicking.
            awaitEachGesture {
                val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                val moved = withTimeoutOrNull(viewConfiguration.longPressTimeoutMillis) {
                    do {
                        val change = awaitPointerEvent(PointerEventPass.Initial).changes.firstOrNull { it.id == down.id }
                    } while (change != null && change.pressed &&
                        (change.position - down.position).getDistance() <= viewConfiguration.touchSlop)
                }
                if (moved != null) return@awaitEachGesture
                registry.open(state)
                val target = if (trailing.isEmpty()) state.leadingWidth else -state.trailingWidth
                scope.launch { settleTo(target) }
                do {
                    val event = awaitPointerEvent(PointerEventPass.Initial)
                    event.changes.forEach { it.consume() }
                } while (event.changes.any { it.pressed })
            }
        }
        .semantics {
            customActions = (leading + trailing).map { action ->
                CustomAccessibilityAction(action.label) {
                    action.onClick()
                    true
                }
            }
        }
}

/** Draws the tiles behind the row and gives the row its swipe modifier. */
@Composable
fun WerewolfSwipeRow(
    leading: List<WerewolfListAction>,
    trailing: List<WerewolfListAction>,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    content: @Composable (Modifier) -> Unit,
) {
    val theme = LocalWerewolf.current
    val list = LocalWerewolfList.current
    val registry = LocalWerewolfListRegistry.current
    val state = rememberWerewolfSwipeState()
    val press: (() -> Unit) -> Unit = { perform -> registry.press(state, perform) }
    val activeLeading = if (enabled) leading else emptyList()
    val activeTrailing = if (enabled) trailing else emptyList()
    if (activeLeading.isEmpty() && activeTrailing.isEmpty()) {
        CompositionLocalProvider(LocalWerewolfRowPress provides press) {
            content(modifier)
        }
        return
    }
    val shape = WerewolfCornerShape(if (list.cards) theme.radiusContainer else 0.dp, theme.cornerSmoothing)
    Box(modifier = modifier.then(if (list.cards) Modifier.werewolfShadow(theme.shadowPanel, shape) else Modifier).clip(shape)) {
        WerewolfSwipeTiles(activeLeading, activeTrailing, state, Modifier.matchParentSize())
        CompositionLocalProvider(LocalWerewolfRowPress provides press, LocalWerewolfRowClipped provides true) {
            content(Modifier.werewolfSwipeActions(activeLeading, activeTrailing, state))
        }
    }
}
