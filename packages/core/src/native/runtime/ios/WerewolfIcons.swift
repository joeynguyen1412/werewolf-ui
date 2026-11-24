// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfIcons {
    public var clear: Image
    public var eye: Image
    public var eyeOff: Image
    public var chevronDown: Image
    public var chevronUp: Image
    public var chevronEnd: Image
    public var check: Image
    public var minus: Image
    public var plus: Image
    public var x: Image
    public var arrowUp: Image
    public var arrowDown: Image
    public var alertTriangle: Image
    public var circleDashed: Image
    public var copy: Image
    public var calendar: Image
    public var clock: Image

    public init(
        clear: Image = Image(systemName: "xmark.circle.fill"),
        eye: Image = Image(systemName: "eye"),
        eyeOff: Image = Image(systemName: "eye.slash"),
        chevronDown: Image = Image(systemName: "chevron.down"),
        chevronUp: Image = Image(systemName: "chevron.up"),
        chevronEnd: Image = Image(systemName: "chevron.forward"),
        check: Image = Image(systemName: "checkmark"),
        minus: Image = Image(systemName: "minus"),
        plus: Image = Image(systemName: "plus"),
        x: Image = Image(systemName: "xmark"),
        arrowUp: Image = Image(systemName: "arrow.up"),
        arrowDown: Image = Image(systemName: "arrow.down"),
        alertTriangle: Image = Image(systemName: "exclamationmark.triangle"),
        circleDashed: Image = Image(systemName: "circle.dashed"),
        copy: Image = Image(systemName: "doc.on.doc"),
        calendar: Image = Image(systemName: "calendar"),
        clock: Image = Image(systemName: "clock")
    ) {
        self.clear = clear
        self.eye = eye
        self.eyeOff = eyeOff
        self.chevronDown = chevronDown
        self.chevronUp = chevronUp
        self.chevronEnd = chevronEnd
        self.check = check
        self.minus = minus
        self.plus = plus
        self.x = x
        self.arrowUp = arrowUp
        self.arrowDown = arrowDown
        self.alertTriangle = alertTriangle
        self.circleDashed = circleDashed
        self.copy = copy
        self.calendar = calendar
        self.clock = clock
    }
}

private struct WerewolfIconsKey: EnvironmentKey {
    static let defaultValue = WerewolfIcons()
}

extension EnvironmentValues {
    public var werewolfIcons: WerewolfIcons {
        get { self[WerewolfIconsKey.self] }
        set { self[WerewolfIconsKey.self] = newValue }
    }
}
