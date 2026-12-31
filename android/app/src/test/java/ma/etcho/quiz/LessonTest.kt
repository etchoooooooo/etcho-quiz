package ma.etcho.quiz

import java.io.DataOutputStream
import java.io.File
import org.junit.Assert.*
import org.junit.Test

class LessonTest {
    private fun read(first:Double=0.0, version:String="etcho-ar/1", audio:Boolean=true):Lesson {
        val src="""{"format":"$version","title":"Démo","plan":{"version":1,"duration":5,"cues":[
         {"at":$first,"animation":"Greeting","caption":"Bonjour"},
         {"at":2.5,"animation":"Pointing","caption":"الورق","model":"m_papier"}]}}"""
        val f=File.createTempFile("ar-", ".etcho")
        try {
            DataOutputStream(f.outputStream()).use{
                val b=src.toByteArray()
                it.writeInt(b.size);it.write(b)
                if(audio)it.writeByte(42)
            }
            return Lesson.read(f)
        } finally { f.delete() }
    }
    @Test fun timeAndLanguage(){
        val lesson=read()
        assertEquals(0,lesson.at(2.49))
        assertEquals(1,lesson.at(2.5))
        assertEquals("الورق",lesson.cues[1].caption)
        assertEquals("m_papier",lesson.cues[lesson.at(4.99)].model)
    }
    @Test fun rejectsMissingAudio(){assertTrue(runCatching{read(audio=false)}.isFailure)}
    @Test fun rejectsWrongContainer(){assertTrue(runCatching{read(version="wrong")}.isFailure)}
    @Test fun rejectsInvalidFirstTimestamp(){assertTrue(runCatching{read(first=1.0)}.isFailure)}
}
