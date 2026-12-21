/**
 * 홈 오프닝을 그리기 전에 켤지 정하는 head 스크립트(layout에 그대로 넣는다).
 * - 홈(/)에 처음 들어온 창에서만 html[data-intro="play"]를 붙인다.
 * - 주소에 #이 있거나, 움직임 줄이기 설정, 검색엔진·자동화 브라우저면 붙이지 않는다.
 * - 누르기·키·휠·터치 → "skip"(짧게 사라짐), 끝나면 "done"(막을 숨김).
 * - 주소에 ?intro=1을 붙이면 다시 볼 수 있다(확인용).
 *
 * 2026-12-21: View Transition을 쓸 수 있는 브라우저는 막을 위로 걷지 않고, 가운데 마름모가 창처럼 열리며
 * 첫 장면(영상)이 드러나고 이름·마름모가 H1 자리로 날아가 붙는다(html[data-intro-vt]: ready → run).
 * 클래스가 아니라 data 속성을 쓰는 까닭: React가 <html className>을 하이드레이션할 때 어긋남으로 보지 않게.
 * 쓸 수 없으면 예전처럼 막이 위로 걷힌다(CSS).
 */
export const INTRO_STORAGE_KEY = "daom-intro-seen";

/** 마름모가 열리기 시작하는 때(ms) — View Transition 있음 */
const REVEAL_VT_MS = { desk: 2900, mobile: 2100 };
/** 막이 다 걷힌 뒤(ms) — View Transition 없음(CSS intro-curtain 끝) */
const REVEAL_CSS_MS = { desk: 3700, mobile: 3000 };

export const INTRO_HEAD_SCRIPT = `(function(){try{
var d=document.documentElement,l=location;
if(l.pathname!=="/")return;
var force=/[?&]intro=1(&|$)/.test(l.search);
if(!force){
if(l.hash)return;
if(navigator.webdriver)return;
if(/bot|crawl|spider|slurp|yeti|lighthouse|headless|preview|inspection/i.test(navigator.userAgent))return;
if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;
if(sessionStorage.getItem("${INTRO_STORAGE_KEY}"))return;
}
sessionStorage.setItem("${INTRO_STORAGE_KEY}","1");
d.setAttribute("data-intro","play");
var vt=typeof document.startViewTransition==="function";
if(vt)d.setAttribute("data-intro-vt","ready");
var desk=window.matchMedia&&matchMedia("(min-width: 64rem)").matches;
var done=function(){if(d.getAttribute("data-intro")!=="done")d.setAttribute("data-intro","done");off();};
var clean=function(){d.removeAttribute("data-intro-vt");};
var reveal=function(){
if(d.getAttribute("data-intro")!=="play")return;
if(!vt){done();return;}
d.setAttribute("data-intro-vt","run");
try{var t=document.startViewTransition(done);t.finished.then(clean,clean);}catch(e){done();clean();}
};
var skip=function(){if(d.getAttribute("data-intro")!=="play")return;clean();d.setAttribute("data-intro","skip");setTimeout(done,320);};
var ev=["pointerdown","keydown","wheel","touchstart"];
var off=function(){for(var i=0;i<ev.length;i++)removeEventListener(ev[i],skip,true);};
for(var i=0;i<ev.length;i++)addEventListener(ev[i],skip,{capture:true,passive:true});
setTimeout(reveal,vt?(desk?${REVEAL_VT_MS.desk}:${REVEAL_VT_MS.mobile}):(desk?${REVEAL_CSS_MS.desk}:${REVEAL_CSS_MS.mobile}));
}catch(e){}})();`;
