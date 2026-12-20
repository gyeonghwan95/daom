/**
 * 홈 오프닝을 그리기 전에 켤지 정하는 head 스크립트(layout에 그대로 넣는다).
 * - 홈(/)에 처음 들어온 창에서만 html[data-intro="play"]를 붙인다.
 * - 주소에 #이 있거나, 움직임 줄이기 설정, 검색엔진·자동화 브라우저면 붙이지 않는다.
 * - 누르기·키·휠·터치 → "skip"(짧게 사라짐), 끝나면 "done"(막을 숨김).
 * - 주소에 ?intro=1을 붙이면 다시 볼 수 있다(확인용).
 */
export const INTRO_STORAGE_KEY = "daom-intro-seen";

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
var desk=window.matchMedia&&matchMedia("(min-width: 64rem)").matches;
var done=function(){if(d.getAttribute("data-intro")!=="done")d.setAttribute("data-intro","done");off();};
var skip=function(){if(d.getAttribute("data-intro")!=="play")return;d.setAttribute("data-intro","skip");setTimeout(done,320);};
var ev=["pointerdown","keydown","wheel","touchstart"];
var off=function(){for(var i=0;i<ev.length;i++)removeEventListener(ev[i],skip,true);};
for(var i=0;i<ev.length;i++)addEventListener(ev[i],skip,{capture:true,passive:true});
setTimeout(done,desk?2700:1700);
}catch(e){}})();`;
