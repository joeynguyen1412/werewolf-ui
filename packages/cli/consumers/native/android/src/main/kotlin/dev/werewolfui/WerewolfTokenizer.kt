// Generated file, must not be edited by hand. Source: components/tokenizer.spec.json (werewolf-ui 0.1.0-beta.3).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.WerewolfTokenizerChipContent
import dev.werewolfui.runtime.WerewolfTokenizerControl
import dev.werewolfui.runtime.WerewolfTokenizerSizeStep
import dev.werewolfui.runtime.werewolfHitArea

enum class WerewolfTokenizerSize {
    Sm,
    Md,
    Lg,
    Xl,
}

@Composable
fun WerewolfTokenizer(
    modifier: Modifier = Modifier,
    label: String = "",
    value: List<String>? = null,
    defaultValue: List<String> = emptyList(),
    onValueChange: ((List<String>) -> Unit)? = null,
    placeholder: String = "",
    size: WerewolfTokenizerSize = WerewolfTokenizerSize.Md,
    max: Int? = null,
    enabled: Boolean = true,
    invalid: Boolean = false,
) {
    val sizeStep = when (size) {
        WerewolfTokenizerSize.Sm -> WerewolfTokenizerSizeStep.Sm
        WerewolfTokenizerSize.Md -> WerewolfTokenizerSizeStep.Md
        WerewolfTokenizerSize.Lg -> WerewolfTokenizerSizeStep.Lg
        WerewolfTokenizerSize.Xl -> WerewolfTokenizerSizeStep.Xl
    }
    WerewolfTokenizerControl(
        label = label,
        value = value,
        defaultValue = defaultValue,
        onValueChange = onValueChange,
        placeholder = placeholder,
        size = sizeStep,
        maxCount = max,
        enabled = enabled,
        invalid = invalid,
        modifier = modifier.werewolfHitArea(),
        renderToken = { token, onRemove, isEnabled ->
            WerewolfToken(color = WerewolfTokenColor.Gray) {
                WerewolfTokenizerChipContent(label = token, canRemove = isEnabled, onRemove = onRemove)
            }
        },
    )
}
