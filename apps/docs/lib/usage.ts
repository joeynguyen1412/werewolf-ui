// When to use each component and what to use instead, shown on its docs page. Every line comes from this repo's own
// rules: the component's spec (description, guidelines, a11y notes, examples), DESIGN.md or the werewolf-design skill.
// English, plain text, no token names (the docs show token names only inside Token). Keyed by registry name.
// usage.test.ts requires every registry:ui item, rejects blank lines and token names, and checks that every
// "Use <Name>" points at a registry component.
export type Usage = { when: string[]; whenNot: string[] }

export const usage: Record<string, Usage> = {
  "alert-dialog": {
    when: [
      "Confirm an action that destroys data or can't be undone, such as deleting a project.",
      "Guard a destructive action against a stray key press or click: focus starts on Cancel, and a scrim click doesn't close the dialog.",
    ],
    whenNot: [
      "Forms, non-destructive choices, or confirming an action that destroys no data and can be undone. Use Dialog.",
      "A status that asks for no decision, such as a failed build. Use Badge.",
    ],
  },
  badge: {
    when: [
      "Show the state of an item next to it: Failed, Ready, Expiring.",
      "Tag an item with a category the user reads but doesn't act on: Design, Beta.",
    ],
    whenNot: [
      "Anything clickable, toggleable or removable, such as filter chips. Use Button.",
      "Naming a design token or another machine value. Use Token.",
      "Sentences or long labels. Keep a badge label short: Beta, Failed, New.",
    ],
  },
  button: {
    when: [
      "Trigger an action on the current page: save, submit a form, open a dialog, delete an item.",
      "Mark the one main action of a view with the solid variant.",
    ],
    whenNot: [
      "Going to another page. Use a link; for the look of a button, pass asChild and put the link inside, so it stays a real link.",
      "Labels that are not actions, such as a status. Use Badge.",
    ],
  },
  card: {
    when: [
      "Group related content about one subject, such as a project with its title, a short description and its actions.",
      "Give the group a header, a body and at most one main action, in the footer.",
    ],
    whenNot: [
      "A single line of text or a lone value. Use a list row.",
      "Content that is already inside a card. Use a divider or spacing instead.",
      "A surface that acts as one button. Card is not a button; to make the whole card clickable, stretch one link over it and put no other buttons or links inside.",
    ],
  },
  dialog: {
    when: [
      "A short task that should block the page until it is done or cancelled, such as renaming a project.",
      "A confirmation that is not destructive.",
    ],
    whenNot: [
      "Confirming a destructive action. Use AlertDialog.",
      "Long forms or reading. Give them their own page.",
      "Opening a dialog from a dialog. Close the first one before the next one opens, or give the flow its own page.",
    ],
  },
  input: {
    when: [
      "Single-line text the user types: a name, an email address, a search term, a number.",
      "Values the user can copy but not edit, such as an API key, with readOnly.",
    ],
    whenNot: [
      "Text over several lines. Use a native textarea.",
      "Picking one value from a known list. Use Select.",
      "A disabled field for a value the user should still read or copy. Use readOnly instead, so the field stays focusable and the value can be copied.",
    ],
  },
  select: {
    when: [
      "Pick one value from a known list of options, such as the role of a team member.",
      "Fit a choice into the space of one field, next to an Input or Button of the same size.",
    ],
    whenNot: [
      "A yes or no choice. Use a native checkbox.",
      "Going to another page or running an action. Use a link or Button.",
      "Text the user types freely. Use Input.",
    ],
  },
  tabs: {
    when: [
      "Split one page or card into a few sections the user switches between in place: Overview, Activity, Settings.",
      "Switch between views of the same content in a small space, such as files as a grid or a list, with the segmented look.",
    ],
    whenNot: [
      "Going to another page. Use a link; tabs swap panels in place.",
      "Running an action, such as saving or exporting. Use Button.",
      "Picking a value for a form field. Use Select.",
      "The steps of a flow that must be done in order.",
    ],
  },
  token: {
    when: [
      "Show a design token name or another short machine value, in tables or inside running text.",
      "Show the color of a color token with a swatch next to its name.",
    ],
    whenNot: [
      "Status or categories. Use Badge.",
      "As a button or link on its own. To make a token copyable, wrap it in a button and give the button the label.",
    ],
  },
}
