(function(){
"use strict";
var $=function(s,c){return (c||document).querySelector(s)};
var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
var LS_KEY="imahdi_progress_v1";
function getProg(){try{return JSON.parse(localStorage.getItem(LS_KEY))||{}}catch(e){return{}}}
function setProg(p){try{localStorage.setItem(LS_KEY,JSON.stringify(p))}catch(e){}}
function best(id){var p=getProg();return p[id]&&p[id].best!=null?p[id].best:null}
function saveBest(id,score,total){var p=getProg();if(!p[id]||p[id].best==null||score>p[id].best)p[id]={best:score,total:total};setProg(p);updatePill();renderScores();renderUnit2Scores()}

function updatePill(){
  var done=0,second=$("#unitTwoView")&&!$("#unitTwoView").hidden;
  LESSONS.forEach(function(l){var b=best((second?"u2-":"")+l.id);if(b!=null&&b>=Math.ceil(QUIZZES[l.id].length/2))done++});
  var pct=Math.round(done/LESSONS.length*100);
  var el=$("#progressPct");if(el)el.textContent=pct+"%";
  var ring=$(".progress-ring");
  if(ring){ring.style.setProperty("--p",pct);ring.classList.toggle("done",pct===100)}
}

function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}

function renderLessons(){
  var wrap=$("#lessonCards");if(!wrap)return;
  wrap.innerHTML=LESSONS.map(function(l,i){
    var b=best(l.id);
    var badge=b==null?"<span class='score-badge'>لم يُختبر بعد</span>":"<span class='score-badge ok'>أفضل نتيجة: "+b+"/"+QUIZZES[l.id].length+"</span>";
    return "<article class='lesson-card t3d reveal' style='transition-delay:"+(i*60)+"ms' data-id='"+l.id+"'>"+
      "<div class='lesson-num'>"+(i+1)+"</div>"+
      "<div class='lesson-icon'>"+l.icon+"</div>"+
      "<span class='lesson-tag'>"+esc(l.tag)+"</span>"+
      "<h3 class='lesson-title'>"+esc(l.title)+"</h3>"+
      "<p class='lesson-short'>"+esc(l.short)+"</p>"+
      badge+
      "<button class='btn btn-primary lesson-open' data-id='"+l.id+"'>افتح الدرس</button>"+
      "</article>";
  }).join("");
}

var BLOCK_CLS={quran:"quran",hadith:"hadith",list:"info-box",p:"content-block",info:"info-box"};
function renderBlocks(l){
  return l.blocks.map(function(b){
    var cls=BLOCK_CLS[b.type]||"content-block";
    var content=b.html||esc(b.text||"");
    if(b.items&&b.items.length)content="<ul>"+b.items.map(function(item){return "<li>"+esc(item)+"</li>"}).join("")+"</ul>";
    return "<div class='lesson-head'>"+esc(b.t||"")+"</div><div class='"+cls+"'>"+content+"</div>";
  }).join("");
}
function openLesson(id){
  var l=LESSONS.find(function(x){return x.id===id});if(!l)return;
  var body=$("#lessonBody");if(!body)return;
  body.innerHTML="<div class='modal-head-wrap'><span class='lesson-tag'>"+esc(l.tag)+"</span><h3>"+l.icon+" "+esc(l.title)+"</h3><p class='lesson-short'>"+esc(l.short)+"</p></div>"+
    renderBlocks(l)+
    "<div class='exam-actions'><button class='btn btn-primary' id='modalQuizBtn'>ابدأ امتحان هذا الدرس</button></div>";
  $("#lessonModal").hidden=false;document.body.style.overflow="hidden";
  $("#modalQuizBtn").onclick=function(){closeModal();startQuiz(id)};
  var mq=window.matchMedia("(max-width:860px)");if(mq.matches)$("#lessonModal .modal-body").scrollTop=0;
}
function closeModal(){var m=$("#lessonModal");if(m)m.hidden=true;document.body.style.overflow=""}

function renderSummary(){
  var wrap=$("#summaryWrap");if(!wrap)return;
  wrap.innerHTML=SUMMARY.map(function(s,i){
    return "<article class='sum-card t3d reveal' style='transition-delay:"+(i%3*70)+"ms'><h3>"+esc(s.t)+"</h3><ul>"+
      s.items.map(function(it){return "<li>"+esc(it)+"</li>"}).join("")+"</ul></article>";
  }).join("");
}

function renderMinistry(){
  var wrap=$("#ministryWrap");if(!wrap)return;
  wrap.innerHTML=MINISTRY.map(function(m,i){
    return "<article class='min-card reveal'><button class='min-q' data-i='"+i+"'><span class='min-n'>"+(i+1)+"</span><span class='min-q-text'>"+esc(m.q)+"</span>"+(m.yr?"<span class='min-yr'>"+esc(m.yr)+"</span>":"")+"</button>"+
      "<div class='min-a'><div class='min-a-inner'><strong>الجواب:</strong> "+esc(m.a).replace(/\n/g,"<br>")+"</div></div></article>";
  }).join("");
  $$(".min-q",wrap).forEach(function(btn){
    btn.addEventListener("click",function(){
      var card=btn.parentElement;var a=$(".min-a",card);
      var open=card.classList.toggle("open");
      a.style.maxHeight=open?a.scrollHeight+"px":"0";
    });
  });
}

function renderScores(){
  $$(".exam-card[data-id]").forEach(function(c){
    var id=c.getAttribute("data-id"),qs=QUIZZES[id];if(!qs)return;
    var b=best(id),el=$(".score-badge",c);
    if(el)el.textContent=b==null?"لم تُختبر بعد":("أفضل نتيجة: "+b+"/"+qs.length);
    c.classList.toggle("passed",b!=null&&b>=Math.ceil(qs.length/2));
  });
  var fw=$("#finalStatus");if(fw){
    var done=LESSONS.filter(function(l){var b=best(l.id);return b!=null&&b>=Math.ceil(QUIZZES[l.id].length/2)}).length;
    fw.textContent="أكملت "+done+" من "+LESSONS.length+" امتحانات الدروس"+(done===LESSONS.length?" — أنت جاهز تمامًا للامتحان النهائي! 🏆":" — أكمل الجميع لتبلغ جاهزية كاملة.");
  }
}

function renderExamPicker(){
  var wrap=$("#examPicker");if(!wrap)return;
  wrap.innerHTML=LESSONS.map(function(l,i){
    return "<article class='exam-card t3d reveal' style='transition-delay:"+(i*60)+"ms' data-id='"+l.id+"'>"+
      "<div class='lesson-icon'>"+l.icon+"</div><h3>"+esc(l.title)+"</h3>"+
      "<span class='score-badge'>لم تُختبر بعد</span>"+
      "<span class='exam-count'>"+QUIZZES[l.id].length+" أسئلة</span>"+
      "<button class='btn btn-primary' data-quiz='"+l.id+"'>ابدأ الامتحان</button></article>";
  }).join("");
  $$("[data-quiz]",wrap).forEach(function(b){b.addEventListener("click",function(){startQuiz(b.getAttribute("data-quiz"),false)})});
  renderScores();
}

var UNIT2_CHAPTERS=[
  {id:"quran",name:"الدرس الأول: من القرآن الكريم",range:"٤٦–٤٩"},
  {id:"maryam",name:"الدرس الثاني: السيدة مريم بنت عمران وعيسى عليهما السلام",range:"٥٠–٥٧"},
  {id:"hadith",name:"الدرس الثالث: حديث الاصطفاء يوم القيامة",range:"٥٨–٦٣"},
  {id:"rights",name:"الدرس الرابع: حقوق الزوجين وتعدد الزوجات",range:"٦٤–٦٩"},
  {id:"story",name:"الدرس الخامس: قصة وعبرة",range:"٧٠–٧١"}
];
function renderUnit2Book(){
  var root=$("#unit2TextBook");if(!root||typeof UNIT2_PAGES==="undefined")return;
  var cover=UNIT2_PAGES.find(function(p){return p.chapter==="cover"});
  var html=cover?"<details class='book-cover' open><summary>غلاف الكتاب وبيانات الطبعة</summary><div class='page-text' dir='rtl'>"+esc(cover.text).replace(/\n/g,"<br>")+"</div></details>":"";
  html+=UNIT2_CHAPTERS.map(function(ch){
    var pages=UNIT2_PAGES.filter(function(p){return p.chapter===ch.id});
    return "<section class='book-chapter' id='chapter-"+ch.id+"' data-chapter='"+ch.id+"'><header class='book-chapter-head'><span class='chapter-index'>"+(UNIT2_CHAPTERS.indexOf(ch)+1)+"</span><div><h3>"+esc(ch.name)+"</h3><p>صفحات الكتاب "+ch.range+" · "+pages.length+" صفحات</p></div></header><div class='book-page-list'>"+
      pages.map(function(p){
        var label=p.bookPage==null?"الغلاف":"صفحة الكتاب "+p.bookPage;
        return "<details class='book-page'><summary><span>"+label+"</span><small>إظهار النص الكامل</small></summary><div class='page-text' dir='rtl'>"+esc(p.text).replace(/\n/g,"<br>")+"</div></details>";
      }).join("")+"</div></section>";
  }).join("");
  root.innerHTML=html;
  var search=$("#unit2BookSearch"),count=$("#bookSearchCount");
  function clean(s){return String(s||"").toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي")}
  function filterPages(){
    var q=clean(search.value),visible=0;
    $$(".book-page",root).forEach(function(page){
      var found=!q||clean(page.textContent).indexOf(q)!==-1;
      page.hidden=!found;if(found){visible++;if(q)page.open=true}
    });
    $$(".book-chapter",root).forEach(function(section){section.hidden=!$(".book-page:not([hidden])",section)});
    if(count)count.textContent=q?visible+" صفحة مطابقة":"٢٧ صفحة · ٥ فصول";
  }
  if(search)search.addEventListener("input",filterPages);
  $("#expandBookPages").addEventListener("click",function(){$$(".book-page",root).forEach(function(p){if(!p.hidden)p.open=true})});
  $("#collapseBookPages").addEventListener("click",function(){$$(".book-page",root).forEach(function(p){p.open=false})});
}

function renderUnit2ExamPicker(){
  var wrap=$("#unit2ExamPicker");if(!wrap)return;
  wrap.innerHTML=LESSONS.map(function(l,i){
    var b=best("u2-"+l.id);
    return "<article class='exam-card t3d reveal' data-unit2-exam='"+l.id+"' style='transition-delay:"+(i*55)+"ms'>"+
      "<div class='lesson-icon'>"+l.icon+"</div><h3>"+esc(l.title)+"</h3>"+
      "<span class='score-badge'>"+(b==null?"لم تُختبر بعد":"أفضل نتيجة: "+b+"/"+QUIZZES[l.id].length)+"</span>"+
      "<span class='exam-count'>"+QUIZZES[l.id].length+" أسئلة</span>"+
      "<button class='btn btn-primary' data-quiz-unit2='"+l.id+"'>ابدأ الاختبار</button></article>";
  }).join("");
  $$("[data-quiz-unit2]",wrap).forEach(function(b){b.addEventListener("click",function(){startQuiz(b.getAttribute("data-quiz-unit2"),true)})});
  var finalWrap=$("#unit2FinalWrap");
  if(finalWrap){
    var fb=best("u2-final");
    finalWrap.innerHTML="<article class='exam-card final-card t3d reveal'>"+
      "<div class='lesson-icon'>🏆</div><h3>الامتحان الشامل للوحدة الثانية</h3>"+
      "<span class='score-badge'>"+(fb==null?"لم تجرّبه بعد":"أفضل نتيجة: "+fb+"/"+FINAL_EXAM.length)+"</span>"+
      "<span class='exam-count'>"+FINAL_EXAM.length+" سؤالًا من جميع دروس الوحدة</span>"+
      "<button class='btn btn-primary' id='unit2StartFinalBtn'>ابدأ الامتحان الشامل</button></article>";
    $("#unit2StartFinalBtn").addEventListener("click",function(){startFinal(true)});
  }
  renderUnit2Scores();
}
function renderUnit2Scores(){
  $$("[data-unit2-exam]").forEach(function(c){
    var id=c.getAttribute("data-unit2-exam"),b=best("u2-"+id),el=$(".score-badge",c);
    if(el)el.textContent=b==null?"لم تُختبر بعد":"أفضل نتيجة: "+b+"/"+QUIZZES[id].length;
  });
  var finalCard=$("#unit2FinalWrap .exam-card");
  if(finalCard){var fb=best("u2-final"),badge=$(".score-badge",finalCard);if(badge)badge.textContent=fb==null?"لم تجرّبه بعد":"أفضل نتيجة: "+fb+"/"+FINAL_EXAM.length}
}

var quizState=null;
function startQuiz(id,unit2){
  var l=LESSONS.find(function(x){return x.id===id});var qs=QUIZZES[id];if(!l||!qs)return;
  quizState={type:"lesson",id:id,unit2:!!unit2,qs:qs,idx:0,score:0};
  var stage=$(unit2?"#unit2ExamStage":"#examStage");var picker=$(unit2?"#unit2ExamPicker":"#examPicker");
  if(picker)picker.hidden=true;
  stage.hidden=false;
  stage.innerHTML="<div class='exam-stage-head'><h3>"+l.icon+" امتحان: "+esc(l.title)+"</h3><button class='btn btn-ghost' id='quizExit'>إغلاق ✕</button></div><div id='quizArea'></div>";
  $("#quizExit",stage).onclick=function(){stage.hidden=true;picker.hidden=false;quizState=null};
  drawQuestion();
  stage.scrollIntoView({behavior:"smooth",block:"start"});
}
function startFinal(unit2){
  var stage=$(unit2?"#unit2FinalStage":"#finalStage");var wrap=$(unit2?"#unit2FinalWrap":"#finalWrap");
  if(wrap)wrap.hidden=true;
  stage.hidden=false;
  quizState={type:"final",unit2:!!unit2,qs:FINAL_EXAM,idx:0,score:0};
  stage.innerHTML="<div class='exam-stage-head'><h3>🏆 الامتحان الشامل النهائي</h3><button class='btn btn-ghost' id='quizExit'>إغلاق ✕</button></div><div id='quizArea'></div>";
  $("#quizExit",stage).onclick=function(){stage.hidden=true;wrap.hidden=false;quizState=null};
  drawQuestion();
  stage.scrollIntoView({behavior:"smooth",block:"start"});
}
function drawQuestion(){
  if(!quizState)return;
  var stageId=quizState.unit2?(quizState.type==="final"?"#unit2FinalStage":"#unit2ExamStage"):(quizState.type==="final"?"#finalStage":"#examStage");
  var area=$("#quizArea",$(stageId));if(!area)return;
  var s=quizState;var q=s.qs[s.idx];var total=s.qs.length;
  area.innerHTML=
    "<div class='q-progress'><span>السؤال "+(s.idx+1)+" من "+total+"</span><div class='q-bar'><i style='width:"+((s.idx)/total*100)+"%'></i></div></div>"+
    "<div class='q-text'>"+esc(q.q)+"</div>"+
    "<div class='opts'>"+q.opts.map(function(o,i){return "<button class='opt' data-i='"+i+"'>"+String.fromCharCode(1575+i)+"- "+esc(o)+"</button>"}).join("")+"</div>"+
    "<div class='exam-actions'><button class='btn btn-primary' id='nextQ' disabled>"+(s.idx+1===total?"عرض النتيجة":"السؤال التالي ←")+"</button></div>";
  var picked=null;
  $$(".opt",area).forEach(function(b){
    b.addEventListener("click",function(){
      if(picked!==null)return;
      picked=parseInt(b.getAttribute("data-i"),10);
      $$(".opt",area).forEach(function(x){x.disabled=true});
      var c=q.c;
      $$(".opt",area).forEach(function(x){
        var xi=parseInt(x.getAttribute("data-i"),10);
        if(xi===c)x.classList.add("correct");
        else if(xi===picked)x.classList.add("wrong");
      });
      var feedback=document.createElement("div"),correct=picked===c;
      feedback.className="answer-feedback "+(correct?"correct-answer":"wrong-answer");
      feedback.setAttribute("role","status");
      feedback.innerHTML=(correct?"✓ إجابة صحيحة. ":"✕ الإجابة الصحيحة: <b>"+esc(q.opts[c])+"</b>. ")+(q.exp?esc(q.exp):"");
      var actions=$("#nextQ").parentElement;area.insertBefore(feedback,actions);
      if(correct)s.score++;
      $("#nextQ").disabled=false;
    });
  });
  $("#nextQ").addEventListener("click",function(){
    s.idx++;
    if(s.idx<s.qs.length)drawQuestion();else finishQuiz();
  });
}
function finishQuiz(){
  if(!quizState)return;
  var stageId=quizState.unit2?(quizState.type==="final"?"#unit2FinalStage":"#unit2ExamStage"):(quizState.type==="final"?"#finalStage":"#examStage");
  var area=$("#quizArea",$(stageId));if(!area)return;
  var s=quizState;var total=s.qs.length;
  var pct=Math.round(s.score/total*100);
  var msg=pct>=85?"ممتاز! 🏆 مستوى بطل حقيقي":pct>=70?"جيد جدًا! 👏 أنت قريب من الإتقان":pct>=50?"جيد 👍 راجع الدرس وحاول مجددًا":"لا بأس 💪 راجع الدرس جيدًا ثم أعد المحاولة";
  var extra="";
  if(s.type==="final"){
    extra="<div class='result-breakdown'>"+s.qs.map(function(q,i){
      return "<span class='bd-item'>"+(i+1)+". درس "+q.from.replace("l","")+"</span>"}).join("")+"</div>";
    saveBest((s.unit2?"u2-":"")+"final",s.score,total);
  }else{
    saveBest((s.unit2?"u2-":"")+s.id,s.score,total);
  }
  area.innerHTML="<div class='result-box'><div class='result-score'>"+s.score+" / "+total+"</div><div class='result-msg'>"+msg+"</div>"+extra+
    "<div class='exam-actions'><button class='btn btn-primary' id='retryQ'>إعادة المحاولة</button>"+
    (s.type==="final"?"<button class='btn btn-ghost' id='closeQ'>العودة لقسم الامتحان النهائي</button>":"<button class='btn btn-ghost' id='closeQ'>العودة لقائمة الامتحانات</button>")+"</div></div>";
  $("#retryQ").onclick=function(){if(s.type==="final")startFinal(s.unit2);else startQuiz(s.id,s.unit2)};
  $("#closeQ").onclick=function(){
    if(s.type==="final"){
      var fs=$(s.unit2?"#unit2FinalStage":"#finalStage");var fw=$(s.unit2?"#unit2FinalWrap":"#finalWrap");
      fs.hidden=true;if(fw)fw.hidden=false;
    }else{
      var es=$(s.unit2?"#unit2ExamStage":"#examStage");var ep=$(s.unit2?"#unit2ExamPicker":"#examPicker");
      es.hidden=true;if(ep)ep.hidden=false;
    }
    quizState=null;
  };
}

function renderFinal(){
  var wrap=$("#finalWrap");if(!wrap)return;
  var fb=best("final");
  wrap.innerHTML="<article class='exam-card final-card t3d reveal'>"+
    "<div class='lesson-icon'>🏆</div><h3>الامتحان الشامل النهائي</h3>"+
    "<span class='score-badge'>"+(fb==null?"لم تجرّبه بعد":("أفضل نتيجة: "+fb+"/"+FINAL_EXAM.length))+"</span>"+
    "<span class='exam-count'>20 سؤالًا من الدروس الخمسة</span>"+
    "<p id='finalStatus' class='locked-note'></p>"+
    "<button class='btn btn-primary' id='startFinalBtn'>ابدأ الامتحان النهائي</button></article>";
  $("#startFinalBtn").addEventListener("click",function(){startFinal(false)});
  renderScores();
}

function initTilt(){
  if(window.matchMedia("(hover:none)").matches)return;
  $$(".t3d").forEach(function(card){
    card.addEventListener("mousemove",function(e){
      var r=card.getBoundingClientRect();
      var x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      card.style.transform="perspective(900px) rotateY("+((x-.5)*10)+"deg) rotateX("+((.5-y)*10)+"deg) translateY(-6px)";
      card.style.setProperty("--mx",x*100+"%");card.style.setProperty("--my",y*100+"%");
    });
    card.addEventListener("mouseleave",function(){card.style.transform=""});
  });
}

function initNav(){
  var nav=$("#navbar");
  window.addEventListener("scroll",function(){if(nav)nav.classList.toggle("scrolled",window.scrollY>40)},{passive:true});
  var t=$("#navToggle"),links=$("#navLinks");
  if(t&&links)t.addEventListener("click",function(){links.classList.toggle("open")});
  $$("a",links||document).forEach(function(a){a.addEventListener("click",function(){if(links)links.classList.remove("open")})});
}

function initReveal(){
  var obs=new IntersectionObserver(function(es){
    es.forEach(function(en){if(en.isIntersecting){en.target.classList.add("in");obs.unobserve(en.target)}});
  },{threshold:.12});
  $$(".reveal").forEach(function(el){obs.observe(el)});
}

function initModal(){
  var m=$("#lessonModal");if(!m)return;
  $$(".modal-close",m).forEach(function(b){b.addEventListener("click",closeModal)});
  $(".modal-backdrop",m).addEventListener("click",closeModal);
  document.addEventListener("keydown",function(e){if(e.key==="Escape")closeModal()});
}

function initUnitNavigation(){
  var tabs=$$(".unit-tab"),one=$("#unitOneView"),two=$("#unitTwoView");
  function selectUnit(n){
    var second=n==="2";
    one.hidden=second;two.hidden=!second;
    tabs.forEach(function(t){var active=t.getAttribute("data-unit")===(second?"2":"1");t.classList.toggle("active",active);t.setAttribute("aria-pressed",active?"true":"false")});
    var name=second?"الوحدة الثانية":"الوحدة الأولى";
    $("#brandText").textContent=name;$("#heroUnitTitle").textContent=name;
    $("#heroStudyLink").setAttribute("href",second?"#unit2-book":"#lessons");
    $("#heroExamLink").setAttribute("href",second?"#unit2-exams":"#final");
    document.title="التربية الإسلامية — السادس الإعدادي | "+name;
    $("#heroUnitSub").textContent=second?"السادس الإعدادي — الكتاب الأصلي، طبعة ٢٠٢٦":"السادس الإعدادي — الفرع العلمي والأدبي";
    var stats=second?{lessons:"5",exams:"6",sections:"5",pages:"27"}:{lessons:"5",exams:"6",sections:"4",pages:"73"};
    Object.keys(stats).forEach(function(k){var el=$("[data-stat='"+k+"']");if(el)el.textContent=stats[k]});
    $("#statSectionsLabel").textContent=second?"فصول":"ملفات";
    var menu=second?{
      lessons:["unit2-book","الكتاب والفهرس",true],summary:["unit2TextBook","قراءة النص",true],
      ministry:["unit2-exams","الاختبارات",false],exams:["unit2-exams","امتحانات الدروس",true],
      final:["unit2FinalWrap","الامتحان الشامل",true],sources:["unit2-source","المصدر",true]
    }:null;
    $$("[data-nav-key]").forEach(function(a){
      var key=a.getAttribute("data-nav-key"),li=a.closest("li");
      if(second){var item=menu[key];li.hidden=!item||!item[2];if(item){a.setAttribute("href","#"+item[0]);a.textContent=item[1]}}
      else{var labels={lessons:["lessons","الدروس"],summary:["summary","الملخص"],ministry:["ministry","الوزاريات"],exams:["exams","الامتحانات"],final:["final","الامتحان الشامل"],sources:["sources","الملفات"]};var item=labels[key];li.hidden=false;a.setAttribute("href","#"+item[0]);a.textContent=item[1]}
    });
    updatePill();
    if(second)renderUnit2Scores();
  }
  tabs.forEach(function(t){t.addEventListener("click",function(){selectUnit(t.getAttribute("data-unit"))})});

}

document.addEventListener("DOMContentLoaded",function(){
  renderLessons();renderSummary();renderMinistry();renderExamPicker();renderFinal();renderUnit2Book();renderUnit2ExamPicker();initUnitNavigation();
  $("#lessonCards").addEventListener("click",function(e){
    var b=e.target.closest(".lesson-open");if(b)openLesson(b.getAttribute("data-id"));
    else{var c=e.target.closest(".lesson-card");if(c)openLesson(c.getAttribute("data-id"))}
  });
  initNav();initModal();initReveal();initTilt();updatePill();
});
})();
