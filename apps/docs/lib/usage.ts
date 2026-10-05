// When to use each component and what to use instead, shown on its docs page. English, plain text, no token
// names (the docs show token names only inside Token). Keyed by registry name; a test requires every registry:ui item.
export type Usage = { when: string[]; whenNot: string[] }

export const usage: Record<string, Usage> = {
  "alert-dialog": {
    when: [
      "Confirm an action that destroys data or can't be undone, such as deleting a project or revoking access.",
      "Stop the user before a step with serious consequences, and say what will be lost and for whom.",
    ],
    whenNot: [
      "Actions that are easy to undo. Do the action and offer a way to undo it instead.",
      "Forms, choices or anything that is not destructive. Use Dialog.",
      "Messages that need no decision. Show them inline, next to what they describe.",
    ],
  },
  badge: {
    when: [
      "Show the state of an item next to it: Failed, Ready, Expiring.",
      "Tag an item with a category the user reads but doesn't act on: Design, Pro, Beta.",
    ],
    whenNot: [
      "Anything clickable, toggleable or removable, such as filter chips. Use Button.",
      "Naming a design token or another machine value. Use Token.",
      "Sentences or long labels. A badge holds one or two words.",
    ],
  },
  button: {
    when: [
      "Trigger an action on the current page: save, submit a form, open a dialog, delete an item.",
      "Mark the one main action of a view with the solid variant.",
    ],
    whenNot: [
      "Going to another page. Use a link, or Button with asChild around a link so it stays a real link.",
      "Labels that are not actions, such as a status. Use Badge.",
    ],
  },
  card: {
    when: [
      "Group related content about one subject, such as a dashboard widget, a gallery item or a settings group.",
      "Give a self-contained item its own header, body and at most one main action.",
    ],
    whenNot: [
      "A single line of text or a lone value. Use a list row.",
      "Content that is already inside a card. Use a divider or spacing instead.",
      "Rows of dense data. Show rows edge to edge without a card around each one.",
    ],
  },
  dialog: {
    when: [
      "A short task that should block the page until it is done or cancelled: rename, invite, edit a few fields.",
      "A confirmation that is not destructive.",
    ],
    whenNot: [
      "Confirming a destructive action. Use AlertDialog.",
      "Long forms, multi-step flows or reading. Give them their own page.",
      "Opening another dialog from a dialog.",
    ],
  },
  input: {
    when: [
      "Single-line text the user types: a name, an email address, a search term, a number.",
      "Values the user can copy but not edit, such as an API key, with readOnly.",
    ],
    whenNot: [
      "Text over several lines. Use a textarea.",
      "Picking from a short, known list. Use a native select or radio buttons.",
      "A field without a visible label. Add a label; a placeholder is not one.",
    ],
  },
  token: {
    when: [
      "Show a design token name or another short machine value, in tables or inside running text.",
      "Show the color of a color token with a swatch next to its name.",
    ],
    whenNot: [
      "Status or categories. Use Badge.",
      "Actions or links on their own. Use Button.",
    ],
  },
}
