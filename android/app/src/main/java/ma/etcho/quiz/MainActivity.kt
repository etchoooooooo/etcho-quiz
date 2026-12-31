package ma.etcho.quiz

import android.content.*
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.widget.*
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import androidx.lifecycle.lifecycleScope
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions
import kotlinx.coroutines.*
import java.io.File
import java.util.UUID

class MainActivity: AppCompatActivity() {
    private lateinit var rows:LinearLayout
    private var listing:Job?=null
    private val pick=registerForActivityResult(ActivityResultContracts.OpenDocument()){uri->
        if(uri != null) importLesson(uri)
    }
    private val scan=registerForActivityResult(ScanContract()){result->
        result.contents?.let { url->
            val u=Uri.parse(url)
            if(url.startsWith(PUBLIC) && u.host=="etchoooooooo.github.io" &&
                u.path in listOf("/etcho-quiz/","/etcho-quiz/index.html","/etcho-quiz/assets/ar/index.html")){
                val dest=if(u.path?.endsWith("/ar/index.html")==true) STUDIO else HOME
                web(dest+(u.encodedQuery?.let{"?"+it}?:"")+(u.encodedFragment?.let{"#"+it}?:""))
            } else note("Scanne un QR de classe Etcho Quiz.")
        }
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val page=column().apply{setPadding(dp(18),dp(18),dp(18),dp(28))}
        val brand=LinearLayout(this).apply {gravity=Gravity.CENTER_VERTICAL}
        brand.addView(ImageView(this).apply {setImageResource(R.drawable.etcho)},dp(48),dp(48))
        brand.addView(label("  Etcho Quiz",23,bold=true),LinearLayout.LayoutParams(0,-2,1f))
        brand.addView(action("QR"){scan.launch(ScanOptions().setDesiredBarcodeFormats(ScanOptions.QR_CODE)
            .setPrompt("Scanne le code de la classe").setOrientationLocked(false).setBeepEnabled(false))})
        page.add(brand)
        val hero=column().apply{background=panel("#251452",26);setPadding(dp(18),dp(14),dp(18),dp(19))}
        hero.add(label("ATELIER  •  ARCORE",12,"#81EBD5",true),0)
        hero.add(label("Pose ton robot",27,"#FFFFFF",true),0)
        hero.add(label("Vise une table, touche la surface et découvre le robot en réalité augmentée.",15,"#EAE4FF"),0)
        hero.add(action("Lancer la démo AR",true){launchNative(null)},14)
        page.add(hero,18)
        page.add(action("Quiz et jeux de classe",true){web()},14)
        page.add(action("Cours interactifs"){web("index.html?android=course")})
        page.add(action("Studio AR  •  Créer et présenter"){web(STUDIO)})
        page.add(label("Ma bibliothèque",22,bold=true),19)
        page.add(label("Les cours importés restent sur cet appareil.",14,"#605979"),0)
        page.add(action("＋  Importer un fichier .etcho",true){pick.launch(arrayOf("*/*"))})
        rows=column()
        page.add(rows)
        page.add(label("Les sessions en direct, le compte et les vidéos en ligne nécessitent Internet.",13,"#665E7B"),16)
        content(ScrollView(this).apply{setBackgroundColor(Color.parseColor("#F7F6FF"));addView(page)})
        if(savedInstanceState==null && intent.action==Intent.ACTION_VIEW){
            intent.data?.takeIf{it.scheme=="content"}?.let { uri->
                AlertDialog.Builder(this).setTitle("Importer ce cours Etcho ?")
                    .setMessage("Ouvre uniquement les fichiers d’une source de confiance.")
                    .setPositiveButton("Importer"){_,_->importLesson(uri)}.setNegativeButton("Annuler",null).show()
            }
        }
    }
    override fun onResume(){super.onResume();refresh()}
    private fun refresh(){
        listing?.cancel()
        listing=lifecycleScope.launch {
            val items=withContext(Dispatchers.IO){
                library.listFiles().orEmpty().filter{it.extension=="etcho"}.sortedByDescending{it.lastModified()}.mapNotNull {
                    f->runCatching{val l=Lesson.read(f);Triple(f,l.title,l.duration.toInt())}.getOrNull()
                }
            }
            rows.removeAllViews()
            items.forEach{(f,title,time)->
                val card=column().apply{background=panel("#FFFFFF",18);setPadding(dp(14),dp(10),dp(14),dp(14))}
                card.add(label(title,17,bold=true),0)
                card.add(label("%d:%02d".format(time/60,time%60),14,"#645B78"),0)
                card.add(action("Ouvrir le cours"){options(f,title)})
                rows.add(card,12)
            }
        }
    }
    private fun launchNative(f:File?){
        startActivity(Intent(this,NativeArActivity::class.java).putExtra("file",f?.name))
    }
    private fun options(f:File,title:String){
        AlertDialog.Builder(this).setTitle(title).setItems(arrayOf("ARCore • Sur la table","Lecteur 3D et caméra libre","Partager le fichier","Supprimer de l’app")){_,i->
            when(i){
                0->launchNative(f)
                1->web(STUDIO,f)
                2->{
                    val uri=FileProvider.getUriForFile(this,packageName+".files",f)
                    startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply{
                        type="application/octet-stream";putExtra(Intent.EXTRA_STREAM,uri)
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    },"Partager le cours"))
                }
                3->AlertDialog.Builder(this).setMessage("Supprimer cette copie de l’app ?").setNegativeButton("Annuler",null)
                    .setPositiveButton("Supprimer"){_,_-> f.delete();refresh()}.show()
            }
        }.show()
    }
    private fun importLesson(uri:Uri){
        lifecycleScope.launch{
            val file=withContext(Dispatchers.IO){
                val temp=runCatching { File.createTempFile("import", ".part",cacheDir) }.getOrNull() ?: return@withContext null
                try {
                    contentResolver.openInputStream(uri)!!.use { input->
                        temp.outputStream().use{out->
                            val block=ByteArray(65536);var total=0L
                            while(true){val n=input.read(block);if(n<0)break;total+=n;require(total<=MAX_FILE);out.write(block,0,n)}
                        }
                    }
                    val title=Lesson.read(temp).title
                    val target=File(library,UUID.randomUUID().toString()+".etcho")
                    check(temp.renameTo(target));target to title
                }catch(e:Exception){null}finally{temp.delete()}
            }
            if(file==null)note("Vérifie le fichier .etcho et l’espace disponible.")
            else {refresh();options(file.first,file.second)}
        }
    }
}
