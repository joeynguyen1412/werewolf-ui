// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfIcons {
    public var clear: Image
    public var eye: Image
    public var eyeOff: Image
    public var chevronDown: Image
    public var check: Image

    public init(
        clear: Image = Image(systemName: "xmark.circle.fill"),
        eye: Image = Image(systemName: "eye"),
        eyeOff: Image = Image(systemName: "eye.slash"),
        chevronDown: Image = Image(systemName: "chevron.down"),
        check: Image = Image(systemName: "checkmark")
    ) {
        self.clear = clear
        self.eye = eye
        self.eyeOff = eyeOff
        self.chevronDown = chevronDown
        self.check = check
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
