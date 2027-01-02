"""Local AR interaction checks. Run with Python Playwright and Chromium."""
import io
import wave
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import shutil

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def silent_file():
    data=io.BytesIO()
    with wave.open(data,'wb') as w:
        w.setparams((1,2,8000,0,'NONE','NONE'))
        w.writeframes(bytes(8000*12*2))
    return dict(name="Test.wav",mimeType="audio/wav",buffer=data.getvalue())

# Stub device APIs only. The viewer, model, projection, input and GL rendering are real.
device_api="""() => {
 window.modeTest='missing';
 window.hit=false;
 for(const event of [window.DeviceMotionEvent,window.DeviceOrientationEvent]){
  if(event)event.requestPermission=async()=>'granted';
 }
 window.calls=[];
 window.tick=(normal=true)=>pipeline.onUpdate({processCpuResult:{reality:{
  trackingStatus:normal?'NORMAL':'LIMITED',position:{x:0,y:0,z:0},rotation:{x:0,y:0,z:0,w:1},
  intrinsics:new AR3.PerspectiveCamera(44,1,.01,20).projectionMatrix.elements
 }}});
 Object.defineProperty(navigator,'xr',{configurable:true,value:{
  async requestSession(type,opts){
   calls.push('xr');
   if(modeTest==='denied')throw new DOMException('Permission denied','NotAllowedError');
   if(modeTest==='missing')throw new DOMException('Unsupported','NotSupportedError');
   const session=new EventTarget();
   session.end=async()=>session.dispatchEvent(new Event('end'));
   session.requestReferenceSpace=async()=>({});
   session.requestHitTestSource=async()=>modeTest==='nosource'?null:{cancel(){}};
   return session
  }
 }});
 window.XR8={
   XrDevice:{isDeviceBrowserCompatible:()=>modeTest!=='unsupported'},
   XrConfig:{device:()=>({MOBILE:1}),camera:()=>({BACK:1})},
   GlTextureRenderer:{pipelineModule:()=>({})},
   XrController:{configure(){},pipelineModule:()=>({}),updateCameraProjectionMatrix(){},
    hitTest:()=>hit?[{position:{x:0,y:0,z:-1},type:'DETECTED_SURFACE'}]:[]},
   clearCameraPipelineModules(){},addCameraPipelineModules(a){window.pipeline=a.at(-1)},
   run(){calls.push('world');pipeline.onStart()},stop(){calls.push('stop')}
 };
}"""
# Inject an XR session boundary into Three.js in this test only.
instrument="""
  window.rendererTest=renderer;
  window.baseTest=base;
  renderer.xr.setSession=async()=>{};
  renderer.xr.getReferenceSpace=()=>({});
  const loop=renderer.setAnimationLoop.bind(renderer);
  renderer.setAnimationLoop=f=>{
   window.frameTest=()=>f(performance.now(),{
    getViewerPose:()=>({}),
    getHitTestResults:()=>hit?[{getPose:()=>({transform:{matrix:new T.Matrix4().makeTranslation(0,0,-1).elements}})}]:[]
   });
   loop(f)
  };
"""

def run(page,root):
    page.set_default_timeout(9000)
    errors=[]
    page.on("pageerror",lambda e:print(e))
    page.on("pageerror",lambda e:errors.append(str(e)))
    def route(r):
        if not r.request.url.startswith(root):
            return r.abort()
        if '/ar/robot.js' in r.request.url:
            src=Path(__file__).resolve().parents[1].joinpath('assets/ar/robot.js').read_text()
            return r.fulfill(content_type='text/javascript',body=src.replace('  const presenter=',instrument+'  const presenter='))
        r.continue_()
    page.route('**/*',route)
    js=page.evaluate
    click=lambda sel:page.locator(sel).click()
    visible=lambda sel:page.locator(sel).is_visible()
    page.goto(root+'/assets/ar/index.html?ui=ar&public=1')
    js(device_api)
    assert page.locator('#modes button').count()==2
    page.set_input_files('#audioFile',silent_file())
    page.wait_for_selector('#listen audio',state='attached')
    js('sample.click(); document.getElementById("test").click()')
    page.wait_for_selector('#robotProgress',state='visible')
    page.wait_for_selector('#autoAR:enabled')
    assert not visible('#robotProgress')
    assert js("autoAR.offsetTop===free.offsetTop")
    assert js('document.documentElement.scrollWidth<=innerWidth')
    click('#autoAR')
    page.wait_for_function("calls.includes('world')")
    assert js("calls.join(',')")== 'xr,world' and visible('#bootProgress')
    js("tick();window.t0=performance.now()")
    assert not visible('#bootProgress')
    page.wait_for_function('!place.disabled')
    dt=js("performance.now()-t0")
    assert 4950<=dt<6500,dt
    assert js("place.textContent")=='ضعه هنا'
    click('#place')
    js("tick()")
    assert js("baseTest.visible && !lockRobot.hidden && lockRobot.getAttribute('aria-pressed')==='false'")
    x=js('baseTest.position.x')
    page.locator('#scene').tap(position={'x':65,'y':110})
    assert js('baseTest.position.x') < x-.05
    click('#lockRobot')
    x=js("baseTest.position.x")
    page.locator('#scene').tap(position={'x':210,'y':120})
    assert js('baseTest.position.x')==x
    click('#reposition')
    js("hit=true;tick()")
    assert js("place.textContent")=='تأكيد المكان'
    click('#place')
    assert js("lockRobot.getAttribute('aria-pressed')==='true'")
    click('#leave')
    print('8th Wall, progress, timeout, tap, lock and surface OK',dt)
    js("modeTest='ok';hit=false;calls.length=0")
    click('#autoAR')
    page.wait_for_selector('#overlay.xr')
    js("frameTest()")
    assert js("place.disabled && calls.join(',')==='xr'")
    page.wait_for_timeout(4200)
    js("hit=true;frameTest()")
    page.wait_for_timeout(950)
    assert js("place.textContent")=='تأكيد المكان'
    click('#place')
    click('#reposition')
    js("hit=false;frameTest()")
    page.wait_for_function('!place.disabled')
    assert js("place.textContent")=='ضعه هنا'
    click('#place')
    assert js('baseTest.visible && !depthRow.hidden')
    click('#leave')
    print('WebXR priority, late surface and manual placement OK')
    js("modeTest='nosource';calls.length=0")
    click('#autoAR')
    page.wait_for_function("calls.includes('world')")
    js('tick();tick(false)')
    page.wait_for_function("bootFree.textContent.includes('ضعه هنا')")
    js('tick()')
    assert js('place.disabled && arBoot.hidden')
    click('#leave')
    js("modeTest='denied';calls.length=0")
    click('#autoAR')
    page.wait_for_selector('#bootRetry')
    assert js("calls.join(',')==='xr' && installAR.hidden && bootProgress.hidden")
    click('#bootCancel')
    js("""Object.defineProperty(navigator,'xr',{value:undefined});
          Object.defineProperty(navigator,'userAgentData',{value:{platform:'Android'}});
          modeTest='unsupported'""")
    click('#autoAR')
    page.wait_for_selector('#installAR')
    assert js("installAR.href.includes('com.google.ar.core')")
    click('#bootFree')
    page.wait_for_selector('#overlay.manual')
    assert not visible('#installAR')
    js("window.track=camera.srcObject.getTracks()[0]")
    click('#leave')
    assert js("track.readyState==='ended'")
    js("navigator.userAgentData.platform='iOS';calls.length=0")
    click('#autoAR')
    page.wait_for_selector('#overlay.manual')
    assert not visible('#installAR')
    click('#leave')
    click('#lang')
    assert page.locator('#modes button').all_text_contents()==['AR automatique','Caméra libre']
    assert not errors,errors
    print('Recovery, permissions, Android, iOS, free camera cleanup and localization OK')

if __name__=='__main__':
    http=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(Path(__file__).resolve().parents[1])))
    Thread(target=http.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--enable-unsafe-swiftshader'])
        page=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
        try:
            run(page,'http://127.0.0.1:'+str(http.server_port))
        except Exception:
            print(page.locator('body').inner_text()[-850:])
            raise
        finally:
            browser.close()
            http.shutdown()
