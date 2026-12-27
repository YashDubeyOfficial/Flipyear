import CoreML
import ExpoModulesCore
import Photos
import Vision

public class PhotoEngineModule: Module {
  /// Thumbnails for the screen must not wait behind the labelling of the whole library.
  private let labelQueue = DispatchQueue(label: "photo-engine.labels", qos: .utility)
  private let pixelQueue = DispatchQueue(label: "photo-engine.pixels", qos: .userInitiated, attributes: .concurrent)

  public func definition() -> ModuleDefinition {
    Name("PhotoEngine")

    AsyncFunction("labelAsync") { (assetId: String) throws -> [[String: Any]] in
      let image = try Self.read(assetId, side: 448, cover: false)
      let request = VNClassifyImageRequest()
      Self.prepare(request)
      try VNImageRequestHandler(cgImage: image).perform([request])
      return (request.results ?? [])
        .filter { $0.confidence > 0.5 || ($0.confidence > 0.2 && $0.hasMinimumPrecision(0.7, forRecall: 0.01)) }
        .prefix(12)
        .map { ["name": $0.identifier, "score": Double($0.confidence)] }
    }.runOnQueue(labelQueue)

    AsyncFunction("facesAsync") { (assetId: String) throws -> [[String: Any]] in
      let image = try Self.read(assetId, side: 1024, cover: false)
      let request = VNDetectFaceLandmarksRequest()
      Self.prepare(request)
      try VNImageRequestHandler(cgImage: image).perform([request])
      let (w, h) = (CGFloat(image.width), CGFloat(image.height))
      return (request.results ?? []).compactMap { face in
        let box = face.boundingBox
        let side = max(box.width * w, box.height * h) * 1.1
        guard side >= 64, face.confidence > 0.6, let points = Self.points(of: face, width: w, height: h) else { return nil }
        let fit = Self.fit(points)
        // The face model wants the eyes and the mouth in the same places in every picture.
        let pixels = Self.pixels(width: 112, height: 112) { context in
          context.translateBy(x: 0, y: 112)
          context.scaleBy(x: 1, y: -1)
          context.concatenate(fit.transform)
          context.translateBy(x: 0, y: h)
          context.scaleBy(x: 1, y: -1)
          context.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
        }
        guard let pixels else { return nil }
        return [
          "pixels": pixels, "x": Double(box.midX), "y": Double(1 - box.midY), "size": Double(side / max(w, h)),
          "misfit": Double(fit.misfit), "turn": abs(face.yaw?.doubleValue ?? 0) * 180 / .pi,
        ]
      }
    }.runOnQueue(labelQueue)

    AsyncFunction("pixelsAsync") { (assetId: String, width: Int, height: Int) throws -> Data in
      let image = try Self.read(assetId, side: max(width, height), cover: true)
      let (w, h) = (CGFloat(image.width), CGFloat(image.height))
      let scale = max(CGFloat(width) / w, CGFloat(height) / h)
      let pixels = Self.pixels(width: width, height: height) { context in
        context.draw(image, in: CGRect(
          x: (CGFloat(width) - w * scale) / 2, y: (CGFloat(height) - h * scale) / 2, width: w * scale, height: h * scale
        ))
      }
      guard let pixels else { throw PhotoUnavailable() }
      return pixels
    }.runOnQueue(pixelQueue)

    // Keeps a small picture of a photo that is about to be deleted. iOS shows no app what is in
    // Recently Deleted. The file cannot be read while the phone is locked and stays out of the backup.
    AsyncFunction("keepPictureAsync") { (assetId: String, path: String) throws in
      let image = UIImage(cgImage: try Self.read(assetId, side: 400, cover: false))
      guard let data = image.jpegData(compressionQuality: 0.6) else { throw PhotoUnavailable() }
      var url = URL(fileURLWithPath: path)
      try data.write(to: url, options: [.atomic, .completeFileProtection])
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try url.setResourceValues(values)
    }.runOnQueue(pixelQueue)

    // Which of these are in the library, for example because they were recovered in Photos.
    AsyncFunction("presentAsync") { (assetIds: [String]) -> [String] in
      let ids = Dictionary(assetIds.map { ($0.replacingOccurrences(of: "ph://", with: ""), $0) }, uniquingKeysWith: { a, _ in a })
      var present: [String] = []
      PHAsset.fetchAssets(withLocalIdentifiers: Array(ids.keys), options: nil).enumerateObjects { asset, _, _ in
        if let id = ids[asset.localIdentifier] { present.append(id) }
      }
      return present
    }.runOnQueue(pixelQueue)

    Function("getAppIcon") { () -> String in
      let name = { MainActor.assumeIsolated { UIApplication.shared.alternateIconName ?? "default" } }
      return Thread.isMainThread ? name() : DispatchQueue.main.sync(execute: name)
    }

    AsyncFunction("setAppIcon") { (name: String, promise: Promise) in
      UIApplication.shared.setAlternateIconName(name == "default" ? nil : name) { error in
        if let error { promise.reject("ERR_APP_ICON", error.localizedDescription) } else { promise.resolve() }
      }
    }.runOnQueue(.main)

    // The search model can be downloaded again at any time, so it stays out of the owner's iCloud backup.
    Function("skipBackup") { (path: String) in
      var url = URL(fileURLWithPath: path)
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try url.setResourceValues(values)
    }
  }

  /// The simulator has no Neural Engine, so Vision is told to use the processor there.
  private static func prepare(_ request: VNRequest) {
    #if targetEnvironment(simulator)
    if #available(iOS 17.0, *) {
      let cpu = MLComputeDevice.allComputeDevices.first { if case .cpu = $0 { return true } else { return false } }
      if let cpu { request.setComputeDevice(cpu, for: .main) }
    }
    #endif
  }

  /// Both eyes, then both corners of the mouth, counted from the top left of the photo.
  private static func points(of face: VNFaceObservation, width: CGFloat, height: CGFloat) -> [CGPoint]? {
    #if targetEnvironment(simulator)
    // Simulators return made-up landmarks, so the usual places inside the face's box stand in.
    let box = face.boundingBox
    return [(0.318, 0.284), (0.679, 0.275), (0.352, 0.695), (0.669, 0.685)].map { x, y in
      CGPoint(x: (box.minX + x * box.width) * width, y: (1 - box.maxY + y * box.height) * height)
    }
    #else
    guard let marks = face.landmarks, let left = marks.leftEye, let right = marks.rightEye, let lips = marks.outerLips,
          left.pointCount > 0, right.pointCount > 0, lips.pointCount > 1 else { return nil }
    let all = { (region: VNFaceLandmarkRegion2D) in
      region.pointsInImage(imageSize: CGSize(width: width, height: height)).map { CGPoint(x: $0.x, y: height - $0.y) }
    }
    let a = middle(all(left)), b = middle(all(right))
    // The corners are the ends of the mouth along the line of the eyes.
    let along = { (p: CGPoint) in p.x * (b.x - a.x) + p.y * (b.y - a.y) }
    let mouth = all(lips).sorted { along($0) < along($1) }
    return [a, b, mouth[0], mouth[mouth.count - 1]]
    #endif
  }

  private static func middle(_ points: [CGPoint]) -> CGPoint {
    let n = CGFloat(points.count)
    return CGPoint(x: points.reduce(0) { $0 + $1.x } / n, y: points.reduce(0) { $0 + $1.y } / n)
  }

  /// Where the face model expects those four points in its 112 x 112 picture.
  private static let goal = [
    CGPoint(x: 38.2946, y: 51.6963), CGPoint(x: 73.5318, y: 51.5014),
    CGPoint(x: 41.5493, y: 92.3655), CGPoint(x: 70.7299, y: 92.2041),
  ]

  /// The turn, size and move that bring the points closest to `goal`, and how far off they stay.
  private static func fit(_ points: [CGPoint]) -> (transform: CGAffineTransform, misfit: CGFloat) {
    let (p, q) = (middle(points), middle(goal))
    var (a, b, sum) = (CGFloat(0), CGFloat(0), CGFloat(0))
    for (u, v) in zip(points, goal) {
      let (x, y, gx, gy) = (u.x - p.x, u.y - p.y, v.x - q.x, v.y - q.y)
      a += x * gx + y * gy
      b += x * gy - y * gx
      sum += x * x + y * y
    }
    a /= max(sum, 0.001)
    b /= max(sum, 0.001)
    let transform = CGAffineTransform(a: a, b: b, c: -b, d: a, tx: q.x - a * p.x + b * p.y, ty: q.y - b * p.x - a * p.y)
    let off = zip(points, goal).reduce(CGFloat(0)) { total, pair in
      let at = pair.0.applying(transform)
      return total + pow(at.x - pair.1.x, 2) + pow(at.y - pair.1.y, 2)
    }
    return (transform, (off / CGFloat(points.count)).squareRoot())
  }

  /// RGBA bytes of whatever `draw` paints.
  private static func pixels(width: Int, height: Int, draw: (CGContext) -> Void) -> Data? {
    var data = Data(count: width * height * 4)
    let done = data.withUnsafeMutableBytes { buffer -> Bool in
      guard let context = CGContext(
        data: buffer.baseAddress, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4,
        space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
      ) else { return false }
      context.interpolationQuality = .high
      draw(context)
      return true
    }
    return done ? data : nil
  }

  /// A small copy. Photos that live only in iCloud are not downloaded for it.
  private static func read(_ assetId: String, side: Int, cover: Bool) throws -> CGImage {
    let localId = assetId.replacingOccurrences(of: "ph://", with: "")
    guard let asset = PHAsset.fetchAssets(withLocalIdentifiers: [localId], options: nil).firstObject else {
      throw PhotoUnavailable()
    }
    let options = PHImageRequestOptions()
    options.isSynchronous = true
    options.isNetworkAccessAllowed = false
    options.deliveryMode = .highQualityFormat
    options.resizeMode = .fast
    var image: CGImage?
    PHImageManager.default().requestImage(
      for: asset, targetSize: CGSize(width: side, height: side), contentMode: cover ? .aspectFill : .aspectFit, options: options
    ) { result, _ in
      guard let result else { return }
      // A CGImage ignores the photo's orientation, so turned photos are redrawn upright.
      if result.imageOrientation == .up, let direct = result.cgImage {
        image = direct
      } else {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        image = UIGraphicsImageRenderer(size: result.size, format: format).image { _ in result.draw(at: .zero) }.cgImage
      }
    }
    guard let image else { throw PhotoUnavailable() }
    return image
  }
}

internal final class PhotoUnavailable: Exception, @unchecked Sendable {
  override var reason: String { "The photo could not be read on this device" }
}
