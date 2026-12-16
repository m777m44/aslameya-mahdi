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
  return l.blocks.map(function(b,bi){
    var cls=BLOCK_CLS[b.type]||"content-block",content;
    if(b.items&&b.items.length){
      content="<div class='lesson-media-list' role='list'>"+b.items.map(function(item,i){
        return splitBookSentences(item).map(function(sentence,j){return renderBookTextUnit({lines:[sentence],type:bookMediaType(sentence,l.id)},bi*100+i*10+j,l.id)}).join("");
      }).join("")+"</div>";
    }else{
      content=b.html||esc(b.text||"");
      var mediaText=String(b.html||b.text||"").replace(/<br\s*\/?\s*>/gi," ").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim();
      if(mediaText)content+="<div class='lesson-inline-media'>"+renderBookTextUnit({lines:[mediaText],type:bookMediaType(mediaText,l.id)},bi,l.id,{hideCopy:true})+"</div>";
    }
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
  bindBookSceneControls(body);
  $("#modalQuizBtn").onclick=function(){closeModal();startQuiz(id)};
  var mq=window.matchMedia("(max-width:860px)");if(mq.matches)$("#lessonModal .modal-body").scrollTop=0;
}
function closeModal(){var m=$("#lessonModal");if(m)m.hidden=true;document.body.style.overflow=""}

function renderSummary(){
  var wrap=$("#summaryWrap");if(!wrap)return;
  wrap.innerHTML=SUMMARY.map(function(s,i){
    return "<article class='sum-card t3d reveal' style='transition-delay:"+(i%3*70)+"ms'><h3>"+esc(s.t)+"</h3><ul class='summary-media-list'>"+
      s.items.map(function(it,j){var media=renderBookTextUnit({lines:[it],type:bookMediaType(it,"idea")},i*100+j,"idea",{hideCopy:true});return "<li><span>"+esc(it)+"</span>"+media+"</li>"}).join("")+"</ul></article>";
  }).join("");
  bindBookSceneControls(wrap);
}

function renderMinistry(){
  var wrap=$("#ministryWrap");if(!wrap)return;
  wrap.innerHTML=MINISTRY.map(function(m,i){
    var answerLines=String(m.a).split(/\n+/).map(function(line,j){return j?line:"ج: "+line});
    var media=renderBookTextUnit({lines:["س: "+m.q].concat(answerLines),type:"question"},i,"hadith",{hideCopy:true});
    return "<article class='min-card reveal'><button class='min-q' data-i='"+i+"'><span class='min-n'>"+(i+1)+"</span><span class='min-q-text'>"+esc(m.q)+"</span>"+(m.yr?"<span class='min-yr'>"+esc(m.yr)+"</span>":"")+"</button>"+
      "<div class='min-a'><div class='min-a-inner'><strong>الجواب:</strong> "+esc(m.a).replace(/\n/g,"<br>")+"</div>"+media+"</div></article>";
  }).join("");
  bindBookSceneControls(wrap);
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
function bookMediaType(text,chapter){
  if(/^س\s*[0-9٠-٩]*\s*[:：]/u.test(text))return "question";
  if(/^ج\s*[:：]/u.test(text))return "answer";
  if(/[﴿۝]/u.test(text))return "verse";
  if(chapter==="rights")return "rights";
  if(chapter==="story")return "story";
  if(chapter==="hadith")return "hadith";
  if(chapter==="maryam")return "maryam";
  return "idea";
}
function bookMediaLabel(type){
  return {verse:"آية ونص قرآني",question:"سؤال للتفكير",answer:"توضيح الجواب",rights:"مفهوم وميزان",story:"قصة وعبرة",hadith:"معنى الحديث",maryam:"سرد بصري رمزي",idea:"فكرة من النص"}[type]||"فكرة من النص";
}
function bookMediaSvg(type){
  var art={
    verse:"<path d='M18 25Q32 18 46 25v34Q32 27 18 59z'/><path d='M46 25q14-7 28 0v34Q60 27 46 59z'/><path d='M46 25v34'/><path d='M25 33q8-3 14 0M25 41q8-3 14 0M53 33q8-3 14 0M53 41q8-3 14 0'/>",
    question:"<path d='M18 22h50a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8H42L26 73v-11h-8a8 8 0 0 1-8-8V30a8 8 0 0 1 8-8z'/><path d='M34 38a9 9 0 1 1 14 7c-4 3-5 4-5 8M43 59v1'/>",
    answer:"<circle cx='44' cy='44' r='29'/><path d='m29 44 10 10 21-23'/><path d='M44 8v7M44 73v7M8 44h7M73 44h7'/>",
    rights:"<path d='M44 20v45M24 68h40M20 25h48M44 16v8'/><path d='m27 25-12 22h24zM61 25 49 47h24z'/><path d='M13 47q2 12 14 12t14-12M49 47q2 12 14 12t14-12'/>",
    hadith:"<circle cx='44' cy='44' r='8'/><circle cx='44' cy='13' r='4'/><circle cx='68' cy='24' r='4'/><circle cx='75' cy='50' r='4'/><circle cx='59' cy='72' r='4'/><circle cx='29' cy='72' r='4'/><circle cx='13' cy='50' r='4'/><circle cx='20' cy='24' r='4'/><path d='M44 22v12M62 29 51 38M67 49H54M56 66l-7-11M32 66l7-11M21 49h13M26 29l11 9'/>",
    story:"<path d='M16 68c12-18 21-15 28-31 6-14 18-14 27-25'/><path d='M54 12h17v17'/><circle cx='21' cy='27' r='5'/><path d='m21 17 1-5M10 28H6M32 28h-4M20 37v-4'/><path d='M16 70h55'/>",
    maryam:"<path d='M44 14c-14 11-19 21-19 33a19 19 0 0 0 38 0c0-12-5-22-19-33z'/><path d='M32 49q12-9 24 0M35 58q9-6 18 0'/><path d='M44 23v17M37 32l7 8 8-8'/>",
    idea:"<path d='M44 13a22 22 0 0 0-13 40c4 3 5 7 5 10h16c0-3 1-7 5-10a22 22 0 0 0-13-40z'/><path d='M36 69h16M38 76h12M44 22v19M35 32l9 9 10-11'/><path d='M16 18l5 5M72 18l-5 5M9 46h7M72 46h7'/>",
  };
  return "<svg viewBox='0 0 88 88' aria-hidden='true' focusable='false'><g fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'>"+(art[type]||art.idea)+"</g></svg>";
}
function bookMediaFrames(text){
  var s=String(text||"").replace(/\s+/g," ").trim();
  var parts=s.match(/[^،؛.!؟]+[،؛.!؟]?/gu)||[s];
  parts=parts.map(function(x){return x.trim()}).filter(Boolean);
  if(parts.length<2&&s.length>90){
    var words=s.split(" "),chunk=Math.ceil(words.length/3);parts=[];
    for(var i=0;i<words.length;i+=chunk)parts.push(words.slice(i,i+chunk).join(" "));
  }
  if(parts.length>3)parts=[parts[0],parts[1],parts.slice(2).join(" ")];
  return parts.length?parts:[s];
}
function splitBookSentences(line){
  var groups=[];
  if(line.indexOf("۝")!==-1){
    var tokens=line.split(/(۝[٠-٩]+)/u);
    for(var i=0;i<tokens.length;i+=2){var verse=(tokens[i]||"")+(tokens[i+1]||"");if(verse.trim())groups.push(verse.trim())}
  }else groups=[line];
  return groups.reduce(function(all,group){
    var sentences=group.match(/[^.!؟]*[.!؟]+|[^.!؟]+$/gu)||[group];
    return all.concat(sentences.filter(function(sentence){return sentence.trim().length>0}));
  },[]);
}
function bookTextUnits(text,chapter){
  var lines=String(text||"").split(/\n+/).map(function(line){return line.trim()}).filter(Boolean),units=[];
  for(var i=0;i<lines.length;i++){
    var line=lines[i],q=/^س\s*[0-9٠-٩]*\s*[:：]/u.test(line),items=[line];
    if(q&&i+1<lines.length&&/^ج\s*[:：]/u.test(lines[i+1]))items.push(lines[++i]);
    if(q||items.length>1)units.push({lines:items,type:bookMediaType(items.join(" "),chapter)});
    else splitBookSentences(line).forEach(function(sentence){units.push({lines:[sentence],type:bookMediaType(sentence,chapter)})});
  }
  return units;
}
function renderBookTextUnit(unit,index,chapter,options){
  options=options||{};
  var kind=unit.type,frames=bookMediaFrames(unit.lines.join(" "));
  var copy=unit.lines.map(function(line){return "<p class='book-unit-line "+(/^س\s*[0-9٠-٩]*\s*[:：]/u.test(line)?"unit-question":/^ج\s*[:：]/u.test(line)?"unit-answer":"")+"'>"+esc(line)+"</p>"}).join("");
  var captions=frames.map(function(frame,i){return "<span class='scene-frame'"+(i?" hidden":"")+">"+esc(frame)+"</span>"}).join("");
  return "<article class='book-text-unit media-"+kind+(options.hideCopy?" media-compact":"")+"' data-unit-index='"+index+"'>"+
    (options.hideCopy?"":"<div class='book-unit-copy'><span class='unit-kind'>"+bookMediaLabel(kind)+"</span>"+copy+"</div>")+"<aside class='book-unit-media'><div class='scene-thumb scene-"+kind+"'><i class='scene-orbit orbit-one'></i><i class='scene-orbit orbit-two'></i><div class='scene-glyph'>"+bookMediaSvg(kind)+"</div><span class='scene-duration'>"+frames.length*3+"ث</span></div>"+
    "<button type='button' class='scene-open' data-scene-open aria-expanded='false'><span aria-hidden='true'>▶</span> شاهد الشرح</button></aside>"+
    "<div class='mini-scene-player' hidden><div class='mini-scene-stage scene-"+kind+"'><i class='scene-orbit orbit-one'></i><i class='scene-orbit orbit-two'></i><div class='scene-glyph'>"+bookMediaSvg(kind)+"</div><div class='scene-caption' aria-live='polite'>"+esc(frames[0]||"")+"</div></div><div class='scene-frame-source' hidden>"+captions+"</div><div class='scene-controls'><button type='button' data-scene-play>▶ تشغيل المشهد · "+(frames.length*3)+" ثوانٍ</button><span>مشهد بصري مولّد من النص</span></div><p class='scene-disclaimer'>رسم رمزي متحرك، وليس تصويرًا حقيقيًا أو توثيقًا تاريخيًا. لا يضيف معلومات إلى النص الأصلي.</p></div>"+
    "</article>";
}
function renderBookPageText(page){
  return "<div class='page-text book-text-flow' dir='rtl'>"+bookTextUnits(page.text,page.chapter).map(function(unit,i){return renderBookTextUnit(unit,i,page.chapter)}).join("")+"</div>";
}
function bindBookSceneControls(root){
  if(root.dataset.sceneBound)return;root.dataset.sceneBound="true";
  root.addEventListener("click",function(event){
    var open=event.target.closest("[data-scene-open]"),play=event.target.closest("[data-scene-play]");
    if(open){
      var unit=open.closest(".book-text-unit"),panel=$(".mini-scene-player",unit),show=panel.hidden;
      panel.hidden=!show;open.setAttribute("aria-expanded",String(show));
      if(!show&&unit._sceneTimer){clearInterval(unit._sceneTimer);unit._sceneTimer=null;$(".mini-scene-stage",unit).classList.remove("is-playing");$("[data-scene-play]",unit).textContent="▶ إعادة المشهد"}
      var accordion=unit.closest(".min-a");if(accordion&&accordion.parentElement.classList.contains("open"))accordion.style.maxHeight=accordion.scrollHeight+"px";
      return;
    }
    if(play){
      var card=play.closest(".book-text-unit"),stage=$(".mini-scene-stage",card),label=$(".scene-caption",card),frames=$$(".scene-frame",card).map(function(x){return x.textContent}),idx=Number(card.dataset.sceneFrame||0);
      if(card._sceneTimer){clearInterval(card._sceneTimer);card._sceneTimer=null;stage.classList.remove("is-playing");play.textContent="▶ متابعة المشهد";return}
      if(idx>=frames.length)idx=0;
      function showFrame(){label.textContent=frames[idx];stage.setAttribute("data-frame",String(idx+1));idx++;card.dataset.sceneFrame=String(idx);if(idx>=frames.length){clearInterval(card._sceneTimer);card._sceneTimer=null;stage.classList.remove("is-playing");play.textContent="↻ إعادة المشهد"}}
      stage.classList.add("is-playing");play.textContent="Ⅱ إيقاف مؤقت";showFrame();
      if(idx<frames.length)card._sceneTimer=setInterval(showFrame,3000);
    }
  });
}
function renderUnit2Book(){
  var root=$("#unit2TextBook");if(!root||typeof UNIT2_PAGES==="undefined")return;
  var html="";
  html+=UNIT2_CHAPTERS.map(function(ch){
    var pages=UNIT2_PAGES.filter(function(p){return p.chapter===ch.id});
    return "<section class='book-chapter' id='chapter-"+ch.id+"' data-chapter='"+ch.id+"'><header class='book-chapter-head'><span class='chapter-index'>"+(UNIT2_CHAPTERS.indexOf(ch)+1)+"</span><div><h3>"+esc(ch.name)+"</h3><p>صفحات الكتاب "+ch.range+" · "+pages.length+" صفحات</p></div></header><div class='book-page-list'>"+
      pages.map(function(p){
        var label="صفحة الكتاب "+p.bookPage;
        return "<details class='book-page'><summary><span>"+label+"</span><small>إظهار النص الكامل</small></summary>"+renderBookPageText(p)+"</details>";
      }).join("")+"</div></section>";
  }).join("");
  root.innerHTML=html;bindBookSceneControls(root);
  var search=$("#unit2BookSearch"),count=$("#bookSearchCount");
  function clean(s){return String(s||"").toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي")}
  function filterPages(){
    var q=clean(search.value),visible=0;
    $$(".book-page",root).forEach(function(page){
      var found=!q||clean(page.textContent).indexOf(q)!==-1;
      page.hidden=!found;if(found){visible++;if(q)page.open=true}
    });
    $$(".book-chapter",root).forEach(function(section){section.hidden=!$(".book-page:not([hidden])",section)});
    if(count)count.textContent=q?visible+" صفحة مطابقة":"٢٦ صفحة · ٥ فصول";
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
    renderBookTextUnit({lines:["س: "+q.q],type:"question"},s.idx,"idea",{hideCopy:true})+
    "<div class='opts'>"+q.opts.map(function(o,i){return "<button class='opt' data-i='"+i+"'>"+String.fromCharCode(1575+i)+"- "+esc(o)+"</button>"}).join("")+"</div>"+
    "<div class='exam-actions'><button class='btn btn-primary' id='nextQ' disabled>"+(s.idx+1===total?"عرض النتيجة":"السؤال التالي ←")+"</button></div>";
  bindBookSceneControls(area);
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
    var stats=second?{lessons:"5",exams:"6",sections:"5",pages:"26"}:{lessons:"5",exams:"6",sections:"4",pages:"73"};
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
