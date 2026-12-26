import { describe, test } from "vitest"

import * as RF from "@/registry/werewolf/ui/field"
import { Input as RInput } from "@/registry/werewolf/ui/input"
import { sameAsReact } from "./helpers/from-react"

describe("Field", () => {
  for (const orientation of ["vertical", "horizontal"] as const)
    for (const state of ["plain", "required", "disabled", "error"] as const)
      test(`${orientation}, ${state}`, async () => {
        const error = state === "error" ? "Use at least 8 characters." : ""
        await sameAsReact(<RF.Field orientation={orientation} required={state === "required"} disabled={state === "disabled"} name="password">
            <RF.FieldLabel optional={state === "plain"}>Password</RF.FieldLabel>
            <RF.FieldControl><RInput type="password" /></RF.FieldControl>
            <RF.FieldDescription>Eight characters or more.</RF.FieldDescription>
            <RF.FieldError>{error}</RF.FieldError>
          </RF.Field>)
      })
})
