package ma.etcho.quiz

import android.app.Activity
import android.content.*
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.view.*
import android.widget.*
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import java.io.File

const val HOME = "index.html"
const val STUDIO = "assets/ar/index.html"
const val PUBLIC = "https://etchoooooooo.github.io/etcho-quiz/"
val Context.library: File get() = File(filesDir,"lessons").apply { mkdirs() }
fun Context.localFile(name:String?):File? = name?.takeIf { it.matches(Regex("[a-zA-Z0-9-]+[.]etcho")) }
    ?.let { File(library,it) }?.takeIf { it.isFile }
fun Context.web(path:String=HOME,lesson:File?=null) =
    startActivity(Intent(this,StudioActivity::class.java).putExtra("path",path).putExtra("file",lesson?.name))
fun Context.dp(n:Int)=(resources.displayMetrics.density*n+.5f).toInt()
fun Context.label(s:String,size:Int=16,ink:String="#231944",bold:Boolean=false)=TextView(this).apply {
    text=s;textSize=size.toFloat();setTextColor(Color.parseColor(ink))
    if(bold)typeface=Typeface.DEFAULT_BOLD
    setPadding(0,dp(5),0,dp(5))
}
fun Context.panel(color:String,r:Int)=GradientDrawable().apply {
    setColor(Color.parseColor(color));cornerRadius=dp(r).toFloat()
}
fun Context.action(title:String,primary:Boolean=false,tap:()->Unit)=Button(this).apply {
    text=title;isAllCaps=false;textSize=15f;typeface=Typeface.DEFAULT_BOLD
    setTextColor(Color.parseColor(if(primary)"#FFFFFF" else "#47258D"))
    background=panel(if(primary)"#6133CE" else "#EBE5FF",16)
    minHeight=dp(48);minimumHeight=dp(48);minWidth=0;minimumWidth=0
    setPadding(dp(12),dp(7),dp(12),dp(7))
    setOnClickListener { tap() }
}
fun Context.column()=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL }
fun LinearLayout.add(v:View,space:Int=8) {
    addView(v,LinearLayout.LayoutParams(-1,-2).apply { topMargin=context.dp(space) })
}
fun Activity.content(v:View){
    ViewCompat.setOnApplyWindowInsetsListener(v){ view,ins->
        val margins=ins.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
        view.setPadding(margins.left,margins.top,margins.right,margins.bottom);ins
    }
    setContentView(v)
}
fun Context.note(s:String)=Toast.makeText(this,s,Toast.LENGTH_LONG).show()
