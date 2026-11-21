package dev.werewolfui.runtime

import java.io.File
import kotlin.math.abs
import kotlin.math.max
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

// Reads the vectors the web geometry wrote (packages/core/test/fixtures/chart-geometry.json) and the validation cases,
// so the Kotlin port is checked against the numbers a team sees in its web dashboard.
class WerewolfChartVectorsTest {
    private val geometry = WerewolfChartGeometry
    private val vectors = fixture("chart-geometry.json")
    private val tolerance = vectors.getDouble("tolerance")

    private fun fixture(name: String): JSONObject {
        var directory: File? = File(System.getProperty("user.dir")).absoluteFile
        while (directory != null) {
            val candidate = File(directory, "packages/core/test/fixtures/$name")
            if (candidate.exists()) return JSONObject(candidate.readText())
            directory = directory.parentFile
        }
        error("$name not found above ${System.getProperty("user.dir")}")
    }

    private fun number(value: Any?): Double? = if (value == null || value == JSONObject.NULL) null else (value as Number).toDouble()

    private fun numbers(array: JSONArray): List<Double?> = List(array.length()) { number(array.get(it)) }

    private fun close(expected: Double?, actual: Double?, label: String) {
        if (expected == null || actual == null) {
            assertEquals(label, expected, actual)
            return
        }
        assertTrue("$label: expected $expected, got $actual", abs(expected - actual) <= tolerance * max(1.0, abs(expected)))
    }

    private fun closeAll(expected: List<Double?>, actual: List<Double?>, label: String) {
        assertEquals("$label length", expected.size, actual.size)
        expected.indices.forEach { close(expected[it], actual[it], "$label[$it]") }
    }

    private fun span(array: JSONArray) = WerewolfChartSpan(array.getDouble(0), array.getDouble(1))

    private fun cases(section: String): List<JSONObject> = vectors.getJSONArray(section).let { array -> List(array.length()) { array.getJSONObject(it) } }

    private fun commands(array: JSONArray): List<Pair<Char, List<Double?>>> = List(array.length()) {
        val command = array.getJSONArray(it)
        command.getString(0)[0] to List(command.length() - 1) { index -> number(command.get(index + 1)) }
    }

    private fun checkCommands(expected: JSONArray, actual: List<WerewolfChartPathCommand>, label: String) {
        val wanted = commands(expected)
        assertEquals("$label commands", wanted.size, actual.size)
        wanted.forEachIndexed { index, (kind, values) ->
            assertEquals("$label[$index] kind", kind, actual[index].kind)
            closeAll(values, actual[index].values, "$label[$index]")
        }
    }

    @Test
    fun constantsMatchTheWeb() {
        val constants = vectors.getJSONObject("constants")
        val expected = mapOf(
            "BAR_SHARE" to geometry.BAR_SHARE, "BAR_MAX" to geometry.BAR_MAX, "STACK_MAX" to geometry.STACK_MAX, "BAR_GAP" to geometry.BAR_GAP,
            "PART_GAP" to geometry.PART_GAP, "ACTIVE_GROWTH" to geometry.ACTIVE_GROWTH, "AXIS_TOP" to geometry.AXIS_TOP,
            "AXIS_BOTTOM" to geometry.AXIS_BOTTOM, "AXIS_RIGHT" to geometry.AXIS_RIGHT, "BARE_INSET" to geometry.BARE_INSET,
            "GUTTER_MIN" to geometry.GUTTER_MIN, "GUTTER_SHARE" to geometry.GUTTER_SHARE, "CATEGORY_GUTTER_MAX" to geometry.CATEGORY_GUTTER_MAX,
            "LABEL_ADVANCE" to geometry.LABEL_ADVANCE, "LABEL_PADDING" to geometry.LABEL_PADDING,
        )
        assertEquals(constants.length(), expected.size)
        expected.forEach { (name, value) -> assertEquals(name, constants.getDouble(name), value, 0.0) }
    }

    @Test
    fun scaleLinear() = cases("scaleLinear").forEach {
        close(it.getDouble("result"), geometry.scaleLinear(it.getDouble("value"), span(it.getJSONArray("domain")), span(it.getJSONArray("range"))), "scaleLinear")
    }

    @Test
    fun valueDomain() = cases("valueDomain").forEach {
        val result = geometry.valueDomain(numbers(it.getJSONArray("values")), it.getBoolean("includeZero"))
        val expected = it.getJSONArray("result")
        close(expected.getDouble(0), result.from, "valueDomain ${it.getJSONArray("values")}")
        close(expected.getDouble(1), result.to, "valueDomain ${it.getJSONArray("values")}")
    }

    @Test
    fun normalizedShares() = cases("normalizedShares").forEach {
        closeAll(numbers(it.getJSONArray("result")), geometry.normalizedShares(numbers(it.getJSONArray("values"))), "normalizedShares")
    }

    @Test
    fun stackValues() = cases("stackValues").forEach {
        val expected = it.getJSONArray("result")
        val actual = geometry.stackValues(numbers(it.getJSONArray("values")))
        assertEquals(expected.length(), actual.size)
        actual.forEachIndexed { index, value ->
            if (expected.isNull(index)) {
                assertEquals(null, value)
            } else {
                close(expected.getJSONObject(index).getDouble("start"), value?.start, "stack start")
                close(expected.getJSONObject(index).getDouble("end"), value?.end, "stack end")
            }
        }
    }

    private fun points(array: JSONArray): List<WerewolfChartPoint?> = List(array.length()) {
        if (array.isNull(it)) null else WerewolfChartPoint(array.getJSONArray(it).getDouble(0), array.getJSONArray(it).getDouble(1))
    }

    @Test
    fun lineSegments() = cases("lineSegments").forEach {
        val expected = it.getJSONArray("result")
        val actual = geometry.lineSegments(points(it.getJSONArray("points")))
        assertEquals(expected.length(), actual.size)
        actual.forEachIndexed { index, segment ->
            val wanted = expected.getJSONArray(index)
            assertEquals(wanted.length(), segment.size)
            segment.forEachIndexed { at, point ->
                close(wanted.getJSONArray(at).getDouble(0), point.x, "segment x")
                close(wanted.getJSONArray(at).getDouble(1), point.y, "segment y")
            }
        }
    }

    @Test
    fun smoothPath() = cases("smoothPath").forEach {
        checkCommands(it.getJSONArray("result"), geometry.smoothPath(points(it.getJSONArray("points")).filterNotNull()), "smoothPath")
    }

    @Test
    fun chartTicks() = cases("chartTicks").forEach {
        closeAll(numbers(it.getJSONArray("result")), geometry.chartTicks(span(it.getJSONArray("domain")), it.getInt("intervals")), "chartTicks ${it.getJSONArray("domain")}")
    }

    @Test
    fun niceDomain() = cases("niceDomain").forEach {
        val result = geometry.niceDomain(span(it.getJSONArray("domain")), it.getInt("intervals"))
        close(it.getJSONArray("result").getDouble(0), result.from, "niceDomain from")
        close(it.getJSONArray("result").getDouble(1), result.to, "niceDomain to")
    }

    @Test
    fun tickIntervals() = cases("tickIntervals").forEach {
        assertEquals(it.getInt("result"), geometry.tickIntervals(it.getDouble("length"), it.getDouble("spacing")))
    }

    @Test
    fun donutSector() = cases("donutSector").forEach {
        val sector = WerewolfChartDonutSector(it.getDouble("cx"), it.getDouble("cy"), it.getDouble("inner"), it.getDouble("outer"), it.getDouble("start"), it.getDouble("end"))
        checkCommands(it.getJSONArray("result"), geometry.donutSector(sector), "donutSector")
    }

    @Test
    fun barBand() = cases("barBand").forEach {
        val band = geometry.barBand(it.getDouble("step"), it.getInt("count"), it.getBoolean("grouped"))
        close(it.getDouble("band"), band, "band")
        val breadth = geometry.barBreadth(band, it.getInt("count"), it.getBoolean("grouped"))
        close(it.getDouble("breadth"), breadth.breadth, "breadth")
        close(it.getDouble("gutter"), breadth.gutter, "gutter")
    }

    @Test
    fun valueGutter() = cases("valueGutter").forEach {
        val labels = it.getJSONArray("labels").let { array -> List(array.length()) { index -> array.getString(index) } }
        close(it.getDouble("result"), geometry.valueGutter(labels, it.getDouble("width")), "valueGutter")
    }

    @Test
    fun plotFrame() = cases("plotFrame").forEach {
        val visible = geometry.axesVisible(it.getDouble("width"), it.getDouble("height"), it.getBoolean("compact"), it.getBoolean("axes"))
        assertEquals(it.getBoolean("visible"), visible)
        val frame = geometry.plotFrame(it.getDouble("width"), it.getDouble("height"), visible, it.getDouble("gutter"))
        val expected = it.getJSONObject("result")
        close(expected.getDouble("left"), frame.left, "left")
        close(expected.getDouble("right"), frame.right, "right")
        close(expected.getDouble("top"), frame.top, "top")
        close(expected.getDouble("bottom"), frame.bottom, "bottom")
    }

    @Test
    fun labelThinning() = cases("labelThinning").forEach {
        val capacity = geometry.labelCapacity(it.getDouble("length"), it.getBoolean("horizontal"))
        assertEquals(it.getInt("capacity"), capacity)
        val expected = it.getJSONArray("result").let { array -> List(array.length()) { index -> array.getInt(index) } }
        assertEquals(expected, geometry.shownLabels(it.getInt("count"), capacity))
    }

    @Test
    fun donutLayout() = cases("donutLayout").forEach {
        val layout = geometry.donutLayout(it.getDouble("width"), it.getDouble("height"))
        val expected = it.getJSONObject("result")
        close(expected.getDouble("diameter"), layout.diameter, "diameter")
        close(expected.getDouble("radius"), layout.radius, "radius")
        close(expected.getDouble("inner"), layout.inner, "inner")
    }

    @Test
    fun donutAngles() = cases("donutAngles").forEach {
        val shares = numbers(it.getJSONArray("shares")).map { value -> value ?: 0.0 }
        val actual = geometry.donutAngles(shares, it.getDouble("radius"))
        val expected = it.getJSONArray("result")
        assertEquals(expected.length(), actual.size)
        actual.forEachIndexed { index, angle ->
            val wanted = expected.getJSONObject(index)
            assertEquals(wanted.getInt("row"), angle.row)
            close(wanted.getDouble("start"), angle.start, "angle start")
            close(wanted.getDouble("end"), angle.end, "angle end")
            close(wanted.getDouble("drawStart"), angle.drawStart, "angle drawStart")
            close(wanted.getDouble("drawEnd"), angle.drawEnd, "angle drawEnd")
        }
    }

    @Test
    fun compositionSegments() = cases("compositionSegments").forEach {
        val shares = numbers(it.getJSONArray("shares")).map { value -> value ?: 0.0 }
        val actual = geometry.compositionSegments(shares, it.getDouble("width"))
        val expected = it.getJSONArray("result")
        assertEquals(expected.length(), actual.size)
        actual.forEachIndexed { index, segment ->
            val wanted = expected.getJSONObject(index)
            assertEquals(wanted.getInt("row"), segment.row)
            close(wanted.getDouble("x"), segment.x, "segment x")
            close(wanted.getDouble("width"), segment.width, "segment width")
        }
    }

    private fun revive(value: Any?): Any? = when (value) {
        "NaN" -> Double.NaN
        "Infinity" -> Double.POSITIVE_INFINITY
        "-Infinity" -> Double.NEGATIVE_INFINITY
        else -> value
    }

    private fun chartData(type: String, chart: JSONObject): WerewolfChartData {
        val data = chart.getJSONArray("data")
        if (type == "composition" || type == "donut") {
            return WerewolfChartData.Parts(
                List(data.length()) {
                    val item = data.getJSONObject(it)
                    WerewolfChartItem(
                        item.getString("id"),
                        item.getString("label"),
                        (revive(item.get("value")) as Number).toDouble(),
                        if (item.optString("role") == "other") WerewolfChartItemRole.Other else WerewolfChartItemRole.Series,
                    )
                },
            )
        }
        val rows = List(data.length()) {
            val row = data.getJSONObject(it)
            val values = row.getJSONObject("values")
            WerewolfChartRow(
                row.getString("id"),
                row.getString("label"),
                if (row.has("x")) row.getDouble("x") else null,
                values.keys().asSequence().associateWith { key -> if (values.isNull(key)) null else (revive(values.get(key)) as Number).toDouble() },
            )
        }
        val series = chart.getJSONArray("series")
        return WerewolfChartData.Rows(rows, List(series.length()) { WerewolfChartSeries(series.getJSONObject(it).getString("id"), series.getJSONObject(it).getString("label")) })
    }

    @Test
    fun validationMatchesTheWebStates() {
        val cases = fixture("chart-validation.json").getJSONArray("cases")
        assertTrue(cases.length() > 0)
        for (index in 0 until cases.length()) {
            val item = cases.getJSONObject(index)
            val chart = item.getJSONObject("chart")
            val type = chart.getString("type")
            val hidden = item.getJSONArray("hidden").let { array -> (0 until array.length()).map { array.getString(it) }.toSet() }
            val state = WerewolfChartModel.state(
                type = WerewolfChartType.valueOf(type.replaceFirstChar { it.uppercase() }),
                label = chart.getString("label"),
                data = chartData(type, chart),
                height = if (chart.has("height")) (revive(chart.get("height")) as Number).toDouble() else null,
                xScale = if (chart.has("xScale")) WerewolfChartXScale.valueOf(chart.getString("xScale").replaceFirstChar { it.uppercase() }) else WerewolfChartXScale.Category,
                domain = if (chart.has("domain")) span(chart.getJSONArray("domain")) else null,
                stack = if (chart.optString("stack") == "normal") WerewolfChartStack.Normal else WerewolfChartStack.None,
                layout = if (chart.has("layout")) WerewolfChartLayout.valueOf(chart.getString("layout").replaceFirstChar { it.uppercase() }) else WerewolfChartLayout.Grouped,
                hidden = hidden,
            )
            val name = when (state) {
                is WerewolfChartState.Valid -> "valid"
                is WerewolfChartState.Empty -> "empty"
                is WerewolfChartState.AllHidden -> "allHidden"
                is WerewolfChartState.ZeroTotal -> "zeroTotal"
                is WerewolfChartState.Invalid -> "invalid"
            }
            assertEquals(item.getString("name"), item.getString("expected"), name)
        }
    }

    @Test
    fun rowsForAPartsChartAreInvalidNotACrash() {
        val rows = WerewolfChartData.Rows(emptyList(), emptyList())
        assertTrue(WerewolfChartModel.state(WerewolfChartType.Donut, "Chart", rows) is WerewolfChartState.Invalid)
        assertTrue(WerewolfChartModel.state(WerewolfChartType.Line, "Chart", WerewolfChartData.Parts(emptyList())) is WerewolfChartState.Invalid)
    }

    @Test
    fun nearestRowDashesAndPatternLines() {
        assertEquals(1, geometry.nearestIndex(listOf(0.0, 10.0, 20.0), 12.0))
        assertEquals(0, geometry.nearestIndex(listOf(0.0, 10.0), 5.0))
        assertEquals(null, geometry.seriesDash(0))
        assertEquals(listOf(7.0, 4.0), geometry.seriesDash(1, distinguish = true))
        assertEquals(listOf(5.0, 4.0), geometry.seriesDash(0, comparison = true))
        assertEquals(null, geometry.seriesDash(8, distinguish = true))
        val first = geometry.patternLines(0.0, 0.0, 100.0, 60.0, 0)
        assertTrue(first.isNotEmpty() && first.all { it.width == 2.0 })
        assertTrue(geometry.patternLines(0.0, 0.0, 100.0, 60.0, 5).any { it.width == 1.0 })
    }

    @Test
    fun readoutNeverReadsAMissingValueAsZero() {
        val row = WerewolfChartRow("r", "Mon", values = mapOf("a" to 3.0, "b" to null))
        val series = listOf(WerewolfChartSeries("a", "Views"), WerewolfChartSeries("b", "Visits"), WerewolfChartSeries("c", "Hidden"))
        val readout = WerewolfChartModel.readout(row, series, setOf("c"), WerewolfChartLabels()) { value, _ -> "v${value.toInt()}" }
        assertEquals("Mon. Views: v3. Visits: Missing value", readout.spoken())
        assertEquals("Weekly, line chart, 3 series, 1 row", WerewolfChartModel.summary("Weekly", WerewolfChartType.Line, 3, 1))
    }
}
