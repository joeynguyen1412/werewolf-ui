// Generated file, must not be edited by hand. Source: components/image.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.role
import androidx.compose.ui.unit.Dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.tokens.WerewolfEasing

enum class WerewolfImageRadius {
    Auto,
    Full,
}

enum class WerewolfImageRatio {
    Ratio1x1,
    Ratio4x3,
    Ratio3x2,
    Ratio16x9,
    Ratio21x9,
}

@Composable
fun WerewolfImage(
    alt: String,
    modifier: Modifier = Modifier,
    radius: WerewolfImageRadius = WerewolfImageRadius.Auto,
    ratio: WerewolfImageRatio = WerewolfImageRatio.Ratio16x9,
    placeholder: (@Composable () -> Unit)? = null,
    image: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val rootAspectRatio: Float = when (ratio) {
        WerewolfImageRatio.Ratio1x1 -> 1f / 1f
        WerewolfImageRatio.Ratio4x3 -> 4f / 3f
        WerewolfImageRatio.Ratio3x2 -> 3f / 2f
        WerewolfImageRatio.Ratio16x9 -> 16f / 9f
        WerewolfImageRatio.Ratio21x9 -> 21f / 9f
    }
    // werewolf:property=root.background-color
    val rootBackgroundColor = t.colorBackgroundGray
    // werewolf:property=root.border-radius
    val rootBorderRadius: Dp = when (radius) {
        // werewolf:radius=auto
        WerewolfImageRadius.Auto -> t.radiusContainer
        // werewolf:radius=full
        WerewolfImageRadius.Full -> t.radiusFull
    }
    // werewolf:property=blurred.filter-blur
    val blurredFilterBlur = t.blurLg
    // werewolf:property=image.transition-duration
    val imageTransitionDuration = t.durationMediumMs
    // werewolf:property=image.transition-timing-function
    val imageTransitionTimingFunction = t.easeStandard
    val rootShape = werewolfCornerShape(rootBorderRadius)
    Box(
        modifier = modifier
            .clearAndSetSemantics {
                if (alt.isEmpty()) hideFromAccessibility() else {
                    role = Role.Image
                    contentDescription = alt
                }
            }
            .aspectRatio(rootAspectRatio)
            .background(rootBackgroundColor, rootShape)
            .clip(rootShape),
        contentAlignment = Alignment.Center,
    ) {
        if (placeholder != null) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .blur(blurredFilterBlur)
                    .clearAndSetSemantics {},
            ) {
                placeholder?.invoke()
            }
        }
        Box(modifier = Modifier.fillMaxSize()) {
            image()
        }
    }
}
