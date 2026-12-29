import type { Type } from "@angular/core"
import "./style.css"

const params = new URLSearchParams(location.search)
const name = params.get("scene") ?? ""
document.documentElement.dataset.theme = params.get("theme") ?? "dark"

const scenes = import.meta.glob("./{examples,scratch}/*.{tsx,ts,vue,svelte}")
const target = document.getElementById("app")!

async function draw() {
  const file = ["scratch", "examples"].map(folder => `./${folder}/${name}`).find(path => path in scenes)
  if (!file) {
    target.textContent = `No scene "${name}". Scenes: ${Object.keys(scenes).join(", ")}`
    throw new Error(target.textContent)
  }
  if (file.endsWith(".ts")) {
    // @angular/compiler must load before any Angular module so partial declarations compile via JIT.
    await import("@angular/compiler")
    const [{ provideZonelessChangeDetection, reflectComponentType }, { bootstrapApplication }, { default: Scene }] = await Promise.all([
      import("@angular/core"),
      import("@angular/platform-browser"),
      scenes[file]() as Promise<{ default: Type<unknown> }>,
    ])
    const tag = reflectComponentType(Scene)?.selector?.match(/^[a-z][a-z0-9-]*/i)?.[0] ?? "ww-scene"
    target.innerHTML = `<${tag}></${tag}>`
    const app = await bootstrapApplication(Scene, { providers: [provideZonelessChangeDetection()] })
    ;(window as unknown as { __wwTick?: () => void }).__wwTick = () => app.tick()
  } else {
    const { default: Scene } = (await scenes[file]()) as { default: never }
    if (file.endsWith(".vue")) {
      const { createApp } = await import("vue")
      createApp(Scene).mount(target)
    } else if (file.endsWith(".svelte")) {
      const { mount } = await import("svelte")
      mount(Scene, { target })
    } else {
      const { createElement } = await import("react")
      const { createRoot } = await import("react-dom/client")
      createRoot(target).render(createElement(Scene))
    }
  }
  document.body.dataset.ready = "true"
}

void draw()
