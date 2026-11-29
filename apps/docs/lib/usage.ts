// When to use each component and what to use instead, shown on its docs page. Every line comes from this repo's own
// rules: the component's spec (description, guidelines, a11y notes, examples), DESIGN.md or the werewolf-design skill.
// English, plain text, no token names (the docs show token names only inside Token). Keyed by registry name.
// usage.test.ts requires every registry:ui item, rejects blank lines and token names, and checks that every
// "Use <Name>" points at a registry component.
export type Usage = { when: string[]; whenNot: string[] }

export const usage: Record<string, Usage> = {
  chart: {
    when: ["Show changes, comparisons, composition, conversion, retention or service availability from numeric data.", "Keep an accessible data table beside visual patterns and point inspection."],
    whenNot: ["A single current value and its change. Use DataTrend.", "Completion toward a known total. Use Progress.", "Editing individual measurements. Use Table with form controls."],
  },
  "data-trend": {
    when: ["Show a current metric and its change against another period.", "Key numbers at the top of a page, such as a dashboard or a billing page, each inside a card.", "Show increases, decreases and unchanged values with automatic direction colors."],
    whenNot: ["Read-only facts without a change comparison. Use Metadata.", "A short categorical status. Use Badge.", "Progress toward a known total. Use Progress."],
  },
  alert: {
    when: ["Show a message that belongs to the current page, such as a saved setting or a failed upload.", "Explain a condition and offer an optional next step beside it."],
    whenNot: ["A destructive choice that requires confirmation. Use AlertDialog.", "A short message that disappears after an action. Use Toast.", "An empty successful result. Use EmptyState."],
  },
  image: {
    when: [
      "Show a photo, cover or illustration whose space must be kept while it loads.",
      "Show a blurred version of the picture first and fade to the full image once it loads.",
    ],
    whenNot: ["A person, team or workspace picture. Use Avatar.", "Content whose layout is known but whose data is still loading. Use Skeleton."],
  },
  kbd: {
    when: ["Show a keyboard shortcut beside the action it activates.", "Describe a sequence of keys in instructions."],
    whenNot: ["An interactive key or action. Use Button.", "Registering a keyboard shortcut. Add the handler in your application."],
  },
  toggle: {
    when: ["Turn one option on or off, such as pinning an item or applying emphasis.", "Keep a toolbar action selected until the user turns it off."],
    whenNot: ["An action with no persistent on state. Use Button.", "A setting submitted in a form. Use Switch.", "Related selection options. Use ToggleGroup."],
  },
  "toggle-group": {
    when: ["Pick one or several related toolbar options, such as alignment or text formatting.", "Keep a compact set of choices together with arrow-key navigation."],
    whenNot: ["One choice must always remain selected. Use RadioGroup.", "Switching between content panels. Use Tabs.", "A single independent option. Use Toggle."],
  },
  link: {
    when: ["Navigate to a page, resource or section from text.", "Place an underlined destination within a sentence."],
    whenNot: ["An action that changes the current page without navigating. Use Button.", "A path through parent pages. Use Breadcrumb."],
  },
  "empty-state": {
    when: ["Explain why a successful view has no content yet and offer its first action.", "Explain that filters returned no matches and offer a way to adjust them."],
    whenNot: ["Content is still loading. Use Skeleton or Spinner.", "An operation failed. Use Alert.", "A table has no rows. Use Table with its empty content."],
  },
  stepper: {
    when: [
      "Show where someone is in an ordered flow such as checkout, onboarding or setup.",
      "Let someone return to a completed step without opening upcoming steps early.",
    ],
    whenNot: [
      "Switch between views of the same content. Use Tabs.",
      "Show how much work is complete without naming sequential steps. Use Progress.",
      "Navigate between pages or sections. Use Sidebar or BottomNav.",
    ],
  },
  command: {
    when: ["Find and run actions from a searchable list, inline or in a dialog.", "Let users navigate to a destination by searching its name or keywords."],
    whenNot: ["Pick a form value from a searchable list. Use Combobox.", "A short fixed menu with no search. Use DropdownMenu.", "Registering global shortcuts. Add the handler in your application."],
  },
  "bottom-nav": {
    when: ["Show a short list of top-level destinations at the bottom of a small screen."],
    whenNot: ["Put actions such as Create or Share in the navigation. Use Button.", "Show the same bar next to a visible Sidebar."],
  },
  "context-menu": {
    when: ["Offer the same actions as a visible menu when a user right-clicks, uses a menu key or long-presses an item."],
    whenNot: ["The only way to reach an action. Keep the same actions available elsewhere.", "An action menu on touch without a long-press affordance. Use DropdownMenu."],
  },
  "hover-card": {
    when: [
      "Show read-only details about a linked person or item when a mouse user hovers or a keyboard user focuses it.",
      "Keep the link useful on touch, where tapping follows the destination without opening the preview.",
    ],
    whenNot: [
      "A short label for a control. Use Tooltip.",
      "A panel with buttons, fields or other controls. Use Popover.",
    ],
  },
  accordion: {
    when: [
      "Long pages of questions and answers, or groups of settings the user opens one at a time.",
      "Details most people skip, kept on the page for those who need them.",
    ],
    whenNot: [
      "Switching between views of the same content. Use Tabs.",
      "Content everyone needs. Keep it on the page, open.",
      "A section inside another accordion section.",
    ],
  },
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
  avatar: {
    when: [
      "Show who a piece of content belongs to: a comment author, an assignee, the members of a team.",
      "Stand in for a missing or slow photo with one or two initials on a soft hue.",
    ],
    whenNot: [
      "A logo, a product image or a picture in content. Use a native img.",
      "A person picked as a value, such as a recipient in a field. Use Token with a leading avatar.",
      "A status such as online or busy. Use Badge next to the name.",
      "The only place a name appears in a list or comment. Write the name next to the avatar.",
    ],
  },
  badge: {
    when: [
      "Show the state of an item next to it: Failed, Ready, Expiring.",
      "Tag an item with a category the user reads but doesn't act on: Design, Beta.",
    ],
    whenNot: [
      "Anything clickable or toggleable. Use Button.",
      "A picked value the user can take out, such as an active filter. Use Token with a remove button.",
      "Naming a design token or another machine value. Use Token.",
      "Sentences or long labels. Keep a badge label short: Beta, Failed, New.",
    ],
  },
  breadcrumb: {
    when: [
      "Show where a page sits on pages two or more levels deep, above the page title: Projects, Werewolf, Settings.",
      "Let users go back up to any parent page in one step.",
    ],
    whenNot: [
      "The steps of a flow, such as checkout.",
      "The main navigation of the app.",
      "Sections of one page. Use Tabs.",
    ],
  },
  button: {
    when: [
      "Trigger an action on the current page: save, submit a form, open a dialog, delete an item.",
      "Mark the one main action of a view with the solid variant.",
      "Quiet actions that repeat on every row or sit in a toolbar, with the ghost variant. An icon alone, with iconOnly and a label for screen readers.",
    ],
    whenNot: [
      "Going to another page. Use a link; for the look of a button, pass asChild and put the link inside, so it stays a real link.",
      "Labels that are not actions, such as a status. Use Badge.",
    ],
  },
  calendar: {
    when: [
      "A whole month on the page when the date is the point of the screen, such as availability or booking.",
      "Limiting the choice to real dates, with disabled days or a min and max date.",
      "Jumping to a far month or year with the caption selects, such as a birthday.",
    ],
    whenNot: [
      "Picking one date in a form, next to other fields. Use DatePicker.",
      "Showing events on their dates. This is a picker, not a schedule.",
    ],
  },
  carousel: {
    when: [
      "Show a few images or panels one at a time, such as photos of a place.",
      "Let the reader move through a short sequence with previous, next and a dot for each item.",
    ],
    whenNot: [
      "A long list the reader scans. Use a list or Table.",
      "Steps of a flow the reader moves through. Use Stepper.",
      "One image. Use Image.",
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
  checkbox: {
    when: [
      "Turn one option on or off when the change takes effect on save, such as accepting the terms.",
      "Pick any number of items from a list, such as rows in a table, each with its own box.",
    ],
    whenNot: [
      "A setting that applies at once, such as dark mode. Use Switch.",
      "Picking exactly one of several options. Use RadioGroup, or Select for a long list.",
      "Running an action, such as deleting the selected rows. Use Button.",
    ],
  },
  "color-picker": {
    when: [
      "Any color is a valid answer: a brand or accent color, a label color, a chart series color.",
      "A color the user wants to see change the page while they drag.",
    ],
    whenNot: [
      "A few named colors. Use RadioGroup with swatches.",
      "A color with transparency. It picks opaque colors only.",
      "A hex value typed from a design file with nothing else to adjust. Use Input.",
    ],
  },
  combobox: {
    when: [
      "Pick one value from a list too long to scan, by typing part of it: a country, a person, a repository.",
      "A list whose options the user already knows by name.",
    ],
    whenNot: [
      "A short list of options. Use Select, or RadioGroup to show them all.",
      "Free text. Use Input.",
      "Several values. Use Tokenizer, or Checkbox for a short list.",
    ],
  },
  "date-picker": {
    when: [
      "Picking one date in a form, next to other fields, with the same field look as Input.",
      "Limiting the choice to real dates, with disabled days or a min and max date.",
    ],
    whenNot: [
      "A whole month on the page when the date is the point of the screen. Use Calendar.",
      "Entering a date as text, such as a birth date the user knows by heart. Use Input.",
      "Picking a time of day. Use TimePicker.",
    ],
  },
  "time-picker": {
    when: [
      "Picking a time of day in a form, with the same field look as DatePicker.",
      "Limiting the minutes to a step, such as every 15 minutes.",
    ],
    whenNot: [
      "Picking a date or a range of dates. Use DatePicker.",
      "Typing a time the user already knows. Use Input.",
    ],
  },
  dialog: {
    when: [
      "A short task that should block the page until it is done or cancelled, such as renaming a project.",
      "A confirmation that is not destructive.",
      "A task that needs room, such as a table or a preview, with a larger size.",
    ],
    whenNot: [
      "Confirming a destructive action. Use AlertDialog.",
      "Long forms or reading. Give them their own page.",
      "Opening a dialog from a dialog. Close the first one before the next one opens, or give the flow its own page.",
    ],
  },
  "dropdown-menu": {
    when: [
      "Several actions on one item behind one button: Rename, Duplicate, Delete.",
      "Options that turn on and off, or one of several, in a toolbar or a header.",
    ],
    whenNot: [
      "Picking a value in a form. Use Select.",
      "Fields or other controls. Use Popover.",
      "The main action of a screen, or the only way to do a common action. Use Button.",
    ],
  },
  field: {
    when: [
      "Any form control with a label, and a description or an error message to go with it.",
      "Set required, disabled or invalid once, for the label and the control together.", "Settings or a long form, with one Field around each control.",
    ],
    whenNot: [
      "Two or more controls under one name, such as a date split into day, month and year. Give each its own Field.",
      "A control with no visible label, such as a search box in a toolbar. Name it with aria-label instead.",
    ],
  },
  input: {
    when: [
      "Single-line text the user types: a name, an email address, a search term, a number.",
      "Values the user can copy but not edit, such as an API key, with readOnly.",
      "A field whose icon says what goes in, such as a magnifying glass for search, with leadingIcon.",
    ],
    whenNot: [
      "Text over several lines. Use Textarea.",
      "Picking one value from a known list. Use Select.",
      "A disabled field for a value the user should still read or copy. Use readOnly instead, so the field stays focusable and the value can be copied.",
    ],
  },
  counter: {
    when: [
      "Adjust a small whole-number count, such as guests, seats or items, with a minus and a plus.",
      "Show the count in a row, only as wide as the count itself.",
    ],
    whenNot: [
      "Enter a formatted amount, such as a price or a weight. Use NumberInput.",
      "Enter an identifier such as a phone or card number. Use Input.",
      "Pick a position where the range matters more than the number. Use Slider.",
    ],
  },
  list: {
    when: [
      "Show records on a small screen, where a Table would not fit: each row becomes a card.",
      "List settings rows, or the actions of a menu in a bottom Sheet.",
      "Let the user pick several rows, with a checkbox on each.",
    ],
    whenNot: [
      "Compare columns of figures. Use Table, and let it scroll sideways.",
      "The main navigation of an app. Use Sidebar or BottomNav.",
      "A list of conversations with unread counts. Use ConversationList.",
    ],
  },
  "number-input": {
    when: [
      "Enter or adjust an amount that is typed and shown with locale formatting, such as a price or a weight.",
      "Show a number with locale-aware formatting, such as a currency amount, while keeping it editable.",
      "Change the number by dragging anywhere on the field, or by typing, when either gesture should work.",
    ],
    whenNot: [
      "A small whole-number count where minus and plus are the control, such as guests or items. Use Counter.",
      "Enter an identifier such as a phone or card number. Use Input with numeric input mode.",
      "Pick a position where the range matters more than the exact number. Use Slider.",
      "Enter free-form text. Use Input.",
    ],
  },
  checklist: {
    when: [
      "Show the tasks that set up a workspace or account, and how many are done.",
      "Track a short list of tasks the user ticks off, such as the checks before a launch.",
    ],
    whenNot: [
      "Walk through steps that must happen in order. Use Stepper.",
      "Pick several options in a form. Use Checkbox.",
      "Show how far a single operation has run. Use Progress.",
    ],
  },
  toolbar: {
    when: [
      "Group the controls that act on one thing, such as text formatting above an editor or tools beside a canvas.",
      "Give a row of icon buttons one Tab stop, so keyboard users move through it with the arrow keys.",
    ],
    whenNot: [
      "Pick one option from a few that stays selected. Use ToggleGroup.",
      "Move between pages or sections. Use Tabs.",
      "Offer actions for one item in a list. Use DropdownMenu.",
    ],
  },
  tree: {
    when: [
      "Show nested items that open and close, such as a file tree, an outline or nested categories.",
      "Pick several nested options at once with check boxes, such as permissions.",
    ],
    whenNot: [
      "Link a few app sections. Use Sidebar.",
      "Show flat rows with columns. Use Table.",
      "Hide and show long sections of content. Use Accordion.",
    ],
  },
  "sortable-list": {
    when: [
      "Let someone set their own order, such as the widgets on a dashboard or a list of priorities.",
      "Reorder a short list by dragging or with the keyboard, saving each new order.",
    ],
    whenNot: [
      "Order rows by a value such as a date or a name. Use Table with sortable columns.",
      "Show steps in a fixed order. Use Stepper.",
      "Pick several items from a list. Use Checkbox.",
    ],
  },
  navbar: {
    when: [
      "Link the few top-level pages of a site or a small app from the top of every page.",
      "Keep the brand, the main links and a sign-in or sign-up action in one row.",
      "Group a few related links under one submenu.",
    ],
    whenNot: [
      "An app with many sections or nested pages. Use Sidebar.",
      "Top-level navigation on a phone-first app. Use BottomNav.",
      "A menu of commands. Use DropdownMenu.",
    ],
  },
  "resizable-panels": {
    when: [
      "Let someone give more room to one of two or three panels, such as a list next to its detail.",
      "Split an editor and its output, or a table and a preview, at a size the user picks.",
    ],
    whenNot: [
      "The app's main navigation column. Use Sidebar.",
      "Content that overflows one box. Use ScrollArea.",
      "Switch between views in one place. Use Tabs.",
    ],
  },
  "message-list": {
    when: [
      "Show the messages of a conversation or a chat thread in order, with new ones followed while the reader is at the end.",
      "Show that the other person or an assistant is writing a reply.",
    ],
    whenNot: [
      "A feed of posts or events that is not a conversation. Use a list of Cards.",
      "Notifications that come and go. Use Toast.",
      "The steps an agent took. Use a list, or Stepper for a flow in order.",
    ],
  },
  "message-bubble": {
    when: [
      "Show one message in a chat between people, or with an assistant, with its sender, time and status.",
      "Group messages that follow one from the same sender.",
    ],
    whenNot: [
      "A comment on a page or a review. Use Card or plain text.",
      "A short status line in the interface. Use Alert or Toast.",
      "A tip on a control. Use Tooltip.",
    ],
  },
  composer: {
    when: [
      "Write and send a message under a conversation, with attachments and a few tools.",
      "Ask an assistant something, and stop its reply while it streams in.",
    ],
    whenNot: [
      "A form field that is submitted with other fields. Use Textarea in a Field.",
      "Search a list or the app. Use Input or Command.",
      "A one-line value. Use Input.",
    ],
  },
  "avatar-stack": {
    when: [
      "Show a few people at once: who is typing, who has seen a message, who is in a call.",
      "Hint at the members of a project in a small space, with +N for the rest.",
    ],
    whenNot: [
      "One circle for a whole group or team. Use GroupAvatar.",
      "A list of people to read and pick from. Use a list with Avatar and names.",
      "One person. Use Avatar.",
    ],
  },
  "group-avatar": {
    when: [
      "Stand for a group chat or a team in the space of one Avatar, such as in ConversationList.",
      "Show a group's members as small overlapping circles.",
    ],
    whenNot: [
      "Show several people side by side. Use AvatarStack.",
      "One person. Use Avatar.",
      "A workspace or brand with its own logo. Use Avatar with src.",
    ],
  },
  "message-actions": {
    when: [
      "Offer the actions on one message (react, reply, forward, pin, select) when the reader points at it, focuses it or taps it.",
      "Add a More menu with the rarer actions, such as Copy, Edit and Delete.",
    ],
    whenNot: [
      "Actions on many picked messages at once. Use MessageList selection with a bar of Buttons.",
      "A toolbar that is always shown above a document. Use ToggleGroup or Buttons in a row.",
      "A right-click menu on any item. Use ContextMenu.",
    ],
  },
  "emoji-picker": {
    when: [
      "Pick an emoji to put in a message or as a reaction.",
      "Let someone search a set of emoji by name.",
    ],
    whenNot: [
      "Pick from a few fixed reactions. Use the quick reactions in MessageActions.",
      "Pick an icon for a project or a page. Use a grid of icon Buttons in a Popover.",
      "Rate something. Use Rating.",
    ],
  },
  "attachment-preview": {
    when: [
      "Show files picked for a message while they upload, with a way to remove them.",
      "Show the files in a sent message, as links that open them.",
    ],
    whenNot: [
      "Show a picture that should be seen. Use Image.",
      "Pick files from a drop zone. Use a file input in a Field.",
      "A list of documents in a project. Use Table.",
    ],
  },
  "code-block": {
    when: [
      "Show code to read or copy in docs, a setup guide or a changelog.",
      "Point at the lines of a file that matter, with line numbers and highlighted lines.",
    ],
    whenNot: [
      "A word or a short name inside a sentence. Use a code element in the text.",
      "Code the reader edits. Use a code editor or a Textarea.",
      "A long log that streams in. Use a scrolling log view.",
    ],
  },
  "button-group": {
    when: [
      "Keep two to five related actions together, such as Copy, Edit and Delete in a toolbar.",
      "A main action with a menu of more next to it (a split button).",
    ],
    whenNot: [
      "A choice that stays selected, such as a view or alignment. Use ToggleGroup or Tabs.",
      "Unrelated actions, or a main action next to Cancel. Place the Buttons side by side.",
      "Moving between pages of results. Use Pagination.",
    ],
  },
  logo: {
    when: [
      "Show the product behind a sign-in option, an integration, a connected account or a model picker.",
      "Show a country in a region or currency picker, or beside a phone number or an address.",
    ],
    whenNot: [
      "Your own product's mark, other than Werewolf. Use an Image.",
      "A person or a team. Use Avatar.",
      "A generic action icon. Use an icon from the icon set.",
      "A language. A flag names a country, not a language; write the language's name.",
    ],
  },
  "rich-text-editor": {
    when: [
      "People write text that keeps its formatting: a description, a note, a post, the body of an email.",
      "The text is shown back as formatted HTML, with headings, lists, quotes or links.",
    ],
    whenNot: [
      "Plain text over several lines, such as a comment without formatting. Use Textarea.",
      "A chat message with send and attachments. Use Composer.",
      "Code to read or copy. Use CodeBlock.",
    ],
  },
  timeline: {
    when: [
      "Show events in the order they happened, such as the steps of an agent run, a deploy or the history of an order.",
      "An activity feed where each entry says who did what and when.",
    ],
    whenNot: [
      "Steps of a flow the user moves through. Use Stepper.",
      "A list of items with no order in time. Use a list or Table.",
      "A single status. Use Badge or Alert.",
    ],
  },
  "file-upload": {
    when: [
      "Let people add files to a form, a ticket or a project, by dragging them in or picking them.",
      "Show each file's upload progress, and let a failed upload be retried or removed.",
    ],
    whenNot: [
      "Attach files to a chat message. Use Composer with AttachmentPreview.",
      "Show files already sent, as links. Use AttachmentPreview with href.",
      "Pick one avatar that should be seen large. Show the image with a change Button.",
    ],
  },
  "conversation-list": {
    when: [
      "List the conversations beside a chat, with the last message, the time and unread counts.",
      "Switch between past chats with an assistant.",
    ],
    whenNot: [
      "The main navigation of an app. Use Sidebar.",
      "A list of people to pick from. Use Combobox.",
      "Rows of data with columns. Use Table.",
    ],
  },
  "otp-input": {
    when: [
      "Enter a short verification code from an email or SMS, checked digit by digit or in full.",
      "A code the platform can fill from the message, through the single input's autocomplete one-time-code.",
    ],
    whenNot: [
      "A longer identifier the user copies in full, such as an API key or a card number. Use Input.",
      "A numeric quantity the user adjusts. Use NumberInput.",
      "Free-form text. Use Input.",
    ],
  },
  "phone-input": {
    when: [
      "Collect an international phone number with a country dial code in checkout, verification or profile forms.",
      "Pair a searchable country picker directly beside the national phone number inside one unified field.",
    ],
    whenNot: [
      "Collect a single fixed-country number without a country code picker. Use Input with type tel.",
      "Enter an adjustable quantity or amount. Use NumberInput.",
    ],
  },
  label: {
    when: [
      "Name a form control with text that stays on screen while the user types.",
      "Mark a required field, or an optional one in a form where most fields are required.",
    ],
    whenNot: [
      "A control with a description or an error. Use Field, which links them to the control and sets the label for you.",
      "Text that names no control, such as the title of a section. Use a heading.",
      "Replacing it with a placeholder, which disappears as soon as the user types.",
    ],
  },
  metadata: {
    when: [
      "Show read-only facts about one item, each with its name: status, owner, dates, tags, an ID.",
      "A details panel beside the main content, with the names in one column and the values lined up next to them.",
      "A row of key facts, each name above its value, such as the plan, seats and renewal date of a subscription.",
    ],
    whenNot: [
      "Values the user edits. Use Field, which links the label to the control.",
      "Many records that share the same names, such as a list of projects. Use Table, with the names once in its header.",
      "A status alone next to an item, with no name for it. Use Badge.",
    ],
  },
  pagination: {
    when: [
      "Move between pages of a long list or table, with the total number of pages known.",
      "Lists whose pages have a URL, so a page can be shared and reloaded.",
    ],
    whenNot: [
      "A short list. Show it whole.",
      "The steps of a flow.",
      "Sections of one page. Use Tabs.",
    ],
  },
  popover: {
    when: [
      "A few controls next to the button that opens them: a share link, filters, a quick setting.",
      "Content the user acts in without leaving the page, which closes on Escape or a press outside.",
    ],
    whenNot: [
      "A list of actions. Use DropdownMenu.",
      "A hint on hover or focus, with no controls. Use Tooltip.",
      "A long form, or input the user must not lose on a press outside. Use Dialog.",
    ],
  },
  progress: {
    when: [
      "Show how much of a task is done when the amount is known: an upload, an import, the files of a sync.",
      "A task long enough for the user to wait on, named above the bar.",
    ],
    whenNot: [
      "Work whose amount is never known, such as checking a value. Use Spinner.",
      "Content whose layout you know while it loads, such as a list. Use Skeleton.",
      "The steps of a flow the user moves through, such as a setup wizard.",
    ],
  },
  "radio-group": {
    when: [
      "Pick exactly one of two to five options the user should see and compare at once, such as a plan.",
      "Options that need a second line to say what they mean.",
    ],
    whenNot: [
      "More than five options, or options the user already knows, such as a country. Use Select.",
      "Turning one setting on or off. Use Switch.",
      "Picking several options. Use Checkbox.",
    ],
  },
  rating: {
    when: [
      "Collect a short score, such as a product review, in whole or half-star steps.",
      "Show a read-only score with an accessible value for assistive technology.",
    ],
    whenNot: [
      "Collect more than ten choices. Use Slider or NumberInput.",
      "Ask a yes or no question. Use a checkbox or Switch.",
    ],
  },
  select: {
    when: [
      "Pick one value from a known list of options, such as the role of a team member.",
      "Fit a choice into the space of one field, next to an Input or Button of the same size.",
      "A longer list split into labelled groups, with a line between them.",
    ],
    whenNot: [
      "A yes or no choice. Use a native checkbox.",
      "Going to another page or running an action. Use a link or Button.",
      "Text the user types freely. Use Input.",
    ],
  },
  separator: {
    when: [
      "Split content into groups where spacing alone doesn't show where one ends: sections of a card, groups of menu items.",
      "Split items in a row, such as links in a footer or buttons in a toolbar.",
    ],
    whenNot: [
      "Framing content on all sides. Use Card.",
      "A line under every row of a list or table; rows have their own borders.",
      "Naming a group. Write a heading.",
    ],
  },
  "scroll-area": {
    when: [
      "Keep a long list, panel or code block inside a fixed or maximum height while the page stays still.",
      "Give a scrollable region a thin native scrollbar that follows the current theme.",
    ],
    whenNot: [
      "The whole page should scroll with its content.",
      "A list is too long to scan and needs search. Use Combobox.",
    ],
  },
  sheet: {
    when: [
      "Work in a side panel next to the page: the details of a row, filters, a short form, a file upload.",
      "Navigation on a narrow screen, from the start edge, or a few choices on a phone, from the bottom.",
    ],
    whenNot: [
      "Confirming an action that destroys data. Use AlertDialog.",
      "A focused task that stands on its own, such as renaming a project. Use Dialog.",
      "A menu of actions. Use DropdownMenu.",
    ],
  },
  sidebar: {
    when: [
      "Top-level navigation that stays beside the page across a whole product.",
      "A long list of destinations grouped into named sections.",
    ],
    whenNot: [
      "Switching between views of the same content. Use Tabs.",
      "A short list of actions anchored to a control. Use DropdownMenu.",
      "One optional section on a page. Use Accordion.",
    ],
  },
  skeleton: {
    when: [
      "Hold the place of content whose layout you know during its first load: a card, a list of comments, a profile.",
      "Keep the page from jumping when the content comes in.",
    ],
    whenNot: [
      "An action that takes a moment, such as saving. Use Spinner.",
      "Work whose amount is known, such as an upload. Use Progress.",
    ],
  },
  slider: {
    when: [
      "Pick a number where the feel matters more than the exact value: volume, zoom, brightness.",
      "Pick a range between two values, such as a price filter.",
    ],
    whenNot: [
      "An exact number, such as a quantity. Use Input.",
      "A few named choices. Use RadioGroup, or Select for a long list.",
      "Showing how much of a task is done. Use Progress.",
    ],
  },
  spinner: {
    when: [
      "Show that work runs when its length is unknown: loading comments, checking a value.",
      "A small region or a control that waits, right where the result will appear.",
    ],
    whenNot: [
      "Work whose amount is known, such as an upload. Use Progress.",
      "A page or list whose layout you know while it loads. Use Skeleton.",
    ],
  },
  switch: {
    when: [
      "Turn a setting on or off where the change applies at once, such as email notifications.",
      "A row of settings on a settings page, each with its own switch.",
    ],
    whenNot: [
      "A choice that waits for Save, or accepting terms. Use Checkbox.",
      "Picking one of several options. Use RadioGroup.",
    ],
  },
  table: {
    when: [
      "A list of records the user compares along columns: members, invoices, deployments.",
      "Numbers that line up down a column, such as amounts or counts.",
      "Rows the user picks and then acts on together, such as removing several members, with TableSelection.",
    ],
    whenNot: [
      "A single list of items with one or two lines each. Use a list of rows instead.",
      "A grid of cards, such as projects with images. Use Card.",
      "Layout. Use flex or grid classes.",
    ],
  },
  tabs: {
    when: [
      "Split one page or card into a few sections the user switches between in place: Overview, Activity, Settings.",
      "Switch between views of the same content in a small space, such as files as a grid or a list, with the segmented look.",
      "A segmented control across a phone screen, every tab an equal share, with fullWidth.",
    ],
    whenNot: [
      "Going to another page. Use a link; tabs swap panels in place.",
      "Running an action, such as saving or exporting. Use Button.",
      "Picking a value for a form field. Use Select.",
      "The steps of a flow that must be done in order.",
    ],
  },
  tooltip: {
    when: [
      "Name what an icon button does for sighted users, in the same words as its aria-label.",
      "Show a detail some users want but nobody needs, such as the full date behind 2 hours ago.",
    ],
    whenNot: [
      "Anything a user must read to finish a task. Write it on the page, or in the description of a Field.",
      "Links, buttons or other controls inside the hint. Use Dialog for anything the user acts on.",
      "The only name of an icon button. Give the button aria-label as well.",
    ],
  },
  tokenizer: {
    when: [
      "Collect several short values of the same kind in one field: email addresses, tags.",
      "Values the user types freely, each shown as a removable chip.",
    ],
    whenNot: [
      "One value. Use Input.",
      "Picking from a known list. Use Combobox, or Checkbox for a short list.",
      "Showing values the user can't change. Use Token.",
    ],
  },
  textarea: {
    when: [
      "Text over several lines: a description, a comment, a message to the team.",
      "A value the user pastes in, such as a list of addresses, one per line.",
    ],
    whenNot: [
      "A single line, such as a name, an email or a search. Use Input.",
      "Picking from known options. Use Select.",
    ],
  },
  toast: {
    when: [
      "Confirm an action the user just took, without stopping them: Changes saved, Link copied.",
      "Offer a quick undo right after an action, when the same undo also exists elsewhere.",
    ],
    whenNot: [
      "An error that blocks work. Show it in the page, next to what failed, for example with Field.",
      "A question or a decision. Use AlertDialog.",
      "A state that lasts, such as a failed build. Use Badge.",
    ],
  },
  token: {
    when: [
      "Show a design token name or another short machine value, in tables or inside running text.",
      "Show the color of a color token with a swatch next to its name.",
      "Show values the user picked and can take out again, such as active filters, with onRemove.",
    ],
    whenNot: [
      "Status or categories. Use Badge.",
      "As a button or link on its own. To make a token copyable, wrap it in a button and give the button the label.",
    ],
  },
  collapsible: {
    when: [
      "Hide and show one optional section, such as advanced form fields or an assistant reasoning summary.",
      "Disclose content in place without adding a heading element.",
    ],
    whenNot: [
      "A stack of sections with dividers or arrow-key navigation between titles. Use Accordion.",
      "Switching between views of the same content. Use Tabs.",
    ],
  },
  "copy-button": {
    when: [
      "Let users copy a command, token, URL, or short snippet in one press.",
      "Show in-place confirmation on the button with a polite screen-reader status announcement.",
    ],
    whenNot: [
      "Display a multi-line code snippet with syntax highlighting and line numbers. Use CodeBlock.",
      "Trigger a general action that does not write to the clipboard. Use Button.",
    ],
  },
  "tool-call": {
    when: [
      "Display individual tool or function invocations in an assistant stream with status, duration and expandable details.",
      "Let readers inspect raw arguments and outputs on demand without cluttering the conversation.",
    ],
    whenNot: [
      "General chronological events such as an order history or activity feed. Use Timeline.",
      "Standalone syntax-highlighted code with a copy button. Use CodeBlock.",
      "General page FAQ sections or form disclosures. Use Accordion.",
    ],
  },
  citation: {
    when: [
      "Attach inline numbered source references to RAG or AI answers with a keyboard- and touch-accessible preview.",
      "Let readers verify the source domain, title and excerpt before opening an external link.",
    ],
    whenNot: [
      "Standard navigation links in prose. Use Link.",
      "Design token names or short machine values. Use Token.",
      "Hover-only previews that do not need touch activation. Use HoverCard.",
    ],
  },
}
