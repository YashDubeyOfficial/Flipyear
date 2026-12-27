package expo.modules.photoengine

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.ImageDecoder
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.PointF
import android.graphics.RectF
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.util.Size
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetectorOptions
import com.google.mlkit.vision.face.FaceLandmark
import com.google.mlkit.vision.label.ImageLabeling
import com.google.mlkit.vision.label.defaults.ImageLabelerOptions
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.nio.ByteBuffer
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.sqrt

class PhotoEngineModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val labelerDelegate = lazy {
    ImageLabeling.getClient(ImageLabelerOptions.Builder().setConfidenceThreshold(0.6f).build())
  }
  private val labeler by labelerDelegate
  private val detectorDelegate = lazy {
    FaceDetection.getClient(
      FaceDetectorOptions.Builder()
        .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_ACCURATE)
        .setLandmarkMode(FaceDetectorOptions.LANDMARK_MODE_ALL)
        .setMinFaceSize(0.06f)
        .build()
    )
  }
  private val detector by detectorDelegate

  override fun definition() = ModuleDefinition {
    Name("PhotoEngine")

    AsyncFunction("labelAsync") Coroutine { assetId: String ->
      withContext(Dispatchers.IO) {
        val bitmap = read(assetId, 448)
        try {
          Tasks.await(labeler.process(InputImage.fromBitmap(bitmap, 0)))
            .map { mapOf("name" to it.text, "score" to it.confidence.toDouble()) }
        } finally {
          bitmap.recycle()
        }
      }
    }

    AsyncFunction("facesAsync") Coroutine { assetId: String ->
      withContext(Dispatchers.IO) {
        val bitmap = read(assetId, 1024)
        try {
          Tasks.await(detector.process(InputImage.fromBitmap(bitmap, 0))).mapNotNull { face ->
            val box = face.boundingBox
            val side = max(box.width(), box.height()) * 1.1f
            if (side < 64) return@mapNotNull null
            // ML Kit's left and right are those of the picture, not the person's own.
            val points = listOf(FaceLandmark.LEFT_EYE, FaceLandmark.RIGHT_EYE, FaceLandmark.MOUTH_LEFT, FaceLandmark.MOUTH_RIGHT)
              .map { face.getLandmark(it)?.position ?: return@mapNotNull null }
            val (matrix, misfit) = fit(points)
            // The face model wants the eyes and the mouth in the same places in every picture.
            val pixels = pixels(112, 112) { canvas, paint -> canvas.drawBitmap(bitmap, matrix, paint) }
            mapOf(
              "pixels" to pixels,
              "misfit" to misfit.toDouble(),
              "turn" to abs(face.headEulerAngleY).toDouble(),
              "x" to box.exactCenterX().toDouble() / bitmap.width,
              "y" to box.exactCenterY().toDouble() / bitmap.height,
              "size" to side.toDouble() / max(bitmap.width, bitmap.height)
            )
          }
        } finally {
          bitmap.recycle()
        }
      }
    }

    AsyncFunction("pixelsAsync") Coroutine { assetId: String, width: Int, height: Int ->
      withContext(Dispatchers.IO) {
        val bitmap = read(assetId, max(width, height))
        try {
          val scale = max(width / bitmap.width.toFloat(), height / bitmap.height.toFloat())
          val w = bitmap.width * scale
          val h = bitmap.height * scale
          val left = (width - w) / 2
          val top = (height - h) / 2
          pixels(width, height) { canvas, paint ->
            canvas.drawBitmap(bitmap, null, RectF(left, top, left + w, top + h), paint)
          }
        } finally {
          bitmap.recycle()
        }
      }
    }

    OnDestroy {
      if (labelerDelegate.isInitialized()) labeler.close()
      if (detectorDelegate.isInitialized()) detector.close()
    }
  }

  /** The turn, size and move that bring the points closest to [GOAL], and how far off they stay. */
  private fun fit(points: List<PointF>): Pair<Matrix, Float> {
    val px = points.map { it.x }.average().toFloat()
    val py = points.map { it.y }.average().toFloat()
    val qx = GOAL.map { it.x }.average().toFloat()
    val qy = GOAL.map { it.y }.average().toFloat()
    var a = 0f
    var b = 0f
    var sum = 0f
    for ((u, v) in points.zip(GOAL)) {
      val (x, y) = u.x - px to u.y - py
      val (gx, gy) = v.x - qx to v.y - qy
      a += x * gx + y * gy
      b += x * gy - y * gx
      sum += x * x + y * y
    }
    a /= max(sum, 0.001f)
    b /= max(sum, 0.001f)
    val tx = qx - a * px + b * py
    val ty = qy - b * px - a * py
    val off = points.zip(GOAL).map { (u, v) ->
      val dx = a * u.x - b * u.y + tx - v.x
      val dy = b * u.x + a * u.y + ty - v.y
      dx * dx + dy * dy
    }
    val matrix = Matrix().apply { setValues(floatArrayOf(a, -b, tx, b, a, ty, 0f, 0f, 1f)) }
    return matrix to sqrt(off.average().toFloat())
  }

  /** RGBA bytes of whatever [draw] paints. */
  private fun pixels(width: Int, height: Int, draw: (Canvas, Paint) -> Unit): ByteArray {
    val out = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    try {
      draw(Canvas(out), Paint(Paint.FILTER_BITMAP_FLAG))
      // ARGB_8888 lies in memory as RGBA.
      return ByteBuffer.allocate(width * height * 4).also { out.copyPixelsToBuffer(it) }.array()
    } finally {
      out.recycle()
    }
  }

  /** A small upright copy of a photo, or a frame of a video, in memory the CPU can read. */
  private fun read(assetId: String, side: Int): Bitmap {
    val uri = Uri.parse(assetId)
    val bitmap = runCatching {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        context.contentResolver.loadThumbnail(uri, Size(side, side), null)
      } else {
        legacy(uri, side)
      }
    }.getOrNull() ?: throw PhotoUnavailable()
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || bitmap.config != Bitmap.Config.HARDWARE) return bitmap
    return bitmap.copy(Bitmap.Config.ARGB_8888, false).also { bitmap.recycle() }
  }

  private fun legacy(uri: Uri, side: Int): Bitmap? {
    if (context.contentResolver.getType(uri)?.startsWith("video") == true) {
      val retriever = MediaMetadataRetriever()
      return try {
        retriever.setDataSource(context, uri)
        retriever.frameAtTime
      } finally {
        retriever.release()
      }
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      return ImageDecoder.decodeBitmap(ImageDecoder.createSource(context.contentResolver, uri)) { decoder, info, _ ->
        decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
        decoder.setTargetSampleSize(max(1, minOf(info.size.width, info.size.height) / side))
      }
    }
    @Suppress("DEPRECATION")
    return MediaStore.Images.Media.getBitmap(context.contentResolver, uri)
  }
}

/** Where the face model expects both eyes and both corners of the mouth in its 112 x 112 picture. */
private val GOAL = listOf(PointF(38.2946f, 51.6963f), PointF(73.5318f, 51.5014f), PointF(41.5493f, 92.3655f), PointF(70.7299f, 92.2041f))

internal class PhotoUnavailable : CodedException("The photo could not be read on this device")
