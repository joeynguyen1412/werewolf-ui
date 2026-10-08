import { hex } from "./hex"

// Interface text. Vietnamese is in vi.ts with the same keys: a missing key is a type error and a failing test, so
// a page never quietly shows English in the Vietnamese site.
export const en = {
  site: {
    name: "werewolf-ui",
    skipToContent: "Skip to content",
    openNavigation: "Open navigation",
    closeNavigation: "Close navigation",
    docsMenu: "Docs menu",
    mainNavigation: "Main",
    docsNavigation: "Docs",
  },
  header: {
    docs: "Docs",
    components: "Components",
    features: "Features",
    pricing: "Pricing",
    soon: "Soon",
    getStarted: "Get started",
    theme: "Theme",
    system: "System",
    light: "Light",
    dark: "Dark",
    language: "Language",
    english: "English",
    vietnamese: "Tiếng Việt",
  },
  accent: {
    trigger: "Accent color",
    title: "Accent",
    hex: "Hex",
    placeholder: hex("111111"),
    help: "Pick any color. Every page re-themes from it.",
    picked: "Picked",
    used: "Used",
    adjusted: "Adjusted for contrast. Same hue, different lightness.",
    flipped: "Flipped for dark mode so it stays visible.",
    invalid: `Use a 6-digit hex, like ${hex("7c5cff")}.`,
    reset: "Reset to default",
    saved: "Saved in this browser.",
    density: "Density",
    compact: "Compact",
    default: "Default",
    comfortable: "Comfortable",
    copyCss: "Copy CSS",
    downloadCss: "Download werewolf.css",
    copied: "Copied",
    exportHelp: "Same file the install gives you, built from your color. Replace styles/werewolf.css with it.",
    areaLabel: "Saturation and brightness",
    hueLabel: "Hue",
    saturationLabel: "saturation",
    brightnessLabel: "brightness",
  },
  nav: {
    getStarted: "Get started",
    installation: "Installation",
    foundations: "Foundations",
    colors: "Colors",
    tokens: "Tokens",
    onThisPage: "On this page",
    copyPage: "Copy page",
    copied: "Copied",
  },
  groups: {
    Actions: "Actions",
    Forms: "Forms",
    Overlays: "Overlays",
    Navigation: "Navigation",
    Layout: "Layout",
    "Data display": "Data display",
    Feedback: "Feedback",
  },
  index: {
    intro:
      "{count} components, all built on the same tokens. Open one to see it in light and dark, its props, and how to install it.",
  },
  comingSoon: {
    badge: "Coming soon",
    browseComponents: "Browse components",
    features: {
      title: "Features",
      intro: "Coming to this page:",
      items: [
        "Ready-made blocks for common use cases, built from the same components and tokens.",
        "Charts built on the same tokens.",
        "Components for mobile screens.",
      ],
      closing: "More will follow after these.",
    },
    pricing: {
      title: "Pricing",
      body: "Pricing isn't ready yet.",
    },
  },
  titles: {
    suffix: "Werewolf docs",
    features: "Features · Werewolf",
    pricing: "Pricing · Werewolf",
    home: "Werewolf: design tokens and components for AI coding agents",
    homeDescription:
      "Design tokens, themes and React components your AI coding agent can read, so what you vibe code looks designed from the first screen.",
  },
}

export type Dictionary = typeof en
