// Generated file, must not be edited by hand. Source: components/rating.spec.json (werewolf-ui 0.1.0-beta.7).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.WerewolfRatingControl
import dev.werewolfui.runtime.WerewolfRatingStyleSize
import dev.werewolfui.runtime.werewolfHitArea

enum class WerewolfRatingSize {
    Sm,
    Md,
    Lg,
}

@Composable
fun WerewolfRating(
    modifier: Modifier = Modifier,
    value: Int? = null,
    defaultValue: Int = 0,
    onValueChange: ((Int) -> Unit)? = null,
    max: Int = 5,
    size: WerewolfRatingSize = WerewolfRatingSize.Md,
    readOnly: Boolean = false,
    enabled: Boolean = true,
    label: String = "",
) {
    val sizeStep = when (size) {
        WerewolfRatingSize.Sm -> WerewolfRatingStyleSize.Sm
        WerewolfRatingSize.Md -> WerewolfRatingStyleSize.Md
        WerewolfRatingSize.Lg -> WerewolfRatingStyleSize.Lg
    }
    WerewolfRatingControl(
        value = value,
        defaultValue = defaultValue,
        onValueChange = onValueChange,
        max = max,
        size = sizeStep,
        readOnly = readOnly,
        enabled = enabled,
        label = label,
        modifier = modifier.werewolfHitArea(),
    )
}
