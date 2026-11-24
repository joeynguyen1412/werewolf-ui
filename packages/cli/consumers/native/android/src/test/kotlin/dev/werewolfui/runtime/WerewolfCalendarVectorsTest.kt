package dev.werewolfui.runtime

import java.io.File
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test

// Reads packages/core/test/fixtures/calendar-vectors.json, the same file the Swift port reads, so WerewolfCalendarMath
// is checked on both platforms against one set of vectors.
class WerewolfCalendarVectorsTest {
    private val vectors = fixture("calendar-vectors.json")

    private fun fixture(name: String): JSONObject {
        var directory: File? = File(System.getProperty("user.dir")).absoluteFile
        while (directory != null) {
            val candidate = File(directory, "packages/core/test/fixtures/$name")
            if (candidate.exists()) return JSONObject(candidate.readText())
            directory = directory.parentFile
        }
        error("$name not found above ${System.getProperty("user.dir")}")
    }

    private fun cases(name: String): List<JSONObject> {
        val array: JSONArray = vectors.getJSONArray(name)
        return List(array.length()) { array.getJSONObject(it) }
    }

    private fun JSONObject.optNullableString(key: String): String? =
        if (isNull(key)) null else getString(key)

    @Test
    fun isLeapYear() {
        for (case in cases("isLeapYear")) {
            assertEquals("isLeapYear $case", case.getBoolean("expected"), WerewolfCalendarMath.isLeapYear(case.getInt("year")))
        }
    }

    @Test
    fun daysInMonth() {
        for (case in cases("daysInMonth")) {
            assertEquals("daysInMonth $case", case.getInt("expected"), WerewolfCalendarMath.daysInMonth(case.getInt("year"), case.getInt("month")))
        }
    }

    @Test
    fun weekdayOf() {
        for (case in cases("weekdayOf")) {
            assertEquals("weekdayOf $case", case.getInt("expected"), WerewolfCalendarMath.weekdayOf(case.getInt("year"), case.getInt("month"), case.getInt("day")))
        }
    }

    @Test
    fun monthGridDays() {
        for (case in cases("monthGridDays")) {
            val cells = WerewolfCalendarMath.monthGridDays(case.getInt("year"), case.getInt("month"), case.getInt("weekStartsOn"))
            assertEquals("count $case", case.getInt("expectedCount"), cells.size)
            assertEquals("first $case", case.getString("expectedFirst"), cells.first().iso)
            assertEquals("firstInMonth $case", case.getBoolean("expectedFirstInMonth"), cells.first().inMonth)
            assertEquals("last $case", case.getString("expectedLast"), cells.last().iso)
            assertEquals("lastInMonth $case", case.getBoolean("expectedLastInMonth"), cells.last().inMonth)
        }
    }

    @Test
    fun shiftMonth() {
        for (case in cases("shiftMonth")) {
            val next = WerewolfCalendarMath.shiftMonth(case.getInt("year"), case.getInt("month"), case.getInt("delta"))
            assertEquals("year $case", case.getInt("expectedYear"), next.year)
            assertEquals("month $case", case.getInt("expectedMonth"), next.month)
        }
    }

    @Test
    fun canNavigateMonth() {
        for (case in cases("canNavigateMonth")) {
            assertEquals(
                "canNavigateMonth $case",
                case.getBoolean("expected"),
                WerewolfCalendarMath.canNavigateMonth(
                    case.getInt("year"),
                    case.getInt("month"),
                    case.getInt("delta"),
                    case.optNullableString("minDate"),
                    case.optNullableString("maxDate"),
                ),
            )
        }
    }

    @Test
    fun isDateDisabled() {
        for (case in cases("isDateDisabled")) {
            assertEquals(
                "isDateDisabled $case",
                case.getBoolean("expected"),
                WerewolfCalendarMath.isDateDisabled(
                    case.getString("iso"),
                    case.optNullableString("minDate"),
                    case.optNullableString("maxDate"),
                    case.getBoolean("disabled"),
                ),
            )
        }
    }

    @Test
    fun selectRange() {
        for (case in cases("selectRange")) {
            val currentFrom = case.optNullableString("currentFrom")
            val currentTo = case.optNullableString("currentTo")
            val current = currentFrom?.let { WerewolfDateRange(it, currentTo) }
            val actual = WerewolfCalendarMath.selectRange(
                current,
                case.getString("tapped"),
                case.optNullableString("minDate"),
                case.optNullableString("maxDate"),
                case.getBoolean("disabled"),
            )
            assertEquals("from $case", case.optNullableString("expectedFrom"), actual?.from)
            assertEquals("to $case", case.optNullableString("expectedTo"), actual?.to)
        }
    }
}
