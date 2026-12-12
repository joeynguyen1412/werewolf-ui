// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfIcons: Equatable {
    public static let `default` = WerewolfIcons()

    public var clear: Image
    public var eye: Image
    public var eyeOff: Image
    public var chevronDown: Image
    public var chevronUp: Image
    public var chevronStart: Image
    public var chevronEnd: Image
    public var ellipsis: Image
    public var check: Image
    public var checkDouble: Image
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
    public var star: Image
    public var starFilled: Image
    public var gripVertical: Image
    public var file: Image
    public var fileText: Image
    public var filePdf: Image
    public var fileZip: Image
    public var music: Image
    public var photo: Image
    public var video: Image
    public var arrowBackUp: Image
    public var send: Image
    public var stop: Image

    public init(
        clear: Image = Image(systemName: "xmark.circle.fill"),
        eye: Image = Image(systemName: "eye"),
        eyeOff: Image = Image(systemName: "eye.slash"),
        chevronDown: Image = Image(systemName: "chevron.down"),
        chevronUp: Image = Image(systemName: "chevron.up"),
        chevronStart: Image = Image(systemName: "chevron.backward"),
        chevronEnd: Image = Image(systemName: "chevron.forward"),
        ellipsis: Image = Image(systemName: "ellipsis"),
        check: Image = Image(systemName: "checkmark"),
        checkDouble: Image = Image(systemName: "checkmark"),
        minus: Image = Image(systemName: "minus"),
        plus: Image = Image(systemName: "plus"),
        x: Image = Image(systemName: "xmark"),
        arrowUp: Image = Image(systemName: "arrow.up"),
        arrowDown: Image = Image(systemName: "arrow.down"),
        alertTriangle: Image = Image(systemName: "exclamationmark.triangle"),
        circleDashed: Image = Image(systemName: "circle.dashed"),
        copy: Image = Image(systemName: "doc.on.doc"),
        calendar: Image = Image(systemName: "calendar"),
        clock: Image = Image(systemName: "clock"),
        star: Image = Image(systemName: "star"),
        starFilled: Image = Image(systemName: "star.fill"),
        gripVertical: Image = Image(systemName: "line.3.horizontal"),
        file: Image = Image(systemName: "doc"),
        fileText: Image = Image(systemName: "doc.text"),
        filePdf: Image = Image(systemName: "doc.richtext"),
        fileZip: Image = Image(systemName: "doc.zipper"),
        music: Image = Image(systemName: "music.note"),
        photo: Image = Image(systemName: "photo"),
        video: Image = Image(systemName: "video"),
        arrowBackUp: Image = Image(systemName: "arrow.uturn.backward"),
        send: Image = Image(systemName: "paperplane"),
        stop: Image = Image(systemName: "stop")
    ) {
        self.clear = clear
        self.eye = eye
        self.eyeOff = eyeOff
        self.chevronDown = chevronDown
        self.chevronUp = chevronUp
        self.chevronStart = chevronStart
        self.chevronEnd = chevronEnd
        self.ellipsis = ellipsis
        self.check = check
        self.checkDouble = checkDouble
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
        self.star = star
        self.starFilled = starFilled
        self.gripVertical = gripVertical
        self.file = file
        self.fileText = fileText
        self.filePdf = filePdf
        self.fileZip = fileZip
        self.music = music
        self.photo = photo
        self.video = video
        self.arrowBackUp = arrowBackUp
        self.send = send
        self.stop = stop
    }
}

private struct WerewolfIconsKey: EnvironmentKey {
    static let defaultValue = WerewolfIcons.default
}

extension EnvironmentValues {
    public var werewolfIcons: WerewolfIcons {
        get { self[WerewolfIconsKey.self] }
        set { self[WerewolfIconsKey.self] = newValue }
    }
}
