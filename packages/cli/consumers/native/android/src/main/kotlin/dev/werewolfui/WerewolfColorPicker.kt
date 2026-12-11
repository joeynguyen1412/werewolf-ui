// Generated file, must not be edited by hand. Source: components/color-picker.spec.json (werewolf-ui 0.1.0-beta.9).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfColorPickerControl
import dev.werewolfui.runtime.WerewolfColorPickerMode
import dev.werewolfui.runtime.WerewolfColorPickerSizeStep
import dev.werewolfui.runtime.werewolfHitArea

enum class WerewolfColorPickerVariant {
    Input,
    Swatch,
    Inline,
}

enum class WerewolfColorPickerSize {
    Sm,
    Md,
    Lg,
    Xl,
}

@Composable
fun WerewolfColorPicker(
    modifier: Modifier = Modifier,
    label: String = "",
    value: String? = null,
    defaultValue: String = "",
    onValueChange: ((String) -> Unit)? = null,
    onValueCommit: ((String) -> Unit)? = null,
    open: Boolean? = null,
    defaultOpen: Boolean = false,
    onOpenChange: ((Boolean) -> Unit)? = null,
    variant: WerewolfColorPickerVariant = WerewolfColorPickerVariant.Input,
    size: WerewolfColorPickerSize = WerewolfColorPickerSize.Md,
    triggerLabel: String? = null,
    swatches: List<String> = emptyList(),
    showHexField: Boolean = true,
    areaLabel: String = LocalWerewolfStrings.current.colorArea,
    hueLabel: String = LocalWerewolfStrings.current.colorHue,
    hexLabel: String = LocalWerewolfStrings.current.colorHex,
    hexPlaceholder: String? = null,
    hexError: String? = null,
    title: String? = null,
    enabled: Boolean = true,
    invalid: Boolean = false,
) {
    val mode = when (variant) {
        WerewolfColorPickerVariant.Input -> WerewolfColorPickerMode.Input
        WerewolfColorPickerVariant.Swatch -> WerewolfColorPickerMode.Swatch
        WerewolfColorPickerVariant.Inline -> WerewolfColorPickerMode.Inline
    }
    val sizeStep = when (size) {
        WerewolfColorPickerSize.Sm -> WerewolfColorPickerSizeStep.Sm
        WerewolfColorPickerSize.Md -> WerewolfColorPickerSizeStep.Md
        WerewolfColorPickerSize.Lg -> WerewolfColorPickerSizeStep.Lg
        WerewolfColorPickerSize.Xl -> WerewolfColorPickerSizeStep.Xl
    }
    WerewolfColorPickerControl(
        label = label,
        value = value,
        defaultValue = defaultValue,
        onValueChange = onValueChange,
        onValueCommit = onValueCommit,
        open = open,
        defaultOpen = defaultOpen,
        onOpenChange = onOpenChange,
        mode = mode,
        size = sizeStep,
        triggerLabel = triggerLabel,
        swatches = swatches,
        showHexField = showHexField,
        areaLabel = areaLabel,
        hueLabel = hueLabel,
        hexLabel = hexLabel,
        hexPlaceholder = hexPlaceholder,
        hexError = hexError,
        title = title,
        enabled = enabled,
        invalid = invalid,
        modifier = modifier.werewolfHitArea(),
    )
}
