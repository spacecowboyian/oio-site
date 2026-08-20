import Foundation
import Vision
import CoreImage
import AppKit

let args = CommandLine.arguments
guard args.count >= 3 else { print("usage: person <input> <output>"); exit(1) }

guard let ciImage = CIImage(contentsOf: URL(fileURLWithPath: args[1])) else {
    print("failed to load"); exit(1)
}

let handler = VNImageRequestHandler(ciImage: ciImage, options: [:])
let request = VNGeneratePersonSegmentationRequest()
request.qualityLevel = .accurate
request.outputPixelFormat = kCVPixelFormatType_OneComponent8

do { try handler.perform([request]) } catch { print("vision error: \(error)"); exit(1) }

guard let obs = request.results?.first else { print("no results"); exit(1) }

let maskCI = CIImage(cvPixelBuffer: obs.pixelBuffer)
// mask comes back at its own resolution -- scale it onto the photo's extent
let sx = ciImage.extent.width / maskCI.extent.width
let sy = ciImage.extent.height / maskCI.extent.height
let scaledMask = maskCI.transformed(by: CGAffineTransform(scaleX: sx, y: sy))

guard let blend = CIFilter(name: "CIBlendWithMask") else { print("no filter"); exit(1) }
blend.setValue(ciImage, forKey: kCIInputImageKey)
blend.setValue(CIImage.empty(), forKey: kCIInputBackgroundImageKey)
blend.setValue(scaledMask, forKey: kCIInputMaskImageKey)

guard let outCI = blend.outputImage?.cropped(to: ciImage.extent) else {
    print("no output"); exit(1)
}

let ctx = CIContext()
guard let cg = ctx.createCGImage(outCI, from: ciImage.extent) else {
    print("cgimage failed"); exit(1)
}
let rep = NSBitmapImageRep(cgImage: cg)
guard let png = rep.representation(using: .png, properties: [:]) else {
    print("encode failed"); exit(1)
}
try png.write(to: URL(fileURLWithPath: args[2]))
print("wrote \(args[2])")
