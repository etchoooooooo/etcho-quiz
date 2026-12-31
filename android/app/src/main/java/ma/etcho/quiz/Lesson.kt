package ma.etcho.quiz

import org.json.JSONObject
import java.io.*
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.Base64
import java.util.zip.GZIPInputStream

private const val MB = 1024 * 1024
const val MAX_FILE = 62L * MB + 4
data class Cue(val time: Double, val gesture: String, val caption: String, val model: String?)
data class Lesson(val title: String, val duration: Double, val offset: Long,
                  val cues: List<Cue>, val models: Map<String, String>) {
    fun at(second: Double): Int {
        val i = cues.binarySearchBy(second) { it.time }
        return if (i >= 0) i else (-i - 2).coerceAtLeast(0)
    }

    fun modelData(id: String): ByteBuffer? {
        val encoded = models[id] ?: return null
        val bytes = GZIPInputStream(ByteArrayInputStream(Base64.getDecoder().decode(encoded))).use {
            it.readBounded(5 * MB)
        }
        val buffer = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN)
        require(buffer.int == 0x46546c67 && buffer.int == 2 && buffer.int == bytes.size)
        val length = buffer.int
        require(length in 2..(2*MB) && length <= bytes.size - 28 && buffer.int == 0x4e4f534a)
        val text = String(bytes, 20, length, Charsets.UTF_8)
        val doc = JSONObject(text)
        require(doc.getJSONObject("asset").getString("version") == "2.0")
        require(doc.getJSONArray("nodes").length() in 1..512)
        require(doc.getJSONArray("meshes").length() in 1..180)
        require(doc.getJSONArray("accessors").length() in 1..3000)
        require(doc.getJSONArray("buffers").length()==1)
        require(!doc.getJSONArray("buffers").getJSONObject(0).has("uri"))
        require(!doc.has("images") && !doc.has("extensionsRequired"))
        buffer.position(20 + length)
        require(buffer.int == bytes.size - 28 - length && buffer.int == 0x004e4942)
        return ByteBuffer.allocateDirect(bytes.size).apply { put(bytes); flip() }
    }
    companion object {
        fun read(file: File): Lesson = DataInputStream(file.inputStream().buffered()).use { stream ->
            val size = stream.readInt()
            require(size in 2..(12*MB) && file.length()-4-size in 1L..(50L*MB))
            val header = ByteArray(size)
            stream.readFully(header)
            parse(JSONObject(String(header, Charsets.UTF_8)),size+4L)
        }
        fun parse(h:JSONObject, offset:Long=0L):Lesson {
            require(h.getString("format") == "etcho-ar/1")
            val plan = h.getJSONObject("plan")
            val duration = plan.getDouble("duration")
            require(duration.isFinite() && duration > 0 && plan.getInt("version")==1)
            val data = plan.getJSONArray("cues")
            require(data.length() in 1..1500)
            val cues = List(data.length()) { i ->
                val c = data.getJSONObject(i)
                Cue(c.getDouble("at"), c.getString("animation"), c.optString("caption").take(180),
                    c.optString("model").takeIf { it.isNotBlank() })
            }
            require(cues.first().time == 0.0 && cues.last().time < duration &&
                cues.zipWithNext().all { (a,b) -> b.time-a.time >= .39999 })
            val models = mutableMapOf<String,String>()
            plan.optJSONArray("models")?.let { list ->
                require(list.length() <= 24)
                for (i in 0 until list.length()) {
                    val m = list.getJSONObject(i)
                    if (m.has("glbGzip")) {
                        val packed = m.getString("glbGzip")
                        require(packed.length in 4..1400000)
                        models[m.getString("id")] = packed
                    }
                }
            }
            return Lesson(h.getString("title").take(90), duration, offset, cues, models)
        }
    }
}
private fun InputStream.readBounded(max: Int): ByteArray {
    val out=ByteArrayOutputStream()
    val block=ByteArray(8192)
    while(true) {
        val n=read(block)
        if(n<0) break
        require(out.size()+n<=max)
        out.write(block,0,n)
    }
    return out.toByteArray()
}
