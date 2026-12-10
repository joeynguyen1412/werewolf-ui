// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics

enum class WerewolfRatingStyleSize {
    Sm,
    Md,
    Lg,
}

@Composable
internal fun WerewolfRatingControl(
    value: Int?,
    defaultValue: Int,
    onValueChange: ((Int) -> Unit)?,
    max: Int,
    size: WerewolfRatingStyleSize,
    readOnly: Boolean,
    enabled: Boolean,
    label: String,
    modifier: Modifier = Modifier,
) {
    val t = LocalWerewolf.current
    val icons = LocalWerewolfIcons.current
    val strings = LocalWerewolfStrings.current
    val reduced = rememberReduceMotion()
    var internalValue by remember { mutableIntStateOf(defaultValue) }
    val clampedMax = max.coerceAtLeast(1)
    val current = (value ?: internalValue).coerceIn(0, clampedMax)
    val starSize = when (size) {
        WerewolfRatingStyleSize.Sm -> t.sizeIconMd
        WerewolfRatingStyleSize.Md -> t.sizeIconMd
        WerewolfRatingStyleSize.Lg -> t.sizeIconLg
    }
    val itemShape = werewolfCornerShape(t.radiusInner)
    Row(
        modifier = modifier.semantics {
            if (readOnly) {
                role = Role.Image
                contentDescription = if (current == 0) {
                    strings.ratingEmpty
                } else {
                    strings.ratingValue
                        .replace("{current}", current.toString())
                        .replace("{max}", clampedMax.toString())
                }
            } else if (label.isNotEmpty()) {
                contentDescription = label
            }
        },
        horizontalArrangement = Arrangement.spacedBy(t.spacingXs),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        for (star in 1..clampedMax) {
            val filled = star <= current
            val targetColor = if (!enabled) t.colorIconDisabled else if (filled) t.colorWarning else t.colorIconSecondary
            val glyphColor by animateColorAsState(
                targetValue = targetColor,
                animationSpec = tween(durationMillis = if (reduced) 0 else t.durationFastMs, easing = t.easeStandard.toCubicBezierEasing()),
                label = "ratingGlyphColor",
            )
            val itemModifier = Modifier
                .werewolfHitArea()
                .clip(itemShape)
                .let { base ->
                    if (readOnly) base
                    else base
                        .semantics {
                            contentDescription = strings.ratingStarOfMax
                                .replace("{star}", star.toString())
                                .replace("{max}", clampedMax.toString())
                            selected = star == current
                        }
                        .clickable(
                            interactionSource = remember { MutableInteractionSource() },
                            indication = null,
                            enabled = enabled,
                            role = Role.RadioButton,
                        ) {
                            if (star != current) {
                                if (value == null) internalValue = star
                                onValueChange?.invoke(star)
                            }
                        }
                }
            Box(
                modifier = itemModifier,
                contentAlignment = Alignment.Center,
            ) {
                Image(
                    imageVector = if (filled) icons.starFilled else icons.star,
                    contentDescription = null,
                    colorFilter = ColorFilter.tint(glyphColor),
                    modifier = Modifier.size(starSize),
                )
            }
        }
    }
}
