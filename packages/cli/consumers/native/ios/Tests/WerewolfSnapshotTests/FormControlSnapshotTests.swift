import SwiftUI
import WerewolfNative
import XCTest

extension WerewolfComponentSnapshotTests {
    func testButton() {
        assertWerewolfSnapshot(appearances: SnapshotConfig.fullAppearances) {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfButton(size: .sm, variant: .solid, action: {}) { Text("Small solid") }
                WerewolfButton(size: .md, variant: .solid, action: {}) { Text("Save changes") }
                WerewolfButton(size: .lg, variant: .secondary, action: {}) { Text("Secondary action") }
                WerewolfButton(fullWidth: true, size: .xl, variant: .solid, action: {}) { Text("Continue") }
                WerewolfButton(size: .md, variant: .soft, action: {}) { Text("Soft") }
                WerewolfButton(size: .md, variant: .ghost, action: {}) { Text("Ghost") }
                WerewolfButton(size: .md, variant: .link, action: {}) { Text("Link action") }
                WerewolfButton(size: .md, variant: .destructive, action: {}) { Text("Delete project") }
                WerewolfButton(size: .md, variant: .destructiveSoft, action: {}) { Text("Remove item") }
                WerewolfButton(size: .md, variant: .glass, action: {}) { Text("Glass") }
                HStack(spacing: 8) {
                    WerewolfButton(iconOnly: true, accessibilityLabel: "Back", shape: .circle, variant: .ghost, action: {}) {
                        Image(systemName: "chevron.left")
                    }
                    WerewolfButton(size: .md, variant: .solid, action: {}) { Text("Disabled") }
                        .disabled(true)
                    WerewolfButton(size: .md, variant: .destructiveSoft, action: {}) { Text("Off soft") }
                        .disabled(true)
                    WerewolfButton(size: .md, variant: .link, action: {}) { Text("Off link") }
                        .disabled(true)
                }
                HStack(spacing: 8) {
                    WerewolfButton(loading: true, variant: .solid, action: {}) { Text("Save") }
                    WerewolfButton(loading: true, loadingText: "Saving", variant: .secondary, action: {}) { Text("Save") }
                    WerewolfButton(iconOnly: true, accessibilityLabel: "Loading", loading: true, variant: .secondary, action: {}) {
                        Image(systemName: "plus")
                    }
                }
            }
        }
    }

    func testButtonGroup() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 12) {
                WerewolfButtonGroup {
                    WerewolfButton(action: {}) { Text("Copy") }
                    WerewolfButton(action: {}) { Text("Paste") }
                }
                WerewolfButtonGroup(variant: .solid) {
                    WerewolfButton(action: {}) { Text("Publish") }
                    WerewolfButtonGroupSeparator()
                    WerewolfButton(iconOnly: true, accessibilityLabel: "More", action: {}) {
                        Image(systemName: "chevron.down")
                    }
                }
                WerewolfButtonGroup(attached: false) {
                    WerewolfButton(action: {}) { Text("Previous") }
                    WerewolfButton(action: {}) { Text("Next") }
                }
                WerewolfButtonGroup(orientation: .vertical) {
                    WerewolfButton(action: {}) { Text("Rename") }
                    WerewolfButton(variant: .destructive, action: {}) { Text("Delete") }
                }
            }
        }
    }

    func testInput() {
        assertWerewolfSnapshot(appearances: SnapshotConfig.fullAppearances) {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfInput(
                    value: "Werewolf UI",
                    onValueChange: { _ in },
                    placeholder: "Project name",
                    leadingIcon: nil as WerewolfInput.WerewolfAbsentSlot?,
                    leadingText: nil as WerewolfInput.WerewolfAbsentSlot?,
                    size: .sm,
                    trailingIcon: nil as WerewolfInput.WerewolfAbsentSlot?,
                    trailingText: nil as WerewolfInput.WerewolfAbsentSlot?
                )
                WerewolfInput(
                    value: "hello@werewolf-ui.dev",
                    onValueChange: { _ in },
                    placeholder: "Email",
                    leadingIcon: nil as WerewolfInput.WerewolfAbsentSlot?,
                    leadingText: nil as WerewolfInput.WerewolfAbsentSlot?,
                    size: .md,
                    trailingIcon: nil as WerewolfInput.WerewolfAbsentSlot?,
                    trailingText: nil as WerewolfInput.WerewolfAbsentSlot?
                )
                WerewolfInput(
                    value: "",
                    onValueChange: { _ in },
                    placeholder: "Search components",
                    leadingIcon: Image(systemName: "magnifyingglass"),
                    leadingText: nil as WerewolfInput.WerewolfAbsentSlot?,
                    size: .lg,
                    trailingIcon: nil as WerewolfInput.WerewolfAbsentSlot?,
                    trailingText: nil as WerewolfInput.WerewolfAbsentSlot?
                )
                WerewolfInput(
                    value: "Invalid value",
                    onValueChange: { _ in },
                    invalid: true,
                    size: .xl
                )
                WerewolfInput(value: "Read only", onValueChange: { _ in })
                    .disabled(true)
            }
        }
    }

    func testTextarea() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfTextarea(value: "Short note", onValueChange: { _ in }, placeholder: "Add a comment", size: .sm)
                WerewolfTextarea(value: "Multi-line description text for layout verification.", onValueChange: { _ in }, placeholder: "Add a comment", size: .md)
                WerewolfTextarea(value: "", onValueChange: { _ in }, placeholder: "Large comment", size: .lg)
                WerewolfTextarea(value: "", onValueChange: { _ in }, placeholder: "Extra large comment", size: .xl)
            }
        }
    }

    func testNumberInput() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfNumberInput(value: 2, onValueChange: { _ in }, min: 1, max: 10, placeholder: "Amount", size: .sm)
                WerewolfNumberInput(value: 4, onValueChange: { _ in }, min: 1, max: 10, placeholder: "Amount", size: .md)
                WerewolfNumberInput(value: 8, onValueChange: { _ in }, min: 1, max: 10, placeholder: "Amount", size: .lg)
                WerewolfNumberInput(defaultValue: 3, invalid: true, showStepButtons: false)
                WerewolfNumberInput(defaultValue: 3)
                    .disabled(true)
            }
        }
    }

    func testOtpInput() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfOtpInput(value: "123", onValueChange: { _ in }, onComplete: { _ in }, size: .lg, variant: .joined)
                WerewolfOtpInput(value: "A1B2", onValueChange: { _ in }, length: 6, pattern: .alphanumeric, size: .md, variant: .split)
                WerewolfOtpInput(value: "123456", onValueChange: { _ in }, invalid: true)
                WerewolfOtpInput(value: "12", onValueChange: { _ in }, length: 4, size: .xl)
                    .disabled(true)
            }
        }
    }

    func testCounter() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfCounter(value: 2, onValueChange: { _ in }, min: 1, max: 8, size: .sm)
                WerewolfCounter(value: 3, onValueChange: { _ in }, min: 1, max: 8, size: .md)
                WerewolfCounter(value: 4, onValueChange: { _ in }, min: 1, max: 8, size: .lg)
                WerewolfCounter(value: 5, onValueChange: { _ in }, min: 1, max: 8, size: .xl)
                WerewolfCounter(defaultValue: 1, step: 0.5, invalid: true)
                WerewolfCounter(defaultValue: 3)
                    .disabled(true)
            }
        }
    }

    func testCheckbox() {
        assertWerewolfSnapshot(appearances: SnapshotConfig.fullAppearances) {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfCheckbox(checked: false, onCheckedChange: { _ in }, label: Text("Email me product updates"))
                WerewolfCheckbox(checked: true, onCheckedChange: { _ in }, label: Text("Weekly digest"), description: Text("A summary every Monday."))
                WerewolfCheckbox(checked: false, onCheckedChange: { _ in }, label: Text("Select all rows"), indeterminate: true)
                WerewolfCheckbox(checked: true, onCheckedChange: { _ in }, label: Text("Sign in with SSO"))
                    .disabled(true)
                WerewolfCheckbox(checked: false, onCheckedChange: { _ in }, label: Text("I accept the terms"), invalid: true)
            }
        }
    }

    func testSwitch() {
        assertWerewolfSnapshot(appearances: SnapshotConfig.fullAppearances) {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfSwitch(checked: false, onCheckedChange: { _ in }, label: Text("Notifications"), size: .md)
                WerewolfSwitch(checked: true, onCheckedChange: { _ in }, label: Text("Dark mode"), size: .lg)
                WerewolfSwitch(checked: true, onCheckedChange: { _ in }, label: Text("Auto-save"), size: .xl)
                WerewolfSwitch(checked: false, onCheckedChange: { _ in }, label: Text("Disabled option"), size: .md)
                    .disabled(true)
            }
        }
    }

    func testRadioGroup() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 12) {
                WerewolfRadioGroup(value: "pro", onValueChange: { _ in }) {
                    WerewolfRadioGroupItem(value: "free", label: Text("Free"))
                    WerewolfRadioGroupItem(value: "pro", label: Text("Pro"), description: Text("Unlimited projects."))
                    WerewolfRadioGroupItem(value: "team", label: Text("Team"))
                        .disabled(true)
                }
                WerewolfRadioGroup(defaultValue: "day", orientation: .horizontal) {
                    WerewolfRadioGroupItem(value: "day", label: Text("Day"))
                    WerewolfRadioGroupItem(value: "week", label: Text("Week"))
                }
            }
        }
    }

    func testSlider() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 16) {
                WerewolfSlider(label: "Volume", value: 60, onValueChange: { _ in }, variant: .default)
                WerewolfSlider(label: "Zoom", defaultValue: 50, step: 25, variant: .steps, haptics: false)
                WerewolfSlider(label: "Disabled", defaultValue: 30)
                    .disabled(true)
            }
        }
    }

    func testSelect() {
        let roles = [
            WerewolfSelectOption(value: "viewer", label: "Viewer"),
            WerewolfSelectOption(value: "editor", label: "Editor"),
            WerewolfSelectOption(value: "admin", label: "Admin"),
        ]
        assertWerewolfSnapshot(appearances: SnapshotConfig.fullAppearances) {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfSelect(options: roles, sheetTitle: "Role", value: "editor", onValueChange: { _ in }, placeholder: "Choose a role", size: .sm)
                WerewolfSelect(options: roles, sheetTitle: "Role", value: "editor", onValueChange: { _ in }, placeholder: "Choose a role", size: .md)
                WerewolfSelect(options: roles, sheetTitle: "Role", value: "editor", onValueChange: { _ in }, placeholder: "Choose a role", size: .lg)
                WerewolfSelect(options: roles, sheetTitle: "Role", placeholder: "Choose a role", invalid: true, size: .xl)
                WerewolfSelect(options: roles, sheetTitle: "Role", value: "viewer")
                    .disabled(true)
                WerewolfSelect(options: roles, sheetTitle: "Role", value: "admin", onValueChange: { _ in }, leadingIcon: AnyView(Image(systemName: "star").resizable().scaledToFit()), size: .md)
                WerewolfSelect(options: roles, sheetTitle: "Role", value: "admin", onValueChange: { _ in }, leadingIcon: AnyView(Image(systemName: "star").resizable().scaledToFit()), size: .xl)
            }
        }
    }

    func testCombobox() {
        let countries = [
            WerewolfComboboxOption(value: "de", label: "Germany"),
            WerewolfComboboxOption(value: "jp", label: "Japan"),
            WerewolfComboboxOption(value: "vn", label: "Vietnam"),
            WerewolfComboboxOption(value: "us", label: "United States", disabled: true),
        ]
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfCombobox(options: countries, sheetTitle: "Country", emptyText: "No country found.", value: "vn", onValueChange: { _ in }, placeholder: "Search countries", size: .sm)
                WerewolfCombobox(options: countries, sheetTitle: "Country", emptyText: "No country found.", value: "vn", onValueChange: { _ in }, placeholder: "Search countries", size: .md)
                WerewolfCombobox(options: countries, sheetTitle: "Country", emptyText: "No country found.", placeholder: "Search countries", invalid: true, size: .lg)
                WerewolfCombobox(options: countries, sheetTitle: "Country", emptyText: "No country found.", value: "vn")
                    .disabled(true)
            }
        }
    }

    func testDatePicker() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfDatePicker(sheetTitle: "Start date", value: .single("2026-11-19"), onValueChange: { _ in }, size: .sm)
                WerewolfDatePicker(sheetTitle: "Start date", value: .single("2026-11-19"), onValueChange: { _ in }, size: .md)
                WerewolfDatePicker(sheetTitle: "Booking dates", mode: .range, value: .range(from: "2026-11-05", to: "2026-11-10"), onValueChange: { _ in }, placeholder: "Check-in to check-out", size: .lg)
                WerewolfDatePicker(sheetTitle: "Start date", placeholder: "Pick a date", size: .xl, invalid: true)
                WerewolfDatePicker(sheetTitle: "Start date", value: .single("2026-11-19"))
                    .disabled(true)
            }
        }
    }

    func testTimePicker() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfTimePicker(sheetTitle: "Check-in time", value: "09:30", onValueChange: { _ in }, minuteStep: .fifteen, size: .sm)
                WerewolfTimePicker(sheetTitle: "Check-in time", value: "09:30", onValueChange: { _ in }, size: .md)
                WerewolfTimePicker(sheetTitle: "Check-in time", value: "09:30", onValueChange: { _ in }, size: .lg)
                WerewolfTimePicker(sheetTitle: "Check-in time", placeholder: "Pick a time", size: .xl, invalid: true)
                WerewolfTimePicker(sheetTitle: "Check-in time", value: "09:30")
                    .disabled(true)
            }
        }
    }

    func testColorPicker() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfColorPicker(label: "Accent color", value: "#7c5cff", onValueChange: { _ in }, variant: .input, size: .sm)
                WerewolfColorPicker(label: "Medium color", value: "#7c5cff", onValueChange: { _ in }, variant: .swatch, size: .md)
                WerewolfColorPicker(label: "Large color", value: "#7c5cff", onValueChange: { _ in }, variant: .input, size: .lg)
                WerewolfColorPicker(label: "Invalid color", value: "#7c5cff", onValueChange: { _ in }, variant: .input, invalid: true)
                WerewolfColorPicker(label: "Disabled color", value: "#7c5cff", onValueChange: { _ in }, variant: .input, disabled: true)
                WerewolfColorPicker(label: "Inline color", value: "#7c5cff", onValueChange: { _ in }, variant: .inline, swatches: ["#d93a3a", "#2a9d5c", "#7c5cff"])
            }
        }
    }

    func testTokenizer() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfTokenizer(label: "Small tags", value: ["design", "tokens"], onValueChange: { _ in }, placeholder: "Add a tag", size: .sm)
                WerewolfTokenizer(label: "Tags", value: ["design", "tokens"], onValueChange: { _ in }, placeholder: "Add a tag", size: .md)
                WerewolfTokenizer(label: "Large tags", value: ["swiftui"], onValueChange: { _ in }, placeholder: "Add a tag", size: .lg)
                WerewolfTokenizer(label: "Invalid tags", value: ["design"], onValueChange: { _ in }, placeholder: "Add a tag", invalid: true)
                WerewolfTokenizer(label: "Disabled tags", value: ["design"], onValueChange: { _ in }, placeholder: "Add a tag", disabled: true)
            }
        }
    }

    func testRating() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfRating(value: 3, onValueChange: { _ in }, size: .sm, label: "Small rating")
                WerewolfRating(value: 4, onValueChange: { _ in }, size: .md, label: "Your rating")
                WerewolfRating(value: 5, size: .lg, readOnly: true)
            }
        }
    }

    func testField() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 16) {
                WerewolfField(description: AnyView(Text("We only use it for receipts."))) {
                    WerewolfLabel { Text("Email") }
                } control: {
                    WerewolfInput(value: "linh@example.com", onValueChange: { _ in }, placeholder: "you@example.com")
                }
                WerewolfField(error: AnyView(Text("Enter a valid email."))) {
                    WerewolfLabel(required: true) { Text("Work email") }
                } control: {
                    WerewolfInput(value: "invalid", onValueChange: { _ in }, invalid: true)
                }
            }
        }
    }

    func testLabel() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 8) {
                WerewolfLabel { Text("Project name") }
                WerewolfLabel(required: true) { Text("Workspace name") }
            }
        }
    }

    func testToggle() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfToggle(defaultPressed: false, label: Text("Small"), size: .sm, variant: .default)
                WerewolfToggle(defaultPressed: true, label: Text("Bold"), size: .md, variant: .default)
                WerewolfToggle(defaultPressed: false, label: Text("Italic"), size: .lg, variant: .outline)
                WerewolfToggle(defaultPressed: true, label: Text("Underline"), size: .xl, variant: .outline)
                WerewolfToggle(defaultPressed: true, label: Text("Disabled on"), size: .md, variant: .outline)
                    .disabled(true)
                WerewolfToggle(pressed: true, onPressedChange: { _ in }, label: Image(systemName: "bold"), accessibilityLabel: "Bold", iconOnly: true)
            }
        }
    }

    func testToggleGroup() {
        assertWerewolfSnapshot {
            VStack(alignment: .leading, spacing: 10) {
                WerewolfToggleGroup(value: "left", onValueChange: { _ in }, orientation: .horizontal, size: .md, variant: .default) {
                    WerewolfToggleGroupItem(value: "left", label: Text("Left"))
                    WerewolfToggleGroupItem(value: "center", label: Text("Center"))
                    WerewolfToggleGroupItem(value: "right", label: Text("Right"))
                        .disabled(true)
                }
                WerewolfToggleGroup(value: "center", onValueChange: { _ in }, orientation: .horizontal, size: .lg, variant: .outline) {
                    WerewolfToggleGroupItem(value: "left", label: Text("Left"))
                    WerewolfToggleGroupItem(value: "center", label: Text("Center"))
                }
                WerewolfToggleGroup(value: "left", onValueChange: { _ in }, orientation: .horizontal, size: .md, variant: .default) {
                    WerewolfToggleGroupItem(value: "left", label: Image(systemName: "text.alignleft"), accessibilityLabel: "Left", iconOnly: true)
                    WerewolfToggleGroupItem(value: "center", label: Image(systemName: "text.aligncenter"), accessibilityLabel: "Center", iconOnly: true)
                }
                WerewolfToggleGroup(defaultValue: "list", orientation: .vertical) {
                    WerewolfToggleGroupItem(value: "list", label: Text("List"))
                    WerewolfToggleGroupItem(value: "grid", label: Text("Grid"))
                }
            }
        }
    }
}
