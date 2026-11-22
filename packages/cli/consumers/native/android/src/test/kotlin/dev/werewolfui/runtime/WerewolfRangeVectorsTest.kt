package dev.werewolfui.runtime

import java.io.File
import kotlin.math.abs
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

// Reads packages/core/test/fixtures/range-vectors.json, the same file the Swift port reads, so the Slider value math is
// checked on both platforms against one set of numbers.
class WerewolfRangeVectorsTest {
    private val vectors = fixture("range-vectors.json")
    private val tolerance = vectors.getDouble("tolerance").toFloat()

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

    private fun close(expected: Float, actual: Float, label: String) {
        assertTrue("$label: expected $expected, got $actual", abs(expected - actual) <= tolerance)
    }

    @Test
    fun snap() {
        for (case in cases("snap")) {
            close(case.getDouble("expected").toFloat(), WerewolfRange.snap(case.getDouble("value").toFloat(), case.getDouble("min").toFloat(), case.getDouble("max").toFloat(), case.getDouble("step").toFloat()), "snap $case")
        }
    }

    @Test
    fun fraction() {
        for (case in cases("fraction")) {
            close(case.getDouble("expected").toFloat(), WerewolfRange.fraction(case.getDouble("value").toFloat(), case.getDouble("min").toFloat(), case.getDouble("max").toFloat()), "fraction $case")
        }
    }

    @Test
    fun valueAt() {
        for (case in cases("valueAt")) {
            close(case.getDouble("expected").toFloat(), WerewolfRange.valueAt(case.getDouble("fraction").toFloat(), case.getDouble("min").toFloat(), case.getDouble("max").toFloat(), case.getDouble("step").toFloat(), case.getBoolean("snaps")), "valueAt $case")
        }
    }

    @Test
    fun adjusted() {
        for (case in cases("adjusted")) {
            close(case.getDouble("expected").toFloat(), WerewolfRange.adjusted(case.getDouble("value").toFloat(), case.getInt("count"), case.getDouble("min").toFloat(), case.getDouble("max").toFloat(), case.getDouble("step").toFloat()), "adjusted $case")
        }
    }

    @Test
    fun tickValues() {
        for (case in cases("tickValues")) {
            val expected = case.getJSONArray("expected")
            val actual = WerewolfRange.tickValues(case.getDouble("min").toFloat(), case.getDouble("max").toFloat(), case.getDouble("step").toFloat())
            assertEquals("tickValues $case", expected.length(), actual.size)
            for (index in actual.indices) close(expected.getDouble(index).toFloat(), actual[index], "tick $index of $case")
        }
    }

    @Test
    fun text() {
        for (case in cases("text")) {
            assertEquals("text $case", case.getString("expected"), WerewolfRange.text(case.getDouble("value").toFloat()))
        }
    }
}
