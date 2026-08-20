import Foundation
import Vision
import CoreImage
import AppKit

let args = CommandLine.arguments
guard args.count >= 3 else {
    print("usage: cutout <input> <output>")
    exit(1)
}
let inputPath = args[1]
let outputPath = args[2]

guard let ciImage = CIImage(contentsOf: URL(fileURLWithPath: inputPath)) else {
    print("failed to load image")
    exit(1)
}

let handler = VNImageRequestHandler(ciImage: ciImage, options: [:])
let request = VNGenerateForegroundInstanceMaskRequest()

do {
    try handler.perform([request])
} catch {
    print("vision error: \(error)")
    exit(1)
}

guard let result = request.results?.first else {
    print("no results")
    exit(1)
}

print("instances found: \(result.allInstances)")

do {
    let maskedPixelBuffer = try result.generateMaskedImage(
        ofInstances: result.allInstances,
        from: handler,
        croppedToInstancesExtent: false
    )
    let maskedCI = CIImage(cvPixelBuffer: maskedPixelBuffer)
    let context = CIContext()
    guard let cgImage = context.createCGImage(maskedCI, from: maskedCI.extent) else {
        print("failed to create cgimage")
        exit(1)
    }
    let rep = NSBitmapImageRep(cgImage: cgImage)
    guard let pngData = rep.representation(using: .png, properties: [:]) else {
        print("failed to encode png")
        exit(1)
    }
    try pngData.write(to: URL(fileURLWithPath: outputPath))
    print("wrote \(outputPath)")
} catch {
    print("mask error: \(error)")
    exit(1)
}
