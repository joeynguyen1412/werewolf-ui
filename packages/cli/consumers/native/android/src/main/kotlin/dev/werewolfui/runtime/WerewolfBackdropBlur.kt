// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import android.os.Build
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlurEffect
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ColorMatrix
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.layer.GraphicsLayer
import androidx.compose.ui.graphics.layer.drawLayer
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.unit.IntSize

internal object WerewolfSpike {
    var backdropBlur: Boolean = false
}

internal enum class WerewolfMaterialLevel {
    Thin,
}

internal class WerewolfBackdrop(val layer: GraphicsLayer) {
    var origin by mutableStateOf(Offset.Zero)
}

internal val LocalWerewolfBackdrop = staticCompositionLocalOf<WerewolfBackdrop?> { null }

@Composable
internal fun WerewolfBackdropSource(content: @Composable () -> Unit) {
    if (!WerewolfSpike.backdropBlur || Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
        content()
        return
    }
    val backdrop = WerewolfBackdrop(rememberGraphicsLayer())
    androidx.compose.runtime.CompositionLocalProvider(LocalWerewolfBackdrop provides backdrop) {
        androidx.compose.foundation.layout.Box(
            Modifier
                .onGloballyPositioned { backdrop.origin = it.positionInRoot() }
                .drawWithContent {
                    backdrop.layer.record { this@drawWithContent.drawContent() }
                    drawLayer(backdrop.layer)
                },
        ) {
            content()
        }
    }
}

@Composable
internal fun Modifier.werewolfBackdropBlur(level: WerewolfMaterialLevel = WerewolfMaterialLevel.Thin, shape: Shape): Modifier {
    val theme = LocalWerewolf.current
    val backdrop = LocalWerewolfBackdrop.current
    val active = WerewolfSpike.backdropBlur && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && backdrop != null
    if (!active || backdrop == null) return this.clip(shape).background(theme.colorBackgroundSurface, shape)
    val effect = rememberGraphicsLayer()
    var position by remember { mutableStateOf(Offset.Zero) }
    val radius = with(androidx.compose.ui.platform.LocalDensity.current) { theme.blurMaterialThin.toPx() }
    return this
        .onGloballyPositioned { position = it.positionInRoot() }
        .clip(shape)
        .drawWithContent {
            val local = position - backdrop.origin
            effect.renderEffect = BlurEffect(radius, radius, TileMode.Clamp)
            effect.colorFilter = ColorFilter.colorMatrix(ColorMatrix().apply { setToSaturation(theme.saturateMaterialThin) })
            effect.record(this, layoutDirection, IntSize(size.width.toInt(), size.height.toInt())) {
                translate(-local.x, -local.y) { drawLayer(backdrop.layer) }
            }
            drawLayer(effect)
            drawContent()
        }
        .background(theme.colorBackgroundMaterialThin, shape)
        .border(theme.borderWidth, theme.colorBorderMaterialEdge, shape)
}
