package dev.werewolfui.snapshots

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.BasicText
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.android.ide.common.rendering.api.SessionParams
import dev.werewolfui.WerewolfAccordion
import dev.werewolfui.WerewolfAccordionItem
import dev.werewolfui.WerewolfAlert
import dev.werewolfui.WerewolfAlertDialog
import dev.werewolfui.WerewolfAlertDialogSize
import dev.werewolfui.WerewolfAlertVariant
import dev.werewolfui.WerewolfAttachmentPreview
import dev.werewolfui.WerewolfAvatar
import dev.werewolfui.WerewolfAvatarColor
import dev.werewolfui.WerewolfAvatarShape
import dev.werewolfui.WerewolfAvatarSize
import dev.werewolfui.WerewolfAvatarStack
import dev.werewolfui.WerewolfAvatarStackSize
import dev.werewolfui.WerewolfAvatarVariant
import dev.werewolfui.WerewolfBadge
import dev.werewolfui.WerewolfBadgeSize
import dev.werewolfui.WerewolfBadgeVariant
import dev.werewolfui.WerewolfBottomNav
import dev.werewolfui.WerewolfBottomNavItem
import dev.werewolfui.WerewolfBreadcrumb
import dev.werewolfui.WerewolfButton
import dev.werewolfui.WerewolfButtonGroup
import dev.werewolfui.WerewolfButtonGroupOrientation
import dev.werewolfui.WerewolfButtonGroupSeparator
import dev.werewolfui.WerewolfButtonGroupVariant
import dev.werewolfui.WerewolfButtonShape
import dev.werewolfui.WerewolfButtonSize
import dev.werewolfui.WerewolfButtonVariant
import dev.werewolfui.WerewolfCalendar
import dev.werewolfui.WerewolfCalendarMode
import dev.werewolfui.WerewolfCard
import dev.werewolfui.WerewolfCardSize
import dev.werewolfui.WerewolfCardVariant
import dev.werewolfui.WerewolfCarousel
import dev.werewolfui.WerewolfChart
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
import dev.werewolfui.WerewolfContextMenu
import dev.werewolfui.WerewolfConversationList
import dev.werewolfui.WerewolfConversationListItem
import dev.werewolfui.WerewolfCounter
import dev.werewolfui.WerewolfCounterSize
import dev.werewolfui.WerewolfDataTrend
import dev.werewolfui.WerewolfDataTrendSize
import dev.werewolfui.WerewolfDataTrendTrend
import dev.werewolfui.WerewolfDatePicker
import dev.werewolfui.WerewolfDatePickerSize
import dev.werewolfui.WerewolfDialog
import dev.werewolfui.WerewolfDropdownMenu
import dev.werewolfui.WerewolfEmojiPicker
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
import dev.werewolfui.WerewolfLink
import dev.werewolfui.WerewolfLinkVariant
import dev.werewolfui.WerewolfList
import dev.werewolfui.WerewolfListItem
import dev.werewolfui.WerewolfListVariant
import dev.werewolfui.WerewolfMessageActions
import dev.werewolfui.WerewolfMessageBubble
import dev.werewolfui.WerewolfMessageBubbleSide
import dev.werewolfui.WerewolfMessageBubbleStatus
import dev.werewolfui.WerewolfMessageBubbleVariant
import dev.werewolfui.WerewolfMessageList
import dev.werewolfui.WerewolfMessageReaction
import dev.werewolfui.WerewolfMetadata
import dev.werewolfui.WerewolfMetadataOrientation
import dev.werewolfui.WerewolfNumberInput
import dev.werewolfui.WerewolfNumberInputSize
import dev.werewolfui.WerewolfOtpInput
import dev.werewolfui.WerewolfOtpInputPattern
import dev.werewolfui.WerewolfOtpInputSize
import dev.werewolfui.WerewolfOtpInputVariant
import dev.werewolfui.WerewolfPagination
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
import dev.werewolfui.WerewolfSlider
import dev.werewolfui.WerewolfSliderVariant
import dev.werewolfui.WerewolfSortableList
import dev.werewolfui.WerewolfSortableListSize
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
import dev.werewolfui.WerewolfTable
import dev.werewolfui.WerewolfTabs
import dev.werewolfui.WerewolfTabsSize
import dev.werewolfui.WerewolfTabsTrigger
import dev.werewolfui.WerewolfTabsVariant
import dev.werewolfui.WerewolfTextarea
import dev.werewolfui.WerewolfTextareaSize
import dev.werewolfui.WerewolfTimePicker
import dev.werewolfui.WerewolfTimePickerMinuteStep
import dev.werewolfui.WerewolfTimePickerSize
import dev.werewolfui.WerewolfTimeline
import dev.werewolfui.WerewolfTimelineItem
import dev.werewolfui.WerewolfTimelineItemStatus
import dev.werewolfui.WerewolfTimelineSize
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
import dev.werewolfui.WerewolfToken
import dev.werewolfui.WerewolfTokenColor
import dev.werewolfui.WerewolfTokenizer
import dev.werewolfui.WerewolfTokenizerSize
import dev.werewolfui.WerewolfTooltip
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.WerewolfBreadcrumbItem
import dev.werewolfui.runtime.WerewolfChartData
import dev.werewolfui.runtime.WerewolfChartItem
import dev.werewolfui.runtime.WerewolfChartItemRole
import dev.werewolfui.runtime.WerewolfChartRow
import dev.werewolfui.runtime.WerewolfChartSeries
import dev.werewolfui.runtime.WerewolfChartStack
import dev.werewolfui.runtime.WerewolfChartType
import dev.werewolfui.runtime.WerewolfDatePickerValue
import dev.werewolfui.runtime.WerewolfListAction
import dev.werewolfui.runtime.WerewolfListActionTone
import dev.werewolfui.runtime.WerewolfMenuItem
import dev.werewolfui.runtime.WerewolfMenuSection
import dev.werewolfui.runtime.WerewolfMessageListTypingUser
import dev.werewolfui.runtime.WerewolfOverlaySide
import dev.werewolfui.runtime.WerewolfSortableItem
import dev.werewolfui.runtime.WerewolfText
import java.io.File
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class WerewolfComponentSnapshotsTest {
    @get:Rule
    val paparazzi = Paparazzi(
        deviceConfig = WerewolfSnapshotConfig.darkDevice(WerewolfSnapshotConfig.STANDARD_FONT_SCALE),
        renderingMode = SessionParams.RenderingMode.V_SCROLL,
        showSystemUi = false,
        maxPercentDifference = 0.1,
    )

    @Test
    fun coversEveryGeneratedComponent() {
        val componentDir = File(System.getProperty("user.dir"), "src/main/kotlin/dev/werewolfui")
        val generatedNames = componentDir
            .listFiles { file -> file.isFile && file.name.startsWith("Werewolf") && file.name.endsWith(".kt") }
            ?.map { file ->
                val base = file.name.removePrefix("Werewolf").removeSuffix(".kt")
                base.replaceFirstChar { it.lowercase() }
            }
            ?.sorted()
            ?: error("Could not list generated components in ${componentDir.absolutePath}")

        val testMethods = WerewolfComponentSnapshotsTest::class.java.declaredMethods
            .filter { it.isAnnotationPresent(Test::class.java) }
            .map { it.name }
            .toSet()

        val missing = generatedNames.filter { it !in testMethods }
        assertTrue(
            "Every generated Werewolf*.kt component must have a snapshot @Test method. Missing: $missing",
            missing.isEmpty(),
        )
    }

    @Test
    fun accordion() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfAccordion(value = "refunds", onValueChange = {}) {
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
        }
    }

    @Test
    fun alert() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfAlert(variant = WerewolfAlertVariant.Info) { WerewolfText("Heads up") }
            WerewolfAlert(variant = WerewolfAlertVariant.Success) { WerewolfText("Saved") }
            WerewolfAlert(
                variant = WerewolfAlertVariant.Warning,
                children = { WerewolfText("Free up space soon.") },
            ) { WerewolfText("Storage almost full") }
            WerewolfAlert(variant = WerewolfAlertVariant.Danger) { WerewolfText("Payment failed") }
            WerewolfAlert(variant = WerewolfAlertVariant.Info, iconHidden = true) { WerewolfText("Draft saved") }
        }
    }

    @Test
    fun alertDialog() = paparazzi.snapshotDarkScales(renderLayersSettled = true) {
        WerewolfAlertDialog(
            open = true,
            onOpenChange = {},
            title = "Delete project?",
            description = "This removes the project and all its files. You can't undo it.",
            size = WerewolfAlertDialogSize.Md,
            action = {
                WerewolfButton(onClick = {}, variant = WerewolfButtonVariant.Destructive, fullWidth = true) {
                    WerewolfText("Delete project")
                }
            },
            cancel = {
                WerewolfButton(onClick = {}, variant = WerewolfButtonVariant.Secondary, fullWidth = true) {
                    WerewolfText("Cancel")
                }
            },
        )
    }

    @Test
    fun attachmentPreview() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
            WerewolfAttachmentPreview(name = "brief.pdf", type = "application/pdf", sizeLabel = "482 KB", onRemove = {})
            WerewolfAttachmentPreview(name = "photo.jpg", type = "image/jpeg", progress = 40f, onRemove = {})
            WerewolfAttachmentPreview(name = "recording.mov", type = "video/quicktime", error = "File is larger than 25 MB", onRemove = {})
            WerewolfAttachmentPreview(name = "invoice-0042.pdf", type = "application/pdf", sizeLabel = "96 KB", onClick = {})
        }
    }

    @Test
    fun avatar() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                for (size in WerewolfAvatarSize.entries) {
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

    @Test
    fun avatarStack() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        val people = listOf(
            "LT" to WerewolfAvatarColor.Blue,
            "AP" to WerewolfAvatarColor.Green,
            "MK" to WerewolfAvatarColor.Purple,
            "BN" to WerewolfAvatarColor.Orange,
            "HV" to WerewolfAvatarColor.Teal,
        )
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfAvatarStack(count = 5, label = "Linh, An and 3 others", max = 2, size = WerewolfAvatarStackSize.Sm) { index ->
                WerewolfAvatar(alt = "", color = people[index].second, size = WerewolfAvatarSize.Sm) { WerewolfText(people[index].first) }
            }
            WerewolfAvatarStack(count = 5, label = "Linh, An, Minh and 2 others", max = 3, size = WerewolfAvatarStackSize.Md) { index ->
                WerewolfAvatar(alt = "", color = people[index].second, size = WerewolfAvatarSize.Md) { WerewolfText(people[index].first) }
            }
            WerewolfAvatarStack(count = 5, label = "Linh, An, Minh, Bao and 1 other", max = 4, size = WerewolfAvatarStackSize.Lg) { index ->
                WerewolfAvatar(alt = "", color = people[index].second, size = WerewolfAvatarSize.Lg) { WerewolfText(people[index].first) }
            }
        }
    }

    @Test
    fun badge() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        val variants = listOf(
            WerewolfBadgeVariant.Default,
            WerewolfBadgeVariant.Accent,
            WerewolfBadgeVariant.Outline,
            WerewolfBadgeVariant.Destructive,
            WerewolfBadgeVariant.Success,
            WerewolfBadgeVariant.Warning,
            WerewolfBadgeVariant.Info,
            WerewolfBadgeVariant.Blue,
            WerewolfBadgeVariant.Purple,
        )
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (variant in variants) {
                Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                    WerewolfBadge(size = WerewolfBadgeSize.Sm, variant = variant) { WerewolfText("Small") }
                    WerewolfBadge(size = WerewolfBadgeSize.Md, variant = variant) { WerewolfText("Medium") }
                }
            }
            WerewolfBadge(accessibilityLabel = "New messages", ring = true, variant = WerewolfBadgeVariant.Destructive)
        }
    }

    @Test
    fun bottomNav() = paparazzi.snapshotDarkScales {
        WerewolfBottomNav(selectedValue = "home", onSelect = {}, label = "Main") {
            WerewolfBottomNavItem(destination = "home", icon = { WerewolfText("H") }, activeIcon = { WerewolfText("H") }, label = "Home")
            WerewolfBottomNavItem(destination = "search", icon = { WerewolfText("S") }, activeIcon = { WerewolfText("S") }, label = "Search", dot = true)
            WerewolfBottomNavItem(destination = "inbox", icon = { WerewolfText("I") }, activeIcon = { WerewolfText("I") }, label = "Inbox", count = 3)
        }
    }

    @Test
    fun breadcrumb() = paparazzi.snapshotDarkScales {
        WerewolfBreadcrumb(
            items = listOf(
                WerewolfBreadcrumbItem("Projects", onClick = {}),
                WerewolfBreadcrumbItem("Werewolf", onClick = {}),
                WerewolfBreadcrumbItem("Settings"),
            ),
        )
    }

    @Test
    fun button() = paparazzi.snapshotDarkScales {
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
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (size in WerewolfButtonSize.entries) {
                WerewolfButton(onClick = {}, size = size, variant = WerewolfButtonVariant.Solid) {
                    WerewolfText("Save changes")
                }
            }
            for (variant in variants) {
                WerewolfButton(onClick = {}, size = WerewolfButtonSize.Md, variant = variant) {
                    WerewolfText(variant.name)
                }
            }
            WerewolfButton(
                onClick = {},
                iconOnly = true,
                accessibilityLabel = "Back",
                shape = WerewolfButtonShape.Circle,
                variant = WerewolfButtonVariant.Secondary,
            ) {
                WerewolfText("<")
            }
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                WerewolfButton(onClick = {}, enabled = false, variant = WerewolfButtonVariant.DestructiveSoft) {
                    WerewolfText("Off soft")
                }
                WerewolfButton(onClick = {}, enabled = false, variant = WerewolfButtonVariant.Link) {
                    WerewolfText("Off link")
                }
                WerewolfButton(onClick = {}, loading = true, variant = WerewolfButtonVariant.Solid) {
                    WerewolfText("Save")
                }
                WerewolfButton(onClick = {}, loading = true, loadingText = "Saving", variant = WerewolfButtonVariant.Secondary) {
                    WerewolfText("Save")
                }
            }
        }
    }

    @Test
    fun buttonGroup() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfButtonGroup {
                WerewolfButton(onClick = {}) { WerewolfText("Copy") }
                WerewolfButton(onClick = {}) { WerewolfText("Paste") }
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

    @Test
    fun calendar() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingLg)) {
            WerewolfCalendar(
                mode = WerewolfCalendarMode.Single,
                value = WerewolfDatePickerValue.Single("2025-06-15"),
                weekStartsOn = 1,
            )
            WerewolfCalendar(
                mode = WerewolfCalendarMode.Range,
                value = WerewolfDatePickerValue.Range(from = "2025-06-05", to = "2025-06-10"),
                weekStartsOn = 1,
            )
        }
    }

    @Test
    fun card() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfCard(
                title = { WerewolfText("Billing") },
                description = { WerewolfText("Your plan and invoices.") },
                variant = WerewolfCardVariant.Outline,
            ) {
                WerewolfText("Team plan")
            }
            WerewolfCard(variant = WerewolfCardVariant.Sunken) {
                WerewolfText("Draft")
            }
            WerewolfCard(
                title = { WerewolfText("Revenue") },
                description = { WerewolfText("Up 12% from last month.") },
                size = WerewolfCardSize.Sm,
            ) {
                WerewolfText("$24,800")
            }
            WerewolfCard(variant = WerewolfCardVariant.Glass) {
                WerewolfText("Floating glass")
            }
        }
    }

    @Test
    fun carousel() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        val slides = listOf("Coast", "Ridge", "Lake", "Cabin")
        WerewolfCarousel(
            count = slides.size,
            label = "Places",
            index = 0,
            onIndexChange = {},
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
    }

    @Test
    fun chart() = paparazzi.snapshotDarkScales {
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
            WerewolfChart(type = WerewolfChartType.Line, label = "Weekly activity", data = WerewolfChartData.Rows(rows, series))
            WerewolfChart(type = WerewolfChartType.Bar, label = "Grouped activity", data = WerewolfChartData.Rows(rows, series), stack = WerewolfChartStack.None)
            WerewolfChart(type = WerewolfChartType.Donut, label = "Traffic share", data = WerewolfChartData.Parts(parts))
        }
    }

    @Test
    fun checkbox() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfCheckbox(checked = false, onCheckedChange = {}, label = { WerewolfText("Email me product updates") })
            WerewolfCheckbox(
                checked = true,
                onCheckedChange = {},
                label = { WerewolfText("Weekly digest") },
                description = { WerewolfText("A summary every Monday.") },
            )
            WerewolfCheckbox(checked = false, onCheckedChange = {}, indeterminate = true, label = { WerewolfText("Select all rows") })
            WerewolfCheckbox(checked = true, onCheckedChange = {}, enabled = false, label = { WerewolfText("Sign in with SSO") })
            WerewolfCheckbox(checked = false, onCheckedChange = {}, invalid = true, label = { WerewolfText("I accept the terms") })
        }
    }

    @Test
    fun checklist() = paparazzi.snapshotDarkScales {
        WerewolfChecklist(
            title = { WerewolfText("Set up your workspace") },
            description = "Finish these to get the most out of your dashboard.",
            progressLabel = "1 of 2 done",
            completedCount = 1,
            totalCount = 2,
        ) {
            WerewolfChecklistItem(
                first = true,
                checked = true,
                onCheckedChange = {},
                itemDescription = "Helps your team recognize you.",
            ) {
                WerewolfText("Add a profile photo")
            }
            WerewolfChecklistItem(
                checked = false,
                onCheckedChange = {},
                action = {
                    WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Secondary, onClick = {}) {
                        WerewolfText("Invite")
                    }
                },
            ) {
                WerewolfText("Invite your team")
            }
        }
    }

    @Test
    fun codeBlock() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfCodeBlock(
                code = "val theme = LocalWerewolf.current\nprintln(theme.colorAccent)",
                language = "kotlin",
                filename = "Theme.kt",
                variant = WerewolfCodeBlockVariant.Default,
                size = WerewolfCodeBlockSize.Md,
            )
            WerewolfCodeBlock(
                code = "npx werewolf-ui add code-block",
                variant = WerewolfCodeBlockVariant.Surface,
                size = WerewolfCodeBlockSize.Sm,
                showLineNumbers = true,
                startLine = 42,
            )
        }
    }

    @Test
    fun colorPicker() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfColorPicker(
                label = "Accent color",
                value = "#7c5cff",
                onValueChange = {},
                variant = WerewolfColorPickerVariant.Input,
                size = WerewolfColorPickerSize.Md,
            )
            WerewolfColorPicker(
                label = "Swatch color",
                value = "#7c5cff",
                onValueChange = {},
                variant = WerewolfColorPickerVariant.Swatch,
                size = WerewolfColorPickerSize.Md,
            )
            WerewolfColorPicker(
                label = "Invalid color",
                value = "#7c5cff",
                onValueChange = {},
                variant = WerewolfColorPickerVariant.Input,
                invalid = true,
            )
            WerewolfColorPicker(
                label = "Disabled color",
                value = "#7c5cff",
                onValueChange = {},
                variant = WerewolfColorPickerVariant.Input,
                enabled = false,
            )
            WerewolfColorPicker(
                label = "Inline color",
                value = "#7c5cff",
                onValueChange = {},
                variant = WerewolfColorPickerVariant.Inline,
                swatches = listOf("#d93a3a", "#2a9d5c", "#7c5cff"),
            )
        }
    }

    @Test
    fun combobox() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        val countries = listOf(
            WerewolfComboboxOption("de", "Germany"),
            WerewolfComboboxOption("jp", "Japan"),
            WerewolfComboboxOption("vn", "Vietnam"),
            WerewolfComboboxOption("us", "United States", disabled = true),
        )
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (size in WerewolfComboboxSize.entries) {
                WerewolfCombobox(
                    options = countries,
                    sheetTitle = "Country",
                    emptyText = "No country found.",
                    value = "vn",
                    onValueChange = {},
                    placeholder = "Search countries",
                    size = size,
                )
            }
            WerewolfCombobox(
                options = countries,
                sheetTitle = "Country",
                emptyText = "No country found.",
                placeholder = "Search countries",
                invalid = true,
            )
        }
    }

    @Test
    fun composer() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        val icons = LocalWerewolfIcons.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
            WerewolfComposer(
                label = "Message",
                value = "Looks ready for release",
                onValueChange = {},
                onSubmit = {},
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
                replyTo = WerewolfComposerReply(author = "Linh Tran", text = "See you at 3?"),
                onCancelReply = {},
            )
            WerewolfComposer(
                label = "Message",
                placeholder = "Ask anything",
                pending = true,
                onStop = {},
            )
        }
    }

    @Test
    fun contextMenu() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        val sections = listOf(
            WerewolfMenuSection(
                title = "File",
                items = listOf(
                    WerewolfMenuItem(id = "rename", label = "Rename", onSelect = {}),
                    WerewolfMenuItem(id = "delete", label = "Delete", destructive = true, onSelect = {}),
                ),
            ),
        )
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfContextMenu(sections = sections) {
                WerewolfCard { WerewolfText("report.pdf") }
            }
            WerewolfContextMenu(sections = sections, disabled = true) {
                WerewolfCard { WerewolfText("locked.pdf") }
            }
        }
    }

    @Test
    fun conversationList() = paparazzi.snapshotDarkScales {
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

    @Test
    fun counter() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (size in WerewolfCounterSize.entries) {
                WerewolfCounter(value = 2f, onValueChange = {}, min = 1f, max = 8f, size = size)
            }
            WerewolfCounter(defaultValue = 1f, step = 0.5f, invalid = true)
            WerewolfCounter(defaultValue = 3f, enabled = false)
        }
    }

    @Test
    fun dataTrend() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfDataTrend(
                change = "12.5%",
                comparison = "vs. previous month",
                label = "Revenue",
                value = "$24,800",
                size = WerewolfDataTrendSize.Lg,
                trend = WerewolfDataTrendTrend.Up,
                leadingIcon = { WerewolfText("~") },
            )
            WerewolfDataTrend(change = "4.2%", comparison = "", label = "Active users", value = "1,240", size = WerewolfDataTrendSize.Md, trend = WerewolfDataTrendTrend.Down)
            WerewolfDataTrend(change = "0%", comparison = "", label = "Subscribers", value = "480", size = WerewolfDataTrendSize.Sm, trend = WerewolfDataTrendTrend.Flat)
        }
    }

    @Test
    fun datePicker() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        val single = WerewolfDatePickerValue.Single("2025-06-15")
        val range = WerewolfDatePickerValue.Range(from = "2025-06-05", to = "2025-06-10")
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (size in WerewolfDatePickerSize.entries) {
                WerewolfDatePicker(sheetTitle = "Start date", value = single, onValueChange = {}, size = size)
            }
            WerewolfDatePicker(sheetTitle = "Booking dates", mode = WerewolfCalendarMode.Range, value = range, onValueChange = {}, placeholder = "Check-in to check-out")
            WerewolfDatePicker(sheetTitle = "Start date", placeholder = "Pick a date", invalid = true)
        }
    }

    @Test
    fun dialog() = paparazzi.snapshotDarkScales(renderLayersSettled = true) {
        WerewolfDialog(
            open = true,
            onOpenChange = {},
            title = "Rename project",
            description = "Pick a name your team will recognize.",
            footer = {
                WerewolfButtonGroup(attached = false, fullWidth = true, orientation = WerewolfButtonGroupOrientation.Vertical) {
                    WerewolfButton(onClick = {}, variant = WerewolfButtonVariant.Solid, fullWidth = true) { WerewolfText("Save") }
                    WerewolfButton(onClick = {}, variant = WerewolfButtonVariant.Secondary, fullWidth = true) { WerewolfText("Cancel") }
                }
            },
        )
    }

    @Test
    fun dropdownMenu() = paparazzi.snapshotDarkScales(renderLayersSettled = true) {
        WerewolfDropdownMenu(
            open = true,
            onOpenChange = {},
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
                WerewolfText("Options")
            }
        }
    }

    @Test
    fun emojiPicker() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        WerewolfEmojiPicker(
            onEmojiSelect = {},
            frequent = listOf("👍", "❤️", "😂", "🎉", "🙏", "🔥"),
            modifier = Modifier.height(theme.sizeElementXl * 6),
        )
    }

    @Test
    fun emptyState() = paparazzi.snapshotDarkScales {
        WerewolfEmptyState(
            description = { WerewolfText("Create one to get started.") },
            action = {
                WerewolfButton(onClick = {}, variant = WerewolfButtonVariant.Secondary) {
                    WerewolfText("New project")
                }
            },
        ) {
            WerewolfText("No projects yet")
        }
    }

    @Test
    fun field() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingLg)) {
            WerewolfField(
                label = { WerewolfLabel { WerewolfText("Email") } },
                description = { WerewolfText("We only use it for receipts.") },
            ) {
                WerewolfInput(value = "ada@example.com", onValueChange = {}, placeholder = "you@example.com")
            }
            WerewolfField(
                label = { WerewolfLabel(required = true) { WerewolfText("Email") } },
                error = { WerewolfText("Enter a valid email.") },
            ) {
                WerewolfInput(value = "", onValueChange = {}, placeholder = "you@example.com", invalid = true)
            }
        }
    }

    @Test
    fun groupAvatar() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        val people = listOf(
            "L" to WerewolfAvatarColor.Blue,
            "A" to WerewolfAvatarColor.Green,
            "M" to WerewolfAvatarColor.Purple,
            "B" to WerewolfAvatarColor.Orange,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
            WerewolfGroupAvatar(count = 2, alt = "Linh and An", size = WerewolfGroupAvatarSize.Sm) { index ->
                WerewolfAvatar(alt = "", color = people[index].second, size = WerewolfAvatarSize.Sm) { WerewolfText(people[index].first) }
            }
            WerewolfGroupAvatar(count = 3, alt = "Launch crew", size = WerewolfGroupAvatarSize.Md) { index ->
                WerewolfAvatar(alt = "", color = people[index].second) { WerewolfText(people[index].first) }
            }
            WerewolfGroupAvatar(count = 4, alt = "Design team", size = WerewolfGroupAvatarSize.Lg) { index ->
                WerewolfAvatar(alt = "", color = people[index].second) { WerewolfText(people[index].first) }
            }
        }
    }

    @Test
    fun image() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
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

    @Test
    fun input() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (size in WerewolfInputSize.entries) {
                WerewolfInput(value = "Werewolf", onValueChange = {}, placeholder = "Name", size = size)
            }
            WerewolfInput(value = "", onValueChange = {}, placeholder = "Required field", invalid = true)
            WerewolfInput(value = "Disabled value", onValueChange = {}, placeholder = "Disabled", enabled = false)
        }
    }

    @Test
    fun kbd() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingXs)) {
            WerewolfKbd(size = WerewolfKbdSize.Md) { WerewolfText("⌘") }
            WerewolfKbd(size = WerewolfKbdSize.Md) { WerewolfText("K") }
            WerewolfKbd(size = WerewolfKbdSize.Sm) { WerewolfText("Esc") }
        }
    }

    @Test
    fun label() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfLabel { WerewolfText("Project name") }
            WerewolfLabel(required = true) { WerewolfText("Workspace name") }
        }
    }

    @Test
    fun link() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfLink(variant = WerewolfLinkVariant.Default, onClick = {}) { WerewolfText("Read the docs") }
            WerewolfLink(icon = { WerewolfText("↗") }, variant = WerewolfLinkVariant.Default, onClick = {}) { WerewolfText("External docs") }
            WerewolfLink(variant = WerewolfLinkVariant.Subtle, onClick = {}) { WerewolfText("Terms of service") }
        }
    }

    @Test
    fun list() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfList(label = "Account", variant = WerewolfListVariant.Grouped) {
                WerewolfListItem(title = { WerewolfText("Profile") }, onClick = {}, chevron = true, supporting = { WerewolfText("Name, photo and email") })
                WerewolfListItem(title = { WerewolfText("Language") }, trailing = { WerewolfText("English") })
            }
            WerewolfList(label = "Customers", variant = WerewolfListVariant.Cards) {
                WerewolfListItem(
                    title = { WerewolfText("Acme Inc") },
                    onClick = {},
                    selected = true,
                    chevron = true,
                    supporting = { WerewolfText("Team plan, $1,240 MRR") },
                    trailing = { WerewolfBadge(variant = WerewolfBadgeVariant.Success) { WerewolfText("Active") } },
                    trailingActions = listOf(WerewolfListAction(label = "Delete", onClick = {}, tone = WerewolfListActionTone.Danger) { WerewolfText("x") }),
                )
                WerewolfListItem(title = { WerewolfText("Disabled row") }, supporting = { WerewolfText("Off") }, enabled = false)
            }
        }
    }

    @Test
    fun messageActions() = paparazzi.snapshotDarkScales {
        WerewolfMessageActions(
            onReact = {},
            onReply = {},
            onForward = {},
            pinned = false,
            onPinnedChange = {},
            onSelect = {},
            sections = listOf(
                WerewolfMenuSection(
                    items = listOf(
                        WerewolfMenuItem(id = "copy", label = "Copy text", onSelect = {}),
                        WerewolfMenuItem(id = "delete", label = "Delete", destructive = true, onSelect = {}),
                    ),
                ),
            ),
        ) {
            WerewolfMessageBubble(side = WerewolfMessageBubbleSide.Start, time = { WerewolfText("10:24") }) {
                WerewolfText("Long press or use TalkBack actions.")
            }
        }
    }

    @Test
    fun messageBubble() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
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

    @Test
    fun messageList() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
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

    @Test
    fun metadata() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfMetadata(label = { WerewolfText("Status") }) { WerewolfText("Active") }
            WerewolfMetadata(label = { WerewolfText("Owner") }, leadingIcon = { WerewolfText("@") }) { WerewolfText("Mira Chen") }
            WerewolfMetadata(label = { WerewolfText("Created") }, orientation = WerewolfMetadataOrientation.Vertical) { WerewolfText("Oct 6, 2026") }
        }
    }

    @Test
    fun numberInput() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (size in WerewolfNumberInputSize.entries) {
                WerewolfNumberInput(value = 2f, onValueChange = {}, min = 1f, max = 10f, placeholder = "Amount", size = size)
            }
            WerewolfNumberInput(defaultValue = 3f, invalid = true, showStepButtons = false)
            WerewolfNumberInput(defaultValue = 3f, enabled = false)
        }
    }

    @Test
    fun otpInput() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfOtpInput(value = "1234", onValueChange = {}, variant = WerewolfOtpInputVariant.Joined, size = WerewolfOtpInputSize.Lg)
            WerewolfOtpInput(value = "A1B2", onValueChange = {}, length = 6, variant = WerewolfOtpInputVariant.Split, pattern = WerewolfOtpInputPattern.Alphanumeric, size = WerewolfOtpInputSize.Md)
            WerewolfOtpInput(value = "123456", onValueChange = {}, invalid = true)
            WerewolfOtpInput(value = "12", onValueChange = {}, length = 4, size = WerewolfOtpInputSize.Xl, enabled = false)
        }
    }

    @Test
    fun pagination() = paparazzi.snapshotDarkScales {
        WerewolfPagination(page = 4, pageCount = 10, onPageChange = {})
    }

    @Test
    fun popover() = paparazzi.snapshotDarkScales(renderLayersSettled = true) {
        val theme = LocalWerewolf.current
        WerewolfPopover(
            open = true,
            onOpenChange = {},
            modal = true,
            trigger = {
                WerewolfButton(onClick = {}, variant = WerewolfButtonVariant.Secondary) { WerewolfText("Share") }
            },
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                WerewolfText("Share this project")
                WerewolfInput(value = "https://example.com/p/42", onValueChange = {}, placeholder = "Link")
                WerewolfButton(onClick = {}) { WerewolfText("Done") }
            }
        }
    }

    @Test
    fun progress() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfProgress(value = 40f, label = { WerewolfText("Uploading report.pdf") }, showValue = true, variant = WerewolfProgressVariant.Bar)
            WerewolfProgress(label = { WerewolfText("Preparing your export") }, variant = WerewolfProgressVariant.Bar)
            WerewolfProgress(value = 64f, showValue = true, variant = WerewolfProgressVariant.Bar)
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingLg)) {
                WerewolfProgress(value = 72f, showValue = true, size = WerewolfProgressSize.Sm, variant = WerewolfProgressVariant.Circle)
                WerewolfProgress(value = 72f, showValue = true, size = WerewolfProgressSize.Md, variant = WerewolfProgressVariant.Semicircle)
            }
        }
    }

    @Test
    fun radioGroup() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfRadioGroup(value = "team", onValueChange = {}) {
                WerewolfRadioGroupItem(value = "free", label = { WerewolfText("Free") })
                WerewolfRadioGroupItem(value = "team", label = { WerewolfText("Team") }, description = { WerewolfText("Unlimited projects.") })
                WerewolfRadioGroupItem(value = "enterprise", label = { WerewolfText("Enterprise") }, enabled = false)
            }
            WerewolfRadioGroup(defaultValue = "day", orientation = WerewolfRadioGroupOrientation.Horizontal) {
                WerewolfRadioGroupItem(value = "day", label = { WerewolfText("Day") })
                WerewolfRadioGroupItem(value = "week", label = { WerewolfText("Week") })
            }
        }
    }

    @Test
    fun rating() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfRating(value = 3, onValueChange = {}, size = WerewolfRatingSize.Sm, label = "Small rating")
            WerewolfRating(value = 3, onValueChange = {}, size = WerewolfRatingSize.Md, label = "Your rating")
            WerewolfRating(value = 4, size = WerewolfRatingSize.Lg, readOnly = true)
        }
    }

    @Test
    fun select() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        val roles = listOf(
            WerewolfSelectOption("viewer", "Viewer"),
            WerewolfSelectOption("editor", "Editor"),
            WerewolfSelectOption("admin", "Admin"),
        )
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (size in WerewolfSelectSize.entries) {
                WerewolfSelect(options = roles, sheetTitle = "Role", value = "editor", onValueChange = {}, size = size)
            }
            WerewolfSelect(options = roles, sheetTitle = "Role", placeholder = "Choose a role", invalid = true)
            WerewolfSelect(options = roles, sheetTitle = "Role", value = "viewer", enabled = false)
            for (size in listOf(WerewolfSelectSize.Md, WerewolfSelectSize.Xl)) {
                WerewolfSelect(
                    options = roles,
                    sheetTitle = "Role",
                    value = "admin",
                    onValueChange = {},
                    size = size,
                    leadingIcon = {
                        Image(
                            imageVector = LocalWerewolfIcons.current.star,
                            contentDescription = null,
                            colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                            modifier = Modifier.fillMaxSize(),
                        )
                    },
                )
            }
        }
    }

    @Test
    fun separator() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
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

    @Test
    fun sheet() = paparazzi.snapshotDarkScales(renderLayersSettled = true) {
        WerewolfSheet(
            open = true,
            onOpenChange = {},
            title = "Edit project",
            size = WerewolfSheetSize.Md,
            description = { WerewolfText("Changes are visible to everyone on your team.") },
            footer = { WerewolfButton(onClick = {}, fullWidth = true) { WerewolfText("Save") } },
        ) {
            WerewolfText("Werewolf")
        }
    }

    @Test
    fun skeleton() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                WerewolfSkeleton(shape = WerewolfSkeletonShape.Circular, size = WerewolfSkeletonSize.Lg)
                Column(verticalArrangement = Arrangement.spacedBy(theme.spacingXs)) {
                    WerewolfSkeleton(modifier = Modifier.width(128.dp), shape = WerewolfSkeletonShape.Text, size = WerewolfSkeletonSize.Md)
                    WerewolfSkeleton(shape = WerewolfSkeletonShape.Text, size = WerewolfSkeletonSize.Md)
                }
            }
            WerewolfSkeleton(shape = WerewolfSkeletonShape.Control, size = WerewolfSkeletonSize.Md)
            WerewolfSkeleton(shape = WerewolfSkeletonShape.Control, size = WerewolfSkeletonSize.Lg)
        }
    }

    @Test
    fun slider() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingLg)) {
            WerewolfSlider(label = "Volume", value = 60f, onValueChange = {}, variant = WerewolfSliderVariant.Default)
            WerewolfSlider(label = "Zoom", defaultValue = 50f, step = 25f, variant = WerewolfSliderVariant.Steps)
            WerewolfSlider(label = "Disabled", defaultValue = 30f, enabled = false)
        }
    }

    @Test
    fun sortableList() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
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

    @Test
    fun spinner() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
            WerewolfSpinner(size = WerewolfSpinnerSize.Sm, tone = WerewolfSpinnerTone.Secondary)
            WerewolfSpinner(size = WerewolfSpinnerSize.Md, tone = WerewolfSpinnerTone.Accent)
            WerewolfSpinner(size = WerewolfSpinnerSize.Lg, tone = WerewolfSpinnerTone.Current)
        }
    }

    @Test
    fun stepper() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfStepper(label = "Checkout", orientation = WerewolfStepperOrientation.Horizontal, size = WerewolfStepperSize.Md) {
                WerewolfStepperItem(status = WerewolfStepperItemStatus.Completed, previousStep = WerewolfStepperItemPreviousStep.None, onClick = {}) { WerewolfText("Cart") }
                WerewolfStepperItem(status = WerewolfStepperItemStatus.Current, number = "2", previousStep = WerewolfStepperItemPreviousStep.Completed) { WerewolfText("Shipping") }
                WerewolfStepperItem(status = WerewolfStepperItemStatus.Upcoming, number = "3", previousStep = WerewolfStepperItemPreviousStep.Incomplete, last = true) { WerewolfText("Pay") }
            }
            WerewolfStepper(label = "Setup", orientation = WerewolfStepperOrientation.Vertical, size = WerewolfStepperSize.Lg) {
                WerewolfStepperItem(status = WerewolfStepperItemStatus.Completed, onClick = {}) { WerewolfText("Account") }
                WerewolfStepperItem(status = WerewolfStepperItemStatus.Error, description = { WerewolfText("Check card details.") }) { WerewolfText("Billing") }
                WerewolfStepperItem(status = WerewolfStepperItemStatus.Upcoming, number = "3", last = true) { WerewolfText("Launch") }
            }
        }
    }

    @Test
    fun switch() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (size in WerewolfSwitchSize.entries) {
                WerewolfSwitch(
                    checked = size == WerewolfSwitchSize.Lg,
                    onCheckedChange = {},
                    size = size,
                    label = { WerewolfText("Notifications (${size.name})") },
                )
            }
        }
    }

    @Test
    fun table() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        WerewolfTable(
            label = "Customers",
            modifier = Modifier.height(theme.sizePanelSm),
            pending = false,
            isEmpty = false,
            selectionMode = false,
            empty = { WerewolfEmptyState { WerewolfText("No customers found") } },
        ) {
            WerewolfList(label = "Customers", variant = WerewolfListVariant.Cards) {
                WerewolfListItem(
                    title = { WerewolfText("Acme Inc") },
                    onClick = {},
                    chevron = true,
                    supporting = { WerewolfText("Team plan, renews 12 Dec") },
                    trailing = { WerewolfBadge(variant = WerewolfBadgeVariant.Success) { WerewolfText("Active") } },
                )
                WerewolfListItem(
                    title = { WerewolfText("Globex") },
                    onClick = {},
                    chevron = true,
                    supporting = { WerewolfText("Team plan, renews 3 Jan") },
                    trailing = { WerewolfBadge(variant = WerewolfBadgeVariant.Destructive) { WerewolfText("Overdue") } },
                )
            }
        }
    }

    @Test
    fun tabs() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (variant in WerewolfTabsVariant.entries) {
                for (size in listOf(WerewolfTabsSize.Sm, WerewolfTabsSize.Md, WerewolfTabsSize.Lg)) {
                    WerewolfTabs(
                        value = "overview",
                        onValueChange = {},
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

    @Test
    fun textarea() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (size in listOf(WerewolfTextareaSize.Sm, WerewolfTextareaSize.Md, WerewolfTextareaSize.Lg)) {
                WerewolfTextarea(
                    value = "Release notes for mobile",
                    onValueChange = {},
                    placeholder = "Add a comment",
                    size = size,
                )
            }
        }
    }

    @Test
    fun timePicker() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (size in WerewolfTimePickerSize.entries) {
                WerewolfTimePicker(
                    sheetTitle = "Check-in time",
                    value = "09:30",
                    onValueChange = {},
                    minuteStep = WerewolfTimePickerMinuteStep.Fifteen,
                    size = size,
                )
            }
            WerewolfTimePicker(sheetTitle = "Check-in time", placeholder = "Pick a time", invalid = true)
        }
    }

    @Test
    fun timeline() = paparazzi.snapshotDarkScales {
        WerewolfTimeline(label = "Order history", size = WerewolfTimelineSize.Md) {
            WerewolfTimelineItem(description = { WerewolfText("Left at the front desk.") }, status = WerewolfTimelineItemStatus.Success, time = { WerewolfText("Oct 24") }) { WerewolfText("Delivered") }
            WerewolfTimelineItem(description = { WerewolfText("Weather on the route.") }, status = WerewolfTimelineItemStatus.Warning, time = { WerewolfText("Oct 23") }) { WerewolfText("Delivery delayed") }
            WerewolfTimelineItem(status = WerewolfTimelineItemStatus.Danger, time = { WerewolfText("Oct 22") }) { WerewolfText("Payment retried") }
            WerewolfTimelineItem(last = true, status = WerewolfTimelineItemStatus.Info, statusLabel = "queued", time = { WerewolfText("Oct 20") }) { WerewolfText("Order placed") }
        }
    }

    @Test
    fun toast() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (variant in WerewolfToastVariant.entries) {
                WerewolfToast(variant = variant, onDismiss = {}) { WerewolfText("Changes saved") }
            }
            WerewolfToast(
                description = { WerewolfText("It moved to History.") },
                action = {
                    WerewolfButton(
                        onClick = {},
                        size = WerewolfButtonSize.Sm,
                        variant = WerewolfButtonVariant.Secondary,
                    ) {
                        WerewolfText("Undo")
                    }
                },
                onDismiss = {},
            ) { WerewolfText("Project archived") }
        }
    }

    @Test
    fun toggle() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (variant in WerewolfToggleVariant.entries) {
                Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                    for (size in WerewolfToggleSize.entries) {
                        WerewolfToggle(
                            defaultPressed = size == WerewolfToggleSize.Md,
                            label = { WerewolfText("Bold") },
                            size = size,
                            variant = variant,
                        )
                    }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                WerewolfToggle(defaultPressed = true, enabled = false, label = { WerewolfText("Disabled on") }, size = WerewolfToggleSize.Md, variant = WerewolfToggleVariant.Outline)
                WerewolfToggle(pressed = true, onPressedChange = {}, label = { WerewolfText("B") }, accessibilityLabel = "Bold", iconOnly = true)
            }
        }
    }

    @Test
    fun toggleGroup() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (variant in WerewolfToggleGroupVariant.entries) {
                WerewolfToggleGroup(
                    value = "left",
                    onValueChange = {},
                    orientation = WerewolfToggleGroupOrientation.Horizontal,
                    size = WerewolfToggleGroupSize.Md,
                    variant = variant,
                ) {
                    WerewolfToggleGroupItem(value = "left", label = { WerewolfText("Left") })
                    WerewolfToggleGroupItem(value = "center", label = { WerewolfText("Center") })
                    WerewolfToggleGroupItem(value = "right", label = { WerewolfText("Right") }, enabled = false)
                }
            }
            WerewolfToggleGroup(
                value = "left",
                onValueChange = {},
                orientation = WerewolfToggleGroupOrientation.Horizontal,
                size = WerewolfToggleGroupSize.Md,
                variant = WerewolfToggleGroupVariant.Default,
            ) {
                WerewolfToggleGroupItem(value = "left", label = { WerewolfText("L") }, accessibilityLabel = "Left", iconOnly = true)
                WerewolfToggleGroupItem(value = "center", label = { WerewolfText("C") }, accessibilityLabel = "Center", iconOnly = true)
            }
            WerewolfToggleGroup(defaultValue = "list", orientation = WerewolfToggleGroupOrientation.Vertical) {
                WerewolfToggleGroupItem(value = "list", label = { WerewolfText("List") })
                WerewolfToggleGroupItem(value = "grid", label = { WerewolfText("Grid") })
            }
        }
    }

    @Test
    fun token() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingXs)) {
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingXs)) {
                WerewolfToken(color = WerewolfTokenColor.Pink) { WerewolfText("pink") }
                WerewolfToken(color = WerewolfTokenColor.Red) { WerewolfText("red") }
                WerewolfToken(color = WerewolfTokenColor.Orange) { WerewolfText("orange") }
                WerewolfToken(color = WerewolfTokenColor.Yellow) { WerewolfText("yellow") }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingXs)) {
                WerewolfToken(color = WerewolfTokenColor.Green) { WerewolfText("green") }
                WerewolfToken(color = WerewolfTokenColor.Teal) { WerewolfText("teal") }
                WerewolfToken(color = WerewolfTokenColor.Blue) { WerewolfText("blue") }
                WerewolfToken(color = WerewolfTokenColor.Purple) { WerewolfText("purple") }
                WerewolfToken(color = WerewolfTokenColor.Gray) { WerewolfText("gray") }
            }
        }
    }

    @Test
    fun tokenizer() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        val tags = listOf("design", "tokens")
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            for (size in WerewolfTokenizerSize.entries) {
                WerewolfTokenizer(
                    label = "Tags (${size.name})",
                    value = tags,
                    onValueChange = {},
                    placeholder = "Add a tag",
                    size = size,
                )
            }
            WerewolfTokenizer(label = "Invalid tags", value = tags, onValueChange = {}, placeholder = "Add a tag", invalid = true)
            WerewolfTokenizer(label = "Disabled tags", value = tags, onValueChange = {}, placeholder = "Add a tag", enabled = false)
        }
    }

    @Test
    fun tooltip() = paparazzi.snapshotDarkScales(renderLayersSettled = true) {
        WerewolfTooltip(content = "Copy link", open = true, side = WerewolfOverlaySide.Bottom) {
            WerewolfButton(
                onClick = {},
                variant = WerewolfButtonVariant.Secondary,
            ) {
                WerewolfText("Copy")
            }
        }
    }

    @Test
    fun collapsible() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        val icons = LocalWerewolfIcons.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
            WerewolfCollapsible(
                defaultOpen = true,
                trigger = { isOpen ->
                    WerewolfText("Thought for 4s")
                    Image(
                        imageVector = if (isOpen) icons.chevronUp else icons.chevronDown,
                        contentDescription = null,
                        colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                        modifier = Modifier.size(theme.sizeIconMd),
                    )
                },
            ) {
                WerewolfText("Checked token contrast pairs across both light and dark themes.")
            }
            WerewolfCollapsible(
                defaultOpen = false,
                trigger = {
                    WerewolfText("Show advanced options")
                    Image(
                        imageVector = icons.chevronDown,
                        contentDescription = null,
                        colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                        modifier = Modifier.size(theme.sizeIconMd),
                    )
                },
            ) {
                WerewolfText("Webhook retries run three times with exponential backoff.")
            }
            WerewolfCollapsible(
                enabled = false,
                trigger = { WerewolfText("Disabled section") },
            ) {
                WerewolfText("Hidden body")
            }
        }
    }

    @Test
    fun copyButton() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(theme.spacingSm),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                WerewolfCopyButton(value = "a", variant = WerewolfCopyButtonVariant.Ghost, size = WerewolfCopyButtonSize.Sm)
                WerewolfCopyButton(value = "a", variant = WerewolfCopyButtonVariant.Ghost, size = WerewolfCopyButtonSize.Md)
                WerewolfCopyButton(value = "a", variant = WerewolfCopyButtonVariant.Ghost, size = WerewolfCopyButtonSize.Lg)
                WerewolfCopyButton(value = "a", variant = WerewolfCopyButtonVariant.Ghost, size = WerewolfCopyButtonSize.Xl)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                WerewolfCopyButton(value = "a", variant = WerewolfCopyButtonVariant.Secondary, size = WerewolfCopyButtonSize.Md)
                WerewolfCopyButton(value = "a", variant = WerewolfCopyButtonVariant.Soft, size = WerewolfCopyButtonSize.Md)
                WerewolfCopyButton(value = "a", variant = WerewolfCopyButtonVariant.Secondary, size = WerewolfCopyButtonSize.Md, enabled = false)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                WerewolfCopyButton(
                    value = "https://werewolf-ui.dev",
                    label = "Copy link",
                    copiedLabel = "Copied",
                    variant = WerewolfCopyButtonVariant.Secondary,
                    size = WerewolfCopyButtonSize.Md,
                    iconOnly = false,
                )
                WerewolfCopyButton(
                    value = "token",
                    label = "Copy key",
                    variant = WerewolfCopyButtonVariant.Soft,
                    size = WerewolfCopyButtonSize.Md,
                    iconOnly = false,
                )
            }
        }
    }

    @Test
    fun toolCall() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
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
            WerewolfToolCall(
                title = "Read tokens.css",
                tool = "read_file",
                status = WerewolfToolCallStatus.Success,
                duration = "18ms",
            )
        }
    }

    @Test
    fun citation() = paparazzi.snapshotDarkScales(renderLayersSettled = true) {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
                WerewolfCitation(
                    title = "Design tokens reference",
                    href = "https://www.werewolf-ui.dev/docs/tokens",
                    index = "1",
                    snippet = "Two DTCG layers hold user choices and public role tokens.",
                    open = true,
                )
                WerewolfCitation(
                    title = "Color system",
                    href = "https://www.werewolf-ui.dev/docs/foundations/colors",
                    index = "2",
                    showDomain = true,
                )
            }
            WerewolfCitation(
                title = "CLI reference",
                href = "https://www.werewolf-ui.dev/docs/cli",
            )
        }
    }

    @Test
    fun toolbar() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
            WerewolfToolbar(orientation = WerewolfToolbarOrientation.Horizontal, accessibilityLabel = "Text formatting") {
                WerewolfToolbarGroup(accessibilityLabel = "Marks") {
                    WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Secondary, onClick = {}) { WerewolfText("B") }
                    WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost, onClick = {}) { WerewolfText("I") }
                    WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost, onClick = {}) { WerewolfText("U") }
                }
                WerewolfToolbarSeparator()
                WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost, onClick = {}) { WerewolfText("Undo") }
                WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost, onClick = {}) { WerewolfText("Redo") }
            }
            WerewolfToolbar(orientation = WerewolfToolbarOrientation.Vertical, accessibilityLabel = "Tools") {
                WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Secondary, onClick = {}) { WerewolfText("Select") }
                WerewolfToolbarSeparator()
                WerewolfButton(size = WerewolfButtonSize.Sm, variant = WerewolfButtonVariant.Ghost, onClick = {}) { WerewolfText("Pen") }
            }
        }
    }

    @Test
    fun logo() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingMd)) {
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingMd), verticalAlignment = Alignment.CenterVertically) {
                WerewolfLogo(name = WerewolfLogoBrand.Werewolf, size = WerewolfLogoSize.Sm, label = "Werewolf")
                WerewolfLogo(name = WerewolfLogoBrand.Werewolf, size = WerewolfLogoSize.Md, label = "Werewolf")
                WerewolfLogo(name = WerewolfLogoBrand.Werewolf, size = WerewolfLogoSize.Lg, label = "Werewolf")
                WerewolfLogo(name = WerewolfLogoBrand.Werewolf, size = WerewolfLogoSize.Xl, label = "Werewolf")
            }
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingMd), verticalAlignment = Alignment.CenterVertically) {
                WerewolfLogo(name = WerewolfLogoBrand.Google, size = WerewolfLogoSize.Lg, label = "Google")
                WerewolfLogo(name = WerewolfLogoBrand.Gemini, size = WerewolfLogoSize.Lg, label = "Gemini")
                WerewolfLogo(name = WerewolfLogoBrand.Chrome, size = WerewolfLogoSize.Lg, label = "Chrome")
                WerewolfLogo(name = WerewolfLogoBrand.Instagram, size = WerewolfLogoSize.Lg, label = "Instagram")
                WerewolfLogo(name = WerewolfLogoBrand.Discord, size = WerewolfLogoSize.Lg, label = "Discord")
                WerewolfLogo(name = WerewolfLogoBrand.Figma, size = WerewolfLogoSize.Lg, label = "Figma")
                WerewolfLogo(name = WerewolfLogoBrand.Github, size = WerewolfLogoSize.Lg, label = "GitHub")
            }
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingMd), verticalAlignment = Alignment.CenterVertically) {
                WerewolfLogo(name = WerewolfLogoBrand.Anthropic, size = WerewolfLogoSize.Lg, colored = false, label = "Anthropic")
                WerewolfLogo(name = WerewolfLogoBrand.Claude, size = WerewolfLogoSize.Lg, colored = false, label = "Claude")
                WerewolfLogo(name = WerewolfLogoBrand.Gemini, size = WerewolfLogoSize.Lg, colored = false, label = "Gemini")
                WerewolfLogo(name = WerewolfLogoBrand.Stripe, size = WerewolfLogoSize.Lg, colored = false, label = "Stripe")
            }
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacingMd), verticalAlignment = Alignment.CenterVertically) {
                WerewolfLogo(country = WerewolfLogoCountry.Vn, size = WerewolfLogoSize.Lg, label = "Vietnam")
                WerewolfLogo(country = WerewolfLogoCountry.Us, size = WerewolfLogoSize.Lg, label = "United States")
                WerewolfLogo(country = WerewolfLogoCountry.Jp, size = WerewolfLogoSize.Lg, label = "Japan")
                WerewolfLogo(country = WerewolfLogoCountry.De, size = WerewolfLogoSize.Lg, label = "Germany")
                WerewolfLogo(country = WerewolfLogoCountry.Ch, size = WerewolfLogoSize.Lg, label = "Switzerland")
                WerewolfLogo(country = WerewolfLogoCountry.Gb, size = WerewolfLogoSize.Lg, label = "United Kingdom")
            }
        }
    }

    @Test
    fun phoneInput() = paparazzi.snapshotDarkScales {
        val theme = LocalWerewolf.current
        Column(verticalArrangement = Arrangement.spacedBy(theme.spacingSm)) {
            WerewolfPhoneInput(
                defaultCountry = "US",
                size = WerewolfPhoneInputSize.Sm,
                placeholder = "(415) 555-0192",
                accessibilityLabel = "Phone sm",
            )
            WerewolfPhoneInput(
                defaultValue = "901 234 567",
                defaultCountry = "VN",
                size = WerewolfPhoneInputSize.Md,
                accessibilityLabel = "Phone md",
            )
            WerewolfPhoneInput(
                defaultCountry = "JP",
                size = WerewolfPhoneInputSize.Lg,
                placeholder = "090-1234-5678",
                accessibilityLabel = "Phone lg",
            )
            WerewolfPhoneInput(
                defaultValue = "123",
                defaultCountry = "US",
                size = WerewolfPhoneInputSize.Md,
                invalid = true,
                accessibilityLabel = "Phone invalid",
            )
            WerewolfPhoneInput(
                defaultValue = "555-0100",
                defaultCountry = "GB",
                size = WerewolfPhoneInputSize.Md,
                enabled = false,
                accessibilityLabel = "Phone disabled",
            )
        }
    }
}
