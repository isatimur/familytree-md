// The web version: the same chart in a viewport you can pan and zoom, in plain
// JavaScript. Drag to pan, wheel or pinch to zoom, type a name to find a person.
// Printing the page still prints the chart on one sheet.

export const WEB_CSS = `
html.web,html.web body{height:100%;overflow:hidden;background:#24262b}
.web .vp{position:fixed;inset:0;overflow:hidden;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.web .vp.drag{cursor:grabbing}
.web .stage{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform;box-shadow:0 30px 80px rgba(0,0,0,.45)}
.web .stage svg{display:block}
.web .ui{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:6px;align-items:center;padding:6px;border-radius:12px;background:rgba(20,21,24,.88);box-shadow:0 8px 30px rgba(0,0,0,.35);font:500 14px/1 system-ui,-apple-system,"Segoe UI",sans-serif;z-index:5;max-width:calc(100vw - 20px)}
.web .ui input{width:min(200px,38vw);height:36px;border:0;border-radius:8px;padding:0 12px;background:#fff;color:#111;font:inherit}
.web .ui button{height:36px;min-width:40px;border:0;border-radius:8px;background:#3a3d44;color:#fff;font:inherit;font-size:16px;cursor:pointer}
.web .ui button:hover{background:#4a4e57}
.web .ui :focus-visible{outline:3px solid #ffd54a;outline-offset:2px}
.web .hit{filter:drop-shadow(0 0 2.2px #ff2d55) drop-shadow(0 0 5px #ff2d55)}
@media print{html.web,html.web body{height:auto;overflow:visible;background:none}.web .vp{position:static;overflow:visible}.web .stage{position:static;transform:none!important;box-shadow:none}.web .ui{display:none}}
`;

export const WEB_UI = `<div class="ui" role="toolbar" aria-label="Chart controls"><input id="q" type="search" placeholder="Find a person" aria-label="Find a person" autocomplete="off"><button type="button" data-act="out" aria-label="Zoom out">&minus;</button><button type="button" data-act="fit" aria-label="Fit chart to window">Fit</button><button type="button" data-act="in" aria-label="Zoom in">+</button></div>`;

export const WEB_SCRIPT = `(function(){
var vp=document.getElementById('vp'),st=document.getElementById('stage'),q=document.getElementById('q');
var s=1,x=0,y=0,lo=0.1,hi=10,pts={},last=null;
function apply(){st.style.transform='translate('+x+'px,'+y+'px) scale('+s+')';}
function fit(){var r=vp.getBoundingClientRect(),w=st.offsetWidth,h=st.offsetHeight;s=Math.min(r.width/w,r.height/h)*0.96;lo=s*0.5;hi=Math.max(8,s*12);x=(r.width-w*s)/2;y=(r.height-h*s)/2;apply();}
function zoomAt(cx,cy,f){var n=Math.min(hi,Math.max(lo,s*f));f=n/s;x=cx-(cx-x)*f;y=cy-(cy-y)*f;s=n;apply();}
function centre(f){var r=vp.getBoundingClientRect();zoomAt(r.width/2,r.height/2,f);}
vp.addEventListener('wheel',function(e){e.preventDefault();var r=vp.getBoundingClientRect();zoomAt(e.clientX-r.left,e.clientY-r.top,Math.exp(-e.deltaY*(e.ctrlKey?0.01:0.0016)));},{passive:false});
vp.addEventListener('pointerdown',function(e){if(e.target.closest('.ui'))return;vp.setPointerCapture(e.pointerId);pts[e.pointerId]={x:e.clientX,y:e.clientY};vp.classList.add('drag');last=null;});
vp.addEventListener('pointermove',function(e){var p=pts[e.pointerId];if(!p)return;var ids=Object.keys(pts);
if(ids.length===1){x+=e.clientX-p.x;y+=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;apply();}
else if(ids.length===2){var o=pts[ids[0]===String(e.pointerId)?ids[1]:ids[0]];var d0=Math.hypot(p.x-o.x,p.y-o.y);p.x=e.clientX;p.y=e.clientY;var d1=Math.hypot(p.x-o.x,p.y-o.y);if(d0>0){var r=vp.getBoundingClientRect();zoomAt((p.x+o.x)/2-r.left,(p.y+o.y)/2-r.top,d1/d0);}}});
function up(e){delete pts[e.pointerId];if(!Object.keys(pts).length)vp.classList.remove('drag');}
vp.addEventListener('pointerup',up);vp.addEventListener('pointercancel',up);
vp.addEventListener('dblclick',function(e){var r=vp.getBoundingClientRect();zoomAt(e.clientX-r.left,e.clientY-r.top,2);});
document.querySelector('.ui').addEventListener('click',function(e){var a=e.target.getAttribute('data-act');if(a==='in')centre(1.4);else if(a==='out')centre(1/1.4);else if(a==='fit')fit();});
addEventListener('keydown',function(e){if(e.target===q)return;var k=e.key;if(k==='+'||k==='=')centre(1.25);else if(k==='-')centre(0.8);else if(k==='0')fit();else if(k==='ArrowLeft')x+=60,apply();else if(k==='ArrowRight')x-=60,apply();else if(k==='ArrowUp')y+=60,apply();else if(k==='ArrowDown')y-=60,apply();});
q.addEventListener('input',function(){var t=q.value.trim().toLowerCase(),hits=[];[].forEach.call(st.querySelectorAll('.hit'),function(n){n.classList.remove('hit');});
if(!t)return;[].forEach.call(st.querySelectorAll('[data-name]'),function(n){if(n.getAttribute('data-name').toLowerCase().indexOf(t)>-1){n.classList.add('hit');hits.push(n);}});
if(!hits.length)return;var a=hits[0].getBoundingClientRect(),b=st.getBoundingClientRect(),v=vp.getBoundingClientRect();var px=(a.left+a.width/2-b.left)/s,py=(a.top+a.height/2-b.top)/s;s=Math.min(hi,Math.max(s,lo*4));x=v.width/2-px*s;y=v.height/2-py*s;apply();});
addEventListener('resize',fit);fit();
})();`;
