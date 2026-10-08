### Pairing rule 1: danger fill
Anything on `bg-danger` uses the danger on-tokens: text `text-text-on-danger`, icons `text-icon-on-danger`, hover `overlay-hover-on-danger`. Never plain text colors on red. Prefer the component.

<Button variant="destructive">Delete project</Button>

// hand-built, same pairing
<button className="bg-danger text-text-on-danger [&_svg]:text-icon-on-danger hover:overlay-hover-on-danger">
  <TrashIcon /> Delete
</button>

### Pairing rule 2: control borders
Every bordered control (input, textarea, select trigger, custom field) uses `border-border-control`, invalid state `aria-invalid:border-border-danger`. Never a text-* color as a border.

<input
  aria-invalid={hasError}
  className="rounded-element border border-border-control bg-background-sunken text-text-primary aria-invalid:border-border-danger"
/>
