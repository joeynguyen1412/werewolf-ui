package dev.werewolfui.gallery

import dev.werewolfui.WerewolfMessageList
import dev.werewolfui.runtime.WerewolfMessageListTypingUser

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import dev.werewolfui.WerewolfCitation
import dev.werewolfui.WerewolfCollapsible
import dev.werewolfui.WerewolfCopyButton
import dev.werewolfui.WerewolfCopyButtonSize
import dev.werewolfui.WerewolfCopyButtonVariant
import dev.werewolfui.WerewolfLogo
import dev.werewolfui.WerewolfLogoBrand
import dev.werewolfui.WerewolfLogoCountry
import dev.werewolfui.WerewolfLogoSize
import dev.werewolfui.WerewolfPhoneInput
import dev.werewolfui.WerewolfPhoneInputSize
import dev.werewolfui.WerewolfToolCall
import dev.werewolfui.WerewolfToolCallStatus
import dev.werewolfui.WerewolfToolbar
import dev.werewolfui.WerewolfToolbarGroup
import dev.werewolfui.WerewolfToolbarOrientation
import dev.werewolfui.WerewolfToolbarSeparator
import dev.werewolfui.WerewolfComposer
import dev.werewolfui.WerewolfComposerReply
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.WerewolfTable
import dev.werewolfui.WerewolfTable
import dev.werewolfui.WerewolfAccordion
import dev.werewolfui.WerewolfAccordionItem
import dev.werewolfui.WerewolfChart
import dev.werewolfui.WerewolfMessageActions
import dev.werewolfui.WerewolfMessageBubble
import dev.werewolfui.WerewolfMessageBubbleSide
import dev.werewolfui.WerewolfMessageBubbleStatus
import dev.werewolfui.WerewolfMessageBubbleVariant
import dev.werewolfui.WerewolfMessageReaction
import dev.werewolfui.runtime.WerewolfChartData
import dev.werewolfui.runtime.WerewolfChartItem
import dev.werewolfui.runtime.WerewolfChartItemRole
import dev.werewolfui.runtime.WerewolfChartRow
import dev.werewolfui.runtime.WerewolfChartSeries
import dev.werewolfui.runtime.WerewolfChartStack
import dev.werewolfui.runtime.WerewolfChartType
import dev.werewolfui.WerewolfOtpInput
import dev.werewolfui.WerewolfOtpInputPattern
import dev.werewolfui.WerewolfOtpInputSize
import dev.werewolfui.WerewolfOtpInputVariant
import dev.werewolfui.WerewolfAlert
import dev.werewolfui.WerewolfAlertVariant
import dev.werewolfui.WerewolfAvatar
import dev.werewolfui.WerewolfAvatarColor
import dev.werewolfui.WerewolfAvatarShape
import dev.werewolfui.WerewolfAvatarSize
import dev.werewolfui.WerewolfAvatarStack
import dev.werewolfui.WerewolfAvatarStackSize
import dev.werewolfui.WerewolfAvatarVariant
import dev.werewolfui.WerewolfAlertDialog
import dev.werewolfui.WerewolfAlertDialogSize
import dev.werewolfui.WerewolfAttachmentPreview
import dev.werewolfui.WerewolfBadge
import dev.werewolfui.WerewolfBadgeSize
import dev.werewolfui.WerewolfBadgeVariant
import dev.werewolfui.WerewolfBreadcrumb
import dev.werewolfui.runtime.WerewolfBreadcrumbItem
import dev.werewolfui.WerewolfPagination
import dev.werewolfui.WerewolfSortableList
import dev.werewolfui.WerewolfSortableListSize
import dev.werewolfui.runtime.WerewolfSortableItem
import dev.werewolfui.WerewolfButton
import dev.werewolfui.WerewolfBottomNav
import dev.werewolfui.WerewolfBottomNavItem
import dev.werewolfui.WerewolfButtonGroup
import dev.werewolfui.WerewolfButtonGroupOrientation
import dev.werewolfui.WerewolfButtonGroupSeparator
import dev.werewolfui.WerewolfButtonGroupSize
import dev.werewolfui.WerewolfButtonGroupVariant
import dev.werewolfui.WerewolfCarousel
import dev.werewolfui.WerewolfButtonShape
import dev.werewolfui.WerewolfButtonSize
import dev.werewolfui.WerewolfButtonVariant
import dev.werewolfui.WerewolfCalendar
import dev.werewolfui.WerewolfCalendarMode
import dev.werewolfui.WerewolfDatePicker
import dev.werewolfui.WerewolfDatePickerSize
import dev.werewolfui.WerewolfEmojiPicker
import dev.werewolfui.WerewolfCard
import dev.werewolfui.WerewolfCardSize
import dev.werewolfui.WerewolfCardVariant
import dev.werewolfui.WerewolfCheckbox
import dev.werewolfui.WerewolfChecklist
import dev.werewolfui.WerewolfChecklistItem
import dev.werewolfui.WerewolfCodeBlock
import dev.werewolfui.WerewolfCodeBlockSize
import dev.werewolfui.WerewolfCodeBlockVariant
import dev.werewolfui.WerewolfColorPicker
import dev.werewolfui.WerewolfColorPickerSize
import dev.werewolfui.WerewolfColorPickerVariant
import dev.werewolfui.WerewolfCombobox
import dev.werewolfui.WerewolfComboboxOption
import dev.werewolfui.WerewolfComboboxSize
import dev.werewolfui.WerewolfConversationList
import dev.werewolfui.WerewolfConversationListItem
import dev.werewolfui.WerewolfContextMenu
import dev.werewolfui.WerewolfCounter
import dev.werewolfui.WerewolfCounterSize
import dev.werewolfui.WerewolfNumberInput
import dev.werewolfui.WerewolfNumberInputSize
import dev.werewolfui.WerewolfDialog
import dev.werewolfui.WerewolfEmptyState
import dev.werewolfui.WerewolfField
import dev.werewolfui.WerewolfGroupAvatar
import dev.werewolfui.WerewolfGroupAvatarSize
import dev.werewolfui.WerewolfImage
import dev.werewolfui.WerewolfImageRadius
import dev.werewolfui.WerewolfImageRatio
import dev.werewolfui.WerewolfInput
import dev.werewolfui.WerewolfInputSize
import dev.werewolfui.WerewolfKbd
import dev.werewolfui.WerewolfKbdSize
import dev.werewolfui.WerewolfLabel
import dev.werewolfui.WerewolfList
import dev.werewolfui.WerewolfListItem
import dev.werewolfui.WerewolfListVariant
import dev.werewolfui.WerewolfLink
import dev.werewolfui.WerewolfLinkVariant
import dev.werewolfui.WerewolfTimePicker
import dev.werewolfui.WerewolfTimePickerMinuteStep
import dev.werewolfui.WerewolfTimePickerSize
import dev.werewolfui.WerewolfDataTrend
import dev.werewolfui.WerewolfDataTrendSize
import dev.werewolfui.WerewolfDataTrendTrend
import dev.werewolfui.WerewolfDropdownMenu
import dev.werewolfui.runtime.WerewolfDatePickerValue
import dev.werewolfui.runtime.WerewolfMenuItem
import dev.werewolfui.runtime.WerewolfMenuSection
import dev.werewolfui.WerewolfMetadata
import dev.werewolfui.WerewolfMetadataOrientation
import dev.werewolfui.WerewolfPopover
import dev.werewolfui.WerewolfProgress
import dev.werewolfui.WerewolfProgressSize
import dev.werewolfui.WerewolfProgressVariant
import dev.werewolfui.WerewolfRadioGroup
import dev.werewolfui.WerewolfRadioGroupItem
import dev.werewolfui.WerewolfRadioGroupOrientation
import dev.werewolfui.WerewolfRating
import dev.werewolfui.WerewolfRatingSize
import dev.werewolfui.WerewolfSelect
import dev.werewolfui.WerewolfSelectOption
import dev.werewolfui.WerewolfSelectSize
import dev.werewolfui.WerewolfSeparator
import dev.werewolfui.WerewolfSeparatorOrientation
import dev.werewolfui.WerewolfSheet
import dev.werewolfui.WerewolfSheetSize
import dev.werewolfui.WerewolfSkeleton
import dev.werewolfui.WerewolfSkeletonShape
import dev.werewolfui.WerewolfSkeletonSize
import dev.werewolfui.WerewolfSpinner
import dev.werewolfui.WerewolfSpinnerSize
import dev.werewolfui.WerewolfSpinnerTone
import dev.werewolfui.WerewolfStepper
import dev.werewolfui.WerewolfStepperItem
import dev.werewolfui.WerewolfStepperItemPreviousStep
import dev.werewolfui.WerewolfStepperItemStatus
import dev.werewolfui.WerewolfStepperOrientation
import dev.werewolfui.WerewolfStepperSize
import dev.werewolfui.WerewolfSwitch
import dev.werewolfui.WerewolfSwitchSize
import dev.werewolfui.WerewolfTabs
import dev.werewolfui.WerewolfTabsSize
import dev.werewolfui.WerewolfTabsTrigger
import dev.werewolfui.WerewolfTabsVariant
import dev.werewolfui.WerewolfSlider
import dev.werewolfui.WerewolfSliderVariant
import dev.werewolfui.WerewolfTooltip
import dev.werewolfui.WerewolfTokenizer
import dev.werewolfui.WerewolfTokenizerSize
import dev.werewolfui.runtime.WerewolfOverlaySide
import dev.werewolfui.WerewolfTextarea
import dev.werewolfui.WerewolfTextareaSize
import dev.werewolfui.WerewolfToast
import dev.werewolfui.WerewolfToastVariant
import dev.werewolfui.WerewolfToggle
import dev.werewolfui.WerewolfToggleGroup
import dev.werewolfui.WerewolfToggleGroupItem
import dev.werewolfui.WerewolfToggleGroupOrientation
import dev.werewolfui.WerewolfToggleGroupSize
import dev.werewolfui.WerewolfToggleGroupVariant
import dev.werewolfui.WerewolfToggleSize
import dev.werewolfui.WerewolfToggleVariant
import dev.werewolfui.WerewolfTimeline
import dev.werewolfui.WerewolfTimelineItem
import dev.werewolfui.WerewolfTimelineItemStatus
import dev.werewolfui.WerewolfTimelineSize
import dev.werewolfui.WerewolfToken
import dev.werewolfui.WerewolfTokenColor
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.WerewolfListAction
import dev.werewolfui.runtime.WerewolfListActionTone
import dev.werewolfui.runtime.WerewolfOverlayAlign
import dev.werewolfui.runtime.WerewolfText
import dev.werewolfui.runtime.WerewolfTheme
import dev.werewolfui.tokens.WerewolfRadius

@Composable
fun WerewolfGallery() {
    Column(Modifier.verticalScroll(rememberScrollState())) {
        WerewolfTheme(darkTheme = false) { GalleryPage(title = "Light") }
        WerewolfTheme(darkTheme = true) { GalleryPage(title = "Dark") }
        WerewolfTheme(darkTheme = false, radius = WerewolfRadius.Sharp) { GalleryPage(title = "Light, sharp radius") }
    }
}

@Composable
private fun GalleryPage(title: String) {
    val theme = LocalWerewolf.current
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(theme.colorBackgroundPage)
            .padding(theme.spacingLg),
        verticalArrangement = Arrangement.spacedBy(theme.spacingXl),
    ) {
        GalleryHeading(title)
        ButtonGallery()
        BadgeGallery()
        SwitchGallery()
        InputGallery()
        LabelGallery()
        SeparatorGallery()
        CardGallery()
        SpinnerGallery()
        EmptyStateGallery()
        AlertGallery()
        TokenGallery()
        KbdGallery()
        SkeletonGallery()
        LinkGallery()
        TextareaGallery()
        CheckboxGallery()
        RadioGroupGallery()
        ProgressGallery()
        AvatarGallery()
        ToggleGallery()
        TabsGallery()
        ToggleGroupGallery()
        FieldGallery()
        CounterGallery()
        NumberInputGallery()
        MetadataGallery()
        DataTrendGallery()
        ButtonGroupGallery()
        CodeBlockGallery()
        TooltipGallery()
        DropdownMenuGallery()
        SliderGallery()
        CalendarGallery()
        AlertDialogGallery()
        DialogGallery()
        PopoverGallery()
        BottomNavGallery()
        ListGallery()
        SelectGallery()
        ComboboxGallery()
        DatePickerGallery()
        TimePickerGallery()
        SheetGallery()
        ToastGallery()
        TimelineGallery()
        StepperGallery()
        AccordionGallery()
        OtpInputGallery()
        GroupAvatarGallery()
        ChecklistGallery()
        ContextMenuGallery()
        TableGallery()
        CarouselGallery()
        ImageGallery()
        RatingGallery()
        ColorPickerGallery()
        TokenizerGallery()
        BreadcrumbGallery()
        PaginationGallery()
        SortableListGallery()
        ChartGallery()
        MessageBubbleGallery()
        AttachmentPreviewGallery()
        ConversationListGallery()
        EmojiPickerGallery()
        MessageActionsGallery()
        CollapsibleGallery()
        CopyButtonGallery()
        ToolCallGallery()
        CitationGallery()
        ToolbarGallery()
        LogoGallery()
        PhoneInputGallery()
    }
}

@Composable
private fun GalleryHeading(title: String) {
    val theme = LocalWerewolf.current
    BasicText(
        text = title,
        style = TextStyle(
            color = theme.colorTextPrimary,
            fontSize = theme.fontSizeMd,
            fontWeight = FontWeight(theme.fontWeightMedium.toInt()),
        ),
    )
}

// werewolf:gallery=button
@Composable
private fun ButtonGallery() {
    val theme = LocalWerewolf.current
    val variants = listOf(
        WerewolfButtonVariant.Solid,
        WerewolfButtonVariant.Secondary,
        WerewolfButtonVariant.Soft,
        WerewolfButtonVariant.Ghost,
        WerewolfButtonVariant.Link,
        WerewolfButtonVariant.Destructive,
        WerewolfButtonVariant.DestructiveSoft,
        WerewolfButtonVariant.Glass,
    )
    val sizes = listOf(
        WerewolfButtonSize.Sm,
        WerewolfButtonSize.Md,
        WerewolfButtonSize.Lg,
        WerewolfButtonSize.Xl,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Button")
        for (variant in variants) {
            for (size in sizes) {
                WerewolfButton(onClick = {}, size = size, variant = variant) {
                    WerewolfText("Save")
                }
            }
        }
        WerewolfButton(onClick = {}, iconOnly = true, accessibilityLabel = "Back", shape = WerewolfButtonShape.Circle, variant = WerewolfButtonVariant.Ghost) {
            WerewolfText("<")
        }
        WerewolfButton(onClick = {}, enabled = false, variant = WerewolfButtonVariant.DestructiveSoft) {
            WerewolfText("Off")
        }
        WerewolfButton(onClick = {}, loading = true, variant = WerewolfButtonVariant.Solid) {
            WerewolfText("Save")
        }
    }
}

// werewolf:gallery=badge
@Composable
private fun BadgeGallery() {
    val theme = LocalWerewolf.current
    val variants = listOf(
        WerewolfBadgeVariant.Default,
        WerewolfBadgeVariant.Accent,
        WerewolfBadgeVariant.Outline,
        WerewolfBadgeVariant.Destructive,
        WerewolfBadgeVariant.Success,
        WerewolfBadgeVariant.Warning,
        WerewolfBadgeVariant.Info,
        WerewolfBadgeVariant.Red,
        WerewolfBadgeVariant.Orange,
        WerewolfBadgeVariant.Yellow,
        WerewolfBadgeVariant.Green,
        WerewolfBadgeVariant.Teal,
        WerewolfBadgeVariant.Blue,
        WerewolfBadgeVariant.Purple,
        WerewolfBadgeVariant.Pink,
    )
    val sizes = listOf(
        WerewolfBadgeSize.Sm,
        WerewolfBadgeSize.Md,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Badge")
        for (variant in variants) {
            for (size in sizes) {
                WerewolfBadge(size = size, variant = variant) {
                    WerewolfText("New")
                }
            }
        }
        WerewolfBadge(accessibilityLabel = "New messages", ring = true, variant = WerewolfBadgeVariant.Destructive)
    }
}

// werewolf:gallery=switch
@Composable
private fun SwitchGallery() {
    val theme = LocalWerewolf.current
    val sizes = listOf(
        WerewolfSwitchSize.Md,
        WerewolfSwitchSize.Lg,
        WerewolfSwitchSize.Xl,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Switch")
        for (size in sizes) {
            var checked by remember(size) { mutableStateOf(false) }
            WerewolfSwitch(
                checked = checked,
                onCheckedChange = { checked = it },
                size = size,
                label = { WerewolfText("Notifications") },
            )
        }
    }
}

// werewolf:gallery=input
@Composable
private fun InputGallery() {
    val theme = LocalWerewolf.current
    val sizes = listOf(
        WerewolfInputSize.Sm,
        WerewolfInputSize.Md,
        WerewolfInputSize.Lg,
        WerewolfInputSize.Xl,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Input")
        for (size in sizes) {
            var value by remember(size) { mutableStateOf("") }
            WerewolfInput(
                onValueChange = { value = it },
                placeholder = "Name",
                value = value,
                size = size,
            )
        }
    }
}

// werewolf:gallery=label
@Composable
private fun LabelGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Label")
        WerewolfLabel { WerewolfText("Project name") }
        WerewolfLabel(required = true) { WerewolfText("Workspace name") }
    }
}

// werewolf:gallery=separator
@Composable
private fun SeparatorGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Separator")
        WerewolfSeparator()
        Row(
            modifier = Modifier.height(IntrinsicSize.Min),
            horizontalArrangement = Arrangement.spacedBy(theme.spacingMd),
        ) {
            WerewolfText("Docs")
            WerewolfSeparator(orientation = WerewolfSeparatorOrientation.Vertical)
            WerewolfText("Changelog")
        }
        WerewolfSeparator(label = { WerewolfText("or") })
    }
}

// werewolf:gallery=card
@Composable
private fun CardGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Card")
        WerewolfCard(title = { WerewolfText("Billing") }, description = { WerewolfText("Your plan and invoices.") }, size = WerewolfCardSize.Md, variant = WerewolfCardVariant.Outline) {
            WerewolfText("Pro plan")
        }
        WerewolfCard(variant = WerewolfCardVariant.Sunken) {
            WerewolfText("Draft")
        }
        WerewolfCard(title = { WerewolfText("Revenue") }, size = WerewolfCardSize.Sm, variant = WerewolfCardVariant.Outline) {
            WerewolfText("$24,800")
        }
        WerewolfCard(variant = WerewolfCardVariant.Glass) {
            WerewolfText("Floating glass")
        }
    }
}

// werewolf:gallery=spinner
@Composable
private fun SpinnerGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Spinner")
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
            WerewolfSpinner(size = WerewolfSpinnerSize.Sm, tone = WerewolfSpinnerTone.Secondary)
            WerewolfSpinner(size = WerewolfSpinnerSize.Md, tone = WerewolfSpinnerTone.Accent)
            WerewolfSpinner(size = WerewolfSpinnerSize.Lg, tone = WerewolfSpinnerTone.Current)
        }
    }
}

// werewolf:gallery=empty-state
@Composable
private fun EmptyStateGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Empty State")
        WerewolfEmptyState(description = { WerewolfText("Create one to get started.") }) {
            WerewolfText("No projects yet")
        }
    }
}

// werewolf:gallery=alert
@Composable
private fun AlertGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Alert")
        WerewolfAlert(variant = WerewolfAlertVariant.Info) { WerewolfText("Heads up") }
        WerewolfAlert(variant = WerewolfAlertVariant.Success) { WerewolfText("Saved") }
        WerewolfAlert(variant = WerewolfAlertVariant.Warning, children = { WerewolfText("Free up space soon.") }) { WerewolfText("Storage almost full") }
        WerewolfAlert(variant = WerewolfAlertVariant.Danger) { WerewolfText("Payment failed") }
    }
}

// werewolf:gallery=token
@Composable
private fun TokenGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Token")
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingXs)) {
            WerewolfToken(color = WerewolfTokenColor.Pink) { WerewolfText("pink") }
            WerewolfToken(color = WerewolfTokenColor.Red) { WerewolfText("red") }
            WerewolfToken(color = WerewolfTokenColor.Orange) { WerewolfText("orange") }
            WerewolfToken(color = WerewolfTokenColor.Yellow) { WerewolfText("yellow") }
            WerewolfToken(color = WerewolfTokenColor.Green) { WerewolfText("green") }
            WerewolfToken(color = WerewolfTokenColor.Teal) { WerewolfText("teal") }
            WerewolfToken(color = WerewolfTokenColor.Blue) { WerewolfText("blue") }
            WerewolfToken(color = WerewolfTokenColor.Purple) { WerewolfText("purple") }
            WerewolfToken(color = WerewolfTokenColor.Gray) { WerewolfText("gray") }
        }
    }
}

// werewolf:gallery=kbd
@Composable
private fun KbdGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Kbd")
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingXs)) {
            WerewolfKbd(size = WerewolfKbdSize.Md) { WerewolfText("⌘") }
            WerewolfKbd(size = WerewolfKbdSize.Md) { WerewolfText("K") }
            WerewolfKbd(size = WerewolfKbdSize.Sm) { WerewolfText("Esc") }
        }
    }
}

// werewolf:gallery=skeleton
@Composable
private fun SkeletonGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Skeleton")
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfSkeleton(shape = WerewolfSkeletonShape.Circular, size = WerewolfSkeletonSize.Lg)
            Column {
                WerewolfSkeleton(modifier = Modifier.width(128.dp), shape = WerewolfSkeletonShape.Text, size = WerewolfSkeletonSize.Md)
                WerewolfSkeleton(shape = WerewolfSkeletonShape.Text, size = WerewolfSkeletonSize.Md)
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfSkeleton(shape = WerewolfSkeletonShape.Circular, size = WerewolfSkeletonSize.Sm)
            WerewolfSkeleton(shape = WerewolfSkeletonShape.Circular, size = WerewolfSkeletonSize.Md)
            WerewolfSkeleton(shape = WerewolfSkeletonShape.Circular, size = WerewolfSkeletonSize.Xl)
        }
        WerewolfSkeleton(shape = WerewolfSkeletonShape.Control, size = WerewolfSkeletonSize.Sm)
        WerewolfSkeleton(shape = WerewolfSkeletonShape.Control, size = WerewolfSkeletonSize.Md)
        WerewolfSkeleton(shape = WerewolfSkeletonShape.Control, size = WerewolfSkeletonSize.Lg)
        WerewolfSkeleton(shape = WerewolfSkeletonShape.Control, size = WerewolfSkeletonSize.Xl)
    }
}

// werewolf:gallery=link
@Composable
private fun LinkGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Link")
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
            WerewolfLink(variant = WerewolfLinkVariant.Default, onClick = {}) { WerewolfText("Read the docs") }
            WerewolfLink(icon = { WerewolfText("↗") }, variant = WerewolfLinkVariant.Default, onClick = {}) { WerewolfText("External") }
            WerewolfLink(variant = WerewolfLinkVariant.Subtle, onClick = {}) { WerewolfText("Terms") }
        }
    }
}

// werewolf:gallery=textarea
@Composable
private fun TextareaGallery() {
    val theme = LocalWerewolf.current
    val sizes = listOf(
        WerewolfTextareaSize.Sm,
        WerewolfTextareaSize.Md,
        WerewolfTextareaSize.Lg,
        WerewolfTextareaSize.Xl,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Textarea")
        for (size in sizes) {
            var value by remember(size) { mutableStateOf("") }
            WerewolfTextarea(
                onValueChange = { value = it },
                placeholder = "Add a comment",
                value = value,
                size = size,
            )
        }
    }
}

// werewolf:gallery=checkbox
@Composable
private fun CheckboxGallery() {
    val theme = LocalWerewolf.current
    var subscribed by remember { mutableStateOf(false) }
    var digest by remember { mutableStateOf(true) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Checkbox")
        WerewolfCheckbox(
            checked = subscribed,
            onCheckedChange = { subscribed = it },
            label = { WerewolfText("Email me product updates") },
        )
        WerewolfCheckbox(
            checked = digest,
            onCheckedChange = { digest = it },
            label = { WerewolfText("Weekly digest") },
            description = { WerewolfText("A summary every Monday.") },
        )
        WerewolfCheckbox(
            checked = false,
            onCheckedChange = {},
            indeterminate = true,
            label = { WerewolfText("Select all rows") },
        )
        WerewolfCheckbox(
            checked = true,
            onCheckedChange = {},
            enabled = false,
            label = { WerewolfText("Sign in with SSO") },
        )
        WerewolfCheckbox(
            checked = false,
            onCheckedChange = {},
            invalid = true,
            label = { WerewolfText("I accept the terms") },
        )
    }
}

// werewolf:gallery=radio-group
@Composable
private fun RadioGroupGallery() {
    val theme = LocalWerewolf.current
    var plan by remember { mutableStateOf<String?>("pro") }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("RadioGroup")
        WerewolfRadioGroup(value = plan, onValueChange = { plan = it }) {
            WerewolfRadioGroupItem(value = "free", label = { WerewolfText("Free") })
            WerewolfRadioGroupItem(value = "pro", label = { WerewolfText("Pro") }, description = { WerewolfText("Unlimited projects.") })
            WerewolfRadioGroupItem(value = "team", label = { WerewolfText("Team") }, enabled = false)
        }
        WerewolfRadioGroup(defaultValue = "day", orientation = WerewolfRadioGroupOrientation.Horizontal) {
            WerewolfRadioGroupItem(value = "day", label = { WerewolfText("Day") })
            WerewolfRadioGroupItem(value = "week", label = { WerewolfText("Week") })
        }
    }
}

// werewolf:gallery=progress
@Composable
private fun ProgressGallery() {
    val theme = LocalWerewolf.current
    val sizes = listOf(
        WerewolfProgressSize.Sm,
        WerewolfProgressSize.Md,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Progress")
        WerewolfProgress(value = 40f, label = { WerewolfText("Uploading report.pdf") }, showValue = true, variant = WerewolfProgressVariant.Bar)
        WerewolfProgress(label = { WerewolfText("Preparing your export") }, variant = WerewolfProgressVariant.Bar)
        for (size in sizes) {
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingLg)) {
                WerewolfProgress(value = 72f, showValue = true, size = size, variant = WerewolfProgressVariant.Circle)
                WerewolfProgress(value = 72f, showValue = true, size = size, variant = WerewolfProgressVariant.Semicircle)
            }
        }
    }
}

// werewolf:gallery=avatar
@Composable
private fun AvatarGallery() {
    val theme = LocalWerewolf.current
    val sizes = listOf(
        WerewolfAvatarSize.Xs,
        WerewolfAvatarSize.Sm,
        WerewolfAvatarSize.Md,
        WerewolfAvatarSize.Lg,
        WerewolfAvatarSize.Xl,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Avatar")
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (size in sizes) {
                WerewolfAvatar(alt = "Ada Lovelace", color = WerewolfAvatarColor.Blue, size = size, variant = WerewolfAvatarVariant.Soft) {
                    WerewolfText("AL")
                }
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfAvatar(alt = "Grace Hopper", color = WerewolfAvatarColor.Green, variant = WerewolfAvatarVariant.Solid) {
                WerewolfText("GH")
            }
            WerewolfAvatar(alt = "Acme", color = WerewolfAvatarColor.Purple, shape = WerewolfAvatarShape.Square, variant = WerewolfAvatarVariant.Solid) {
                WerewolfText("AC")
            }
            WerewolfAvatar(alt = "", color = WerewolfAvatarColor.Gray) {
                WerewolfText("MK")
            }
        }
    }
}

// werewolf:gallery=toggle
@Composable
private fun ToggleGallery() {
    val theme = LocalWerewolf.current
    val variants = listOf(
        WerewolfToggleVariant.Default,
        WerewolfToggleVariant.Outline,
    )
    val sizes = listOf(
        WerewolfToggleSize.Sm,
        WerewolfToggleSize.Md,
        WerewolfToggleSize.Lg,
        WerewolfToggleSize.Xl,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Toggle")
        for (variant in variants) {
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                for (size in sizes) {
                    WerewolfToggle(defaultPressed = size == WerewolfToggleSize.Md, label = { WerewolfText("Bold") }, size = size, variant = variant)
                }
            }
        }
        var bold by remember { mutableStateOf(false) }
        WerewolfToggle(pressed = bold, onPressedChange = { bold = it }, label = { WerewolfText("B") }, accessibilityLabel = "Bold", iconOnly = true)
    }
}

// werewolf:gallery=tabs
@Composable
private fun TabsGallery() {
    val theme = LocalWerewolf.current
    val variants = listOf(
        WerewolfTabsVariant.Underline,
        WerewolfTabsVariant.Segmented,
    )
    val sizes = listOf(
        WerewolfTabsSize.Sm,
        WerewolfTabsSize.Md,
        WerewolfTabsSize.Lg,
        WerewolfTabsSize.Xl,
    )
    var tab by remember { mutableStateOf<String?>("overview") }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Tabs")
        for (variant in variants) {
            for (size in sizes) {
                WerewolfTabs(
                    value = tab,
                    onValueChange = { tab = it },
                    size = size,
                    variant = variant,
                    list = {
                        WerewolfTabsTrigger(value = "overview", label = { WerewolfText("Overview") })
                        WerewolfTabsTrigger(value = "activity", label = { WerewolfText("Activity") })
                        WerewolfTabsTrigger(value = "settings", label = { WerewolfText("Settings") }, enabled = false)
                    },
                ) {}
            }
        }
    }
}

// werewolf:gallery=toggle-group
@Composable
private fun ToggleGroupGallery() {
    val theme = LocalWerewolf.current
    val variants = listOf(
        WerewolfToggleGroupVariant.Default,
        WerewolfToggleGroupVariant.Outline,
    )
    val sizes = listOf(
        WerewolfToggleGroupSize.Sm,
        WerewolfToggleGroupSize.Md,
        WerewolfToggleGroupSize.Lg,
        WerewolfToggleGroupSize.Xl,
    )
    var align by remember { mutableStateOf<String?>("left") }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("ToggleGroup")
        for (variant in variants) {
            for (size in sizes) {
                WerewolfToggleGroup(
                    value = align,
                    onValueChange = { align = it.ifEmpty { null } },
                    orientation = WerewolfToggleGroupOrientation.Horizontal,
                    size = size,
                    variant = variant,
                ) {
                    WerewolfToggleGroupItem(value = "left", label = { WerewolfText("Left") })
                    WerewolfToggleGroupItem(value = "center", label = { WerewolfText("Center") })
                    WerewolfToggleGroupItem(value = "right", label = { WerewolfText("Right") }, enabled = false)
                }
            }
        }
        WerewolfToggleGroup(defaultValue = "list", orientation = WerewolfToggleGroupOrientation.Vertical) {
            WerewolfToggleGroupItem(value = "list", label = { WerewolfText("List") })
            WerewolfToggleGroupItem(value = "grid", label = { WerewolfText("Grid") })
        }
    }
}

// werewolf:gallery=field
@Composable
private fun FieldGallery() {
    val theme = LocalWerewolf.current
    var email by remember { mutableStateOf("") }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingLg)) {
        GalleryHeading("Field")
        WerewolfField(label = { WerewolfLabel { WerewolfText("Email") } }, description = { WerewolfText("We only use it for receipts.") }) {
            WerewolfInput(value = email, onValueChange = { email = it }, placeholder = "you@example.com")
        }
        WerewolfField(label = { WerewolfLabel { WerewolfText("Email") } }, error = { WerewolfText("Enter a valid email.") }) {
            WerewolfInput(value = email, onValueChange = { email = it }, placeholder = "you@example.com", invalid = true)
        }
    }
}

// werewolf:gallery=counter
@Composable
private fun CounterGallery() {
    val theme = LocalWerewolf.current
    var guests by remember { mutableStateOf(2f) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Counter")
        for (size in listOf(WerewolfCounterSize.Sm, WerewolfCounterSize.Md, WerewolfCounterSize.Lg, WerewolfCounterSize.Xl)) {
            WerewolfCounter(value = guests, onValueChange = { guests = it }, min = 1f, max = 8f, size = size)
        }
        WerewolfCounter(defaultValue = 4f, readOnly = true)
        WerewolfCounter(defaultValue = 1f, step = 0.5f, invalid = true)
        WerewolfCounter(defaultValue = 3f, enabled = false)
    }
}

// werewolf:gallery=number-input
@Composable
private fun NumberInputGallery() {
    val theme = LocalWerewolf.current
    var quantity by remember { mutableStateOf<Float?>(2f) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("NumberInput")
        for (size in listOf(WerewolfNumberInputSize.Sm, WerewolfNumberInputSize.Md, WerewolfNumberInputSize.Lg, WerewolfNumberInputSize.Xl)) {
            WerewolfNumberInput(value = quantity, onValueChange = { quantity = it }, min = 1f, max = 10f, placeholder = "Amount", size = size)
        }
        WerewolfNumberInput(defaultValue = 1.5f, min = 0f, max = 10f, step = 0.1f)
        WerewolfNumberInput(defaultValue = 4f, readOnly = true)
        WerewolfNumberInput(defaultValue = 3f, invalid = true, showStepButtons = false)
        WerewolfNumberInput(defaultValue = 3f, enabled = false)
    }
}

// werewolf:gallery=metadata
@Composable
private fun MetadataGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Metadata")
        WerewolfMetadata(label = { WerewolfText("Status") }) { WerewolfText("Active") }
        WerewolfMetadata(label = { WerewolfText("Owner") }, leadingIcon = { WerewolfText("@") }) { WerewolfText("Mira Chen") }
        WerewolfMetadata(label = { WerewolfText("Created") }, orientation = WerewolfMetadataOrientation.Vertical) { WerewolfText("Oct 6, 2026") }
    }
}

// werewolf:gallery=data-trend
@Composable
private fun DataTrendGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("DataTrend")
        WerewolfDataTrend(change = "12.5%", comparison = "vs. previous month", label = "Revenue", value = "$24,800", size = WerewolfDataTrendSize.Lg, trend = WerewolfDataTrendTrend.Up, leadingIcon = { WerewolfText("~") })
        WerewolfDataTrend(change = "4.2%", comparison = "", label = "Active users", value = "1,240", size = WerewolfDataTrendSize.Md, trend = WerewolfDataTrendTrend.Down)
        WerewolfDataTrend(change = "0%", comparison = "", label = "Subscribers", value = "480", size = WerewolfDataTrendSize.Sm, trend = WerewolfDataTrendTrend.Flat)
    }
}

// werewolf:gallery=button-group
@Composable
private fun ButtonGroupGallery() {
    val theme = LocalWerewolf.current
    val variants = listOf(
        "Secondary" to WerewolfButtonGroupVariant.Secondary,
        "Solid" to WerewolfButtonGroupVariant.Solid,
        "Soft" to WerewolfButtonGroupVariant.Soft,
        "Ghost" to WerewolfButtonGroupVariant.Ghost,
        "Destructive" to WerewolfButtonGroupVariant.Destructive,
        "Destructive Soft" to WerewolfButtonGroupVariant.DestructiveSoft,
    )
    val sizes = listOf(
        "sm" to WerewolfButtonGroupSize.Sm,
        "md" to WerewolfButtonGroupSize.Md,
        "lg" to WerewolfButtonGroupSize.Lg,
        "xl" to WerewolfButtonGroupSize.Xl,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("ButtonGroup")
        variants.forEach { (label, variant) ->
            WerewolfButtonGroup(variant = variant) {
                WerewolfButton(onClick = {}) { WerewolfText(label) }
                WerewolfButton(onClick = {}) { WerewolfText("Action") }
            }
        }
        sizes.forEach { (label, size) ->
            WerewolfButtonGroup(size = size) {
                WerewolfButton(onClick = {}) { WerewolfText(label) }
                WerewolfButton(onClick = {}) { WerewolfText("Item") }
            }
        }
        WerewolfButtonGroup(variant = WerewolfButtonGroupVariant.Solid) {
            WerewolfButton(onClick = {}) { WerewolfText("Publish") }
            WerewolfButtonGroupSeparator()
            WerewolfButton(onClick = {}, iconOnly = true, accessibilityLabel = "More") { WerewolfText("v") }
        }
        WerewolfButtonGroup(attached = false) {
            WerewolfButton(onClick = {}) { WerewolfText("Previous") }
            WerewolfButton(onClick = {}) { WerewolfText("Next") }
        }
        WerewolfButtonGroup(orientation = WerewolfButtonGroupOrientation.Vertical) {
            WerewolfButton(onClick = {}) { WerewolfText("Rename") }
            WerewolfButton(onClick = {}, variant = WerewolfButtonVariant.Destructive) { WerewolfText("Delete") }
        }
    }
}

// werewolf:gallery=alert-dialog
@Composable
private fun AlertDialogGallery() {
    val theme = LocalWerewolf.current
    var confirming by remember { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("AlertDialog")
        WerewolfButton(onClick = { confirming = true }, variant = WerewolfButtonVariant.DestructiveSoft) { WerewolfText("Delete project") }
        WerewolfAlertDialog(
            open = confirming,
            onOpenChange = { confirming = it },
            title = "Delete project?",
            description = "This removes the project and all its files. You can't undo it.",
            size = WerewolfAlertDialogSize.Md,
            action = { WerewolfButton(onClick = { confirming = false }, variant = WerewolfButtonVariant.Destructive, fullWidth = true) { WerewolfText("Delete project") } },
            cancel = { WerewolfButton(onClick = { confirming = false }, variant = WerewolfButtonVariant.Secondary, fullWidth = true) { WerewolfText("Cancel") } },
        )
    }
}

// werewolf:gallery=dialog
@Composable
private fun DialogGallery() {
    val theme = LocalWerewolf.current
    var renaming by remember { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Dialog")
        WerewolfButton(onClick = { renaming = true }, variant = WerewolfButtonVariant.Secondary) { WerewolfText("Rename project") }
        WerewolfDialog(
            open = renaming,
            onOpenChange = { renaming = it },
            title = "Rename project",
            description = "Pick a name your team will recognize.",
            footer = {
                WerewolfButtonGroup(attached = false, orientation = WerewolfButtonGroupOrientation.Vertical) {
                    WerewolfButton(onClick = { renaming = false }, variant = WerewolfButtonVariant.Solid, fullWidth = true) { WerewolfText("Save") }
                    WerewolfButton(onClick = { renaming = false }, variant = WerewolfButtonVariant.Secondary, fullWidth = true) { WerewolfText("Cancel") }
                }
            },
        )
    }
}

// werewolf:gallery=bottom-nav
@Composable
private fun BottomNavGallery() {
    val theme = LocalWerewolf.current
    var destination by remember { mutableStateOf<String?>("home") }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("BottomNav")
        WerewolfBottomNav(selectedValue = destination, onSelect = { destination = it }, label = "Main") {
            WerewolfBottomNavItem(destination = "home", icon = { WerewolfText("H") }, activeIcon = { WerewolfText("H") }, label = "Home")
            WerewolfBottomNavItem(destination = "search", icon = { WerewolfText("S") }, activeIcon = { WerewolfText("S") }, label = "Search", dot = true)
            WerewolfBottomNavItem(destination = "inbox", icon = { WerewolfText("I") }, activeIcon = { WerewolfText("I") }, label = "Inbox", count = 3)
        }
    }
}

// werewolf:gallery=list
@Composable
private fun ListGallery() {
    val theme = LocalWerewolf.current
    var picked by remember { mutableStateOf(setOf<String>()) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("List")
        WerewolfList(label = "Account", variant = WerewolfListVariant.Grouped) {
            WerewolfListItem(title = { WerewolfText("Profile") }, onClick = {}, chevron = true, supporting = { WerewolfText("Name, photo and email") })
            WerewolfListItem(title = { WerewolfText("Billing") }, onClick = {}, chevron = true, supporting = { WerewolfText("Plan and invoices") })
            WerewolfListItem(title = { WerewolfText("Language") }, trailing = { WerewolfText("English") })
        }
        WerewolfList(label = "Customers", variant = WerewolfListVariant.Cards) {
            WerewolfListItem(
                title = { WerewolfText("Acme Inc") },
                onClick = {},
                selected = true,
                chevron = true,
                supporting = { WerewolfText("Pro plan, $1,240 MRR") },
                trailing = { WerewolfBadge(variant = WerewolfBadgeVariant.Success) { WerewolfText("Active") } },
                trailingActions = listOf(WerewolfListAction(label = "Delete", onClick = {}, tone = WerewolfListActionTone.Danger) { WerewolfText("x") }),
            )
            WerewolfListItem(title = { WerewolfText("Globex") }, onClick = {}, supporting = { WerewolfText("Team plan, $890 MRR") })
            WerewolfListItem(title = { WerewolfText("Disabled row") }, supporting = { WerewolfText("Off") }, enabled = false)
        }
        WerewolfList(label = "Pick customers", selectionMode = true) {
            for (name in listOf("Acme Inc", "Globex")) {
                WerewolfListItem(
                    title = { WerewolfText(name) },
                    selected = name in picked,
                    onSelectedChange = { on -> picked = if (on) picked + name else picked - name },
                )
            }
        }
    }
}

// werewolf:gallery=select
@Composable
private fun SelectGallery() {
    val theme = LocalWerewolf.current
    var role by remember { mutableStateOf("editor") }
    val roles = listOf(
        WerewolfSelectOption("viewer", "Viewer"),
        WerewolfSelectOption("editor", "Editor"),
        WerewolfSelectOption("admin", "Admin"),
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Select")
        WerewolfSelect(options = roles, sheetTitle = "Role", value = role, onValueChange = { role = it }, placeholder = "Choose a role")
        WerewolfSelect(options = roles, sheetTitle = "Role", placeholder = "Choose a role", invalid = true)
        WerewolfSelect(options = roles, sheetTitle = "Role", value = role, onValueChange = { role = it }, size = WerewolfSelectSize.Sm)
        WerewolfSelect(options = roles, sheetTitle = "Role", value = role, onValueChange = { role = it }, size = WerewolfSelectSize.Md)
        WerewolfSelect(options = roles, sheetTitle = "Role", value = role, onValueChange = { role = it }, size = WerewolfSelectSize.Lg)
        WerewolfSelect(options = roles, sheetTitle = "Role", value = role, onValueChange = { role = it }, size = WerewolfSelectSize.Xl)
        WerewolfSelect(options = roles, sheetTitle = "Role", value = "viewer", enabled = false)
    }
}

// werewolf:gallery=combobox
@Composable
private fun ComboboxGallery() {
    val theme = LocalWerewolf.current
    var country by remember { mutableStateOf("vn") }
    val countries = listOf(
        WerewolfComboboxOption("de", "Germany"),
        WerewolfComboboxOption("jp", "Japan"),
        WerewolfComboboxOption("vn", "Vietnam"),
        WerewolfComboboxOption("us", "United States", disabled = true),
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Combobox")
        WerewolfCombobox(options = countries, sheetTitle = "Country", emptyText = "No country found.", value = country, onValueChange = { country = it }, placeholder = "Search countries")
        WerewolfCombobox(options = countries, sheetTitle = "Country", emptyText = "No country found.", placeholder = "Search countries", invalid = true)
        WerewolfCombobox(options = countries, sheetTitle = "Country", emptyText = "No country found.", value = country, onValueChange = { country = it }, size = WerewolfComboboxSize.Sm)
        WerewolfCombobox(options = countries, sheetTitle = "Country", emptyText = "No country found.", value = country, onValueChange = { country = it }, size = WerewolfComboboxSize.Md)
        WerewolfCombobox(options = countries, sheetTitle = "Country", emptyText = "No country found.", value = country, onValueChange = { country = it }, size = WerewolfComboboxSize.Lg)
        WerewolfCombobox(options = countries, sheetTitle = "Country", emptyText = "No country found.", value = country, onValueChange = { country = it }, size = WerewolfComboboxSize.Xl)
        WerewolfCombobox(options = countries, sheetTitle = "Country", emptyText = "No country found.", value = "vn", enabled = false)
    }
}

// werewolf:gallery=date-picker
@Composable
private fun DatePickerGallery() {
    val theme = LocalWerewolf.current
    var single by remember { mutableStateOf<WerewolfDatePickerValue?>(WerewolfDatePickerValue.Single("2026-11-19")) }
    var range by remember { mutableStateOf<WerewolfDatePickerValue?>(WerewolfDatePickerValue.Range(from = "2026-11-05", to = "2026-11-10")) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("DatePicker")
        WerewolfDatePicker(sheetTitle = "Start date", value = single, onValueChange = { single = it })
        WerewolfDatePicker(sheetTitle = "Booking dates", mode = WerewolfCalendarMode.Range, value = range, onValueChange = { range = it }, placeholder = "Check-in to check-out")
        WerewolfDatePicker(sheetTitle = "Start date", placeholder = "Pick a date", invalid = true)
        WerewolfDatePicker(sheetTitle = "Start date", value = single, onValueChange = { single = it }, size = WerewolfDatePickerSize.Sm)
        WerewolfDatePicker(sheetTitle = "Start date", value = single, onValueChange = { single = it }, size = WerewolfDatePickerSize.Md)
        WerewolfDatePicker(sheetTitle = "Start date", value = single, onValueChange = { single = it }, size = WerewolfDatePickerSize.Lg)
        WerewolfDatePicker(sheetTitle = "Start date", value = single, onValueChange = { single = it }, size = WerewolfDatePickerSize.Xl)
        WerewolfDatePicker(sheetTitle = "Start date", value = WerewolfDatePickerValue.Single("2026-11-19"), enabled = false)
    }
}

// werewolf:gallery=time-picker
@Composable
private fun TimePickerGallery() {
    val theme = LocalWerewolf.current
    var time by remember { mutableStateOf<String?>("09:30") }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("TimePicker")
        WerewolfTimePicker(sheetTitle = "Check-in time", value = time, onValueChange = { time = it })
        WerewolfTimePicker(sheetTitle = "Check-in time", placeholder = "Pick a time", invalid = true)
        WerewolfTimePicker(sheetTitle = "Check-in time", value = time, onValueChange = { time = it }, minuteStep = WerewolfTimePickerMinuteStep.Fifteen, size = WerewolfTimePickerSize.Sm)
        WerewolfTimePicker(sheetTitle = "Check-in time", value = time, onValueChange = { time = it }, size = WerewolfTimePickerSize.Md)
        WerewolfTimePicker(sheetTitle = "Check-in time", value = time, onValueChange = { time = it }, size = WerewolfTimePickerSize.Lg)
        WerewolfTimePicker(sheetTitle = "Check-in time", value = time, onValueChange = { time = it }, size = WerewolfTimePickerSize.Xl)
        WerewolfTimePicker(sheetTitle = "Check-in time", value = "09:30", enabled = false)
    }
}

// werewolf:gallery=sheet
@Composable
private fun SheetGallery() {
    val theme = LocalWerewolf.current
    var opened by remember { mutableStateOf<WerewolfSheetSize?>(null) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Sheet")
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfButton(onClick = { opened = WerewolfSheetSize.Sm }, variant = WerewolfButtonVariant.Secondary) { WerewolfText("Small") }
            WerewolfButton(onClick = { opened = WerewolfSheetSize.Md }, variant = WerewolfButtonVariant.Secondary) { WerewolfText("Medium") }
            WerewolfButton(onClick = { opened = WerewolfSheetSize.Lg }, variant = WerewolfButtonVariant.Secondary) { WerewolfText("Large") }
            WerewolfButton(onClick = { opened = WerewolfSheetSize.Full }, variant = WerewolfButtonVariant.Secondary) { WerewolfText("Full") }
        }
        WerewolfSheet(
            open = opened == WerewolfSheetSize.Sm,
            onOpenChange = { if (!it) opened = null },
            title = "Sort projects",
            size = WerewolfSheetSize.Sm,
            description = { WerewolfText("Choose how the list is ordered.") },
            footer = { WerewolfButton(onClick = { opened = null }) { WerewolfText("Done") } },
        ) { WerewolfText("Recently edited") }
        WerewolfSheet(
            open = opened == WerewolfSheetSize.Md,
            onOpenChange = { if (!it) opened = null },
            title = "Edit project",
            size = WerewolfSheetSize.Md,
            description = { WerewolfText("Changes are visible to everyone on your team.") },
            footer = { WerewolfButton(onClick = { opened = null }) { WerewolfText("Save") } },
        ) { WerewolfText("Werewolf") }
        WerewolfSheet(
            open = opened == WerewolfSheetSize.Lg,
            onOpenChange = { if (!it) opened = null },
            title = "Filters",
            size = WerewolfSheetSize.Lg,
        ) { WerewolfText("Status, owner and date") }
        WerewolfSheet(
            open = opened == WerewolfSheetSize.Full,
            onOpenChange = { if (!it) opened = null },
            title = "Details",
            size = WerewolfSheetSize.Full,
            swipeToDismiss = false,
            footer = { WerewolfButton(onClick = { opened = null }) { WerewolfText("Close") } },
        ) { WerewolfText("The whole screen") }
    }
}

// werewolf:gallery=toast
@Composable
private fun ToastGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Toast")
        for (variant in listOf(WerewolfToastVariant.Default, WerewolfToastVariant.Success, WerewolfToastVariant.Danger, WerewolfToastVariant.Warning, WerewolfToastVariant.Info)) {
            WerewolfToast(variant = variant, onDismiss = {}) { WerewolfText("Changes saved") }
        }
        WerewolfToast(description = { WerewolfText("It moved to History.") }, action = { WerewolfText("Undo") }, onDismiss = {}) { WerewolfText("Project archived") }
        WerewolfToast(dismissible = false) { WerewolfText("Link copied") }
    }
}

// werewolf:gallery=avatar-stack
@Composable
private fun AvatarStackGallery() {
    val theme = LocalWerewolf.current
    var opened by remember { mutableStateOf(false) }
    val people = listOf(
        "LT" to WerewolfAvatarColor.Blue,
        "AP" to WerewolfAvatarColor.Green,
        "MK" to WerewolfAvatarColor.Purple,
        "BN" to WerewolfAvatarColor.Orange,
        "HV" to WerewolfAvatarColor.Teal,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("AvatarStack")
        WerewolfAvatarStack(count = 3, label = "Linh, An and Minh") { index ->
            WerewolfAvatar(alt = "", color = people[index].second) { WerewolfText(people[index].first) }
        }
        WerewolfAvatarStack(count = 5, label = "Linh, An, Minh and 2 others", max = 3, size = WerewolfAvatarStackSize.Md) { index ->
            WerewolfAvatar(alt = "", color = people[index].second, size = WerewolfAvatarSize.Md) { WerewolfText(people[index].first) }
        }
        WerewolfAvatarStack(count = 5, label = "Linh, An and 3 others", max = 2, size = WerewolfAvatarStackSize.Sm) { index ->
            WerewolfAvatar(alt = "", color = people[index].second, size = WerewolfAvatarSize.Sm) { WerewolfText(people[index].first) }
        }
        WerewolfAvatarStack(count = 5, label = "Linh, An, Minh, Bao and 1 other", max = 4, size = WerewolfAvatarStackSize.Lg) { index ->
            WerewolfAvatar(alt = "", color = people[index].second, size = WerewolfAvatarSize.Lg) { WerewolfText(people[index].first) }
        }
        WerewolfAvatarStack(count = 5, label = "5 people on this file", onClick = { opened = !opened }) { index ->
            WerewolfAvatar(alt = "", color = people[index].second) { WerewolfText(people[index].first) }
        }
        WerewolfText(if (opened) "The list of people is open" else "Press the stack to open the list")
    }
}

// werewolf:gallery=group-avatar
@Composable
private fun GroupAvatarGallery() {
    val theme = LocalWerewolf.current
    val people = listOf(
        "L" to WerewolfAvatarColor.Blue,
        "A" to WerewolfAvatarColor.Green,
        "M" to WerewolfAvatarColor.Purple,
        "B" to WerewolfAvatarColor.Orange,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("GroupAvatar")
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
            WerewolfGroupAvatar(count = 1, alt = "Linh", size = WerewolfGroupAvatarSize.Md) { index ->
                WerewolfAvatar(alt = "", color = people[index].second) { WerewolfText(people[index].first) }
            }
            WerewolfGroupAvatar(count = 2, alt = "Linh and An", size = WerewolfGroupAvatarSize.Md) { index ->
                WerewolfAvatar(alt = "", color = people[index].second) { WerewolfText(people[index].first) }
            }
            WerewolfGroupAvatar(count = 3, alt = "Launch crew", size = WerewolfGroupAvatarSize.Md) { index ->
                WerewolfAvatar(alt = "", color = people[index].second) { WerewolfText(people[index].first) }
            }
            WerewolfGroupAvatar(count = 4, alt = "Design team", size = WerewolfGroupAvatarSize.Md) { index ->
                WerewolfAvatar(alt = "", color = people[index].second) { WerewolfText(people[index].first) }
            }
            WerewolfGroupAvatar(count = 6, alt = "Company", size = WerewolfGroupAvatarSize.Lg) { index ->
                WerewolfAvatar(alt = "", color = people[index].second) { WerewolfText(people[index].first) }
            }
            WerewolfGroupAvatar(count = 6, alt = "Small group", size = WerewolfGroupAvatarSize.Sm) { index ->
                WerewolfAvatar(alt = "", color = people[index].second, size = WerewolfAvatarSize.Sm) { }
            }
        }
    }
}

// werewolf:gallery=timeline
@Composable
private fun TimelineGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Timeline")
        WerewolfTimeline(label = "Order history", size = WerewolfTimelineSize.Md) {
            WerewolfTimelineItem(description = { WerewolfText("Left at the front desk.") }, status = WerewolfTimelineItemStatus.Success, time = { WerewolfText("Oct 24") }) { WerewolfText("Delivered") }
            WerewolfTimelineItem(description = { WerewolfText("Weather on the route.") }, status = WerewolfTimelineItemStatus.Warning, time = { WerewolfText("Oct 23") }) { WerewolfText("Delivery delayed") }
            WerewolfTimelineItem(status = WerewolfTimelineItemStatus.Danger, time = { WerewolfText("Oct 22") }) { WerewolfText("Payment retried") }
            WerewolfTimelineItem(time = { WerewolfText("Oct 21") }) { WerewolfText("Shipped") }
            WerewolfTimelineItem(last = true, status = WerewolfTimelineItemStatus.Info, statusLabel = "queued", time = { WerewolfText("Oct 20") }) { WerewolfText("Order placed") }
        }
        WerewolfTimeline(label = "Agent run", size = WerewolfTimelineSize.Lg) {
            WerewolfTimelineItem(icon = { WerewolfText("*") }, status = WerewolfTimelineItemStatus.Success, time = { WerewolfText("10:42") }) { WerewolfText("Searched the docs") }
            WerewolfTimelineItem(content = { WerewolfText("Retry") }, icon = { WerewolfText("x") }, last = true, status = WerewolfTimelineItemStatus.Danger, time = { WerewolfText("10:43") }) { WerewolfText("Deploy") }
        }
        WerewolfTimeline(label = "Activity", size = WerewolfTimelineSize.Sm) {
            WerewolfTimelineItem(avatar = { WerewolfAvatar(alt = "", color = WerewolfAvatarColor.Blue, size = WerewolfAvatarSize.Sm) { WerewolfText("LT") } }, time = { WerewolfText("2 hours ago") }) { WerewolfText("Linh commented") }
            WerewolfTimelineItem(avatar = { WerewolfAvatar(alt = "", color = WerewolfAvatarColor.Green, size = WerewolfAvatarSize.Sm) { WerewolfText("AP") } }, last = true, time = { WerewolfText("Yesterday") }) { WerewolfText("An opened the pull request") }
        }
    }
}

// werewolf:gallery=stepper
@Composable
private fun StepperGallery() {
    val theme = LocalWerewolf.current
    var step by remember { mutableStateOf(1) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Stepper")
        WerewolfStepper(label = "Checkout", orientation = WerewolfStepperOrientation.Horizontal, size = WerewolfStepperSize.Md) {
            WerewolfStepperItem(status = WerewolfStepperItemStatus.Completed, previousStep = WerewolfStepperItemPreviousStep.None, onClick = { step = 0 }) { WerewolfText("Cart") }
            WerewolfStepperItem(status = WerewolfStepperItemStatus.Current, number = "2", previousStep = WerewolfStepperItemPreviousStep.Completed) { WerewolfText("Shipping") }
            WerewolfStepperItem(status = WerewolfStepperItemStatus.Upcoming, number = "3", previousStep = WerewolfStepperItemPreviousStep.Incomplete, last = true) { WerewolfText("Pay") }
        }
        WerewolfStepper(label = "Setup", orientation = WerewolfStepperOrientation.Vertical, size = WerewolfStepperSize.Lg) {
            WerewolfStepperItem(status = WerewolfStepperItemStatus.Completed, onClick = { step = 0 }) { WerewolfText("Account") }
            WerewolfStepperItem(status = WerewolfStepperItemStatus.Error, description = { WerewolfText("Check card details.") }) { WerewolfText("Billing") }
            WerewolfStepperItem(status = WerewolfStepperItemStatus.Upcoming, number = "3", last = true) { WerewolfText("Launch") }
        }
        WerewolfStepper(label = "Order", orientation = WerewolfStepperOrientation.Horizontal, size = WerewolfStepperSize.Sm) {
            WerewolfStepperItem(status = WerewolfStepperItemStatus.Completed, previousStep = WerewolfStepperItemPreviousStep.None) { WerewolfText("Placed") }
            WerewolfStepperItem(status = WerewolfStepperItemStatus.Current, previousStep = WerewolfStepperItemPreviousStep.Completed, last = true, icon = { WerewolfText("*") }) { WerewolfText("Shipped") }
        }
        WerewolfText("Step ${step + 1}")
    }
}

// werewolf:gallery=accordion
@Composable
private fun AccordionGallery() {
    val theme = LocalWerewolf.current
    var openSection by remember { mutableStateOf("refunds") }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Accordion")
        WerewolfAccordion(value = openSection, onValueChange = { openSection = it }) {
            WerewolfAccordionItem(value = "refunds", title = "Can I get a refund?") {
                WerewolfText("Yes, within 14 days of your purchase.")
            }
            WerewolfAccordionItem(value = "seats", title = "Can I add more people later?") {
                WerewolfText("Add or remove seats at any time from Billing.")
            }
            WerewolfAccordionItem(value = "sms", title = "Text messages", enabled = false) {
                WerewolfText("Not available on your plan.")
            }
        }
        WerewolfAccordion(defaultValue = "billing", collapsible = false) {
            WerewolfAccordionItem(value = "billing", title = "Billing cycle") {
                WerewolfText("Monthly or annual.")
            }
            WerewolfAccordionItem(value = "invoices", title = "Invoices") {
                WerewolfText("Emailed on the first of each month.")
            }
        }
    }
}

// werewolf:gallery=checklist
@Composable
private fun ChecklistGallery() {
    val theme = LocalWerewolf.current
    var photoDone by remember { mutableStateOf(true) }
    var teamDone by remember { mutableStateOf(false) }
    val done = (if (photoDone) 1 else 0) + (if (teamDone) 1 else 0)
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Checklist")
        WerewolfChecklist(
            title = { BasicText("Set up your workspace") },
            description = "Finish these to get the most out of your dashboard.",
            progressLabel = "$done of 2 done",
            completedCount = done,
            totalCount = 2,
        ) {
            WerewolfChecklistItem(
                first = true,
                checked = photoDone,
                onCheckedChange = { photoDone = it },
                itemDescription = "Helps your team recognize you.",
            ) {
                BasicText("Add a profile photo")
            }
            WerewolfChecklistItem(
                checked = teamDone,
                onCheckedChange = { teamDone = it },
            ) {
                BasicText("Invite your team")
            }
        }
        WerewolfChecklist(
            title = { BasicText("Read only") },
            progressLabel = "1 of 2 done",
            completedCount = 1,
            totalCount = 2,
            readOnly = true,
        ) {
            WerewolfChecklistItem(first = true, checked = true) {
                BasicText("Connect billing")
            }
            WerewolfChecklistItem(
                checked = false,
                action = {
                    WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Secondary, onClick = {}) {
                        BasicText("Upload")
                    }
                },
            ) {
                BasicText("Upload logo")
            }
        }
    }
}

// werewolf:gallery=otp-input
@Composable
private fun OtpInputGallery() {
    val theme = LocalWerewolf.current
    var code by remember { mutableStateOf("12") }
    var splitCode by remember { mutableStateOf("A1B2") }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("OtpInput")
        WerewolfOtpInput(
            value = code,
            onValueChange = { code = it },
            onComplete = { },
            variant = WerewolfOtpInputVariant.Joined,
            size = WerewolfOtpInputSize.Lg,
        )
        WerewolfOtpInput(
            value = splitCode,
            onValueChange = { splitCode = it },
            length = 8,
            variant = WerewolfOtpInputVariant.Split,
            pattern = WerewolfOtpInputPattern.Alphanumeric,
            size = WerewolfOtpInputSize.Md,
        )
        WerewolfOtpInput(value = "123456", onValueChange = { }, invalid = true)
        WerewolfOtpInput(value = "12", onValueChange = { }, length = 4, size = WerewolfOtpInputSize.Xl, enabled = false)
    }
}

// werewolf:gallery=code-block
@Composable
private fun CodeBlockGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("CodeBlock")
        WerewolfCodeBlock(
            code = "val theme = werewolfTokens()\nprintln(theme.colorAccent)",
            language = "kotlin",
            filename = "Theme.kt",
            variant = WerewolfCodeBlockVariant.Default,
            size = WerewolfCodeBlockSize.Md,
        )
        WerewolfCodeBlock(
            code = "border-radius: var(--radius-container);\nborder-width: var(--border-width);",
            language = "css",
            filename = "tokens.css",
            variant = WerewolfCodeBlockVariant.Surface,
            size = WerewolfCodeBlockSize.Sm,
            showLineNumbers = true,
            startLine = 42,
        )
        WerewolfCodeBlock(
            code = "npx werewolf-ui add code-block",
            variant = WerewolfCodeBlockVariant.Plain,
            size = WerewolfCodeBlockSize.Lg,
            showCopyButton = true,
        )
    }
}

// werewolf:gallery=tooltip
@Composable
private fun TooltipGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Tooltip")
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
            WerewolfTooltip(content = "Copy link") {
                WerewolfButton(
                    onClick = { },
                    variant = WerewolfButtonVariant.Secondary,
                    iconOnly = true,
                    accessibilityLabel = "Copy link",
                ) {
                    WerewolfText("Copy")
                }
            }
            WerewolfTooltip(content = "6 October 2026, 14:32", side = WerewolfOverlaySide.Bottom) {
                WerewolfButton(
                    onClick = { },
                    variant = WerewolfButtonVariant.Ghost,
                    size = WerewolfButtonSize.Sm,
                ) {
                    WerewolfText("Edited 2 hours ago")
                }
            }
        }
    }
}

// werewolf:gallery=popover
@Composable
private fun PopoverGallery() {
    val theme = LocalWerewolf.current
    var sharing by remember { mutableStateOf(false) }
    var filtering by remember { mutableStateOf(false) }
    var link by remember { mutableStateOf("https://example.com/p/42") }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Popover")
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfPopover(
                open = sharing,
                onOpenChange = { sharing = it },
                trigger = {
                    WerewolfButton(onClick = { sharing = true }, variant = WerewolfButtonVariant.Secondary) { WerewolfText("Share") }
                },
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                    WerewolfText("Share this project")
                    WerewolfInput(value = link, onValueChange = { link = it }, placeholder = "Link")
                    WerewolfButton(onClick = { sharing = false }) { WerewolfText("Done") }
                }
            }
            WerewolfPopover(
                open = filtering,
                onOpenChange = { filtering = it },
                align = WerewolfOverlayAlign.End,
                modal = true,
                side = WerewolfOverlaySide.Top,
                trigger = {
                    WerewolfButton(onClick = { filtering = true }, variant = WerewolfButtonVariant.Secondary) { WerewolfText("Filters") }
                },
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                    WerewolfText("Filter projects")
                    WerewolfButton(onClick = { filtering = false }, variant = WerewolfButtonVariant.Secondary) { WerewolfText("Apply") }
                }
            }
        }
    }
}

// werewolf:gallery=dropdown-menu
@Composable
private fun DropdownMenuGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("DropdownMenu")
        WerewolfDropdownMenu(
            sections = listOf(
                WerewolfMenuSection(
                    title = "Project",
                    items = listOf(
                        WerewolfMenuItem(id = "rename", label = "Rename") {},
                        WerewolfMenuItem(id = "move", label = "Move", disabled = true) {},
                    ),
                ),
                WerewolfMenuSection(
                    items = listOf(
                        WerewolfMenuItem(id = "delete", label = "Delete project", destructive = true) {},
                    ),
                ),
            ),
        ) {
            WerewolfButton(variant = WerewolfButtonVariant.Secondary, onClick = {}) {
                BasicText("Options")
            }
        }
    }
}

// werewolf:gallery=context-menu
@Composable
private fun ContextMenuGallery() {
    val theme = LocalWerewolf.current
    val sections = listOf(
        WerewolfMenuSection(
            title = "File",
            items = listOf(
                WerewolfMenuItem(id = "rename", label = "Rename", onSelect = {}),
                WerewolfMenuItem(id = "duplicate", label = "Duplicate", disabled = true, onSelect = {}),
            ),
        ),
        WerewolfMenuSection(
            items = listOf(
                WerewolfMenuItem(id = "delete", label = "Delete", destructive = true, onSelect = {}),
            ),
        ),
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("ContextMenu")
        WerewolfContextMenu(sections = sections) {
            WerewolfCard {
                WerewolfText("report.pdf")
            }
        }
        WerewolfContextMenu(sections = sections, disabled = true) {
            WerewolfCard {
                WerewolfText("locked.pdf")
            }
        }
    }
}

// werewolf:gallery=slider
@Composable
private fun SliderGallery() {
    val theme = LocalWerewolf.current
    var volume by remember { mutableStateOf(60f) }
    var committed by remember { mutableStateOf(40f) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingLg)) {
        GalleryHeading("Slider")
        WerewolfSlider(label = "Volume", value = volume, onValueChange = { volume = it }, variant = WerewolfSliderVariant.Default)
        WerewolfSlider(label = "Brightness", defaultValue = committed, onValueCommit = { committed = it })
        WerewolfSlider(label = "Zoom", defaultValue = 50f, step = 25f, variant = WerewolfSliderVariant.Steps)
        WerewolfSlider(label = "Zoom without a haptic", defaultValue = 50f, step = 25f, variant = WerewolfSliderVariant.Steps, haptics = false)
        WerewolfSlider(label = "Disabled", defaultValue = 30f, enabled = false)
    }
}

// werewolf:gallery=calendar
@Composable
private fun CalendarGallery() {
    val theme = LocalWerewolf.current
    var single by remember { mutableStateOf<WerewolfDatePickerValue?>(WerewolfDatePickerValue.Single("2026-11-19")) }
    var range by remember { mutableStateOf<WerewolfDatePickerValue?>(WerewolfDatePickerValue.Range(from = "2026-11-05", to = "2026-11-10")) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingLg)) {
        GalleryHeading("Calendar")
        WerewolfCalendar(
            mode = WerewolfCalendarMode.Single,
            value = single,
            onValueChange = { single = it },
        )
        WerewolfCalendar(
            mode = WerewolfCalendarMode.Range,
            value = range,
            onValueChange = { range = it },
            weekStartsOn = 1,
        )
        WerewolfCalendar(
            minDate = "2026-11-01",
            maxDate = "2026-11-30",
            enabled = false,
        )
    }
}

// werewolf:gallery=table
private data class TableGalleryCustomer(val id: String, val name: String, val detail: String, val mrr: String, val status: String)

@Composable
private fun TableGallery() {
    val theme = LocalWerewolf.current
    var query by remember { mutableStateOf("") }
    var onlyActive by remember { mutableStateOf(false) }
    var showFilters by remember { mutableStateOf(false) }
    var pending by remember { mutableStateOf(false) }
    var picking by remember { mutableStateOf(false) }
    var picked by remember { mutableStateOf(setOf<String>()) }
    var opened by remember { mutableStateOf<TableGalleryCustomer?>(null) }
    val customers = listOf(
        TableGalleryCustomer("acme", "Acme Inc", "Pro plan, renews 12 Dec", "$1,240", "Active"),
        TableGalleryCustomer("globex", "Globex", "Team plan, renews 3 Jan", "$890", "Overdue"),
        TableGalleryCustomer("initech", "Initech", "Team plan, trial ends in 4 days", "$0", "Trial"),
        TableGalleryCustomer("umbrella", "Umbrella", "Pro plan, renews 30 Nov", "$2,100", "Active"),
        TableGalleryCustomer("hooli", "Hooli", "Pro plan, renews 8 Dec", "$640", "Active"),
    )
    val visible = customers.filter { customer ->
        (query.isEmpty() || customer.name.contains(query, ignoreCase = true)) && (!onlyActive || customer.status == "Active")
    }
    fun sectionsFor(customer: TableGalleryCustomer) = listOf(
        WerewolfMenuSection(
            items = listOf(
                WerewolfMenuItem(id = "open", label = "Open", onSelect = { opened = customer }),
                WerewolfMenuItem(id = "select", label = "Select", onSelect = { picking = true; picked = picked + customer.id }),
            ),
        ),
        WerewolfMenuSection(
            items = listOf(
                WerewolfMenuItem(id = "delete", label = "Delete", destructive = true, onSelect = {}),
            ),
        ),
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Table")
        WerewolfInput(
            onValueChange = { query = it },
            placeholder = "Search customers",
            value = query,
            size = WerewolfInputSize.Sm,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfButton(onClick = { showFilters = true }, size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Secondary) { WerewolfText("Filters") }
            WerewolfButton(onClick = { picking = !picking; picked = emptySet() }, size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Secondary) { WerewolfText(if (picking) "Done" else "Select") }
            WerewolfButton(onClick = { pending = !pending }, size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost) { WerewolfText(if (pending) "Stop loading" else "Reload") }
        }
        WerewolfTable(
            label = "Customers",
            modifier = Modifier.height(theme.sizePanelSm),
            pending = pending,
            isEmpty = visible.isEmpty(),
            selectionMode = picking,
            selectionBar = {
                WerewolfText("${picked.size} selected")
                WerewolfButton(onClick = { picked = visible.map { it.id }.toSet() }, size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Secondary) { WerewolfText("Select all") }
                WerewolfButton(onClick = { picked = emptySet() }, size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost) { WerewolfText("Clear") }
            },
            empty = {
                WerewolfEmptyState(
                    action = {
                        WerewolfButton(onClick = { query = ""; onlyActive = false }, size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Secondary) { WerewolfText("Clear filters") }
                    },
                    description = { WerewolfText("Try another search.") },
                ) { WerewolfText("No customers found") }
            },
        ) {
            WerewolfList(label = "Customers", variant = WerewolfListVariant.Cards, selectionMode = picking) {
                visible.forEach { customer ->
                    WerewolfContextMenu(sections = sectionsFor(customer)) {
                        WerewolfListItem(
                            title = { WerewolfText(customer.name) },
                            onClick = { opened = customer },
                            selected = customer.id in picked,
                            onSelectedChange = { on -> picked = if (on) picked + customer.id else picked - customer.id },
                            chevron = true,
                            supporting = { WerewolfText(customer.detail) },
                            trailing = {
                                Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                                    WerewolfText(customer.mrr)
                                    WerewolfBadge(
                                        variant = when (customer.status) {
                                            "Active" -> WerewolfBadgeVariant.Success
                                            "Overdue" -> WerewolfBadgeVariant.Destructive
                                            else -> WerewolfBadgeVariant.Warning
                                        },
                                    ) { WerewolfText(customer.status) }
                                    WerewolfDropdownMenu(sections = sectionsFor(customer)) {
                                        WerewolfButton(onClick = {}, iconOnly = true, accessibilityLabel = "More for ${customer.name}", shape = WerewolfButtonShape.Circle, size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost) {
                                            WerewolfText("...")
                                        }
                                    }
                                }
                            },
                        )
                    }
                }
            }
        }
        WerewolfSheet(
            open = showFilters,
            onOpenChange = { showFilters = it },
            title = "Filters",
            size = WerewolfSheetSize.Sm,
            footer = { WerewolfButton(onClick = { showFilters = false }) { WerewolfText("Done") } },
        ) {
            WerewolfSwitch(checked = onlyActive, onCheckedChange = { onlyActive = it }, label = { WerewolfText("Active customers only") })
        }
        WerewolfSheet(
            open = opened != null,
            onOpenChange = { if (!it) opened = null },
            title = opened?.name ?: "Customer",
            size = WerewolfSheetSize.Md,
            description = { WerewolfText(opened?.detail ?: "") },
        ) {
            WerewolfText("${opened?.status ?: ""}, ${opened?.mrr ?: ""} a month")
        }
    }
}

// werewolf:gallery=carousel
@Composable
private fun CarouselGallery() {
    val theme = LocalWerewolf.current
    var index by remember { mutableIntStateOf(0) }
    val slides = listOf("Coast", "Ridge", "Lake", "Cabin")
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Carousel")
        WerewolfCarousel(
            count = slides.size,
            label = "Places",
            index = index,
            onIndexChange = { index = it },
        ) { slideIndex ->
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(theme.sizePanelSm)
                    .background(theme.colorBackgroundRaised),
                contentAlignment = Alignment.Center,
            ) {
                WerewolfText(slides[slideIndex])
            }
        }
        WerewolfCarousel(
            count = 3,
            label = "Looping places",
            loop = true,
        ) { slideIndex ->
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(theme.sizePanelSm)
                    .background(theme.colorBackgroundSurface),
                contentAlignment = Alignment.Center,
            ) {
                WerewolfText(slides[slideIndex])
            }
        }
        WerewolfText("Slide ${index + 1} of ${slides.size}")
    }
}

// werewolf:gallery=image
@Composable
private fun ImageGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Image")
        WerewolfImage(alt = "Waves breaking against coastal rocks at dusk", ratio = WerewolfImageRatio.Ratio16x9) {
            Box(modifier = Modifier.fillMaxSize().background(theme.colorAccentMuted))
        }
        WerewolfImage(
            alt = "Handmade ceramics",
            modifier = Modifier.width(theme.spacing5xl),
            radius = WerewolfImageRadius.Full,
            ratio = WerewolfImageRatio.Ratio1x1,
        ) {
            Box(modifier = Modifier.fillMaxSize().background(theme.colorBackgroundBlue))
        }
    }
}

// werewolf:gallery=rating
@Composable
private fun RatingGallery() {
    val theme = LocalWerewolf.current
    var rating by remember { mutableStateOf(3) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Rating")
        WerewolfRating(value = rating, onValueChange = { rating = it }, size = WerewolfRatingSize.Sm, label = "Small rating")
        WerewolfRating(value = rating, onValueChange = { rating = it }, size = WerewolfRatingSize.Md, label = "Your rating")
        WerewolfRating(value = 4, size = WerewolfRatingSize.Lg, readOnly = true)
    }
}

// werewolf:gallery=color-picker
@Composable
private fun ColorPickerGallery() {
    val theme = LocalWerewolf.current
    var accent by remember { mutableStateOf("#7c5cff") }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("ColorPicker")
        WerewolfColorPicker(
            label = "Accent color",
            value = accent,
            onValueChange = { accent = it },
            variant = WerewolfColorPickerVariant.Input,
            size = WerewolfColorPickerSize.Sm,
        )
        WerewolfColorPicker(
            label = "Medium color",
            value = accent,
            onValueChange = { accent = it },
            variant = WerewolfColorPickerVariant.Swatch,
            size = WerewolfColorPickerSize.Md,
        )
        WerewolfColorPicker(
            label = "Large color",
            value = accent,
            onValueChange = { accent = it },
            variant = WerewolfColorPickerVariant.Input,
            size = WerewolfColorPickerSize.Lg,
        )
        WerewolfColorPicker(
            label = "XL color",
            value = accent,
            onValueChange = { accent = it },
            variant = WerewolfColorPickerVariant.Swatch,
            size = WerewolfColorPickerSize.Xl,
        )
        WerewolfColorPicker(
            label = "Inline color",
            value = accent,
            onValueChange = { accent = it },
            variant = WerewolfColorPickerVariant.Inline,
            swatches = listOf("#d93a3a", "#2a9d5c", "#7c5cff"),
        )
    }
}

// werewolf:gallery=tokenizer
@Composable
private fun TokenizerGallery() {
    val theme = LocalWerewolf.current
    var tags by remember { mutableStateOf(listOf("design", "tokens")) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Tokenizer")
        WerewolfTokenizer(
            label = "Small tags",
            value = tags,
            onValueChange = { tags = it },
            placeholder = "Add a tag",
            size = WerewolfTokenizerSize.Sm,
        )
        WerewolfTokenizer(
            label = "Tags",
            value = tags,
            onValueChange = { tags = it },
            placeholder = "Add a tag",
            size = WerewolfTokenizerSize.Md,
        )
        WerewolfTokenizer(
            label = "Large tags",
            value = tags,
            onValueChange = { tags = it },
            placeholder = "Add a tag",
            size = WerewolfTokenizerSize.Lg,
        )
        WerewolfTokenizer(
            label = "XL tags",
            value = tags,
            onValueChange = { tags = it },
            placeholder = "Add a tag",
            size = WerewolfTokenizerSize.Xl,
        )
    }
}

// werewolf:gallery=breadcrumb
@Composable
private fun BreadcrumbGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Breadcrumb")
        WerewolfBreadcrumb(
            items = listOf(
                WerewolfBreadcrumbItem("Projects", onClick = {}),
                WerewolfBreadcrumbItem("Werewolf", onClick = {}),
                WerewolfBreadcrumbItem("Settings"),
            ),
        )
    }
}

// werewolf:gallery=pagination
@Composable
private fun PaginationGallery() {
    val theme = LocalWerewolf.current
    var page by remember { mutableStateOf(4) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Pagination")
        WerewolfPagination(
            page = page,
            pageCount = 10,
            onPageChange = { page = it },
        )
    }
}

// werewolf:gallery=sortable-list
@Composable
private fun SortableListGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("SortableList")
        WerewolfSortableList(
            label = "Dashboard widgets",
            items = listOf(
                WerewolfSortableItem("revenue", "Revenue"),
                WerewolfSortableItem("signups", "Sign-ups"),
                WerewolfSortableItem("churn", "Churn", disabled = true),
            ),
            size = WerewolfSortableListSize.Md,
        )
        WerewolfSortableList(
            label = "Compact widgets",
            items = listOf(
                WerewolfSortableItem("a", "Alpha"),
                WerewolfSortableItem("b", "Beta"),
            ),
            size = WerewolfSortableListSize.Sm,
        )
    }
}

// werewolf:gallery=chart
@Composable
private fun ChartGallery() {
    val theme = LocalWerewolf.current
    val rows = listOf(
        WerewolfChartRow("mon", "Mon", values = mapOf("views" to 120.0, "visits" to 84.0)),
        WerewolfChartRow("tue", "Tue", values = mapOf("views" to 180.0, "visits" to 112.0)),
        WerewolfChartRow("wed", "Wed", values = mapOf("views" to 150.0, "visits" to 96.0)),
        WerewolfChartRow("thu", "Thu", values = mapOf("views" to 210.0, "visits" to 140.0)),
    )
    val series = listOf(
        WerewolfChartSeries("views", "Views"),
        WerewolfChartSeries("visits", "Visits"),
    )
    val parts = listOf(
        WerewolfChartItem("direct", "Direct", 420.0),
        WerewolfChartItem("search", "Search", 310.0),
        WerewolfChartItem("other", "Other", 120.0, role = WerewolfChartItemRole.Other),
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
        GalleryHeading("Chart")
        WerewolfChart(type = WerewolfChartType.Line, label = "Weekly activity", data = WerewolfChartData.Rows(rows, series))
        WerewolfChart(type = WerewolfChartType.Area, label = "Audience over time", data = WerewolfChartData.Rows(rows, series), stack = WerewolfChartStack.Normal)
        WerewolfChart(type = WerewolfChartType.Bar, label = "Grouped activity", data = WerewolfChartData.Rows(rows, series))
        WerewolfChart(type = WerewolfChartType.Sparkline, label = "Views this week", data = WerewolfChartData.Rows(rows, listOf(WerewolfChartSeries("views", "Views"))))
        WerewolfChart(type = WerewolfChartType.Composition, label = "Traffic sources", data = WerewolfChartData.Parts(parts))
        WerewolfChart(type = WerewolfChartType.Donut, label = "Traffic share", data = WerewolfChartData.Parts(parts))
    }
}

// werewolf:gallery=message-bubble
@Composable
private fun MessageBubbleGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("MessageBubble")
        WerewolfMessageBubble(
            variant = WerewolfMessageBubbleVariant.Default,
            author = { WerewolfText("Linh Tran") },
            avatar = { WerewolfAvatar(alt = "", color = WerewolfAvatarColor.Blue) { WerewolfText("LT") } },
            time = { WerewolfText("10:41") },
            forwarded = true,
            reactions = listOf(WerewolfMessageReaction(emoji = "👍", count = 2, reacted = true)),
            onReactionToggle = {},
        ) {
            WerewolfText("Can you send the brief before the call?")
        }
        WerewolfMessageBubble(
            avatar = { WerewolfAvatar(alt = "", color = WerewolfAvatarColor.Blue) { WerewolfText("LT") } },
            grouped = true,
        ) {
            WerewolfText("One question about the timeline.")
        }
        WerewolfMessageBubble(
            side = WerewolfMessageBubbleSide.End,
            variant = WerewolfMessageBubbleVariant.Accent,
            time = { WerewolfText("10:42") },
            status = WerewolfMessageBubbleStatus.Read,
            edited = true,
            pinned = true,
        ) {
            WerewolfText("Sure, sending it now.")
        }
        WerewolfMessageBubble(
            side = WerewolfMessageBubbleSide.End,
            variant = WerewolfMessageBubbleVariant.Accent,
            time = { WerewolfText("10:43") },
            status = WerewolfMessageBubbleStatus.Failed,
            onRetry = {},
        ) {
            WerewolfText("See you at 3.")
        }
        WerewolfMessageBubble(
            variant = WerewolfMessageBubbleVariant.Plain,
            author = { WerewolfText("Assistant") },
        ) {
            WerewolfText("The report covers three regions.")
        }
    }
}

// werewolf:gallery=attachment-preview
@Composable
private fun AttachmentPreviewGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
        GalleryHeading("AttachmentPreview")
        WerewolfAttachmentPreview(name = "brief.pdf", type = "application/pdf", sizeLabel = "482 KB", onRemove = {})
        WerewolfAttachmentPreview(name = "photo.jpg", type = "image/jpeg", progress = 40f, onRemove = {})
        WerewolfAttachmentPreview(name = "recording.mov", type = "video/quicktime", error = "File is larger than 25 MB", onRemove = {})
        WerewolfAttachmentPreview(name = "invoice-0042.pdf", type = "application/pdf", sizeLabel = "96 KB", onClick = {})
    }
}

// werewolf:gallery=conversation-list
@Composable
private fun ConversationListGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("ConversationList")
        WerewolfConversationList(label = "Conversations") {
            WerewolfConversationListItem(
                title = { WerewolfText("Linh Tran") },
                onClick = {},
                active = true,
                avatar = { WerewolfAvatar(alt = "", color = WerewolfAvatarColor.Blue, size = WerewolfAvatarSize.Lg) { WerewolfText("LT") } },
                preview = { WerewolfText("Got it, thanks!") },
                time = { WerewolfText("10:44") },
            )
            WerewolfConversationListItem(
                title = { WerewolfText("Design team") },
                onClick = {},
                avatar = { WerewolfAvatar(alt = "", color = WerewolfAvatarColor.Purple, size = WerewolfAvatarSize.Lg) { WerewolfText("DT") } },
                time = { WerewolfText("09:12") },
                typing = true,
                typingLabel = "Minh is typing",
                unread = 3,
                trailingActions = listOf(WerewolfListAction(label = "Archive", onClick = {}) { WerewolfText("a") }),
            )
            WerewolfConversationListItem(
                title = { WerewolfText("Onboarding email draft") },
                onClick = {},
                preview = { WerewolfText("Here is a shorter version.") },
                time = { WerewolfText("Yesterday") },
                unreadDot = true,
            )
        }
    }
}

// werewolf:gallery=emoji-picker
@Composable
private fun EmojiPickerGallery() {
    val theme = LocalWerewolf.current
    var pickedEmoji by remember { mutableStateOf("👍") }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
        GalleryHeading("EmojiPicker")
        WerewolfEmojiPicker(
            onEmojiSelect = { emoji -> pickedEmoji = emoji },
            frequent = listOf("👍", "❤️", "😂", "🎉", "🙏", "🔥"),
            modifier = Modifier.height(theme.sizeElementXl * 6),
        )
        BasicText(
            text = "Picked: $pickedEmoji",
            style = TextStyle(
                color = theme.colorTextSecondary,
                fontSize = theme.fontSizeSm,
            ),
        )
    }
}

// werewolf:gallery=message-list
@Composable
private fun MessageListGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("MessageList")
        WerewolfMessageList(
            label = "Messages with Linh",
            modifier = Modifier.height(theme.sizeElementXl * 6),
            typing = true,
            typingUsers = listOf(
                WerewolfMessageListTypingUser(
                    name = "Linh",
                    avatar = { WerewolfAvatar(alt = "", color = WerewolfAvatarColor.Blue, size = WerewolfAvatarSize.Sm) { WerewolfText("LT") } },
                ),
            ),
        ) {
            WerewolfSeparator(label = { WerewolfText("Today") })
            WerewolfMessageBubble(
                author = { WerewolfText("Linh Tran") },
                avatar = { WerewolfAvatar(alt = "", color = WerewolfAvatarColor.Blue) { WerewolfText("LT") } },
                time = { WerewolfText("10:41") },
            ) {
                WerewolfText("Can you send the brief before the call?")
            }
            WerewolfMessageBubble(
                side = WerewolfMessageBubbleSide.End,
                variant = WerewolfMessageBubbleVariant.Accent,
                time = { WerewolfText("10:42") },
                status = WerewolfMessageBubbleStatus.Read,
            ) {
                WerewolfText("Sure, sending it now.")
            }
        }
    }
}

// werewolf:gallery=composer
@Composable
private fun ComposerGallery() {
    val theme = LocalWerewolf.current
    val icons = LocalWerewolfIcons.current
    var draft by remember { mutableStateOf("") }
    var replyTo by remember { mutableStateOf<WerewolfComposerReply?>(WerewolfComposerReply(author = "Linh Tran", text = "See you at 3?")) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
        GalleryHeading("Composer")
        WerewolfComposer(
            label = "Message",
            value = draft,
            onValueChange = { draft = it },
            onSubmit = { draft = "" },
            placeholder = "Write a message",
            actions = {
                WerewolfButton(
                    onClick = {},
                    iconOnly = true,
                    accessibilityLabel = "Attach",
                    size = WerewolfButtonSize.Sm,
                    variant = WerewolfButtonVariant.Ghost,
                ) {
                    Image(
                        imageVector = icons.plus,
                        contentDescription = null,
                        colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                        modifier = Modifier.size(theme.sizeIconSm),
                    )
                }
            },
            replyTo = replyTo,
            onCancelReply = { replyTo = null },
        )
        WerewolfComposer(
            label = "Message",
            placeholder = "Ask anything",
            pending = true,
            onStop = {},
        )
    }
}

// werewolf:gallery=message-actions
@Composable
private fun MessageActionsGallery() {
    val theme = LocalWerewolf.current
    var lastAction by remember { mutableStateOf("Long press the bubble") }
    var pinned by remember { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
        GalleryHeading("MessageActions")
        WerewolfMessageActions(
            onReact = { emoji -> lastAction = "Reacted $emoji" },
            onReply = { lastAction = "Reply" },
            onForward = { lastAction = "Forward" },
            pinned = pinned,
            onPinnedChange = { next ->
                pinned = next
                lastAction = if (next) "Pinned" else "Unpinned"
            },
            onSelect = { lastAction = "Select" },
            sections = listOf(
                WerewolfMenuSection(
                    items = listOf(
                        WerewolfMenuItem(id = "copy", label = "Copy text", onSelect = { lastAction = "Copied" }),
                        WerewolfMenuItem(id = "delete", label = "Delete", destructive = true, onSelect = { lastAction = "Deleted" }),
                    ),
                ),
            ),
        ) {
            WerewolfMessageBubble(side = WerewolfMessageBubbleSide.Start, time = { WerewolfText("10:24") }, pinned = pinned) {
                WerewolfText("Long press or use TalkBack actions.")
            }
        }
        BasicText(
            text = lastAction,
            style = TextStyle(
                color = theme.colorTextSecondary,
                fontSize = theme.fontSizeSm,
            ),
        )
    }
}

// werewolf:gallery=collapsible
@Composable
private fun CollapsibleGallery() {
    val theme = LocalWerewolf.current
    val icons = LocalWerewolfIcons.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
        GalleryHeading("Collapsible")
        WerewolfCollapsible(
            defaultOpen = true,
            trigger = {
                WerewolfText("Thought for 4s")
                Image(
                    imageVector = icons.chevronDown,
                    contentDescription = null,
                    colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                    modifier = Modifier.size(theme.sizeIconMd),
                )
            },
        ) {
            WerewolfText("Checked token contrast pairs across both light and dark themes.")
        }
        WerewolfCollapsible(
            enabled = false,
            trigger = { WerewolfText("Disabled section") },
        ) {
            WerewolfText("Hidden body")
        }
    }
}

// werewolf:gallery=copy-button
@Composable
private fun CopyButtonGallery() {
    val theme = LocalWerewolf.current
    val variants = listOf(
        WerewolfCopyButtonVariant.Ghost,
        WerewolfCopyButtonVariant.Secondary,
        WerewolfCopyButtonVariant.Soft,
    )
    val sizes = listOf(
        WerewolfCopyButtonSize.Sm,
        WerewolfCopyButtonSize.Md,
        WerewolfCopyButtonSize.Lg,
        WerewolfCopyButtonSize.Xl,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("CopyButton")
        for (variant in variants) {
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                for (size in sizes) {
                    WerewolfCopyButton(
                        value = "npx werewolf-ui add copy-button",
                        label = "Copy",
                        variant = variant,
                        size = size,
                    )
                }
            }
        }
        WerewolfCopyButton(
            value = "https://www.werewolf-ui.dev",
            label = "Copy link",
            copiedLabel = "Link copied",
            variant = WerewolfCopyButtonVariant.Secondary,
            size = WerewolfCopyButtonSize.Md,
            iconOnly = false,
        )
        WerewolfCopyButton(
            value = "disabled",
            variant = WerewolfCopyButtonVariant.Secondary,
            size = WerewolfCopyButtonSize.Md,
            iconOnly = false,
            enabled = false,
        )
    }
}

// werewolf:gallery=tool-call
@Composable
private fun ToolCallGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("ToolCall")
        WerewolfToolCall(
            title = "Search documentation",
            tool = "search_docs",
            status = WerewolfToolCallStatus.Success,
            duration = "420ms",
            input = "query: color-accent",
            output = "Found 4 matching pages.",
            defaultOpen = true,
        )
        WerewolfToolCall(
            title = "Indexing files",
            tool = "index_workspace",
            status = WerewolfToolCallStatus.Running,
        )
        WerewolfToolCall(
            title = "Fetch release notes",
            tool = "fetch_url",
            status = WerewolfToolCallStatus.Error,
            duration = "1.8s",
            input = "https://werewolf-ui.dev/releases",
            output = "Request timed out after 1800ms",
            defaultOpen = true,
        )
    }
}

// werewolf:gallery=citation
@Composable
private fun CitationGallery() {
    val theme = LocalWerewolf.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Citation")
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfCitation(
                title = "Design tokens reference",
                href = "https://www.werewolf-ui.dev/docs/tokens",
                index = "1",
                snippet = "Two DTCG layers hold user choices and public role tokens.",
            )
            WerewolfCitation(
                title = "Color system",
                href = "https://www.werewolf-ui.dev/docs/foundations/colors",
                index = "2",
                showDomain = true,
            )
            WerewolfCitation(
                title = "CLI reference",
                href = "https://www.werewolf-ui.dev/docs/cli",
            )
        }
    }
}

// werewolf:gallery=toolbar
@Composable
private fun ToolbarGallery() {
    val theme = LocalWerewolf.current
    val icons = LocalWerewolfIcons.current
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Toolbar")
        WerewolfToolbar(orientation = WerewolfToolbarOrientation.Horizontal, accessibilityLabel = "Text formatting") {
            WerewolfToolbarGroup(accessibilityLabel = "Marks") {
                WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost, onClick = {}) { WerewolfText("B") }
                WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost, onClick = {}) { WerewolfText("I") }
                WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost, onClick = {}) { WerewolfText("U") }
            }
            WerewolfToolbarSeparator()
            WerewolfButton(iconOnly = true, accessibilityLabel = "Undo", size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost, onClick = {}) {
                Image(imageVector = icons.arrowBackUp, contentDescription = null, colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current), modifier = Modifier.size(theme.sizeIconMd))
            }
            WerewolfButton(iconOnly = true, accessibilityLabel = "Redo", size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost, onClick = {}) {
                Image(imageVector = icons.arrowForwardUp, contentDescription = null, colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current), modifier = Modifier.size(theme.sizeIconMd))
            }
        }
        WerewolfToolbar(orientation = WerewolfToolbarOrientation.Vertical, accessibilityLabel = "Tools") {
            WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost, onClick = {}) { WerewolfText("Select") }
            WerewolfToolbarSeparator()
            WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost, onClick = {}) { WerewolfText("Pen") }
        }
    }
}

// werewolf:gallery=logo
@Composable
private fun LogoGallery() {
    val theme = LocalWerewolf.current
    val sizes = listOf(
        WerewolfLogoSize.Sm,
        WerewolfLogoSize.Md,
        WerewolfLogoSize.Lg,
        WerewolfLogoSize.Xl,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("Logo")
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingMd), verticalAlignment = Alignment.CenterVertically) {
            for (size in sizes) {
                WerewolfLogo(name = WerewolfLogoBrand.Werewolf, size = size, label = "Werewolf")
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingMd), verticalAlignment = Alignment.CenterVertically) {
            WerewolfLogo(name = WerewolfLogoBrand.Google, size = WerewolfLogoSize.Lg, label = "Google")
            WerewolfLogo(name = WerewolfLogoBrand.Gemini, size = WerewolfLogoSize.Lg, label = "Gemini")
            WerewolfLogo(name = WerewolfLogoBrand.Instagram, size = WerewolfLogoSize.Lg, label = "Instagram")
            WerewolfLogo(name = WerewolfLogoBrand.Chrome, size = WerewolfLogoSize.Lg, label = "Chrome")
            WerewolfLogo(name = WerewolfLogoBrand.Github, size = WerewolfLogoSize.Lg, label = "GitHub")
            WerewolfLogo(name = WerewolfLogoBrand.Claude, size = WerewolfLogoSize.Lg, colored = false, label = "Claude")
        }
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingMd), verticalAlignment = Alignment.CenterVertically) {
            WerewolfLogo(country = WerewolfLogoCountry.Vn, size = WerewolfLogoSize.Lg, label = "Vietnam")
            WerewolfLogo(country = WerewolfLogoCountry.Us, size = WerewolfLogoSize.Lg, label = "United States")
            WerewolfLogo(country = WerewolfLogoCountry.Jp, size = WerewolfLogoSize.Lg, label = "Japan")
            WerewolfLogo(country = WerewolfLogoCountry.De, size = WerewolfLogoSize.Lg, label = "Germany")
            WerewolfLogo(country = WerewolfLogoCountry.Ch, size = WerewolfLogoSize.Lg, label = "Switzerland")
        }
    }
}

// werewolf:gallery=phone-input
@Composable
private fun PhoneInputGallery() {
    val theme = LocalWerewolf.current
    val sizes = listOf(
        WerewolfPhoneInputSize.Sm,
        WerewolfPhoneInputSize.Md,
        WerewolfPhoneInputSize.Lg,
        WerewolfPhoneInputSize.Xl,
    )
    Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
        GalleryHeading("PhoneInput")
        for (size in sizes) {
            WerewolfPhoneInput(
                defaultCountry = "US",
                size = size,
                placeholder = "(415) 555-0192",
                accessibilityLabel = "Phone number",
            )
        }
        WerewolfPhoneInput(
            defaultValue = "901 234 567",
            defaultCountry = "VN",
            countries = listOf("VN", "SG", "TH", "JP", "US"),
            size = WerewolfPhoneInputSize.Md,
            accessibilityLabel = "Delivery phone",
        )
        WerewolfPhoneInput(
            defaultValue = "123",
            defaultCountry = "US",
            invalid = true,
            accessibilityLabel = "Invalid phone",
        )
        WerewolfPhoneInput(
            defaultValue = "555-0100",
            defaultCountry = "US",
            enabled = false,
            accessibilityLabel = "Disabled phone",
        )
    }
}
