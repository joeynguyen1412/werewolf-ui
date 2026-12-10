// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

enum class WerewolfChartType { Line, Area, Bar, Sparkline, Composition, Donut }

enum class WerewolfChartStack { None, Normal }

enum class WerewolfChartOrientation { Vertical, Horizontal }

enum class WerewolfChartLayout { Grouped, Stacked, Percentage }

enum class WerewolfChartXScale { Category, Linear, Time }

enum class WerewolfChartItemRole { Series, Other }

data class WerewolfChartSeries(val id: String, val label: String, val comparison: Boolean = false)

data class WerewolfChartRow(val id: String, val label: String, val x: Double? = null, val values: Map<String, Double?>)

data class WerewolfChartItem(val id: String, val label: String, val value: Double, val role: WerewolfChartItemRole = WerewolfChartItemRole.Series)

sealed class WerewolfChartData {
    data class Rows(val rows: List<WerewolfChartRow>, val series: List<WerewolfChartSeries>) : WerewolfChartData()
    data class Parts(val items: List<WerewolfChartItem>) : WerewolfChartData()
}

data class WerewolfChartLabels(
    val empty: String = WerewolfStrings().chartEmpty,
    val missing: String = WerewolfStrings().chartMissing,
    val unobserved: String = WerewolfStrings().chartUnobserved,
    val invalid: String = WerewolfStrings().chartInvalid,
    val noSeries: String = WerewolfStrings().chartNoSeries,
    val zeroTotal: String = WerewolfStrings().chartZeroTotal,
    val value: String = WerewolfStrings().chartValue,
    val total: String = WerewolfStrings().chartTotal,
    val share: String = WerewolfStrings().chartShare,
    val point: String = WerewolfStrings().chartPoint,
    val loading: String = WerewolfStrings().chartLoading,
) {
    companion object {
        fun from(strings: WerewolfStrings): WerewolfChartLabels = WerewolfChartLabels(
            empty = strings.chartEmpty,
            missing = strings.chartMissing,
            unobserved = strings.chartUnobserved,
            invalid = strings.chartInvalid,
            noSeries = strings.chartNoSeries,
            zeroTotal = strings.chartZeroTotal,
            value = strings.chartValue,
            total = strings.chartTotal,
            share = strings.chartShare,
            point = strings.chartPoint,
            loading = strings.chartLoading,
        )
    }
}

/** The state a chart is in before anything is drawn. Never thrown: invalid data is a state, not a crash. */
sealed class WerewolfChartState {
    object Valid : WerewolfChartState()
    object Empty : WerewolfChartState()
    object AllHidden : WerewolfChartState()
    object ZeroTotal : WerewolfChartState()
    data class Invalid(val message: String) : WerewolfChartState()
}

data class WerewolfChartReadoutEntry(val id: String, val label: String, val value: String)

/** What the readout row shows for one inspected row, and what assistive technology speaks for it. */
data class WerewolfChartReadout(val title: String, val entries: List<WerewolfChartReadoutEntry>) {
    fun spoken(): String = if (entries.isEmpty()) title else "$title. " + entries.joinToString(". ") { "${it.label}: ${it.value}" }
}

object WerewolfChartModel {
    const val MAX_SERIES = 8
    const val PATTERN_THRESHOLD = 4
    private const val PERCENT_MAX = 100.0

    fun defaultHeight(type: WerewolfChartType): Double = if (type == WerewolfChartType.Sparkline) 48.0 else 256.0

    fun isCartesian(type: WerewolfChartType): Boolean =
        type == WerewolfChartType.Line || type == WerewolfChartType.Area || type == WerewolfChartType.Bar || type == WerewolfChartType.Sparkline

    fun state(
        type: WerewolfChartType,
        label: String,
        data: WerewolfChartData,
        height: Double? = null,
        xScale: WerewolfChartXScale = WerewolfChartXScale.Category,
        domain: WerewolfChartSpan? = null,
        stack: WerewolfChartStack = WerewolfChartStack.None,
        layout: WerewolfChartLayout = WerewolfChartLayout.Grouped,
        hidden: Set<String> = emptySet(),
    ): WerewolfChartState {
        val message = validate(type, label, data, height, xScale, domain, stack, layout)
        if (message != null) return WerewolfChartState.Invalid(message)
        return when (data) {
            is WerewolfChartData.Rows -> {
                if (data.series.all { hidden.contains(it.id) }) return WerewolfChartState.AllHidden
                val missing = data.rows.all { row -> data.series.all { row.values[it.id] == null } }
                if (missing) WerewolfChartState.Empty else WerewolfChartState.Valid
            }
            is WerewolfChartData.Parts -> {
                if (data.items.isEmpty()) return WerewolfChartState.Empty
                if (data.items.sumOf { it.value } == 0.0) WerewolfChartState.ZeroTotal else WerewolfChartState.Valid
            }
        }
    }

    fun validate(
        type: WerewolfChartType,
        label: String,
        data: WerewolfChartData,
        height: Double? = null,
        xScale: WerewolfChartXScale = WerewolfChartXScale.Category,
        domain: WerewolfChartSpan? = null,
        stack: WerewolfChartStack = WerewolfChartStack.None,
        layout: WerewolfChartLayout = WerewolfChartLayout.Grouped,
    ): String? {
        if (label.isBlank()) return "Provide a nonempty chart label."
        if (height != null && (!height.isFinite() || height <= 0.0)) return "Chart height must be a positive finite number."
        val cartesian = isCartesian(type)
        if (cartesian && data !is WerewolfChartData.Rows) return "This chart type takes rows."
        if (!cartesian && data !is WerewolfChartData.Parts) return "This chart type takes parts."
        return when (data) {
            is WerewolfChartData.Rows -> {
                identities(data.rows.map { it.id to it.label }, "Rows")
                    ?: validateRows(type, data, xScale, domain, stack, layout)
            }
            is WerewolfChartData.Parts -> {
                identities(data.items.map { it.id to it.label }, "Rows") ?: validateParts(data)
            }
        }
    }

    private fun identities(items: List<Pair<String, String>>, name: String): String? {
        val ids = HashSet<String>()
        for ((id, label) in items) {
            if (id.isBlank()) return "$name require nonempty ids."
            if (label.isBlank()) return "$name require nonempty labels."
            if (!ids.add(id)) return "$name require unique ids."
        }
        return null
    }

    private fun isStacked(type: WerewolfChartType, stack: WerewolfChartStack, layout: WerewolfChartLayout): Boolean =
        (type == WerewolfChartType.Area && stack == WerewolfChartStack.Normal) || (type == WerewolfChartType.Bar && layout == WerewolfChartLayout.Stacked)

    private fun requiresNonnegative(type: WerewolfChartType, stack: WerewolfChartStack, layout: WerewolfChartLayout): Boolean =
        (type == WerewolfChartType.Area && stack == WerewolfChartStack.Normal) || (type == WerewolfChartType.Bar && layout == WerewolfChartLayout.Percentage)

    private fun rowValues(series: List<WerewolfChartSeries>, values: Map<String, Double?>): List<Double> =
        series.mapNotNull { values[it.id] }

    private fun validateRows(
        type: WerewolfChartType,
        data: WerewolfChartData.Rows,
        xScale: WerewolfChartXScale,
        domain: WerewolfChartSpan?,
        stack: WerewolfChartStack,
        layout: WerewolfChartLayout,
    ): String? {
        identities(data.series.map { it.id to it.label }, "Series")?.let { return it }
        if (data.series.size > MAX_SERIES) return "Use at most eight colored series."
        if (type == WerewolfChartType.Sparkline && data.series.size != 1) return "A sparkline requires exactly one series."
        var previous = Double.NEGATIVE_INFINITY
        for (row in data.rows) {
            if (row.values.values.any { it != null && !it.isFinite() }) return "Series values must be finite numbers or null."
            val x = row.x
            if (x != null && !x.isFinite()) return "Each x value must be finite."
            if (xScale != WerewolfChartXScale.Category) {
                if (x == null || !x.isFinite()) return "Numeric axes require a finite x value for every row."
                if (x <= previous) return "Numeric x values must be strictly ascending."
                previous = x
            }
            val values = rowValues(data.series, row.values)
            if (requiresNonnegative(type, stack, layout) && values.any { it < 0.0 }) return "This layout requires nonnegative values."
            if (type == WerewolfChartType.Bar && layout == WerewolfChartLayout.Percentage && !values.sum().isFinite()) return "Percentage totals must be finite."
        }
        return validateDomain(type, data, domain, stack, layout)
    }

    private fun signedTotals(values: List<Double>): Pair<Double, Double> =
        values.filter { it < 0.0 }.sum() to values.filter { it >= 0.0 }.sum()

    private fun validateDomain(
        type: WerewolfChartType,
        data: WerewolfChartData.Rows,
        domain: WerewolfChartSpan?,
        stack: WerewolfChartStack,
        layout: WerewolfChartLayout,
    ): String? {
        var minimum = Double.POSITIVE_INFINITY
        var maximum = Double.NEGATIVE_INFINITY
        if (type == WerewolfChartType.Bar && layout == WerewolfChartLayout.Percentage) {
            minimum = 0.0
            maximum = PERCENT_MAX
        } else {
            for (row in data.rows) {
                val values = rowValues(data.series, row.values)
                val bounds = if (isStacked(type, stack, layout)) signedTotals(values).toList() else values
                for (value in bounds) {
                    if (value < minimum) minimum = value
                    if (value > maximum) maximum = value
                }
            }
        }
        if ((minimum != Double.POSITIVE_INFINITY && !minimum.isFinite()) || (maximum != Double.NEGATIVE_INFINITY && !maximum.isFinite())) {
            return "Stack totals must be finite."
        }
        if (domain == null) return null
        if (!domain.from.isFinite() || !domain.to.isFinite() || domain.from >= domain.to) return "The value domain must be a finite ascending pair."
        if (type == WerewolfChartType.Bar && (domain.from > 0.0 || domain.to < 0.0)) return "A bar domain must include zero."
        if (domain.from > minimum || domain.to < maximum) return "The value domain must contain all values and stack totals."
        return null
    }

    private fun validateParts(data: WerewolfChartData.Parts): String? {
        if (data.items.any { !it.value.isFinite() }) return "Item values must be finite numbers."
        if (data.items.any { it.value < 0.0 }) return "Item values must be nonnegative."
        if (data.items.count { it.role != WerewolfChartItemRole.Other } > MAX_SERIES) return "Use at most eight colored categories."
        if (!data.items.sumOf { it.value }.isFinite()) return "The item total must be finite."
        return null
    }

    /** The readout of one row: every visible series with its formatted value. A missing value reads as the missing label, never as zero. */
    fun readout(
        row: WerewolfChartRow,
        series: List<WerewolfChartSeries>,
        hidden: Set<String>,
        labels: WerewolfChartLabels,
        format: (Double, String) -> String,
    ): WerewolfChartReadout = WerewolfChartReadout(
        row.label,
        series.filter { !hidden.contains(it.id) }.map { item ->
            val value = row.values[item.id]
            WerewolfChartReadoutEntry(item.id, item.label, if (value == null || !value.isFinite()) labels.missing else format(value, item.id))
        },
    )

    /** "Weekly activity, line chart, 3 series, 7 rows": the one-line summary a screen reader speaks for the plot. */
    fun summary(
        label: String,
        type: WerewolfChartType,
        seriesCount: Int,
        rowCount: Int,
        strings: WerewolfStrings = WerewolfStrings(),
    ): String {
        val form = when (type) {
            WerewolfChartType.Line -> strings.chartTypeLine
            WerewolfChartType.Area -> strings.chartTypeArea
            WerewolfChartType.Bar -> strings.chartTypeBar
            WerewolfChartType.Sparkline -> strings.chartTypeSparkline
            WerewolfChartType.Composition -> strings.chartTypeComposition
            WerewolfChartType.Donut -> strings.chartTypeDonut
        }
        val series = if (seriesCount == 1) strings.chartSeriesSingular else strings.chartSeriesPlural.replace("{count}", seriesCount.toString())
        val rows = if (rowCount == 1) strings.chartRowSingular else strings.chartRowPlural.replace("{count}", rowCount.toString())
        return "$label, $form, $series, $rows"
    }
}
