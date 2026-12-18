// Werewolf native runtime. Hand-written, independent of the seed.
// Pure integer Gregorian date math + java.util.Calendar formatting (API 24+ safe, no desugaring needed).
package dev.werewolfui.runtime

import android.text.format.DateFormat
import java.text.DateFormatSymbols
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.GregorianCalendar
import java.util.Locale

data class WerewolfDateRange(
    val from: String,
    val to: String? = null,
)

// Remembers that a caller has passed a value, so a later null reads as "cleared" and not as "uncontrolled".
// A plain holder, not state: setting it never recomposes, and it is read in the same pass that sets it.
class WerewolfControlLatch {
    var controlled: Boolean = false
        private set

    fun see(present: Boolean): Boolean {
        if (present) controlled = true
        return controlled
    }
}

sealed interface WerewolfDatePickerValue {
    data class Single(val date: String) : WerewolfDatePickerValue
    data class Range(val from: String, val to: String? = null) : WerewolfDatePickerValue
}

data class WerewolfCalendarDay(
    val iso: String,
    val year: Int,
    val month: Int,
    val day: Int,
    val inMonth: Boolean,
)

data class WerewolfYearMonth(
    val year: Int,
    val month: Int,
)

/** Pure integer Gregorian calendar math shared by Calendar, DatePicker and the cross-platform vector tests. */
object WerewolfCalendarMath {
    fun isLeapYear(year: Int): Boolean =
        year % 4 == 0 && (year % 100 != 0 || year % 400 == 0)

    fun daysInMonth(year: Int, month: Int): Int = when (month) {
        2 -> if (isLeapYear(year)) 29 else 28
        4, 6, 9, 11 -> 30
        1, 3, 5, 7, 8, 10, 12 -> 31
        else -> 0
    }

    fun parseIsoDate(iso: String): Triple<Int, Int, Int>? {
        if (iso.length != 10 || iso[4] != '-' || iso[7] != '-') return null
        fun digits(start: Int, end: Int): Int? {
            var value = 0
            for (index in start until end) {
                val c = iso[index]
                if (c < '0' || c > '9') return null
                value = value * 10 + (c - '0')
            }
            return value
        }
        val year = digits(0, 4) ?: return null
        val month = digits(5, 7) ?: return null
        val day = digits(8, 10) ?: return null
        val maxDay = daysInMonth(year, month)
        if (month !in 1..12 || day !in 1..maxDay) return null
        return Triple(year, month, day)
    }

    fun formatIsoDate(year: Int, month: Int, day: Int): String =
        "${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}"

    /** Day of week using Sakamoto's algorithm: 0 = Sunday ... 6 = Saturday. */
    fun weekdayOf(year: Int, month: Int, day: Int): Int {
        val offsets = intArrayOf(0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4)
        val y = if (month < 3) year - 1 else year
        return (y + y / 4 - y / 100 + y / 400 + offsets[month - 1] + day) % 7
    }

    fun shiftMonth(year: Int, month: Int, delta: Int): WerewolfYearMonth {
        val total = year * 12 + (month - 1) + delta
        val nextYear = if (total >= 0) total / 12 else (total - 11) / 12
        val nextMonth = ((total % 12) + 12) % 12 + 1
        return WerewolfYearMonth(nextYear, nextMonth)
    }

    fun monthGridDays(year: Int, month: Int, weekStartsOn: Int): List<WerewolfCalendarDay> {
        val firstWeekday = weekdayOf(year, month, 1)
        val start = if (weekStartsOn == 1) 1 else 0
        val leadingCount = (firstWeekday - start + 7) % 7
        val currentDays = daysInMonth(year, month)
        val totalCells = ((leadingCount + currentDays + 6) / 7) * 7
        val prev = shiftMonth(year, month, -1)
        val prevDays = daysInMonth(prev.year, prev.month)
        val next = shiftMonth(year, month, 1)

        val cells = ArrayList<WerewolfCalendarDay>(totalCells)
        for (index in 0 until totalCells) {
            when {
                index < leadingCount -> {
                    val day = prevDays - leadingCount + index + 1
                    cells.add(WerewolfCalendarDay(formatIsoDate(prev.year, prev.month, day), prev.year, prev.month, day, false))
                }
                index < leadingCount + currentDays -> {
                    val day = index - leadingCount + 1
                    cells.add(WerewolfCalendarDay(formatIsoDate(year, month, day), year, month, day, true))
                }
                else -> {
                    val day = index - leadingCount - currentDays + 1
                    cells.add(WerewolfCalendarDay(formatIsoDate(next.year, next.month, day), next.year, next.month, day, false))
                }
            }
        }
        return cells
    }

    fun isDateDisabled(iso: String, minDate: String?, maxDate: String?, disabled: Boolean): Boolean {
        if (disabled) return true
        if (minDate != null && parseIsoDate(minDate) != null && iso < minDate) return true
        if (maxDate != null && parseIsoDate(maxDate) != null && iso > maxDate) return true
        return false
    }

    fun canNavigateMonth(year: Int, month: Int, delta: Int, minDate: String?, maxDate: String?): Boolean {
        val target = shiftMonth(year, month, delta)
        val first = formatIsoDate(target.year, target.month, 1)
        val last = formatIsoDate(target.year, target.month, daysInMonth(target.year, target.month))
        if (minDate != null && parseIsoDate(minDate) != null && last < minDate) return false
        if (maxDate != null && parseIsoDate(maxDate) != null && first > maxDate) return false
        return true
    }

    fun clampMonth(year: Int, month: Int, minDate: String?, maxDate: String?): WerewolfYearMonth {
        var y = year
        var m = month
        if (minDate != null) {
            val minParts = parseIsoDate(minDate)
            if (minParts != null && (y < minParts.first || (y == minParts.first && m < minParts.second))) {
                y = minParts.first
                m = minParts.second
            }
        }
        if (maxDate != null) {
            val maxParts = parseIsoDate(maxDate)
            if (maxParts != null && (y > maxParts.first || (y == maxParts.first && m > maxParts.second))) {
                y = maxParts.first
                m = maxParts.second
            }
        }
        return WerewolfYearMonth(y, m)
    }

    fun initialMonth(value: WerewolfDatePickerValue?, todayIso: String, minDate: String?, maxDate: String?): WerewolfYearMonth {
        val anchor = when (value) {
            is WerewolfDatePickerValue.Single -> value.date
            is WerewolfDatePickerValue.Range -> value.from
            null -> null
        }
        if (anchor != null) {
            val parts = parseIsoDate(anchor)
            if (parts != null) return clampMonth(parts.first, parts.second, minDate, maxDate)
        }
        val todayParts = parseIsoDate(todayIso)
        if (todayParts != null) return clampMonth(todayParts.first, todayParts.second, minDate, maxDate)
        return WerewolfYearMonth(2026, 1)
    }

    fun selectSingle(current: String?, tapped: String, minDate: String?, maxDate: String?, disabled: Boolean): String? {
        if (isDateDisabled(tapped, minDate, maxDate, disabled)) return current
        return tapped
    }

    fun selectRange(current: WerewolfDateRange?, tapped: String, minDate: String?, maxDate: String?, disabled: Boolean): WerewolfDateRange? {
        if (isDateDisabled(tapped, minDate, maxDate, disabled)) return current
        if (current == null || current.to != null) {
            if (current != null && current.from == tapped && current.to == tapped) {
                return null
            }
            return WerewolfDateRange(from = tapped, to = null)
        }
        return if (tapped < current.from) {
            WerewolfDateRange(from = tapped, to = current.from)
        } else {
            WerewolfDateRange(from = current.from, to = tapped)
        }
    }

    fun todayIsoDate(): String {
        // The grid is Gregorian; Calendar.getInstance() is Buddhist in th_TH and gives another year.
        val cal = GregorianCalendar()
        return formatIsoDate(cal.get(Calendar.YEAR), cal.get(Calendar.MONTH) + 1, cal.get(Calendar.DAY_OF_MONTH))
    }

    fun defaultWeekStartsOn(): Int =
        if (Calendar.getInstance().firstDayOfWeek == Calendar.MONDAY) 1 else 0

    fun monthYearTitle(year: Int, month: Int, locale: Locale = Locale.getDefault()): String {
        val cal = GregorianCalendar(locale)
        cal.set(year, month - 1, 1, 12, 0, 0)
        val pattern = DateFormat.getBestDateTimePattern(locale, "yMMMM")
        return SimpleDateFormat(pattern, locale).format(cal.time)
    }

    fun weekdaySymbols(weekStartsOn: Int, locale: Locale = Locale.getDefault()): List<String> {
        val symbols = DateFormatSymbols.getInstance(locale).shortWeekdays
        // DateFormatSymbols.shortWeekdays is 1-indexed: 1 = Sunday .. 7 = Saturday
        val ordered = List(7) { index -> symbols.getOrElse(index + 1) { "" } }
        val start = if (weekStartsOn == 1) 1 else 0
        return List(7) { offset -> ordered[(start + offset) % 7] }
    }

    fun dayAccessibilityLabel(
        year: Int,
        month: Int,
        day: Int,
        isSelected: BoolFlag,
        isRangeStart: BoolFlag,
        isRangeEnd: BoolFlag,
        rangeStartLabel: String,
        rangeEndLabel: String,
        locale: Locale = Locale.getDefault(),
        selectedLabel: String = WerewolfStrings().selected,
    ): String {
        val cal = GregorianCalendar(locale)
        cal.set(year, month - 1, day, 12, 0, 0)
        val dateText = java.text.DateFormat.getDateInstance(java.text.DateFormat.FULL, locale).format(cal.time)
        val parts = mutableListOf(dateText)
        if (isSelected) parts.add(selectedLabel)
        if (isRangeStart) parts.add(rangeStartLabel)
        if (isRangeEnd) parts.add(rangeEndLabel)
        return parts.joinToString(", ")
    }

    fun displayText(value: WerewolfDatePickerValue?, locale: Locale = Locale.getDefault()): String? {
        if (value == null) return null
        return when (value) {
            is WerewolfDatePickerValue.Single -> formatDisplayDate(value.date, java.text.DateFormat.LONG, locale)
            is WerewolfDatePickerValue.Range -> {
                val fromText = formatDisplayDate(value.from, java.text.DateFormat.MEDIUM, locale) ?: return null
                val to = value.to
                if (to == null || to == value.from) {
                    fromText
                } else {
                    val toText = formatDisplayDate(to, java.text.DateFormat.MEDIUM, locale) ?: return fromText
                    "$fromText \u2013 $toText"
                }
            }
        }
    }

    private fun formatDisplayDate(iso: String, style: Int, locale: Locale): String? {
        val parts = parseIsoDate(iso) ?: return null
        val cal = GregorianCalendar(locale)
        cal.set(parts.first, parts.second - 1, parts.third, 12, 0, 0)
        return java.text.DateFormat.getDateInstance(style, locale).format(cal.time)
    }
}

private typealias BoolFlag = Boolean
