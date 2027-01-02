"""Run with Python Playwright and Chromium. Everything is served locally."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def test_page(browser, url, width, rtl=False, reduce=False):
    page=browser.new_page(viewport={"width":width,"height":830},
                          is_mobile=width<600,has_touch=width<600,
                          reduced_motion="reduce" if reduce else "no-preference")
    page.set_default_timeout(5000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.route("**/*",lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
    page.add_init_script("""{
      const animate=Element.prototype.animate;
      window.shifts=[];window.pressCount=0;
      Element.prototype.animate=function(frames,options){
       if(frames[0]?.transform?.startsWith('translate3d('))
        shifts.push(Math.sign(parseFloat(frames[0].transform.slice(12))));
       if(frames[0]?.scale)pressCount++;
       return animate.call(this,frames,options)
      }
    }""")
    page.goto(url)
    click=page.locator
    js=page.evaluate
    def check_move(selector,sign):
        js("shifts.length=0")
        click(selector).click()
        moves=js("shifts.slice()")
        assert moves==([] if reduce else [sign]),(selector,moves)
    if rtl:
        click("#lang-top").click()
    assert js("document.documentElement.dir==='rtl'")==rtl
    click("#menu-btn").click()
    page.wait_for_selector("#drawer.open")
    page.wait_for_timeout(320)
    btn=click("#menu-btn").bounding_box()
    panel=click(".dr-panel").bounding_box()
    assert (btn['x']<width/2)==rtl
    assert abs(panel['x'] if rtl else panel['x']+panel['width']-width)<2,(width,btn,panel)
    page.keyboard.press("Escape")
    page.wait_for_selector("#drawer.open",state="detached")
    assert js("document.activeElement.id==='menu-btn'")
    check_move(".activity.quiz",1)
    js("shifts.length=0;history.back()")
    page.wait_for_selector(".activity.quiz")
    assert js("shifts.slice()")==([] if reduce else [-1])
    js("shifts.length=0;history.forward()")
    page.wait_for_selector(".hub")
    assert js("shifts.slice()")==([] if reduce else [1])
    check_move(".hub-row[data-route=ai]",1)
    check_move('#as-stepper [data-go="2"]',1)
    check_move('#as-stepper [data-go="1"]',-1)
    check_move("#bk",-1)
    check_move(".hub > .back",-1)
    check_move(".activity.ar",1)
    check_move("#bk",-1)
    check_move(".activity.course",1)
    check_move("#returnPlus",-1)
    check_move("#accountTop",1)
    check_move('[data-page="join"]',1)
    check_move('[data-page="login"]',-1)
    check_move("#returnPlus",-1)
    assert (js("pressCount")>0)==(not reduce)
    js("shifts.length=0;renderHome()")
    assert not js("shifts.length")
    click(".activity.ar").click()
    click("#ar-new").click()
    page.wait_for_selector("#steps")
    check_move('#steps [data-step="2"]',1)
    check_move('#steps [data-step="1"]',-1)
    page.wait_for_timeout(350)
    assert js('document.documentElement.scrollWidth<=innerWidth')
    assert not js("document.querySelector('.eq-tap')")
    assert not errors,errors
    print(width, 'AR' if rtl else 'FR', 'reduced' if reduce else 'animated', 'OK')
    page.close()


if __name__=="__main__":
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Static,directory=str(Path(__file__).resolve().parents[1])))
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which("chromium"))
        try:
            for width,rtl,reduce in [(360,False,False),(390,True,False),(1280,False,False),(1280,True,False),(360,True,True)]:
                test_page(browser,"http://127.0.0.1:"+str(server.server_port)+"/",width,rtl,reduce)
        finally:
            browser.close()
            server.shutdown()
