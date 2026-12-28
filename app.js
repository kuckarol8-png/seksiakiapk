var CONTENT=null,cur=0,qi=0,score=0,locked=false,picks=[],nextIdx=-1;
/* zapis anonimowych wyników quizów do Formularza Google */
var SUBMIT={url:'https://docs.google.com/forms/d/e/1FAIpQLSfdsmBHGza-oLswslIgTRMVcCUNOOowOr3qvQS-ojGbe2IsiA/formResponse',mod:'entry.969640022',score:'entry.664358652',ans:'entry.1976522759'};
function getProg(){try{return JSON.parse(localStorage.getItem('sk_prog'))||{}}catch(e){return {}}}
function saveProg(id,s,n){try{var p=getProg(),o=p[id];if(!o||s/n>=o.s/o.n)p[id]={s:s,n:n};localStorage.setItem('sk_prog',JSON.stringify(p))}catch(e){}}
function renderProg(){
  if(!CONTENT)return;
  var p=getProg(),tot=0,dn=0;
  CONTENT.modules.forEach(function(m){if(m.status!=='soon'&&m.quiz&&m.quiz.length){tot++;if(p[m.id])dn++}});
  pb('progBar',tot?dn/tot*100:0);
  $('progTxt').textContent='Ukończone moduły: '+dn+' z '+tot+' · postęp zapisuje się tylko na tym telefonie';
}
function shareOn(){try{return localStorage.getItem('sk_share')!=='0'}catch(e){return true}}
function setShare(v){try{localStorage.setItem('sk_share',v?'1':'0')}catch(e){}}
function sendResult(n,enabled){
  if(!enabled)return Promise.resolve('disabled');
  try{
    var b=new URLSearchParams();
    b.append(SUBMIT.mod,CONTENT.modules[cur].title);
    b.append(SUBMIT.score,score+'/'+n);
    b.append(SUBMIT.ans,picks.map(function(p,i){return 'P'+(i+1)+':'+p.k+(p.ok?'+':'-')}).join(' '));
    return new Promise(function(resolve){
      var settled=false;
      var timer=setTimeout(function(){finish('timed-out')},15000);
      function finish(state){
        if(settled)return;
        settled=true;
        clearTimeout(timer);
        resolve(state);
      }
      try{
        fetch(SUBMIT.url,{method:'POST',mode:'no-cors',body:b}).then(function(){finish('started')},function(){finish('failed')});
      }catch(e){finish('failed')}
    });
  }catch(e){return Promise.resolve('failed')}
}
var $=function(id){return document.getElementById(id)};
function pb(id,p){var e=$(id),b=e.parentNode;e.style.width=p+'%';b.setAttribute('role','progressbar');b.setAttribute('aria-valuemin','0');b.setAttribute('aria-valuemax','100');b.setAttribute('aria-valuenow',String(Math.round(p)));b.setAttribute('aria-label','Postęp')}
function esc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function show(id){document.querySelectorAll('.view').forEach(function(v){v.classList.remove('on')});$(id).classList.add('on');window.scrollTo(0,0);if(id==='menu'&&CONTENT){renderMenu();renderProg()}var h=$(id).querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}
document.addEventListener('click',function(e){
  var g=e.target.closest('[data-go]');if(g){show(g.dataset.go);return}
  var m=e.target.closest('[data-mod]');if(m&&!m.disabled){openLesson(+m.dataset.mod)}
});

/* ---- treści z content.json ---- */
function loadContent(){
  try{
    CONTENT=JSON.parse($('content-data').textContent);
    if(!CONTENT||!Array.isArray(CONTENT.modules))throw new Error('format');
    renderMenu();renderGloss();renderProg();renderFact();
    var u=CONTENT.surveyUrl,ms=$('menuSurvey');
    if(u){ms.href=u;ms.hidden=false}else{ms.hidden=true}
  }catch(err){
    $('modList').innerHTML='<div class="box"><h3>Nie udało się wczytać treści</h3><p>Odśwież stronę. Jeśli problem wraca, daj nam znać.</p></div>';
  }
}
function renderMenu(){
  var box=$('modList');box.innerHTML='';
  CONTENT.modules.forEach(function(m,i){
    var soon=m.status==='soon',b=document.createElement('button');
    b.className='mod';
    if(soon)b.disabled=true;else b.dataset.mod=i;
    var ic=document.createElement('span');ic.className='ic';ic.style.background=m.iconBg||'var(--line)';ic.textContent=m.icon||'📘';ic.setAttribute('aria-hidden','true');
    var tx=document.createElement('span'),h=document.createElement('h3'),sm=document.createElement('small');
    h.textContent='Moduł '+(i+1)+': '+m.title;
    if(soon){var tg=document.createElement('span');tg.className='tag';tg.textContent='wkrótce';h.appendChild(document.createTextNode(' '));h.appendChild(tg)}
    sm.textContent=(m.subtitle||'')+(!soon&&m.time?' · '+m.time:'');
    tx.appendChild(h);tx.appendChild(sm);
    var pr=getProg()[m.id];
    if(pr&&!soon){var dn=document.createElement('span');dn.className='done';dn.textContent='✓ Ukończono · '+pr.s+'/'+pr.n;tx.appendChild(document.createElement('br'));tx.appendChild(dn)}
    b.appendChild(ic);b.appendChild(tx);box.appendChild(b);
  });
}
function lessonHTML(blocks){
  return (blocks||[]).map(function(b){
    var t=b.title?'<h3>'+esc(b.title)+'</h3>':'';
    if(b.type==='key')return '<div class="box key">'+t+'<p>'+b.html+'</p></div>';
    if(b.type==='tip')return '<div class="box tip">'+t+'<p>'+b.html+'</p></div>';
    if(b.type==='box')return '<div class="box">'+t+'<p>'+b.html+'</p></div>';
    return '<p>'+b.html+'</p>';
  }).join('');
}
function recapHTML(r){
  return (r&&r.length)?'<div class="box recap"><h3>⏱️ Zapamiętaj w 30 sekund</h3><ul>'+r.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></div>':'';
}
function openLesson(i){
  cur=i;var m=CONTENT.modules[i];
  $('lMeta').textContent=m.time||'';
  $('lTitle').textContent='Moduł '+(i+1)+': '+m.title;
  $('lBody').innerHTML=lessonHTML(m.lesson)+recapHTML(m.recap);
  $('toQuiz').style.display=(m.quiz&&m.quiz.length)?'block':'none';
  show('lesson');
}

/* ---- quiz ---- */
$('toQuiz').onclick=function(){qi=0;score=0;picks=[];show('quiz');renderQ()};
$('quitQuiz').onclick=function(){show('lesson')};
function renderQ(){
  var qs=CONTENT.modules[cur].quiz,q=qs[qi];locked=false;
  pb('prog',qi/qs.length*100);
  $('qCount').textContent='Pytanie '+(qi+1)+' z '+qs.length;
  $('qText').textContent=q.q;$('qText').tabIndex=-1;$('qText').focus({preventScroll:true});
  $('fb').className='fb';$('next').style.display='none';
  var box=$('qOpts');box.innerHTML='';
  q.options.forEach(function(t,k){var b=document.createElement('button');b.className='opt';b.textContent=t;b.onclick=function(){answer(k)};box.appendChild(b)});
}
function answer(k){
  if(locked)return;locked=true;
  var qs=CONTENT.modules[cur].quiz,q=qs[qi],ok=k===q.answer,btns=$('qOpts').children;
  if(ok)score++;
  q.options.forEach(function(t,i){if(i===q.answer)btns[i].setAttribute('aria-label',t+', poprawna odpowiedź');else if(i===k)btns[i].setAttribute('aria-label',t+', Twoja odpowiedź, błędna')});
  picks[qi]={k:k+1,ok:ok};
  for(var i=0;i<btns.length;i++){
    if(i===q.answer)btns[i].classList.add('ok');
    else if(i===k)btns[i].classList.add('no');
    else btns[i].classList.add('dim');
  }
  $('fbH').textContent=ok?'✅ Dokładnie!':'❌ Nie do końca.';
  $('fbT').textContent=q.explanation||'';
  $('fb').className='fb show '+(ok?'good':'bad');
  $('next').textContent=qi===qs.length-1?'Zobacz wynik':'Dalej';
  $('next').style.display='block';
  pb('prog',(qi+1)/qs.length*100);
}
$('next').onclick=function(){
  var n=CONTENT.modules[cur].quiz.length;
  if(qi<n-1){qi++;renderQ()}else{finish(n)}
};
function finish(n){
  var sendEnabled=shareOn();
  var sendState=sendResult(n,sendEnabled);
  saveProg(CONTENT.modules[cur].id,score,n);
  nextIdx=-1;
  for(var i=cur+1;i<CONTENT.modules.length;i++){var mm=CONTENT.modules[i];if(mm.status!=='soon'&&mm.quiz&&mm.quiz.length){nextIdx=i;break}}
  $('nextMod').hidden=nextIdx<0;
  $('shareNote').textContent=sendEnabled?'Próba wysłania wyniku…':'Wysyłanie wyników jest wyłączone. Wynik nie został wysłany.';
  sendState.then(function(state){
    if(state==='started')$('shareNote').textContent='Prośba o zapis wyniku została wysłana. Google Forms nie zwraca aplikacji potwierdzenia zapisu.';
    else if(state==='timed-out')$('shareNote').textContent='Wysyłka trwa dłużej. Nie wiemy, czy wynik został zapisany. Sprawdź połączenie; aplikacja nie ponawia próby automatycznie.';
    else if(state==='failed')$('shareNote').textContent='Nie udało się potwierdzić wysyłki. Sprawdź połączenie; aplikacja nie ponowi próby automatycznie.';
  });
  $('rScore').textContent=score+'/'+n;
  var all=score===n,half=score>=n/2;
  $('rTitle').textContent=all?'Super robota! 🎉':half?'Dobrze Ci idzie 👍':'Warto wrócić do lekcji 📖';
  $('rText').textContent=all?'Masz solidną wiedzę z tego modułu. Przejdź do kolejnego.':half?'Większość odpowiedzi jest trafiona. Przejrzyj lekcję jeszcze raz i spróbuj ponownie.':'To nic złego, wiedza przychodzi z czasem. Przeczytaj lekcję jeszcze raz i spróbuj znowu.';
  var url=CONTENT.surveyUrl;
  $('surveyBox').hidden=!url;
  if(url)$('surveyLink').href=url;
  show('res');
}
$('retry').onclick=function(){qi=0;score=0;picks=[];show('quiz');renderQ()};
$('themeBtn').onclick=function(){
  var r=document.documentElement,dark=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
  r.dataset.theme=dark?'light':'dark';
};
var gCat='all';
function renderGloss(){
  var q=$('gSearch').value.trim().toLowerCase(),l=$('gList'),n=0;l.innerHTML='';
  (CONTENT.glossary||[]).slice().sort(function(a,b){return a.term.localeCompare(b.term,'pl')}).forEach(function(g){
    if(gCat!=='all'&&g.cat!==gCat)return;
    if(q&&(g.term+' '+g.def).toLowerCase().indexOf(q)<0)return;n++;
    var d=document.createElement('div'),h=document.createElement('h3'),p=document.createElement('p');
    d.className='box';h.textContent=g.term;p.textContent=g.def;d.appendChild(h);d.appendChild(p);l.appendChild(d);
  });
  $('gEmpty').hidden=n>0;
}
$('gSearch').oninput=renderGloss;
$('gChips').onclick=function(e){
  var b=e.target.closest('.chip');if(!b)return;gCat=b.dataset.cat;
  [].forEach.call($('gChips').children,function(c){c.classList.toggle('on',c===b);c.setAttribute('aria-pressed',c===b?'true':'false')});
  renderGloss();
};
$('nextMod').onclick=function(){if(nextIdx>=0)openLesson(nextIdx)};
$('clrProg').onclick=function(){if(confirm('Wyczyścić postęp na tym urządzeniu?')){try{localStorage.removeItem('sk_prog')}catch(e){}renderMenu();renderProg()}};
function quickExit(){location.replace('https://www.google.com/')}
$('qx').onclick=quickExit;
document.addEventListener('keydown',function(e){if(e.key==='Escape')quickExit()});
function dayIndex(){var n=new Date();return Math.floor((n.getTime()-n.getTimezoneOffset()*60000)/86400000)}
function renderFact(){
  var f=CONTENT.facts;
  if(!f||!f.length){$('factBox').hidden=true;return}
  var it=f[dayIndex()%f.length];
  $('factQ').textContent=it.q;$('factA').textContent='';$('factBtn').hidden=false;$('factBox').hidden=false;
  $('factBtn').onclick=function(){
    var b=document.createElement('b');b.textContent=it.v+'. ';
    $('factA').appendChild(b);$('factA').appendChild(document.createTextNode(it.a));$('factBtn').hidden=true;
  };
}
function setSize(on){
  if(on)document.documentElement.setAttribute('data-size','large');else document.documentElement.removeAttribute('data-size');
  $('sizeBtn').setAttribute('aria-pressed',on?'true':'false');
  try{localStorage.setItem('sk_size',on?'1':'0')}catch(e){}
}
$('sizeBtn').onclick=function(){setSize($('sizeBtn').getAttribute('aria-pressed')!=='true')};
(function(){var on=false;try{on=localStorage.getItem('sk_size')==='1'}catch(e){}if(on)setSize(true)})();
$('shareChk').checked=shareOn();
$('shareChk').onchange=function(){setShare(this.checked)};
loadContent();

/* ===== PWA ===== */
var deferredPrompt=null;
var isStandalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
var isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);

function showInstallBox(){
  if(isStandalone)return;
  var box=$('installBox'),txt=$('installTxt'),btn=$('installBtn');
  if(deferredPrompt){
    txt.innerHTML='<b>Zainstaluj Seksiaki</b><br>Dodaj aplikację do ekranu głównego telefonu.';
    btn.hidden=false;box.hidden=false;
  }else if(isIOS){
    txt.innerHTML='<b>Dodaj do ekranu głównego</b><br>W Safari dotknij ikony udostępniania, a potem „Do ekranu początkowego”.';
    btn.hidden=true;box.hidden=false;
  }
}

window.addEventListener('beforeinstallprompt',function(e){
  e.preventDefault();deferredPrompt=e;showInstallBox();
});
window.addEventListener('appinstalled',function(){
  deferredPrompt=null;$('installBox').hidden=true;
});
$('installBtn').onclick=function(){
  if(!deferredPrompt)return;
  deferredPrompt.prompt();
  deferredPrompt.userChoice.then(function(){deferredPrompt=null;$('installBox').hidden=true});
};

showInstallBox();
if('serviceWorker' in navigator){
  window.addEventListener('load',function(){
    navigator.serviceWorker.register('./sw.js').catch(function(){});
  });
}