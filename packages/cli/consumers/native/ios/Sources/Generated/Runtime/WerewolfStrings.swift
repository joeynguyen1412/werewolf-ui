// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfStrings: Equatable, Sendable {
    public static let `default` = WerewolfStrings()

    public var busy: String
    public var loading: String
    public var close: String
    public var dismiss: String
    public var sheetHandle: String
    public var clear: String
    public var done: String
    public var notDone: String
    public var required: String
    public var optional: String
    public var invalid: String
    public var previous: String
    public var next: String
    public var retry: String
    public var send: String
    public var stop: String
    public var decrease: String
    public var increase: String
    public var menu: String
    public var contextMenu: String
    public var expanded: String
    public var collapsed: String
    public var pressed: String
    public var checked: String
    public var unchecked: String
    public var mixed: String
    public var selected: String
    public var notSelected: String
    public var on: String
    public var off: String

    public var bottomNav: String
    public var bottomNavCount: String
    public var bottomNavDot: String
    public var breadcrumb: String
    public var showFullPath: String
    public var pagination: String
    public var page: String
    public var slideOf: String
    public var showPassword: String
    public var copyCode: String
    public var copy: String
    public var copied: String
    public var toolCallInput: String
    public var toolCallOutput: String
    public var toolCallRunning: String
    public var toolCallSuccess: String
    public var toolCallError: String
    public var phoneCountrySelect: String
    public var phoneSearchPlaceholder: String
    public var phoneEmpty: String
    public var verificationCode: String
    public var removeItem: String
    public var removeAttachment: String
    public var uploadingItem: String
    public var moveItem: String
    public var positionOf: String
    public var moveUp: String
    public var moveDown: String

    public var pickDate: String
    public var previousMonth: String
    public var nextMonth: String
    public var rangeStart: String
    public var rangeEnd: String
    public var pickTime: String
    public var hours: String
    public var minutes: String
    public var colorArea: String
    public var colorHue: String
    public var colorHex: String
    public var ratingStarOfMax: String
    public var ratingEmpty: String
    public var ratingValue: String
    public var trendUp: String
    public var trendDown: String
    public var trendFlat: String

    public var stepUpcoming: String
    public var stepCurrent: String
    public var stepCompleted: String
    public var stepError: String
    public var stepGoBack: String
    public var timelineSuccess: String
    public var timelineWarning: String
    public var timelineDanger: String
    public var timelineInfo: String

    public var replyingTo: String
    public var cancelReply: String
    public var jumpToLatest: String
    public var unread: String
    public var unreadMessageSingular: String
    public var unreadMessagesPlural: String
    public var typing: String
    public var typingOne: String
    public var typingTwo: String
    public var typingThree: String
    public var typingMany: String
    public var messageSending: String
    public var messageSent: String
    public var messageDelivered: String
    public var messageRead: String
    public var messageFailed: String
    public var messageEdited: String
    public var messagePinned: String
    public var messageForwarded: String
    public var messageActions: String
    public var react: String
    public var reply: String
    public var forward: String
    public var pin: String
    public var select: String
    public var moreReactions: String
    public var quickReactions: String
    public var emojiPicker: String
    public var emojiSearch: String
    public var emojiSearchPlaceholder: String
    public var emojiCategories: String
    public var emojiFrequent: String
    public var emojiResults: String
    public var emojiEmpty: String

    public var chartEmpty: String
    public var chartMissing: String
    public var chartUnobserved: String
    public var chartInvalid: String
    public var chartNoSeries: String
    public var chartZeroTotal: String
    public var chartValue: String
    public var chartTotal: String
    public var chartShare: String
    public var chartPoint: String
    public var chartLoading: String
    public var chartNextRow: String
    public var chartPreviousRow: String
    public var chartFirstRow: String
    public var chartLastRow: String
    public var chartTypeLine: String
    public var chartTypeArea: String
    public var chartTypeBar: String
    public var chartTypeSparkline: String
    public var chartTypeComposition: String
    public var chartTypeDonut: String
    public var chartSeriesSingular: String
    public var chartSeriesPlural: String
    public var chartRowSingular: String
    public var chartRowPlural: String

    public init(
        busy: String = "Busy",
        loading: String = "Loading",
        close: String = "Close",
        dismiss: String = "Dismiss",
        sheetHandle: String = "Resize sheet",
        clear: String = "Clear",
        done: String = "Done",
        notDone: String = "Not done",
        required: String = "Required",
        optional: String = "Optional",
        invalid: String = "Invalid entry",
        previous: String = "Previous",
        next: String = "Next",
        retry: String = "Retry",
        send: String = "Send",
        stop: String = "Stop",
        decrease: String = "Decrease",
        increase: String = "Increase",
        menu: String = "Menu",
        contextMenu: String = "Context menu",
        expanded: String = "Expanded",
        collapsed: String = "Collapsed",
        pressed: String = "Pressed",
        checked: String = "checked",
        unchecked: String = "unchecked",
        mixed: String = "mixed",
        selected: String = "selected",
        notSelected: String = "not selected",
        on: String = "On",
        off: String = "Off",
        bottomNav: String = "Main",
        bottomNavCount: String = "{label}, {count} new",
        bottomNavDot: String = "{label}, new",
        breadcrumb: String = "Breadcrumb",
        showFullPath: String = "Show the full path",
        pagination: String = "Pagination",
        page: String = "Page {page}",
        slideOf: String = "Slide {current} of {total}",
        showPassword: String = "Show password",
        copyCode: String = "Copy code",
        copy: String = "Copy",
        copied: String = "Copied",
        toolCallInput: String = "Input",
        toolCallOutput: String = "Output",
        toolCallRunning: String = "Running",
        toolCallSuccess: String = "Completed",
        toolCallError: String = "Failed",
        phoneCountrySelect: String = "Country code",
        phoneSearchPlaceholder: String = "Search countries",
        phoneEmpty: String = "No country found.",
        verificationCode: String = "Verification code",
        removeItem: String = "Remove {label}",
        removeAttachment: String = "Remove {name}",
        uploadingItem: String = "Uploading {name}",
        moveItem: String = "Move {label}",
        positionOf: String = "Position {index} of {total}",
        moveUp: String = "Move up",
        moveDown: String = "Move down",
        pickDate: String = "Pick a date",
        previousMonth: String = "Go to the Previous Month",
        nextMonth: String = "Go to the Next Month",
        rangeStart: String = "start of range",
        rangeEnd: String = "end of range",
        pickTime: String = "Pick a time",
        hours: String = "Hours",
        minutes: String = "Minutes",
        colorArea: String = "Saturation and brightness",
        colorHue: String = "Hue",
        colorHex: String = "Hex",
        ratingStarOfMax: String = "{star} of {max} stars",
        ratingEmpty: String = "No rating yet",
        ratingValue: String = "Rated {current} of {max} stars",
        trendUp: String = "Increased by",
        trendDown: String = "Decreased by",
        trendFlat: String = "No change",
        stepUpcoming: String = "Not reached",
        stepCurrent: String = "Current step",
        stepCompleted: String = "Completed",
        stepError: String = "Has an error",
        stepGoBack: String = "Go back to this step",
        timelineSuccess: String = "done",
        timelineWarning: String = "needs attention",
        timelineDanger: String = "failed",
        timelineInfo: String = "in progress",
        replyingTo: String = "Replying to",
        cancelReply: String = "Cancel reply",
        jumpToLatest: String = "Jump to latest",
        unread: String = "Unread",
        unreadMessageSingular: String = "1 unread message",
        unreadMessagesPlural: String = "{count} unread messages",
        typing: String = "Typing",
        typingOne: String = "{name} is typing",
        typingTwo: String = "{first} and {second} are typing",
        typingThree: String = "{first}, {second} and {third} are typing",
        typingMany: String = "{first}, {second} and {count} others are typing",
        messageSending: String = "Sending",
        messageSent: String = "Sent",
        messageDelivered: String = "Delivered",
        messageRead: String = "Seen",
        messageFailed: String = "Not sent",
        messageEdited: String = "Edited",
        messagePinned: String = "Pinned",
        messageForwarded: String = "Forwarded",
        messageActions: String = "Message actions",
        react: String = "React",
        reply: String = "Reply",
        forward: String = "Forward",
        pin: String = "Pin",
        select: String = "Select",
        moreReactions: String = "More reactions",
        quickReactions: String = "Quick reactions",
        emojiPicker: String = "Emoji",
        emojiSearch: String = "Search emoji",
        emojiSearchPlaceholder: String = "Search",
        emojiCategories: String = "Emoji categories",
        emojiFrequent: String = "Frequently used",
        emojiResults: String = "Results",
        emojiEmpty: String = "No emoji found",
        chartEmpty: String = "No data",
        chartMissing: String = "Missing value",
        chartUnobserved: String = "Not yet observed",
        chartInvalid: String = "Invalid chart data",
        chartNoSeries: String = "No visible series",
        chartZeroTotal: String = "Total is zero",
        chartValue: String = "Value",
        chartTotal: String = "Total",
        chartShare: String = "Share",
        chartPoint: String = "Point",
        chartLoading: String = "Updating data",
        chartNextRow: String = "Next row",
        chartPreviousRow: String = "Previous row",
        chartFirstRow: String = "First row",
        chartLastRow: String = "Last row",
        chartTypeLine: String = "line chart",
        chartTypeArea: String = "area chart",
        chartTypeBar: String = "bar chart",
        chartTypeSparkline: String = "sparkline",
        chartTypeComposition: String = "composition chart",
        chartTypeDonut: String = "donut chart",
        chartSeriesSingular: String = "1 series",
        chartSeriesPlural: String = "{count} series",
        chartRowSingular: String = "1 row",
        chartRowPlural: String = "{count} rows"
    ) {
        self.busy = busy
        self.loading = loading
        self.close = close
        self.dismiss = dismiss
        self.sheetHandle = sheetHandle
        self.clear = clear
        self.done = done
        self.notDone = notDone
        self.required = required
        self.optional = optional
        self.invalid = invalid
        self.previous = previous
        self.next = next
        self.retry = retry
        self.send = send
        self.stop = stop
        self.decrease = decrease
        self.increase = increase
        self.menu = menu
        self.contextMenu = contextMenu
        self.expanded = expanded
        self.collapsed = collapsed
        self.pressed = pressed
        self.checked = checked
        self.unchecked = unchecked
        self.mixed = mixed
        self.selected = selected
        self.notSelected = notSelected
        self.on = on
        self.off = off
        self.bottomNav = bottomNav
        self.bottomNavCount = bottomNavCount
        self.bottomNavDot = bottomNavDot
        self.breadcrumb = breadcrumb
        self.showFullPath = showFullPath
        self.pagination = pagination
        self.page = page
        self.slideOf = slideOf
        self.showPassword = showPassword
        self.copyCode = copyCode
        self.copy = copy
        self.copied = copied
        self.toolCallInput = toolCallInput
        self.toolCallOutput = toolCallOutput
        self.toolCallRunning = toolCallRunning
        self.toolCallSuccess = toolCallSuccess
        self.toolCallError = toolCallError
        self.phoneCountrySelect = phoneCountrySelect
        self.phoneSearchPlaceholder = phoneSearchPlaceholder
        self.phoneEmpty = phoneEmpty
        self.verificationCode = verificationCode
        self.removeItem = removeItem
        self.removeAttachment = removeAttachment
        self.uploadingItem = uploadingItem
        self.moveItem = moveItem
        self.positionOf = positionOf
        self.moveUp = moveUp
        self.moveDown = moveDown
        self.pickDate = pickDate
        self.previousMonth = previousMonth
        self.nextMonth = nextMonth
        self.rangeStart = rangeStart
        self.rangeEnd = rangeEnd
        self.pickTime = pickTime
        self.hours = hours
        self.minutes = minutes
        self.colorArea = colorArea
        self.colorHue = colorHue
        self.colorHex = colorHex
        self.ratingStarOfMax = ratingStarOfMax
        self.ratingEmpty = ratingEmpty
        self.ratingValue = ratingValue
        self.trendUp = trendUp
        self.trendDown = trendDown
        self.trendFlat = trendFlat
        self.stepUpcoming = stepUpcoming
        self.stepCurrent = stepCurrent
        self.stepCompleted = stepCompleted
        self.stepError = stepError
        self.stepGoBack = stepGoBack
        self.timelineSuccess = timelineSuccess
        self.timelineWarning = timelineWarning
        self.timelineDanger = timelineDanger
        self.timelineInfo = timelineInfo
        self.replyingTo = replyingTo
        self.cancelReply = cancelReply
        self.jumpToLatest = jumpToLatest
        self.unread = unread
        self.unreadMessageSingular = unreadMessageSingular
        self.unreadMessagesPlural = unreadMessagesPlural
        self.typing = typing
        self.typingOne = typingOne
        self.typingTwo = typingTwo
        self.typingThree = typingThree
        self.typingMany = typingMany
        self.messageSending = messageSending
        self.messageSent = messageSent
        self.messageDelivered = messageDelivered
        self.messageRead = messageRead
        self.messageFailed = messageFailed
        self.messageEdited = messageEdited
        self.messagePinned = messagePinned
        self.messageForwarded = messageForwarded
        self.messageActions = messageActions
        self.react = react
        self.reply = reply
        self.forward = forward
        self.pin = pin
        self.select = select
        self.moreReactions = moreReactions
        self.quickReactions = quickReactions
        self.emojiPicker = emojiPicker
        self.emojiSearch = emojiSearch
        self.emojiSearchPlaceholder = emojiSearchPlaceholder
        self.emojiCategories = emojiCategories
        self.emojiFrequent = emojiFrequent
        self.emojiResults = emojiResults
        self.emojiEmpty = emojiEmpty
        self.chartEmpty = chartEmpty
        self.chartMissing = chartMissing
        self.chartUnobserved = chartUnobserved
        self.chartInvalid = chartInvalid
        self.chartNoSeries = chartNoSeries
        self.chartZeroTotal = chartZeroTotal
        self.chartValue = chartValue
        self.chartTotal = chartTotal
        self.chartShare = chartShare
        self.chartPoint = chartPoint
        self.chartLoading = chartLoading
        self.chartNextRow = chartNextRow
        self.chartPreviousRow = chartPreviousRow
        self.chartFirstRow = chartFirstRow
        self.chartLastRow = chartLastRow
        self.chartTypeLine = chartTypeLine
        self.chartTypeArea = chartTypeArea
        self.chartTypeBar = chartTypeBar
        self.chartTypeSparkline = chartTypeSparkline
        self.chartTypeComposition = chartTypeComposition
        self.chartTypeDonut = chartTypeDonut
        self.chartSeriesSingular = chartSeriesSingular
        self.chartSeriesPlural = chartSeriesPlural
        self.chartRowSingular = chartRowSingular
        self.chartRowPlural = chartRowPlural
    }

    public func format(_ template: String, _ replacements: [String: String]) -> String {
        var result = template
        for (key, value) in replacements {
            result = result.replacingOccurrences(of: "{\(key)}", with: value)
        }
        return result
    }
}

private struct WerewolfStringsKey: EnvironmentKey {
    static let defaultValue = WerewolfStrings()
}

extension EnvironmentValues {
    public var werewolfStrings: WerewolfStrings {
        get { self[WerewolfStringsKey.self] }
        set { self[WerewolfStringsKey.self] = newValue }
    }
}

extension View {
    public func werewolfStrings(_ strings: WerewolfStrings) -> some View {
        environment(\.werewolfStrings, strings)
    }
}
