package ma.etcho.quiz

import android.graphics.Color
import android.media.MediaPlayer
import android.os.Bundle
import android.os.SystemClock
import android.view.*
import android.widget.*
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.google.ar.core.*
import io.github.sceneview.ar.ARSceneView
import io.github.sceneview.ar.node.AnchorNode
import io.github.sceneview.math.Position
import io.github.sceneview.math.Rotation
import io.github.sceneview.math.Scale
import io.github.sceneview.node.ModelNode
import io.github.sceneview.node.Node
import kotlinx.coroutines.*
import java.io.FileInputStream
import kotlin.math.atan2

// The WebView retains the invitation, audio and PeerJS connection. Only the
// validated plan and the current playback clock are shared, in memory.
internal class GuidedLesson(val lesson:Lesson) {
    var position=0L
    var updated=0L
    var rate=0.0
    var lost=false
    fun time(now:Long):Long = (position + ((now-updated).coerceIn(0L,1200L)*rate).toLong())
        .coerceIn(0L,(lesson.duration*1000).toLong())
    companion object { val sessions=mutableMapOf<String,GuidedLesson>() }
}
class NativeArActivity : AppCompatActivity() {
    private lateinit var view: ARSceneView
    private lateinit var status: TextView
    private lateinit var caption: TextView
    private lateinit var play: Button
    private lateinit var move: Button
    private lateinit var timeline: SeekBar
    private lateinit var contentRoot: Node
    private lateinit var robot: ModelNode
    private val key by lazy { intent.getStringExtra("guided") }
    private val guided by lazy { key?.let { GuidedLesson.sessions[it] } }
    private val input by lazy { localFile(intent.getStringExtra("file")) }
    private var anchor: AnchorNode? = null
    private var lesson: Lesson? = null
    private var player: MediaPlayer? = null
    private var ready = false
    private var choosing = true
    private var selected = -1
    private var gesture = -1
    private val gestures = mutableMapOf<String,Int>()
    private var objectStart = 0.0
    private var nextCueStart = 0.0
    private var lastModel: String? = null
    private var loading: Job? = null
    private val objects = mutableMapOf<String,ModelNode>()
    private var demoTime = 0L
    private var demoRunning = true
    private var demoStart = 0L
    private var lastTick = 0L
    private var yaw = 0f
    private var zoom = 1f
    private var failed = false
    private var wasPlaying = false

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        if(key!=null && guided==null){finish();return}
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val frame=FrameLayout(this).apply{setBackgroundColor(Color.BLACK)}
        status=label("Démarrage de la caméra…",15,"#FFFFFF",true)
        caption=label("",15,"#FFFFFF")
        val header=column().apply{
            setPadding(dp(15),dp(8),dp(15),dp(8));setBackgroundColor(Color.parseColor("#CE1F143F"))
            add(status,0)
        }
        val top=LinearLayout(this).apply{gravity=Gravity.CENTER_VERTICAL}
        top.addView(action("Retour"){finish()})
        top.addView(action("Lecteur 3D"){if(guided==null)web(STUDIO,input);finish()})
        header.add(top,4)
        val footer=column().apply{
            setPadding(dp(12),dp(6),dp(12),dp(12));setBackgroundColor(Color.parseColor("#DC1F143F"))
            add(caption,0)
        }
        timeline=SeekBar(this).apply{
            visibility=View.GONE
            setOnSeekBarChangeListener(object:SeekBar.OnSeekBarChangeListener{
                override fun onProgressChanged(s:SeekBar?,value:Int,fromUser:Boolean){
                    if(fromUser && ready) player?.seekTo(value)
                }
                override fun onStartTrackingTouch(s:SeekBar?){}
                override fun onStopTrackingTouch(s:SeekBar?){}
            })
        }
        footer.add(timeline,0)
        val actions=LinearLayout(this).apply{gravity=Gravity.CENTER_VERTICAL}
        play=action("Lecture",true){toggle()}.apply{isEnabled=false}
        move=action("Replacer"){
            choosing=true
            view.planeRenderer.isEnabled=true
            status.text="Touche la nouvelle position sur le plan."
        }.apply{isEnabled=false}
        listOf(play,move,action("↻"){yaw+=30f;transform()}).forEach {
            actions.addView(it,LinearLayout.LayoutParams(0,-2,1f).apply {setMargins(dp(2),0,dp(2),0)})
        }
        if(guided!=null){
            play.visibility=View.GONE
            footer.add(label("En direct • Lecture pilotée par le formateur",13,"#81EBD5"),0)
        }
        footer.add(actions,4)
        frame.addView(header,FrameLayout.LayoutParams(-1,-2,Gravity.TOP))
        frame.addView(footer,FrameLayout.LayoutParams(-1,-2,Gravity.BOTTOM))
        content(frame)
        try{
            view=ARSceneView(this,sharedActivity=this)
            view.onSessionFailed={ failure("ARCore indisponible. Vérifie la caméra et les services AR ou choisis le lecteur 3D.") }
            view.planeRenderer.isEnabled=true
            view.configureSession { _,cfg -> cfg.planeFindingMode=Config.PlaneFindingMode.HORIZONTAL }
            contentRoot=Node(view.engine)
            robot=ModelNode(view.modelLoader.createModelInstance("www/assets/ar/robot.glb"),
                autoAnimate=false,scaleToUnits=.34f)
            for(i in 0 until robot.animationCount) gestures[robot.animator.getAnimationName(i)] = i
            contentRoot.addChildNode(robot)
            val scale=ScaleGestureDetector(this,object:ScaleGestureDetector.SimpleOnScaleGestureListener(){
                override fun onScale(detector:ScaleGestureDetector):Boolean {
                    zoom=(zoom*detector.scaleFactor).coerceIn(.35f,2.5f)
                    transform()
                    return true
                }
            })
            val taps=GestureDetector(this, object:GestureDetector.SimpleOnGestureListener(){
                override fun onDown(e:MotionEvent)=true
                override fun onSingleTapUp(e:MotionEvent):Boolean{
                    if(choosing&&!scale.isInProgress) place(e.x,e.y)
                    return true
                }
            })
            view.setOnTouchListener { _,e->scale.onTouchEvent(e);taps.onTouchEvent(e);true }
            view.onSessionUpdated={_,f->update(f)}
            frame.addView(view,0,FrameLayout.LayoutParams(-1,-1))
            view.lifecycle=lifecycle
            view.postDelayed({
                if(!failed && !isFinishing && anchor==null && view.frame==null)
                    status.text="Caméra lente. Vérifie les autorisations ou ouvre le lecteur 3D."
            },12000)
            prepare()
        }catch(e:Exception){failure("Mode AR indisponible. Utilise le lecteur 3D.")}
    }
    private fun prepare(){
        guided?.let { lesson=it.lesson;caption.text=it.lesson.title;ready=true;return }
        val file=input
        if(file==null){ready=true;caption.text="Démo • Pince pour changer la taille.";return}
        lifecycleScope.launch {
            try{
                val l=withContext(Dispatchers.IO){Lesson.read(file)}
                lesson=l;caption.text=l.title
                val p=MediaPlayer();player=p
                p.setOnPreparedListener {
                    timeline.max=it.duration;timeline.visibility=View.VISIBLE
                    ready=true;play.isEnabled=anchor!=null
                }
                p.setOnCompletionListener{play.text="Rejouer";timeline.progress=it.duration}
                p.setOnErrorListener{_,_,_->failure("Audio non pris en charge. Essaie le lecteur 3D.");true}
                FileInputStream(file).use{ p.setDataSource(it.fd,l.offset,file.length()-l.offset) }
                p.prepareAsync()
            }catch(e:Exception){failure("Cours illisible. Essaie le lecteur 3D.")}
        }
    }
    private fun failure(msg:String){
        failed=true;status.text=msg;play.isEnabled=false;move.isEnabled=false
        if(ready)runCatching{player?.pause()}
    }
    private fun place(x:Float,y:Float){
        if(failed)return
        val f=view.frame?:return
        if(f.camera.trackingState!=TrackingState.TRACKING)return
        val hit=f.hitTest(x,y).firstOrNull{
            val plane=it.trackable as? Plane
            plane!=null && plane.type==Plane.Type.HORIZONTAL_UPWARD_FACING && plane.isPoseInPolygon(it.hitPose)
        }?:run{status.text="Touche une zone du quadrillage sur la table.";return}
        val next=runCatching{AnchorNode(view.engine,hit.createAnchor())}.getOrNull()?:return
        val first=anchor==null
        anchor?.let { old->old.removeChildNode(contentRoot);view.removeChildNode(old);old.destroy() }
        anchor=next;next.addChildNode(contentRoot);view.addChildNode(next)
        val relative=hit.hitPose.inverse().compose(f.camera.pose)
        yaw=Math.toDegrees(atan2(relative.tx().toDouble(),relative.tz().toDouble())).toFloat()
        transform();choosing=false;view.planeRenderer.isEnabled=false
        move.isEnabled=true;play.isEnabled=ready
        status.text="Position fixe • Pince pour zoomer."
        if(first){
            demoStart=SystemClock.elapsedRealtime()
            if(guided==null && player==null && input==null)play.text="Pause"
        }
    }
    private fun transform(){
        if(!::contentRoot.isInitialized)return
        contentRoot.scale=Scale(zoom,zoom,zoom)
        contentRoot.rotation=Rotation(0f,yaw,0f)
    }
    private fun toggle(){
        if(!ready||failed||anchor==null)return
        val p=player
        if(p!=null){
            if(p.isPlaying){p.pause();play.text="Lecture"}
            else {if(p.currentPosition>=p.duration-50)p.seekTo(0);p.start();play.text="Pause"}
        }else{
            val now=SystemClock.elapsedRealtime()
            if(demoRunning)demoTime+=now-demoStart else demoStart=now
            demoRunning=!demoRunning;play.text=if(demoRunning)"Pause" else "Lecture"
        }
    }
    private fun update(f:Frame){
        if(failed)return
        val now=SystemClock.elapsedRealtime()
        if(now-lastTick<32)return
        lastTick=now
        val live=guided
        if(live!=null && (live.lost || GuidedLesson.sessions[key.orEmpty()]!==live)){
            failure("Connexion interrompue. Reviens au cours pour te reconnecter.");return
        }
        val tracked=f.camera.trackingState==TrackingState.TRACKING
        if(anchor==null){
            val hint=if(tracked)"Touche la grille sur une table pour placer le robot." else "Balaye lentement une table bien éclairée."
            if(status.text!=hint)status.text=hint
            return
        }
        if(!ready)return
        val p=player
        if(!tracked||anchor?.anchor?.trackingState!=TrackingState.TRACKING){
            if(p!=null && p.isPlaying){p.pause();wasPlaying=true}
            status.text="Suivi limité • Reviens vers la table."
            return
        }
        if(!choosing&&status.text.toString().startsWith("Suivi"))status.text="Position fixe • Pince pour zoomer."
        if(wasPlaying){p?.start();wasPlaying=false}
        val ms=live?.time(now)?:p?.currentPosition?.toLong()?: (demoTime+if(demoRunning)now-demoStart else 0L)
        val second=ms/1000.0
        val l=lesson
        val i=l?.at(second) ?: ((ms/4000)%5).toInt()
        val cue=l?.cues?.get(i)
        if(i!=selected){
            selected=i
            if(cue!=null)caption.text=cue.caption
            val name=cue?.gesture?:listOf("Greeting","Explaining","Pointing","Thinking","Happy")[i]
            gesture=gestures[name] ?: -1
            if(lastModel!=cue?.model || second < objectStart || second >= nextCueStart){
                var start=i
                if(l!=null)while(start>0 && l.cues[start-1].model==cue?.model)start--
                objectStart=l?.cues?.get(start)?.time?:second
                var end = i + 1
                if(l!=null)while(end<l.cues.size && l.cues[end].model==cue?.model)end++
                nextCueStart = l?.cues?.getOrNull(end)?.time ?: Double.POSITIVE_INFINITY
                if(lastModel!=cue?.model)showModel(cue?.model)
            }
        }
        val idle=gestures["Idle"]
        if(idle!=null)animate(robot,idle,second)
        if(gesture>=0)animate(robot,gesture,second-(cue?.time?:i*4.0))
        robot.animator.updateBoneMatrices()
        lastModel?.let { id->objects[id]?.let { obj->
            if(obj.animationCount>0){animate(obj,0,second-objectStart);obj.animator.updateBoneMatrices()}
        }}
        if(p!=null)timeline.progress=ms.toInt()
    }
    private fun animate(node:ModelNode,index:Int,elapsed:Double){
        val duration=node.animator.getAnimationDuration(index)
        if(duration>0)node.animator.applyAnimation(index,elapsed.toFloat().coerceAtLeast(0f)%duration)
    }
    private fun showModel(id:String?){
        loading?.cancel()
        lastModel?.let{objects[it]?.isVisible=false};lastModel=id
        robot.position=Position(0f,0f,0f)
        val l=lesson?:return
        if(id==null)return
        if(!l.models.containsKey(id)){status.text="Objet externe • Disponible dans le lecteur 3D.";return}
        loading=lifecycleScope.launch {
            try{
                val obj=objects[id]?:run{
                    val data=withContext(Dispatchers.Default){l.modelData(id)}?:return@launch
                    if(!isActive||lastModel!=id)return@launch
                    ModelNode(view.modelLoader.createModelInstance(data),autoAnimate=false,scaleToUnits=.36f).also{
                        it.position=Position(.16f,.01f,0f);contentRoot.addChildNode(it);objects[id]=it
                    }
                }
                obj.isVisible=true;robot.position=Position(-.15f,0f,0f)
            }catch(e:CancellationException){throw e}
            catch(e:Exception){status.text="Modèle non compatible • Essaie le lecteur 3D."}
        }
    }
    override fun onPause(){
        wasPlaying=false
        if(ready&&player?.isPlaying==true){player?.pause();play.text="Lecture"}
        super.onPause()
    }
    override fun onDestroy(){
        if(!isChangingConfigurations)key?.let{GuidedLesson.sessions.remove(it)}
        loading?.cancel();player?.release();player=null;super.onDestroy()
    }
}
