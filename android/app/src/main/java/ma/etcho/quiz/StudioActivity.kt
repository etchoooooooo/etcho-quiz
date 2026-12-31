package ma.etcho.quiz

import android.Manifest
import android.annotation.SuppressLint
import android.content.*
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.view.*
import android.webkit.*
import android.widget.*
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import kotlinx.coroutines.*
import java.io.File
import java.util.UUID
import androidx.core.content.FileProvider
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions

private const val ORIGIN = "https://appassets.androidplatform.net"
private const val ROOT = ORIGIN + "/assets/www/"
// The exported launcher always opens our packaged homepage, ignoring incoming extras.
class HomeActivity : StudioActivity() {
    override fun onCreate(state: Bundle?) {
        setIntent(Intent())
        super.onCreate(state)
    }
}
open class StudioActivity : AppCompatActivity() {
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

    private var inAr=false
    private val livePlayer=registerForActivityResult(ActivityResultContracts.StartActivityForResult()){
        inAr=false
        GuidedLesson.sessions.remove(capability)
        browser.evaluateJavascript("window.endGuidedAR?.()",null)
    }
    private fun updateClock(message:String){
        val session=GuidedLesson.sessions[capability]?:return
        if(message=="lost"){session.lost=true;return}
        if(!message.startsWith("clock:") || message.length>90)return
        val parts=message.split(':')
        if(parts.size!=3)return
        val time=parts[1].toDoubleOrNull()?.takeIf{it in 0.0..3901.0}?:return
        val rate=parts[2].toDoubleOrNull()?.takeIf{it in 0.0..16.0}?:return
        session.position=(time*1000).toLong()
        session.updated=android.os.SystemClock.elapsedRealtime()
        session.rate=rate
    }
    private fun device(command:String) {
        if(inAr){updateClock(command);return}
        when(command){
            "scan" -> scan.launch(ScanOptions().setDesiredBarcodeFormats(ScanOptions.QR_CODE)
                .setPrompt("Scanne un QR Etcho Quiz").setOrientationLocked(false).setBeepEnabled(false))
            "library" -> startActivity(Intent(this,MainActivity::class.java))
            "demo" -> startActivity(Intent(this,NativeArActivity::class.java).putExtra("file",input?.name))
        }
    }

    private lateinit var browser:WebView
    private val input by lazy {localFile(intent.getStringExtra("file"))}
    private val capability=UUID.randomUUID().toString()
    private var chooser:ValueCallback<Array<Uri>>?=null
    private var camera:PermissionRequest?=null
    private var full:View?=null
    private var fullCallback:WebChromeClient.CustomViewCallback?=null
    private var transfer:File?=null
    private var saveTarget:File?=null
    private val mediaPermissions = mapOf(
        PermissionRequest.RESOURCE_VIDEO_CAPTURE to Manifest.permission.CAMERA,
        PermissionRequest.RESOURCE_AUDIO_CAPTURE to Manifest.permission.RECORD_AUDIO
    )
    private fun allowMedia(req: PermissionRequest) {
        if(trusted(req.origin) && req.resources.all { key ->
            mediaPermissions[key]?.let { checkSelfPermission(it)==PackageManager.PERMISSION_GRANTED } == true
        }) req.grant(req.resources) else req.deny()
    }
    private val grantMedia=registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()){
        val req=camera;camera=null
        if(req!=null)allowMedia(req)
    }
    private val choose=registerForActivityResult(ActivityResultContracts.OpenDocument()){uri->
        chooser?.onReceiveValue(uri?.let{arrayOf(it)});chooser=null
    }
    private val save=registerForActivityResult(ActivityResultContracts.CreateDocument("application/octet-stream")){uri->
        val src=saveTarget;saveTarget=null
        if(src!=null)lifecycleScope.launch {
            val ok=withContext(Dispatchers.IO){
                try{
                    if(uri!=null)contentResolver.openOutputStream(uri,"wt")!!.use { out->src.inputStream().use{it.copyTo(out)} }
                    true
                }catch(e:Exception){false}finally{src.delete()}
            }
            if(!ok)note("Échec de l’enregistrement.")
        }
    }
    private fun trusted(u:Uri)=u.scheme=="https" && u.authority=="appassets.androidplatform.net"
    private fun leaveFull(){
        full?.let{(it.parent as? ViewGroup)?.removeView(it)}
        full=null;fullCallback?.onCustomViewHidden();fullCallback=null
    }
    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(state: Bundle?){
        super.onCreate(state)
        val page=column()
        browser=WebView(this)
        page.addView(browser,LinearLayout.LayoutParams(-1,0,1f))
        content(page)
        val loader=WebViewAssetLoader.Builder()
            .addPathHandler("/assets/",WebViewAssetLoader.AssetsPathHandler(this)).build()
        val lesson=input
        browser.settings.apply{
            javaScriptEnabled=true;domStorageEnabled=true
            allowFileAccess=false;allowContentAccess=false
            mixedContentMode=WebSettings.MIXED_CONTENT_NEVER_ALLOW
            mediaPlaybackRequiresUserGesture=false
            setSupportMultipleWindows(false)
        }
        browser.setBackgroundColor(Color.WHITE)
        browser.webViewClient=object:WebViewClient(){
            override fun shouldInterceptRequest(v:WebView,r:WebResourceRequest):WebResourceResponse?{
                val uri=r.url
                if(!trusted(uri))return null
                if(lesson!=null && uri.path=="/lesson/$capability" && r.method=="GET"){
                    return runCatching{ WebResourceResponse("application/octet-stream",null,200,"OK",
                        mapOf("Cache-Control" to "no-store"),lesson.inputStream()) }.getOrNull()
                }
                return loader.shouldInterceptRequest(uri)
                    ?:WebResourceResponse("text/plain","UTF-8",404,"Not Found",emptyMap(),null)
            }
            override fun shouldOverrideUrlLoading(v:WebView,r:WebResourceRequest):Boolean{
                val uri=r.url
                if(!r.isForMainFrame)return false
                if(uri.scheme=="etcho-app"){
                    if(trusted(Uri.parse(v.url.orEmpty())) && r.hasGesture())device(uri.host.orEmpty())
                    return true
                }
                if(trusted(uri)&&uri.path?.startsWith("/assets/www/")==true)return false
                if(uri.scheme=="https")runCatching{startActivity(Intent(Intent.ACTION_VIEW,uri))}
                return true
            }
        }
        browser.webChromeClient=object:WebChromeClient(){
            override fun onPermissionRequest(req:PermissionRequest){
                if(!trusted(req.origin)||camera!=null||req.resources.any{it !in mediaPermissions}){
                    req.deny();return
                }
                val missing=req.resources.mapNotNull{mediaPermissions[it]}
                    .filter{checkSelfPermission(it)!=PackageManager.PERMISSION_GRANTED}
                if(missing.isEmpty())allowMedia(req)
                else {camera=req;grantMedia.launch(missing.toTypedArray())}
            }
            override fun onPermissionRequestCanceled(req:PermissionRequest){if(req===camera)camera=null}
            override fun onShowFileChooser(v:WebView,cb:ValueCallback<Array<Uri>>,params:WebChromeClient.FileChooserParams):Boolean{
                if(chooser!=null||!trusted(Uri.parse(v.url.orEmpty())))return false
                chooser=cb;choose.launch(arrayOf("*/*"));return true
            }
            override fun onShowCustomView(v:View,cb:WebChromeClient.CustomViewCallback){
                if(full!=null){cb.onCustomViewHidden();return}
                full=v;fullCallback=cb;addContentView(v,ViewGroup.LayoutParams(-1,-1))
            }
            override fun onHideCustomView(){leaveFull()}
        }
        if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)){
            WebViewCompat.addWebMessageListener(browser,"EtchoDevice",setOf(ORIGIN)){_,message,origin,main,_->
                if(main && trusted(origin))device(message.data.orEmpty())
            }
            WebViewCompat.addWebMessageListener(browser,"EtchoSave",setOf(ORIGIN)){_,message,origin,main,reply->
                if(main && trusted(origin)){
                    val ok=runCatching{exportPart(message.data.orEmpty())}.getOrDefault(false)
                    reply.postMessage(if(ok)"ok" else "error")
                }
            }
        }
        onBackPressedDispatcher.addCallback(this,object:OnBackPressedCallback(true){
            override fun handleOnBackPressed(){
                if(full!=null){leaveFull();return}
                browser.evaluateJavascript("typeof window.etchoBack === 'function' ? window.etchoBack() : false"){result->
                    if(isFinishing || isDestroyed)return@evaluateJavascript
                    when(result){
                        "true" -> Unit
                        "1" -> finish()
                        else -> if(browser.canGoBack())browser.goBack() else finish()
                    }
                }
            }
        })
        val path=intent.getStringExtra("path")?:HOME
        browser.loadUrl(ROOT+if(lesson==null)path else "$STUDIO?androidLesson=$capability")
    }
    private fun exportPart(data:String):Boolean{
        if(saveTarget!=null)return false
        if(data=="start"){
            transfer?.delete();transfer=File.createTempFile("export",".part",cacheDir)
            return true
        }
        val dest=transfer?:return false
        if(data=="guided:open"){
            if(inAr || dest.length() !in 1L..2000000L)return false
            val url=Uri.parse(browser.url.orEmpty())
            if(!trusted(url)||url.path!="/assets/www/$STUDIO"||url.getQueryParameter("watch")!="1")return false
            val parsed=try{Lesson.parse(org.json.JSONObject(dest.readText()))}
                finally {transfer=null;dest.delete()}
            GuidedLesson.sessions[capability]=GuidedLesson(parsed)
            inAr=true
            try {
                livePlayer.launch(Intent(this,NativeArActivity::class.java).putExtra("guided",capability))
            } catch(e:Exception){
                GuidedLesson.sessions.remove(capability);inAr=false;return false
            }
            return true
        }
        if(data.startsWith("share:")){
            val name=data.removePrefix("share:").replace(Regex("[^a-zA-Z0-9_. -]"),"_").takeLast(110)
            if(!name.endsWith(".etcho-ci") || dest.length() !in 1L..5242880L)return false
            val dir=File(cacheDir,"courses").apply{mkdirs()}
            dir.listFiles()?.filter{it.lastModified()<System.currentTimeMillis()-86400000L}?.forEach{it.delete()}
            val file=File(dir,UUID.randomUUID().toString().take(8)+"-"+name)
            if(!dest.renameTo(file))return false
            transfer=null
            val uri=FileProvider.getUriForFile(this,packageName+".files",file)
            startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply{
                type="application/octet-stream";putExtra(Intent.EXTRA_STREAM,uri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            },"Partager le cours"))
            return true
        }
        if(data.startsWith("file:")){
            val filename=data.removePrefix("file:").replace(Regex("[^\\p{L}\\p{N}_. -]"),"_").takeLast(120)
            if(!filename.contains('.') || dest.length()==0L)return false
            transfer=null;saveTarget=dest;save.launch(filename);return true
        }
        if(!data.startsWith("data:")||data.length>200000)return false
        val bytes=Base64.decode(data.substring(5),Base64.NO_WRAP)
        if(dest.length()+bytes.size>MAX_FILE)return false
        dest.appendBytes(bytes);return true
    }
    override fun onPause(){if(!inAr)browser.onPause();super.onPause()}
    override fun onResume(){super.onResume();browser.onResume()}
    override fun onDestroy(){
        GuidedLesson.sessions.remove(capability)
        chooser?.onReceiveValue(null);camera?.deny()
        transfer?.delete();saveTarget?.delete()
        leaveFull();(browser.parent as? ViewGroup)?.removeView(browser);browser.destroy()
        super.onDestroy()
    }
}
