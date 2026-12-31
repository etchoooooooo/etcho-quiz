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

private const val ORIGIN = "https://appassets.androidplatform.net"
private const val ROOT = ORIGIN + "/assets/www/"
class StudioActivity : AppCompatActivity() {
    private lateinit var browser:WebView
    private val input by lazy {localFile(intent.getStringExtra("file"))}
    private val capability=UUID.randomUUID().toString()
    private var chooser:ValueCallback<Array<Uri>>?=null
    private var camera:PermissionRequest?=null
    private var full:View?=null
    private var fullCallback:WebChromeClient.CustomViewCallback?=null
    private var transfer:File?=null
    private var saveTarget:File?=null
    private val grantCamera=registerForActivityResult(ActivityResultContracts.RequestPermission()){allowed->
        val req=camera;camera=null
        if(allowed && req?.origin?.toString()?.trimEnd('/')==ORIGIN)req?.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
        else req?.deny()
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
        val row=LinearLayout(this).apply{gravity=Gravity.CENTER_VERTICAL;setPadding(dp(8),dp(4),dp(8),dp(4))}
        row.addView(action("Accueil"){finish()})
        row.addView(label("  Etcho Quiz",17,bold=true),LinearLayout.LayoutParams(0,-2,1f))
        if(input!=null) row.addView(action("ARCore",true){
            startActivity(Intent(this,NativeArActivity::class.java).putExtra("file",input?.name))
        })
        page.add(row,0)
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
                if(trusted(uri)&&uri.path?.startsWith("/assets/www/")==true)return false
                if(uri.scheme=="https")runCatching{startActivity(Intent(Intent.ACTION_VIEW,uri))}
                return true
            }
        }
        browser.webChromeClient=object:WebChromeClient(){
            override fun onPermissionRequest(req:PermissionRequest){
                if(!trusted(req.origin)||!req.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)){
                    req.deny();return
                }
                if(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)
                    req.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
                else if(camera==null){camera=req;grantCamera.launch(Manifest.permission.CAMERA)}
                else req.deny()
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
            WebViewCompat.addWebMessageListener(browser,"EtchoSave",setOf(ORIGIN)){_,message,origin,main,reply->
                if(main && trusted(origin)){
                    val ok=runCatching{exportPart(message.data.orEmpty())}.getOrDefault(false)
                    reply.postMessage(if(ok)"ok" else "error")
                }
            }
        }
        onBackPressedDispatcher.addCallback(this,object:OnBackPressedCallback(true){
            override fun handleOnBackPressed(){
                when{full!=null->leaveFull();browser.canGoBack()->browser.goBack();else->finish()}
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
    override fun onPause(){browser.onPause();super.onPause()}
    override fun onResume(){super.onResume();browser.onResume()}
    override fun onDestroy(){
        chooser?.onReceiveValue(null);camera?.deny()
        transfer?.delete();saveTarget?.delete()
        leaveFull();(browser.parent as? ViewGroup)?.removeView(browser);browser.destroy()
        super.onDestroy()
    }
}
