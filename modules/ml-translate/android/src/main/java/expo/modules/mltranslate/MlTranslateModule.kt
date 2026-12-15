package expo.modules.mltranslate

import com.google.mlkit.common.model.DownloadConditions
import com.google.mlkit.common.model.RemoteModelManager
import com.google.mlkit.nl.translate.TranslateRemoteModel
import com.google.mlkit.nl.translate.TranslateLanguage
import com.google.mlkit.nl.translate.Translation
import com.google.mlkit.nl.translate.Translator
import com.google.mlkit.nl.translate.TranslatorOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import android.net.Uri
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import java.util.Locale

/** English -> phone language, fully on the device. The language model (~30 MB) downloads once. */
class MlTranslateModule : Module() {
  private val clients = HashMap<String, Translator>()
  private var cachedUri: String? = null
  private var cachedBitmap: Bitmap? = null

  /** Decodes a screenshot once and keeps it while its cards are read. */
  private fun bitmapFor(uri: String): Bitmap {
    if (cachedUri == uri) cachedBitmap?.let { return it }
    val ctx = appContext.reactContext ?: throw IllegalStateException("No context")
    val bmp = ctx.contentResolver.openInputStream(Uri.parse(uri)).use { BitmapFactory.decodeStream(it) }
      ?: throw IllegalStateException("Could not open the screenshot")
    cachedBitmap?.recycle(); cachedBitmap = bmp; cachedUri = uri
    return bmp
  }

  /** Bright text (gold "+N" or white "Lv.N") becomes 1, everything else 0. */
  private fun isOn(px: Int, gold: Boolean): Boolean {
    val r = (px shr 16) and 0xFF; val g = (px shr 8) and 0xFF; val b = px and 0xFF
    return if (gold) (r > 170 && g > 130 && b < 150) || (r > 200 && g > 200) else r > 185 && g > 185 && b > 185
  }

  /** "+N" equipment labels: brighten darker screenshots (at most x1.8), then keep only the gold of the label. */
  private fun labelOn(px: IntArray): BooleanArray {
    val hist = IntArray(256)
    for (p in px) hist[maxOf((p shr 16) and 0xFF, (p shr 8) and 0xFF, p and 0xFF)]++
    var seen = 0; var top = 255
    while (top > 0) { seen += hist[top]; if (seen >= px.size * 0.01) break; top-- }
    val k = if (top >= 235 || top < 60) 1.0 else minOf(1.8, 250.0 / top)
    return BooleanArray(px.size) { i ->
      val p = px[i]
      val r = minOf(255.0, ((p shr 16) and 0xFF) * k); val g = minOf(255.0, ((p shr 8) and 0xFF) * k); val b = minOf(255.0, (p and 0xFF) * k)
      r > 185 && g > 115 && g < 230 && b < 150 && r - b > 85
    }
  }

  private fun crop(bmp: Bitmap, x: Int, y: Int, w: Int, h: Int): Bitmap {
    val cx = x.coerceIn(0, bmp.width - 1); val cy = y.coerceIn(0, bmp.height - 1)
    return Bitmap.createBitmap(bmp, cx, cy, w.coerceAtMost(bmp.width - cx).coerceAtLeast(1), h.coerceAtMost(bmp.height - cy).coerceAtLeast(1))
  }

  private fun client(tag: String): Translator? {
    val lang = TranslateLanguage.fromLanguageTag(tag) ?: return null
    if (lang == TranslateLanguage.ENGLISH) return null
    return clients.getOrPut(lang) {
      Translation.getClient(
        TranslatorOptions.Builder()
          .setSourceLanguage(TranslateLanguage.ENGLISH)
          .setTargetLanguage(lang)
          .build()
      )
    }
  }

  override fun definition() = ModuleDefinition {
    Name("MlTranslate")

    Function("deviceLanguage") { Locale.getDefault().language }

    Function("isSupported") { tag: String -> client(tag) != null }

    AsyncFunction("ensureModel") { tag: String, wifiOnly: Boolean, promise: Promise ->
      val c = client(tag)
      if (c == null) { promise.resolve(false); return@AsyncFunction }
      val cond = DownloadConditions.Builder().apply { if (wifiOnly) requireWifi() }.build()
      c.downloadModelIfNeeded(cond)
        .addOnSuccessListener { promise.resolve(true) }
        .addOnFailureListener { e -> promise.reject("ERR_MODEL", e.message ?: "Model download failed", e) }
    }

    AsyncFunction("translate") { texts: List<String>, tag: String, promise: Promise ->
      val c = client(tag)
      if (c == null) { promise.resolve(texts); return@AsyncFunction }
      val out = arrayOfNulls<String>(texts.size)
      if (texts.isEmpty()) { promise.resolve(emptyList<String>()); return@AsyncFunction }
      var left = texts.size
      val lock = Any()
      texts.forEachIndexed { i, t ->
        c.translate(t)
          .addOnSuccessListener { r -> synchronized(lock) { out[i] = r; left--; if (left == 0) promise.resolve(out.map { it ?: "" }) } }
          .addOnFailureListener { synchronized(lock) { out[i] = t; left--; if (left == 0) promise.resolve(out.map { it ?: "" }) } }
      }
    }

    /** Language codes whose translator file is on the phone (English is built in and not listed). */
    AsyncFunction("downloadedModels") { promise: Promise ->
      RemoteModelManager.getInstance().getDownloadedModels(TranslateRemoteModel::class.java)
        .addOnSuccessListener { models -> promise.resolve(models.map { it.language }.filter { it != TranslateLanguage.ENGLISH }) }
        .addOnFailureListener { e -> promise.reject("ERR_MODELS", e.message ?: "Could not list languages", e) }
    }

    /** Deletes one downloaded language file. */
    AsyncFunction("deleteModel") { tag: String, promise: Promise ->
      val lang = TranslateLanguage.fromLanguageTag(tag)
      if (lang == null || lang == TranslateLanguage.ENGLISH) { promise.resolve(false); return@AsyncFunction }
      clients.remove(lang)?.close()
      RemoteModelManager.getInstance().deleteDownloadedModel(TranslateRemoteModel.Builder(lang).build())
        .addOnSuccessListener { promise.resolve(true) }
        .addOnFailureListener { e -> promise.reject("ERR_DELETE", e.message ?: "Could not delete", e) }
    }

    /** Reads the text in a screenshot on the device (for adding heroes from screenshots). */
    AsyncFunction("recognizeText") { uri: String, promise: Promise ->
      val ctx = appContext.reactContext
      if (ctx == null) { promise.reject("ERR_CTX", "No context", null); return@AsyncFunction }
      try {
        val image = InputImage.fromFilePath(ctx, Uri.parse(uri))
        TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS).process(image)
          .addOnSuccessListener { r -> promise.resolve(r.textBlocks.flatMap { b -> b.lines.map { it.text } }) }
          .addOnFailureListener { e -> promise.reject("ERR_OCR", e.message ?: "Could not read the screenshot", e) }
      } catch (e: Exception) { promise.reject("ERR_OCR", e.message ?: "Could not open the screenshot", e) }
    }

    /** Words with positions, plus the image size (for reading each hero card separately). */
    AsyncFunction("recognizeLayout") { uri: String, promise: Promise ->
      try {
        val bmp = bitmapFor(uri)
        TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS).process(InputImage.fromBitmap(bmp, 0))
          .addOnSuccessListener { r ->
            val words = r.textBlocks.flatMap { b -> b.lines.flatMap { l -> l.elements.map { e ->
              val bb = e.boundingBox
              mapOf("text" to e.text, "x0" to (bb?.left ?: 0), "y0" to (bb?.top ?: 0), "x1" to (bb?.right ?: 0), "y1" to (bb?.bottom ?: 0))
            } } }
            val lines = r.textBlocks.flatMap { b -> b.lines.map { it.text } }
            promise.resolve(mapOf("width" to bmp.width, "height" to bmp.height, "words" to words, "lines" to lines))
          }
          .addOnFailureListener { e -> promise.reject("ERR_OCR", e.message ?: "Could not read the screenshot", e) }
      } catch (e: Exception) { promise.reject("ERR_OCR", e.message ?: "Could not open the screenshot", e) }
    }

    /** One crop as a string of 0/1 pixels (row by row) for the digit matcher. */
    AsyncFunction("cropBits") { uri: String, x: Int, y: Int, w: Int, h: Int, gold: Boolean, promise: Promise ->
      try {
        val c = crop(bitmapFor(uri), x, y, w, h)
        val px = IntArray(c.width * c.height); c.getPixels(px, 0, c.width, 0, 0, c.width, c.height)
        val sb = StringBuilder(px.size); for (p in px) sb.append(if (isOn(p, gold)) '1' else '0')
        promise.resolve(mapOf("w" to c.width, "h" to c.height, "bits" to sb.toString()))
      } catch (e: Exception) { promise.reject("ERR_CROP", e.message ?: "Could not crop", e) }
    }

    /** Backup read of one crop: scaled up 3x, black text on white, read by the text reader. */
    AsyncFunction("readCrop") { uri: String, x: Int, y: Int, w: Int, h: Int, gold: Boolean, promise: Promise ->
      try {
        val c = crop(bitmapFor(uri), x, y, w, h)
        val big = Bitmap.createScaledBitmap(c, c.width * 3, c.height * 3, true)
        val px = IntArray(big.width * big.height); big.getPixels(px, 0, big.width, 0, 0, big.width, big.height)
        for (i in px.indices) px[i] = if (isOn(px[i], gold)) 0xFF000000.toInt() else 0xFFFFFFFF.toInt()
        val out = Bitmap.createBitmap(px, big.width, big.height, Bitmap.Config.ARGB_8888)
        TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS).process(InputImage.fromBitmap(out, 0))
          .addOnSuccessListener { r -> promise.resolve(r.text) }
          .addOnFailureListener { e -> promise.reject("ERR_OCR", e.message ?: "Could not read", e) }
      } catch (e: Exception) { promise.reject("ERR_CROP", e.message ?: "Could not crop", e) }
    }

    /** Orange pixels (the 6★/7★ stars), same colour test as the website reader. */
    AsyncFunction("orangeBits") { uri: String, x: Int, y: Int, w: Int, h: Int, promise: Promise ->
      try {
        val c = crop(bitmapFor(uri), x, y, w, h)
        val px = IntArray(c.width * c.height); c.getPixels(px, 0, c.width, 0, 0, c.width, c.height)
        val sb = StringBuilder(px.size)
        for (p in px) { val r = (p shr 16) and 0xFF; val g = (p shr 8) and 0xFF; val b = p and 0xFF; sb.append(if (r > 215 && g > 60 && g < 140 && b < 90) '1' else '0') }
        promise.resolve(mapOf("w" to c.width, "h" to c.height, "bits" to sb.toString()))
      } catch (e: Exception) { promise.reject("ERR_CROP", e.message ?: "Could not crop", e) }
    }

    /** Same as cropBits, with the equipment-label colour test (matches the website reader). */
    AsyncFunction("labelBits") { uri: String, x: Int, y: Int, w: Int, h: Int, promise: Promise ->
      try {
        val c = crop(bitmapFor(uri), x, y, w, h)
        val px = IntArray(c.width * c.height); c.getPixels(px, 0, c.width, 0, 0, c.width, c.height)
        val on = labelOn(px); val sb = StringBuilder(px.size); for (o in on) sb.append(if (o) '1' else '0')
        promise.resolve(mapOf("w" to c.width, "h" to c.height, "bits" to sb.toString()))
      } catch (e: Exception) { promise.reject("ERR_CROP", e.message ?: "Could not crop", e) }
    }

    /** Text read of one equipment label crop: scaled up 3x, label colour only, black on white. */
    AsyncFunction("readLabel") { uri: String, x: Int, y: Int, w: Int, h: Int, promise: Promise ->
      try {
        val c = crop(bitmapFor(uri), x, y, w, h)
        val big = Bitmap.createScaledBitmap(c, c.width * 3, c.height * 3, true)
        val px = IntArray(big.width * big.height); big.getPixels(px, 0, big.width, 0, 0, big.width, big.height)
        val on = labelOn(px)
        for (i in px.indices) px[i] = if (on[i]) 0xFF000000.toInt() else 0xFFFFFFFF.toInt()
        val out = Bitmap.createBitmap(px, big.width, big.height, Bitmap.Config.ARGB_8888)
        TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS).process(InputImage.fromBitmap(out, 0))
          .addOnSuccessListener { r -> promise.resolve(r.text) }
          .addOnFailureListener { e -> promise.reject("ERR_OCR", e.message ?: "Could not read", e) }
      } catch (e: Exception) { promise.reject("ERR_CROP", e.message ?: "Could not crop", e) }
    }

    OnDestroy { clients.values.forEach { it.close() }; clients.clear() }
  }
}
