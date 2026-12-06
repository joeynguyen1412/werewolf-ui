import { register } from "node:module"
import { pathToFileURL } from "node:url"

register(new URL("./docs-ts-loader.mjs", import.meta.url))
