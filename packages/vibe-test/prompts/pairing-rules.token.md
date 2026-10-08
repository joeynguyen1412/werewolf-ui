### Pairing rule 1: danger fill
Anything on `--color-danger` uses the danger on-tokens: text `--color-text-on-danger`, icons `--color-icon-on-danger`, hover `--color-overlay-hover-on-danger`. Never plain text colors on red.

<button class="btn-danger"><svg aria-hidden="true"><!-- trash icon --></svg> Delete project</button>

.btn-danger { background: var(--color-danger); color: var(--color-text-on-danger); }
.btn-danger svg { color: var(--color-icon-on-danger); }
.btn-danger:hover { background-image: linear-gradient(var(--color-overlay-hover-on-danger), var(--color-overlay-hover-on-danger)); }

### Pairing rule 2: control borders
Every bordered control (input, textarea, select trigger, custom field) uses `--color-border-control`, invalid state (`aria-invalid="true"`) `--color-border-danger`. Never a --color-text-* color as a border.

<input class="field" aria-invalid="true">

.field { border-radius: var(--radius-element); border: var(--border-width) solid var(--color-border-control); background: var(--color-background-sunken); color: var(--color-text-primary); }
.field[aria-invalid="true"] { border-color: var(--color-border-danger); }
