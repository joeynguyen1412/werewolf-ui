// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.semantics

private const val MENU_HAPTIC_THROTTLE_MS = 50L

@Composable
fun WerewolfContextMenuHost(
    sections: List<WerewolfMenuSection>,
    modifier: Modifier = Modifier,
    onOpenChange: ((Boolean) -> Unit)? = null,
    disabled: Boolean = false,
    haptics: Boolean = true,
    content: @Composable () -> Unit,
) {
    val haptic = LocalHapticFeedback.current
    var open by remember { mutableStateOf(false) }
    var windowOffset by remember { mutableStateOf(Offset.Zero) }
    var anchorBounds by remember { mutableStateOf<Rect?>(null) }
    var lastHapticAt by remember { mutableStateOf(0L) }

    val actions = remember(sections, disabled) {
        if (disabled) {
            emptyList()
        } else {
            sections.flatMap { it.items }.filter { !it.disabled }.map { item ->
                CustomAccessibilityAction(label = item.label) {
                    item.onSelect()
                    true
                }
            }
        }
    }

    val dismiss = {
        if (open) {
            open = false
            onOpenChange?.invoke(false)
        }
    }

    LaunchedEffect(disabled) {
        if (disabled && open) {
            open = false
            onOpenChange?.invoke(false)
        }
    }

    Box(
        modifier = modifier
            .onGloballyPositioned { coords ->
                windowOffset = coords.positionInWindow()
            }
            .then(
                if (disabled) {
                    Modifier
                } else {
                    Modifier.pointerInput(disabled, haptics) {
                        detectTapGestures(
                            onLongPress = { offset ->
                                val px = windowOffset.x + offset.x
                                val py = windowOffset.y + offset.y
                                anchorBounds = Rect(px, py, px + 1f, py + 1f)
                                if (haptics) {
                                    val now = System.currentTimeMillis()
                                    if (now - lastHapticAt >= MENU_HAPTIC_THROTTLE_MS) {
                                        lastHapticAt = now
                                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                                    }
                                }
                                if (!open) {
                                    open = true
                                    onOpenChange?.invoke(true)
                                }
                            },
                        )
                    }
                },
            )
            .semantics {
                if (actions.isNotEmpty()) {
                    customActions = actions
                }
            },
    ) {
        content()
    }

    WerewolfPresent(
        open = open && !disabled,
        layer = WerewolfLayer.Menu,
        title = LocalWerewolfStrings.current.contextMenu,
        onDismissRequest = dismiss,
        dismissOnScrim = true,
        modal = false,
        side = WerewolfOverlaySide.Bottom,
        align = WerewolfOverlayAlign.Start,
        anchorBounds = anchorBounds,
    ) {
        WerewolfMenuContent(
            sections = sections,
            onDismiss = dismiss,
        )
    }
}
