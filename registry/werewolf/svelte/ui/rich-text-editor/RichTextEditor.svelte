<script lang="ts">
  import { onDestroy, onMount, tick, untrack } from "svelte"
  import { Editor } from "@tiptap/core"
  import StarterKit from "@tiptap/starter-kit"
  import IconCheck from "@tabler/icons-svelte-runes/icons/check"
  import IconLinkOff from "@tabler/icons-svelte-runes/icons/link-off"
  import IconX from "@tabler/icons-svelte-runes/icons/x"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { Input, InputGroup, InputGroupButton } from "@/registry/werewolf/svelte/ui/input"
  import { Toggle, toggleVariants } from "@/registry/werewolf/svelte/ui/toggle"
  import { Toolbar, ToolbarSeparator } from "@/registry/werewolf/svelte/ui/toolbar"
  import { Tooltip, TooltipGroup } from "@/registry/werewolf/svelte/ui/tooltip"
  import {
    ANNOUNCE_DELAY_MS,
    DEFAULT_LABELS,
    TOOLS,
    announceFrom,
    defaultCountLabel,
    htmlOf,
    isMac,
    maxLengthExtension,
    normalizeHref,
    replaceDocument,
    richTextContentClassName,
    richTextCountClassName,
    richTextDefaultToolbar,
    richTextEditorClassName,
    richTextLinkRowClassName,
    richTextPlaceholderClassName,
    richTextSeparatorClassName,
    richTextToolClassName,
    richTextToolbarClassName,
    shortcut,
    shortcutsExtension,
    toolGroups,
    type EditorActions,
    type RichTextEditorProps,
    type RichTextTool,
  } from "."

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    placeholder,
    toolbar = richTextDefaultToolbar,
    rows = 4,
    maxRows,
    disabled = false,
    readOnly = false,
    invalid = false,
    required = false,
    name,
    autofocus = false,
    maxlength,
    showCount = false,
    countLabel = defaultCountLabel,
    labels: labelsProp,
    contentClass,
    id: idProp,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    "aria-invalid": ariaInvalid,
    class: className,
  }: RichTextEditorProps = $props()

  const generatedId = $props.id()
  const id = $derived(idProp ?? `rich_text_${generatedId.replace(/[^a-zA-Z0-9_]/g, "")}`)
  const toolbarId = $derived(`${id}_toolbar`)
  const countId = $derived(`${id}_count`)
  const labels = $derived({ ...DEFAULT_LABELS, ...labelsProp })
  const isInvalid = $derived(invalid || ariaInvalid === true || ariaInvalid === "true")
  const editable = $derived(!disabled && !readOnly)

  const groups = $derived(toolbar === false ? [] : toolGroups(toolbar))
  const tools = $derived(groups.flat())
  const has = (tool: RichTextTool) => toolbar === false || tools.includes(tool)
  // The formats the schema allows. The editor is built again only when this list changes.
  const formats = $derived(
    ["bold", "italic", "underline", "strike", "code", "bulletList", "orderedList", "blockquote", "codeBlock", "link"].filter((f) => has(f as RichTextTool)),
  )
  const levels = $derived(([1, 2, 3] as const).filter((l) => has(`heading${l}` as RichTextTool)))
  const schemaKey = $derived(`${formats.join(",")}|${levels.join(",")}`)

  const actions: EditorActions = {}
  let lastEmitted: string | undefined
  // svelte-ignore state_referenced_locally
  let html = $state(value ?? defaultValue ?? "")
  let editor = $state.raw<Editor>()
  // Bumped on every transaction, so what the toolbar shows follows the document at once.
  let revision = $state(0)
  let labelIds = $state<string>()

  // The editable element carries the textbox role and every name and description, so it reads as one field.
  const attributes = $derived.by(() => {
    const described = [ariaDescribedby, showCount ? countId : undefined].filter(Boolean).join(" ")
    const attrs: Record<string, string | undefined> = {
      id,
      role: "textbox",
      "aria-multiline": "true",
      "data-slot": "rich-text-editor-content",
      class: cn(richTextContentClassName, contentClass),
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledby ?? labelIds,
      "aria-describedby": described || undefined,
      "aria-invalid": isInvalid ? "true" : undefined,
      "aria-required": required ? "true" : undefined,
      "aria-readonly": readOnly ? "true" : undefined,
      "aria-disabled": disabled ? "true" : undefined,
      "aria-placeholder": placeholder,
      "aria-controls": groups.length && editable ? toolbarId : undefined,
    }
    for (const key of Object.keys(attrs)) if (attrs[key] === undefined) delete attrs[key]
    return attrs as Record<string, string>
  })

  // Replaces the document without a history step and without reporting it back.
  function setDocument(current: Editor, next: string) {
    replaceDocument(current, next)
    lastEmitted = next
    html = next
  }

  let destroyed = false
  function build() {
    const kept = lastEmitted ?? value ?? defaultValue ?? ""
    editor?.destroy()
    const list = formats
    const on = (format: string) => (list.includes(format) ? {} : false)
    // Made without a place on the page: the block below mounts it once it renders.
    editor = new Editor({
      element: null,
      editable,
      autofocus: autofocus ? "end" : false,
      // A toolbar change builds the editor again; it keeps what was typed.
      content: kept,
      editorProps: { attributes },
      extensions: [
        StarterKit.configure({
          bold: on("bold"),
          italic: on("italic"),
          underline: on("underline"),
          strike: on("strike"),
          code: on("code"),
          bulletList: on("bulletList"),
          orderedList: on("orderedList"),
          listItem: list.includes("bulletList") || list.includes("orderedList") ? {} : false,
          listKeymap: list.includes("bulletList") || list.includes("orderedList") ? {} : false,
          blockquote: on("blockquote"),
          codeBlock: on("codeBlock"),
          heading: levels.length ? { levels: [...levels] } : false,
          horizontalRule: false,
          link: list.includes("link")
            ? { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noopener noreferrer nofollow", target: null } }
            : false,
        }),
        maxLengthExtension(() => maxlength),
        shortcutsExtension(actions),
      ],
      onTransaction: () => {
        queueMicrotask(() => {
          if (!destroyed) revision++
        })
      },
      onUpdate: ({ editor: current }) => {
        const next = htmlOf(current)
        lastEmitted = next
        html = next
        value = next
        onValueChange?.(next)
      },
    })
  }

  // Built after mount, because server markup and the first client render must agree.
  onMount(() => {
    untrack(build)
  })
  let builtKey: string | undefined
  $effect(() => {
    const key = schemaKey
    if (builtKey !== undefined && key !== builtKey) untrack(build)
    builtKey = key
  })
  onDestroy(() => {
    destroyed = true
    editor?.destroy()
    clearTimeout(announceTimer)
    unbindLabels?.()
  })

  const view = $derived.by(() => {
    void revision
    const current = editor
    if (!current) return null
    const active: Partial<Record<RichTextTool, boolean>> = {}
    const enabled: Partial<Record<RichTextTool, boolean>> = {}
    for (const tool of tools) {
      const def = TOOLS[tool]
      active[tool] = def.active?.(current) ?? false
      enabled[tool] = def.can ? def.can(current) : true
    }
    return { active, enabled, empty: current.isEmpty, length: current.state.doc.textContent.length }
  })

  // A bound value that changed outside the editor replaces the document, without reporting it back.
  $effect(() => {
    const next = value
    const current = editor
    untrack(() => {
      if (!current || next === undefined || next === lastEmitted || next === htmlOf(current)) return
      setDocument(current, next)
    })
  })

  $effect(() => {
    const on = editable
    untrack(() => {
      if (!on) linkOpen = false
      if (editor && editor.isEditable !== on) editor.setEditable(on, false)
    })
  })

  $effect(() => {
    const next = attributes
    const current = editor
    untrack(() => {
      if (current && !current.isDestroyed) current.setOptions({ editorProps: { ...current.options.editorProps, attributes: next } })
    })
  })

  // A <label for> does not name or focus an editable div on its own. Without an aria name, the labels that point at
  // the id name the field, and a press on them focuses it, as with a native control (FieldLabel inside a Field).
  let unbindLabels: (() => void) | undefined
  $effect(() => {
    const current = editor
    const fieldId = id
    const named = Boolean(ariaLabel || ariaLabelledby)
    untrack(() => {
      unbindLabels?.()
      unbindLabels = undefined
      if (!current || named) return
      const found = [...document.querySelectorAll("label")].filter((label) => label.htmlFor === fieldId)
      if (!found.length) return
      labelIds = found.map((label, i) => (label.id ||= `${fieldId}_label${i || ""}`)).join(" ")
      const focus = () => current.commands.focus()
      found.forEach((label) => label.addEventListener("click", focus))
      unbindLabels = () => found.forEach((label) => label.removeEventListener("click", focus))
    })
  })

  // Toolbar: one tab stop over the enabled tools, the arrow keys, Home and End move between them (Toolbar's composite
  // focus). Escape goes back to the text.
  const isToolEnabled = (tool: RichTextTool) => editable && !!editor && (view?.enabled[tool] ?? TOOLS[tool].can === undefined)
  const toolButtons = () =>
    [...(document.getElementById(toolbarId)?.querySelectorAll<HTMLButtonElement>('[data-slot="rich-text-editor-tool"]') ?? [])].filter((b) => !b.disabled)

  // Link row: an address field under the toolbar for the selection or the link at the caret.
  let linkOpen = $state(false)
  let linkDraft = $state("")
  let linkInvalid = $state(false)
  let linkRow: HTMLElement | null = $state(null)
  const focusLinkInput = () => linkRow?.querySelector("input")?.focus()

  function openLink() {
    const current = editor
    if (!current || !current.isEditable) return
    linkDraft = (current.getAttributes("link").href as string | undefined) ?? ""
    linkInvalid = false
    linkOpen = true
    void tick().then(focusLinkInput)
  }
  function closeLink() {
    linkOpen = false
    editor?.commands.focus()
  }
  function applyLink() {
    const current = editor
    if (!current) return
    const href = normalizeHref(linkDraft)
    if (!href) {
      current.chain().focus().extendMarkRange("link").unsetLink().run()
      linkOpen = false
      return
    }
    const { empty } = current.state.selection
    const onLink = current.isActive("link")
    const done = !current.can().setLink({ href })
      ? false
      : empty && !onLink
        ? current.chain().focus().insertContent({ type: "text", text: linkDraft.trim(), marks: [{ type: "link", attrs: { href } }] }).run()
        : current.chain().focus().extendMarkRange("link").setLink({ href }).run()
    if (!done) {
      // The address was refused (such as a script URL). Keep the row open and say so on the field.
      linkInvalid = true
      focusLinkInput()
      return
    }
    linkOpen = false
  }
  function removeLink() {
    editor?.chain().focus().extendMarkRange("link").unsetLink().run()
    linkOpen = false
  }
  function onLinkKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode === 229) return
    if (event.key === "Enter") {
      event.preventDefault()
      applyLink()
    } else if (event.key === "Escape") {
      event.preventDefault()
      closeLink()
    }
  }
  function onLinkInput(next: string | number | undefined) {
    linkDraft = String(next ?? "")
    linkInvalid = false
  }

  $effect(() => {
    const linkTool = has("link") && groups.length > 0
    const toolbarFocus = groups.length > 0 && editable
    actions.openLink = linkTool ? openLink : undefined
    actions.focusToolbar = toolbarFocus ? () => toolButtons().find((b) => b.tabIndex === 0)?.focus() : undefined
  })

  // A press on a tool runs its command; the tool's pressed state comes from the document, not from the press.
  function onToolClick(tool: RichTextTool, event: MouseEvent) {
    event.preventDefault()
    const current = editor
    if (!current) return
    if (tool === "link") return linkOpen ? closeLink() : openLink()
    TOOLS[tool].run?.(current)
  }
  function onToolbarKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode === 229 || event.key !== "Escape") return
    event.preventDefault()
    editor?.commands.focus()
  }
  const pressedOf = (tool: RichTextTool) => (tool === "link" ? (view?.active.link ?? false) || linkOpen : (view?.active[tool] ?? false))

  // Count and its announcement near the limit, as in Textarea.
  const length = $derived(view?.length ?? 0)
  const remaining = $derived(maxlength === undefined ? undefined : maxlength - length)
  let announcement = $state("")
  let announceTimer: ReturnType<typeof setTimeout> | undefined
  $effect(() => {
    const left = remaining
    const label = countLabel
    clearTimeout(announceTimer)
    if (!showCount || left === undefined || maxlength === undefined || left > announceFrom(maxlength)) {
      announcement = ""
      return
    }
    announceTimer = setTimeout(() => (announcement = label(left)), ANNOUNCE_DELAY_MS)
  })

  let mac = $state(false)
  onMount(() => (mac = isMac()))
  const keysOf = (tool: RichTextTool) => (TOOLS[tool].keys ? shortcut(TOOLS[tool].keys!, mac) : undefined)
  const tipOf = (tool: RichTextTool) => {
    const keys = keysOf(tool)
    return keys ? `${labels[tool]}  ${keys.shown}` : labels[tool]
  }

  const showToolbar = $derived(groups.length > 0 && !readOnly)
  let focused = $state(false)
  let composing = $state(false)
  // Height in lines of text, for the editable area's min and max height.
  const boxStyle = $derived(
    [
      `--rich-text-min-height: calc(${rows}lh + 2 * var(--spacing-sm))`,
      maxRows ? `--rich-text-max-height: calc(${maxRows}lh + 2 * var(--spacing-sm))` : `--rich-text-max-height: none`,
    ].join("; "),
  )
  const toolClass = cn(toggleVariants({ size: "sm", iconOnly: true }), richTextToolClassName)
  const holdFocus = (event: MouseEvent) => event.preventDefault()
  // Puts the editor's editable text in the element, and takes it out when the editor is built again or removed.
  const mount = (current: Editor) => (element: HTMLElement) => {
    current.mount(element)
    return () => {
      if (!current.isDestroyed) current.unmount()
    }
  }
</script>

<div
  data-slot="rich-text-editor"
  data-disabled={disabled ? "" : undefined}
  data-readonly={readOnly ? "" : undefined}
  data-invalid={isInvalid ? "" : undefined}
  data-focused={focused ? "" : undefined}
  class={cn(richTextEditorClassName, className)}
  style={boxStyle}
>
  {#if showToolbar}
    <TooltipGroup>
      <Toolbar
        id={toolbarId}
        aria-label={labels.toolbar}
        aria-controls={id}
        aria-disabled={disabled || undefined}
        data-slot="rich-text-editor-toolbar"
        class={richTextToolbarClassName}
        onkeydown={onToolbarKeydown}
      >
        {#each groups as group, g (g)}
          {#if g > 0}<ToolbarSeparator data-slot="rich-text-editor-separator" class={richTextSeparatorClassName} />{/if}
          {#each group as tool (tool)}
            {#each [TOOLS[tool].icon] as Icon (tool)}
              <Tooltip content={tipOf(tool)}>
                {#snippet child({ props })}
                  {#if TOOLS[tool].toggle}
                    <Toggle
                      {...props}
                      data-slot="rich-text-editor-tool"
                      data-tool={tool}
                      aria-label={labels[tool]}
                      aria-keyshortcuts={keysOf(tool)?.aria}
                      disabled={!isToolEnabled(tool)}
                      tabindex={-1}
                      size="sm"
                      iconOnly
                      class={richTextToolClassName}
                      pressed={pressedOf(tool)}
                      onclick={(event: MouseEvent) => onToolClick(tool, event)}
                      onmousedown={holdFocus}
                    >
                      <Icon size={16} />
                    </Toggle>
                  {:else}
                    <button
                      {...props}
                      data-slot="rich-text-editor-tool"
                      data-tool={tool}
                      aria-label={labels[tool]}
                      aria-keyshortcuts={keysOf(tool)?.aria}
                      disabled={!isToolEnabled(tool)}
                      tabindex="-1"
                      type="button"
                      class={toolClass}
                      onmousedown={holdFocus}
                      onclick={(event) => onToolClick(tool, event)}
                    >
                      <Icon size={16} />
                    </button>
                  {/if}
                {/snippet}
              </Tooltip>
            {/each}
          {/each}
        {/each}
      </Toolbar>
    </TooltipGroup>
  {/if}
  {#if showToolbar && linkOpen}
    <div bind:this={linkRow} data-slot="rich-text-editor-link" class={richTextLinkRowClassName}>
      <InputGroup size="sm" class="flex-1">
        <Input
          type="url"
          inputmode="url"
          aria-label={labels.linkUrl}
          placeholder={labels.linkPlaceholder}
          invalid={linkInvalid}
          value={linkDraft}
          onValueChange={onLinkInput}
          onkeydown={onLinkKeydown}
        />
        <InputGroupButton iconOnly aria-label={labels.applyLink} onclick={applyLink}><IconCheck size={16} /></InputGroupButton>
        {#if view?.active.link}
          <InputGroupButton iconOnly aria-label={labels.removeLink} onclick={removeLink}><IconLinkOff size={16} /></InputGroupButton>
        {/if}
        <InputGroupButton iconOnly aria-label={labels.cancelLink} onclick={closeLink}><IconX size={16} /></InputGroupButton>
      </InputGroup>
    </div>
  {/if}
  <div
    class="relative min-w-0"
    onfocusin={() => (focused = true)}
    onfocusout={() => {
      focused = false
      composing = false
    }}
    oncompositionstart={() => (composing = true)}
    oncompositionend={() => (composing = false)}
  >
    {#if editor}
      {#each [editor] as current (current)}<div {@attach mount(current)}></div>{/each}
    {:else}
      <!-- Holds the height until the editor mounts on the client. -->
      <div aria-hidden="true" class={richTextContentClassName}></div>
    {/if}
    {#if placeholder && !composing && (view?.empty ?? !html)}
      <p aria-hidden="true" data-slot="rich-text-editor-placeholder" class={richTextPlaceholderClassName}>{placeholder}</p>
    {/if}
  </div>
  {#if showCount}
    <span id={countId} data-slot="rich-text-editor-count" class={richTextCountClassName}>{maxlength === undefined ? length : `${length} / ${maxlength}`}</span>
    <span data-slot="rich-text-editor-count-status" role="status" class="sr-only">{announcement}</span>
  {/if}
  {#if name}<input type="hidden" {name} value={html} {disabled} />{/if}
</div>
