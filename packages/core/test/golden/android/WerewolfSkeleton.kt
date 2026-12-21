// Generated file, must not be edited by hand. Source: components/skeleton.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfPulse

enum class WerewolfSkeletonShape {
    Text,
    Circular,
    Control,
}

enum class WerewolfSkeletonSize {
    Sm,
    Md,
    Lg,
    Xl,
}

@Composable
fun WerewolfSkeleton(
    modifier: Modifier = Modifier,
    shape: WerewolfSkeletonShape = WerewolfSkeletonShape.Text,
    size: WerewolfSkeletonSize = WerewolfSkeletonSize.Md,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color? = when (shape) {
        // werewolf:shape=text
        WerewolfSkeletonShape.Text -> null
        // werewolf:shape=circular
        WerewolfSkeletonShape.Circular -> t.colorBackgroundGray
        // werewolf:shape=control
        WerewolfSkeletonShape.Control -> t.colorBackgroundGray
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius: Dp? = when (shape) {
        // werewolf:shape=text
        WerewolfSkeletonShape.Text -> null
        // werewolf:shape=circular
        WerewolfSkeletonShape.Circular -> t.radiusFull
        // werewolf:shape=control
        WerewolfSkeletonShape.Control -> t.radiusElement
    }
    // werewolf:property=root.height
    val rootHeight: Dp? = when (shape) {
        // werewolf:shape=text
        WerewolfSkeletonShape.Text -> null
        // werewolf:shape=circular
        WerewolfSkeletonShape.Circular -> when (size) {
            // werewolf:size=sm
            WerewolfSkeletonSize.Sm -> t.spacingXl
            // werewolf:size=md
            WerewolfSkeletonSize.Md -> t.spacing2xl
            // werewolf:size=lg
            WerewolfSkeletonSize.Lg -> t.spacing2xl + t.spacingSm
            // werewolf:size=xl
            WerewolfSkeletonSize.Xl -> t.spacing2xl + t.spacingSm
        }
        // werewolf:shape=control
        WerewolfSkeletonShape.Control -> when (size) {
            // werewolf:size=sm
            WerewolfSkeletonSize.Sm -> t.sizeElementSm
            // werewolf:size=md
            WerewolfSkeletonSize.Md -> t.sizeElementMd
            // werewolf:size=lg
            WerewolfSkeletonSize.Lg -> t.sizeElementLg
            // werewolf:size=xl
            WerewolfSkeletonSize.Xl -> t.sizeElementXl
        }
    }
    // werewolf:property=root.width
    val rootWidth: Dp? = when (shape) {
        // werewolf:shape=text
        WerewolfSkeletonShape.Text -> null
        // werewolf:shape=circular
        WerewolfSkeletonShape.Circular -> when (size) {
            // werewolf:size=sm
            WerewolfSkeletonSize.Sm -> t.spacingXl
            // werewolf:size=md
            WerewolfSkeletonSize.Md -> t.spacing2xl
            // werewolf:size=lg
            WerewolfSkeletonSize.Lg -> t.spacing2xl + t.spacingSm
            // werewolf:size=xl
            WerewolfSkeletonSize.Xl -> t.spacing2xl + t.spacingSm
        }
        // werewolf:shape=control
        WerewolfSkeletonShape.Control -> null
    }
    // werewolf:property=line.height
    val lineHeight: Dp? = when (shape) {
        // werewolf:shape=text
        WerewolfSkeletonShape.Text -> t.spacingXl
        // werewolf:shape=circular
        WerewolfSkeletonShape.Circular -> null
        // werewolf:shape=control
        WerewolfSkeletonShape.Control -> null
    }
    // werewolf:property=bar.background-color
    val barBackgroundColor: Color? = when (shape) {
        // werewolf:shape=text
        WerewolfSkeletonShape.Text -> t.colorBackgroundGray
        // werewolf:shape=circular
        WerewolfSkeletonShape.Circular -> null
        // werewolf:shape=control
        WerewolfSkeletonShape.Control -> null
    }
    // werewolf:property=bar.border-radius
    val barBorderRadius: Dp? = when (shape) {
        // werewolf:shape=text
        WerewolfSkeletonShape.Text -> t.radiusInner
        // werewolf:shape=circular
        WerewolfSkeletonShape.Circular -> null
        // werewolf:shape=control
        WerewolfSkeletonShape.Control -> null
    }
    // werewolf:property=bar.height
    val barHeight: Dp? = when (shape) {
        // werewolf:shape=text
        WerewolfSkeletonShape.Text -> t.spacingLg
        // werewolf:shape=circular
        WerewolfSkeletonShape.Circular -> null
        // werewolf:shape=control
        WerewolfSkeletonShape.Control -> null
    }
    val rootShape = werewolfCornerShape(rootBorderRadius ?: 0.dp)
    val barShape = werewolfCornerShape(barBorderRadius ?: 0.dp)
    Column(
        modifier = modifier
            .then(if (rootWidth != null) Modifier.width(rootWidth) else Modifier)
            .then(if (rootHeight != null) Modifier.height(rootHeight) else Modifier)
            .then(if (rootWidth == null) Modifier.fillMaxWidth() else Modifier)
            .background(rootBackgroundColor ?: Color.Transparent, rootShape)
            .werewolfPulse(t.durationLoopMs)
            .clearAndSetSemantics {},
        verticalArrangement = Arrangement.Top,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        if (shape == WerewolfSkeletonShape.Text) {
            Column(
                modifier = Modifier
                    .then(if (lineHeight != null) Modifier.height(lineHeight) else Modifier),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Box(
                    modifier = Modifier
                        .then(if (barHeight != null) Modifier.height(barHeight) else Modifier)
                        .fillMaxWidth()
                        .background(barBackgroundColor ?: Color.Transparent, barShape),
                    contentAlignment = Alignment.Center,
                ) {
                }
            }
        }
    }
}
