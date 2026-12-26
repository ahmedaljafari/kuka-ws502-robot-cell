# Builds scene.js and film.html from the web page: python mk.py ../web .
import sys
src,out=sys.argv[1:3];s=open(src+'/ws502.js',encoding='utf8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a);s=s.replace(a,b)
r("const light = !tour;","const light = false;")
r("scene.background = light ? bgL : bgD;","scene.background = window.FBG || bgD;")
r("aim(t); drawHmi","(window.FAIM || aim)(t); drawHmi")
r("$('fade').style.opacity = Math.max(","$('fade').style.opacity = 0 * Math.max(")
r("Math.min(devicePixelRatio, 2)","2")
r("light ? .92 : .74","window.FEXP || .8")
r("for (const [g, s] of [[fl, 1], [fr, -1]]) {","window.FDOOR = [fl, fr]; for (const [g, s] of [[fl, 1], [fr, -1]]) {")
r("const q = joints = ik(state.p);","const q = joints = (window.FQ || (x => x))(ik(state.p));")
r("window.WS = {","window.WS = { cell, floor, run, robotAt, box, cyl, rbox, tube, mesh, grp, M, m, rshape, clamp, cam, scene, clutch, grip, cabinet, hand, tower, krc, an, ease, hmiC, sun,")
open(out+'/scene.js','w',encoding='utf8').write(s)
h=open(src+'/index.html',encoding='utf8').read()
h=h.replace('<script src="ws502.js"></script>','<script src="scene.js"></script><script src="pcb.js"></script><script src="edit.js"></script>')
h=h.replace('</style>','''
nav,#cap,#chips,#note,#hmi,#lines,#stage::after{display:none!important}
#ov{position:absolute;inset:0;z-index:5;pointer-events:none;color:#fff}
#vig{position:absolute;inset:0;background:radial-gradient(ellipse 80% 85% at 50% 48%,#0000 55%,#0009 100%),radial-gradient(ellipse 62% 58% at 0 100%,#07080be8 18%,#07080b00 100%)}
#txt{position:absolute;left:110px;bottom:104px}
#txt h2{margin:0;font-size:68px;font-weight:600;letter-spacing:-.015em;line-height:1.05;text-shadow:0 2px 24px #0008}
#txt p{margin:14px 0 0;font-size:33px;font-weight:400;color:#dfe3e8;line-height:1.2;text-shadow:0 2px 16px #000a}
#bar{height:5px;background:#ff6a13;margin:0 0 24px;width:96px;transform-origin:left}
#big{position:absolute;left:110px;top:50%;transform:translateY(-50%)}
#big h1{margin:0;font-size:190px;font-weight:600;letter-spacing:-.03em;line-height:.95}
#big p{margin:26px 0 0;font-size:40px;color:#dfe3e8;line-height:1.3;white-space:pre-line}
#big small{display:block;margin-top:44px;font-size:22px;color:#a9b0ba}
#pip{position:absolute;right:80px;bottom:80px;width:600px;height:auto;border:9px solid #0c0d10;border-radius:12px;box-shadow:0 18px 60px #000a}
#ln text{font:500 25px 'IBM Plex Sans',sans-serif}#ln{position:absolute;inset:0;width:100%;height:100%}#blk{position:absolute;inset:0;background:#000}
</style>''')
h=h.replace('<div id="fade"></div>','<div id="fade"></div><div id="ov"><div id="vig"></div><svg id="ln"></svg><canvas id="pip" width="1000" height="560"></canvas><div id="txt"><div id="bar"></div><h2></h2><p></p></div><div id="big"><h1></h1><p></p><small></small></div><div id="blk"></div></div>')
open(out+'/film.html','w',encoding='utf8').write(h)
