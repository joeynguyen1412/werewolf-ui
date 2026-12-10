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
    dependencies: [
        .package(url: "https://github.com/pointfreeco/swift-snapshot-testing.git", from: "1.17.6"),
    ],
    targets: [
        .target(name: "WerewolfNative", path: "Sources"),
        .testTarget(
            name: "WerewolfSnapshotTests",
            dependencies: [
                "WerewolfNative",
                .product(name: "SnapshotTesting", package: "swift-snapshot-testing"),
            ],
            path: "Tests/WerewolfSnapshotTests",
            exclude: ["__Snapshots__"]
        ),
    ]
)
