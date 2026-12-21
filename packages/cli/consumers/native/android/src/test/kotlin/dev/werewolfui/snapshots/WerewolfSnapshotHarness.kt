package dev.werewolfui.snapshots

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalInspectionMode
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.android.ide.common.rendering.api.SessionParams
import com.android.resources.NightMode
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfLayerCenter
import dev.werewolfui.runtime.WerewolfLayer
import dev.werewolfui.runtime.WerewolfLayerCenter
import dev.werewolfui.runtime.WerewolfTheme
import dev.werewolfui.tokens.WerewolfTokens

internal object WerewolfSnapshotConfig {
    const val STANDARD_FONT_SCALE = 1.0f
    const val LARGEST_FONT_SCALE = 2.0f
    val PIXEL_5_MIN_HEIGHT = 851.dp

    fun darkDevice(fontScale: Float): DeviceConfig =
        DeviceConfig.PIXEL_5.copy(
            nightMode = NightMode.NIGHT,
            fontScale = fontScale,
        )
}

internal fun Paparazzi.snapshotDarkScales(
    renderLayersSettled: Boolean = false,
    content: @Composable () -> Unit,
) {
    val renderingMode = if (renderLayersSettled) {
        SessionParams.RenderingMode.NORMAL
    } else {
        SessionParams.RenderingMode.V_SCROLL
    }
    for ((suffix, fontScale) in listOf(
        "dark_1x" to WerewolfSnapshotConfig.STANDARD_FONT_SCALE,
        "dark_2x" to WerewolfSnapshotConfig.LARGEST_FONT_SCALE,
    )) {
        unsafeUpdateConfig(
            deviceConfig = WerewolfSnapshotConfig.darkDevice(fontScale),
            renderingMode = renderingMode,
        )
        snapshot(name = suffix) {
            WerewolfSnapshotSurface(
                renderLayersSettled = renderLayersSettled,
                content = content,
            )
        }
    }
}

@Composable
internal fun WerewolfSnapshotSurface(
    renderLayersSettled: Boolean = false,
    content: @Composable () -> Unit,
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = WerewolfSnapshotConfig.PIXEL_5_MIN_HEIGHT)
            .background(WerewolfTokens.dark.colorBackgroundPage),
    ) {
        CompositionLocalProvider(LocalInspectionMode provides true) {
            WerewolfTheme(darkTheme = true) {
                val theme = LocalWerewolf.current
                if (renderLayersSettled) {
                    // Paparazzi captures a single frame, so layers that animate in via LaunchedEffect
                    // are rendered directly in their settled state on top of the scrim.
                    val center = remember { WerewolfLayerCenter() }
                    CompositionLocalProvider(LocalWerewolfLayerCenter provides center) {
                        Box(modifier = Modifier.fillMaxSize()) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(theme.spacingLg),
                            ) {
                                content()
                            }
                            for (entry in center.entries) {
                                val spec = entry.spec.value
                                val alignment = when (spec.layer) {
                                    WerewolfLayer.Sheet -> Alignment.BottomCenter
                                    WerewolfLayer.Dialog -> Alignment.Center
                                    WerewolfLayer.Popover, WerewolfLayer.Menu -> Alignment.TopStart
                                }
                                val layerPadding = when (spec.layer) {
                                    WerewolfLayer.Sheet -> Modifier
                                    WerewolfLayer.Dialog -> Modifier.padding(theme.spacingLg)
                                    WerewolfLayer.Popover, WerewolfLayer.Menu -> Modifier.padding(
                                        start = theme.spacingLg,
                                        top = theme.spacing4xl,
                                        end = theme.spacingLg,
                                    )
                                }
                                Box(
                                    modifier = Modifier
                                        .fillMaxSize()
                                        .then(if (spec.modal) Modifier.background(theme.colorOverlayScrim) else Modifier)
                                        .then(layerPadding),
                                    contentAlignment = alignment,
                                ) {
                                    if (spec.layer == WerewolfLayer.Sheet) {
                                        Box(Modifier.widthIn(max = theme.sizePanelXl).fillMaxWidth()) {
                                            spec.content()
                                        }
                                    } else {
                                        spec.content()
                                    }
                                }
                            }
                            center.tooltip?.let { tip ->
                                Box(
                                    modifier = Modifier
                                        .fillMaxSize()
                                        .padding(top = theme.spacing4xl),
                                    contentAlignment = Alignment.TopCenter,
                                ) {
                                    tip.content()
                                }
                            }
                        }
                    }
                } else {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(theme.spacingLg),
                    ) {
                        content()
                    }
                }
            }
        }
    }
}
