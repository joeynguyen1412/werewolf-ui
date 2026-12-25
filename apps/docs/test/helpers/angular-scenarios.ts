import type { Scenario } from "./scenarios"

/**
 * In Angular a model holds what the person picked, also when the app did not store it: a binding whose own value never
 * changed writes nothing back. So the scenarios of an app that refuses or caps a change are left out.
 */
const appRefuses = ({ props, steps }: Scenario) => props?.["cap"] !== undefined || steps.some(([action]) => action === "hold")

/** An Angular model reports a change of its value, so picking the picked option again asks nothing of the app. */
const MODEL_SILENT = "picking the picked option again reports it"

/** The scenarios an Angular suite plays. The counts the docs print read this too. */
export const angularPlays = (scenario: Scenario) => !appRefuses(scenario) && scenario.name !== MODEL_SILENT
