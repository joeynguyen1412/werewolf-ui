// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "WerewolfNative",
    platforms: [
        .iOS(.v16),
    ],
    products: [
        .library(name: "WerewolfNative", targets: ["WerewolfNative"]),
    ],
    targets: [
        .target(name: "WerewolfNative", path: "Sources"),
    ]
)
