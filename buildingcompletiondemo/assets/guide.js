/* Building Completion — guide de visite interactif
   Des bulles accompagnent le visiteur pendant qu'il fait défiler la page : elles présentent chaque partie,
   proposent une action (filtrer, ouvrir une fiche, écrire sur WhatsApp, demander un devis) et se ferment pour de bon.
   Mémoire locale (localStorage) : bulles fermées, pages déjà visitées, guide masqué. Aucun cookie, rien n'est envoyé. */
(function(){
  const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anim=typeof gsap!=='undefined'&&!reduce;
  const small=matchMedia('(max-width: 900px)');
  const LS={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
  const K_OFF='bc-guide-off',K_CLOSED='bc-guide-fermees',K_DONE='bc-guide-vues';
  const track=(ev,d)=>{(window.dataLayer=window.dataLayer||[]).push(Object.assign({event:ev,page:PAGE},d||{}));};

  // relancer le guide depuis le pied de page
  $$('[data-guide-relaunch]').forEach(b=>b.addEventListener('click',()=>{[K_OFF,K_CLOSED,K_DONE].forEach(LS.del);track('guide_relance');
    if(window.bcLenis)window.bcLenis.scrollTo(0,{immediate:true});else scrollTo(0,0);location.reload();}));

  let PAGE=(location.pathname.split('/').pop()||'').split('?')[0];
  if(!/\.html$/.test(PAGE))PAGE='index.html';
  if(PAGE==='index.html'&&!$('.hero'))PAGE='';

  /* ---------- contenu : une liste d'étapes par page ----------
     h : texte d'un titre h2 de la section (repère robuste)  ·  s : sélecteur CSS
     m : affichée aussi sur mobile  ·  a : actions (next, off, wa, devis, go:page, click:sélecteur) */
  const NEXT={l:'Suivant',k:'next'},NO={l:'Non merci',k:'off',ghost:1},START={l:'Commencer la visite',k:'next'};
  const WA={l:'Écrire sur WhatsApp',k:'wa'},DEVIS={l:'Devis gratuit',k:'go:contact.html#devis',ghost:1};
  const DIASPORA={t:'Vous vivez à l\'étranger ?',x:'Nous construisons au Cameroun pendant que vous suivez tout à distance : photos chaque semaine, paiement par tranches.',a:[{l:'Construire depuis l\'étranger',k:'go:diaspora.html'},NEXT]};
  const STOPS={
    'index.html':[
      {s:'.hero',m:1,t:'Bienvenue chez Building Completion',x:'Je vous accompagne pendant la visite. Faites défiler la page : je vous présente chaque partie en quelques mots.',a:[START,NO]},
      {h:'Présents à chaque étape',m:1,t:'Nos six métiers',x:'De l\'étude du terrain à la formation, en passant par la construction et les finitions. Continuez à défiler : les services glissent de côté.',a:[{l:'Tous les services',k:'go:services.html'},NEXT]},
      {h:'Du chantier à la livraison',t:'Nos chantiers, en vrai',x:'Le projet Odza et une piscine privée, photographiés sur place à Yaoundé. Cliquez sur une image pour l\'agrandir.',a:[{l:'Toutes les réalisations',k:'go:realisations.html'},NEXT]},
      {h:'Suivez les travaux',m:1,t:'Le chantier, de 10 à 95 %',x:'Faites glisser le curseur ou touchez une étape : le chantier avance sous vos yeux, comme dans le suivi que reçoivent nos clients.',a:[{l:'Me montrer',k:'click:[data-stages] .ticks button:last-child'},NEXT]},
      {h:'Un budget clair',m:1,t:'Des prix affichés',x:'Plans, staff, sols 3D, mobilier : nos prix de départ sont publics. Ouvrez une fiche pour le détail et écrivez-nous en un clic.',a:[{l:'Ouvrir le catalogue',k:'go:marketplace.html'},NEXT]},
      Object.assign({s:'#cle-en-main'},DIASPORA),
      {s:'#contact',m:1,t:'Parlons de votre projet',x:'Réponse sur WhatsApp en moins de 2 h, avec un message déjà rédigé. Ou demandez un devis gratuit en 3 questions.',a:[WA,DEVIS]}],
    'services.html':[
      {s:'.page-hero',m:1,t:'La page Services',x:'Six métiers, une seule équipe. Je vous montre comment trouver le vôtre et joindre directement la bonne personne.',a:[START,NO]},
      {h:'Quatre engagements',t:'Nos engagements',x:'Des spécialistes de chaque métier, de la précision et une équipe joignable : ce que nous tenons sur chaque chantier.',a:[NEXT]},
      {h:'Concevoir avec rigueur',m:1,t:'Un bouton par service',x:'Chaque service a son propre bouton WhatsApp : votre message part déjà avec le nom du service, pour une réponse plus rapide.',a:[NEXT]},
      {s:'#methode',t:'Notre méthode, de 0 à 100 %',x:'Six étapes, du premier échange à la remise des clés. Le rail orange avance au rythme de votre lecture.',a:[NEXT]},
      {s:'#faq',t:'Avant de vous lancer',x:'Délais, paiement, garanties : touchez une question pour lire la réponse.',a:[{l:'Ouvrir la première',k:'click:#faq details:first-of-type summary'},NEXT]},
      Object.assign({s:'#cle-en-main'},DIASPORA),
      {h:'Obtenez votre consultation',m:1,t:'Passez à l\'action',x:'Consultation et devis gratuits. Écrivez-nous sur WhatsApp ou remplissez le devis en 3 questions.',a:[WA,DEVIS]}],
    'diaspora.html':[
      {s:'.page-hero',m:1,t:'Construire depuis l\'étranger',x:'Cette page est faite pour vous si vous vivez hors du Cameroun. Voici comment nous construisons pendant que vous suivez tout à distance.',a:[START,NO]},
      {h:'Construire à distance',t:'Ce qui vous protège',x:'Un interlocuteur unique, un rapport photo chaque semaine, un paiement par tranches : de quoi éviter les mauvaises surprises.',a:[NEXT]},
      {h:'Six étapes',m:1,t:'Six étapes, validées à distance',x:'Du premier appel en visio à la remise des clés, chaque étape est validée avec vous, où que vous soyez.',a:[NEXT]},
      {h:'Ce que la diaspora nous demande',t:'Les questions fréquentes',x:'Terrain, paiement depuis l\'étranger, suivi : les réponses aux questions qu\'on nous pose le plus.',a:[NEXT]},
      {h:'Votre maison au pays',m:1,t:'Planifions un premier appel',x:'Écrivez-nous sur WhatsApp pour fixer un appel découverte en visio. Le message est déjà rédigé.',a:[WA,DEVIS]}],
    'realisations.html':[
      {s:'.page-hero',m:1,t:'Nos réalisations',x:'Des chantiers photographiés sur place, à Yaoundé. Faites défiler pour les découvrir.',a:[START,NO]},
      {s:'#odza',t:'Projet Odza',x:'Une villa suivie du gros œuvre aux finitions. Cliquez sur une photo pour l\'ouvrir en grand.',a:[NEXT]},
      {s:'#galerie',m:1,t:'Filtrez par métier',x:'Sols 3D, staff, meubles TV, faux bois : touchez un filtre pour n\'afficher que ce qui vous intéresse.',a:[{l:'Essayer : sols 3D',k:'click:.filters button[data-f="sol"]'},NEXT]},
      {s:'#videos',t:'Le journal vidéo',x:'Nos chantiers en vidéo, publiés au fil des travaux.',a:[NEXT]},
      {h:'Le meilleur service',m:1,t:'Un projet qui vous ressemble ?',x:'Envoyez-nous sur WhatsApp la photo de ce qui vous plaît : nous vous disons comment le réaliser chez vous.',a:[WA,DEVIS]}],
    'marketplace.html':[
      {s:'.page-hero',m:1,t:'Le catalogue',x:'Nos prix de départ, sans détour. Je vous montre comment trouver une prestation et nous écrire en un clic.',a:[START,NO]},
      {s:'.mk-bar',m:1,t:'Triez le catalogue',x:'Prestations, mobilier ou formations : touchez une catégorie pour ne garder que ce qui vous intéresse.',a:[{l:'Essayer : mobilier',k:'click:.chip[data-filter="article"]'},NEXT]},
      {s:'[data-items]',o:.3,m:1,t:'Ouvrez une fiche',x:'Chaque fiche détaille ce qui est compris, le délai et le prix de départ, avec un bouton WhatsApp qui cite la prestation.',a:[{l:'Ouvrir une fiche',k:'click:.item:not([hidden]) .item-open'},NEXT]},
      {s:'.mk-note',t:'Le prix final',x:'Les prix affichés sont des prix de départ. Le montant exact est confirmé par un devis gratuit, après échange ou visite.',a:[WA,DEVIS]}],
    'a-propos.html':[
      {s:'.page-hero',m:1,t:'Qui sommes-nous ?',x:'Une équipe d\'architectes et d\'ingénieurs, 15 ans d\'expérience. Faites défiler pour nous rencontrer.',a:[START,NO]},
      {h:'Construire en Afrique',t:'Notre engagement',x:'Pourquoi Building Completion existe : construire sans mauvaises surprises, avec des règles claires dès le départ.',a:[NEXT]},
      {h:'Comprendre, exécuter, livrer',t:'Notre façon de travailler',x:'Trois principes, et tous les corps de métier dont votre chantier a besoin.',a:[NEXT]},
      {s:'#equipe',m:1,t:'L\'équipe',x:'Stéphane SEUMO et son équipe, dont un architecte agréé ONAC. Ce sont eux qui vous répondront.',a:[NEXT]},
      {h:'Construisons autrement',m:1,t:'On en parle ?',x:'Une question, un terrain, une idée : écrivez-nous, la première consultation est gratuite.',a:[WA,DEVIS]}],
    'contact.html':[
      {s:'.page-hero',m:1,t:'Nous contacter',x:'WhatsApp (le plus rapide), téléphone ou devis en ligne : je vous montre où tout se trouve.',a:[START,NO]},
      {h:'Appelez, écrivez',m:1,t:'Le plus rapide : WhatsApp',x:'Réponse en moins de 2 h. Le message est prérempli, vous pouvez le modifier avant de l\'envoyer.',a:[WA,NEXT]},
      {s:'#devis',m:1,t:'Le devis en 3 questions',x:'Votre projet, votre ville, votre budget : une minute, et votre demande nous arrive complète.',a:[{l:'Commencer le devis',k:'focus:#devis input, #devis select, #devis textarea'},NEXT]},
      {h:'Etam-Bafia',t:'Nous rendre visite',x:'Nos bureaux sont à Etam-Bafia, Yaoundé. Un appel avant de passer vous assure de trouver la bonne personne.',a:[{l:'Appeler',k:'click:a[href^="tel:"]'},WA]}]
  };
  const list=STOPS[PAGE];
  if(!list||LS.get(K_OFF)===1)return;

  /* ---------- repères dans la page ---------- */
  const h2s=$$('main h2, h2');
  list.forEach(st=>{
    if(st.h){const h=h2s.find(e=>e.textContent.replace(/\s+/g,' ').includes(st.h));if(h){st.el=h.closest('section,.sec')||h;st.anchor=h;}}
    else{const el=$(st.s);if(el){st.el=el;st.anchor=$('h1,h2',el)||el;}}
    st.id=PAGE+'|'+(st.h||st.s);
  });
  const stops=list.filter(s=>s.el);
  if(!stops.length)return;

  const closed=new Set(LS.get(K_CLOSED)||[]);
  const done=new Set(LS.get(K_DONE)||[]);
  const isOff=()=>LS.get(K_OFF)===1;
  // page déjà visitée en entier : le guide reste replié (pastille discrète)
  const quiet=done.has(PAGE);
  const visible=()=>stops.filter(s=>(!small.matches||s.m));

  /* ---------- interface ---------- */
  const CHEV='<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 1l10 6-10 6 4-6z" fill="currentColor"/></svg>';
  const ui=document.createElement('aside');
  ui.className='guide';ui.setAttribute('aria-label','Guide de visite');
  ui.innerHTML=`<div class="guide-card" role="status" aria-live="polite" hidden>
      <button class="guide-x" type="button" aria-label="Fermer cette bulle">×</button>
      <p class="guide-eye mono"><span class="guide-ico">${CHEV}</span><span>Guide de visite</span><span class="guide-n"></span></p>
      <div class="guide-body"><h4 class="guide-t"></h4><p class="guide-p"></p></div>
      <div class="guide-acts"></div>
      <div class="guide-foot"><div class="guide-dots" aria-hidden="true"></div><button class="guide-off" type="button">Masquer<span class="d"> le guide</span></button></div>
    </div>
    <button class="guide-mini" type="button" hidden aria-label="Ouvrir le guide de visite"><span class="guide-ico">${CHEV}</span><span class="lbl">Guide</span></button>`;
  document.body.appendChild(ui);
  const mark=document.createElement('div');mark.className='guide-mark';mark.setAttribute('aria-hidden','true');
  mark.innerHTML='<i></i><i></i><i></i><i></i><b></b>';document.body.appendChild(mark);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','guide-line');svg.setAttribute('aria-hidden','true');
  svg.innerHTML='<path pathLength="1"/>';document.body.appendChild(svg);const path=svg.firstChild;

  const card=$('.guide-card',ui),mini=$('.guide-mini',ui),acts=$('.guide-acts',ui),dots=$('.guide-dots',ui);
  let cur=null,shown=null,miniTimer=0,started=false,forced=null;

  function scrollToEl(el){
    const top=el.getBoundingClientRect().top+scrollY-(small.matches?80:110);
    if(window.bcLenis)window.bcLenis.scrollTo(top,{duration:1.4});else scrollTo({top,behavior:reduce?'auto':'smooth'});
  }
  function nextOf(st){const v=visible();const i=v.indexOf(st);return v.slice(i+1).find(s=>!closed.has(s.id))||null;}
  function run(k,st){
    track('guide_action',{action:k,etape:st.t});
    if(k==='next'){const n=nextOf(st);if(n){forced=n;forcedY=null;clearTimeout(forcedTimer);forcedTimer=setTimeout(()=>{if(forcedY===null)forcedY=scrollY;},2500);show(n);scrollToEl(n.anchor);}else hideCard(true);return;}
    if(k==='off'){LS.set(K_OFF,1);track('guide_masque');leave();return;}
    if(k==='wa'){const a=$('a.wa-fab')||$('a[data-wa]');if(a)a.click();return;}
    if(k.startsWith('go:')){const href=k.slice(3);const [file,hash]=href.split('#');
      if(file===PAGE&&hash){const t=$('#'+hash);if(t)scrollToEl(t);return;}
      const nav=$$('a[href="'+file+'"]').find(a=>!a.closest('.guide'));
      if(nav&&!hash)nav.click();else location.href=href;return;}
    if(k.startsWith('click:')){const t=$$(k.slice(6)).find(e=>e.offsetParent!==null)||$(k.slice(6));if(t){t.click();if(t.tagName==='SUMMARY')t.parentElement.open=true;}return;}
    if(k.startsWith('focus:')){const t=$(k.slice(6));if(t){scrollToEl(t.closest('form')||t);setTimeout(()=>t.focus({preventScroll:true}),700);}return;}
  }

  function fill(st){
    const v=visible();const i=v.indexOf(st);
    $('.guide-n',ui).textContent=i>=0?` · ${i+1}/${v.length}`:'';
    $('.guide-t',ui).textContent=st.t;$('.guide-p',ui).textContent=st.x;
    acts.innerHTML='';
    st.a.forEach(a=>{if(a.k==='next'&&!nextOf(st))return;
      const b=document.createElement('button');b.type='button';b.className='guide-btn'+(a.ghost?' ghost':'')+(a.k==='wa'?' wa':'');
      b.innerHTML=`<span>${a.l}</span>`+(a.k==='next'?'<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2v10M2.5 7.5 7 12l4.5-4.5" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>':(a.k==='off'?'':CHEV));
      b.addEventListener('click',()=>run(a.k,st));acts.appendChild(b);});
    dots.innerHTML=v.map((s,k)=>`<i class="${k===i?'on':''}${closed.has(s.id)?' x':''}"></i>`).join('');
    mark.classList.toggle('on-accent',!!st.anchor.closest('.band'));
  }

  function show(st){
    clearTimeout(miniTimer);
    if(shown===st&&!card.hidden)return;
    const swap=!card.hidden;shown=st;mini.hidden=true;
    if(swap&&anim){
      gsap.to($$('.guide-body > *, .guide-acts',ui),{y:-14,opacity:0,duration:.25,stagger:.03,ease:'power2.in',onComplete:()=>{fill(st);
        gsap.fromTo($$('.guide-body > *, .guide-acts',ui),{y:16,opacity:0},{y:0,opacity:1,duration:.55,stagger:.05,ease:'expo.out'});}});
    }else{
      fill(st);card.hidden=false;
      if(anim)gsap.timeline()
        .fromTo(card,{clipPath:'polygon(0 0,0 0,0 100%,0 100%)'},{clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)',duration:.8,ease:'expo.inOut'})
        .from($$('.guide-eye, .guide-body > *, .guide-acts, .guide-foot',ui),{y:18,opacity:0,duration:.6,stagger:.05,ease:'expo.out'},'-=.35');
    }
    if(anim&&!small.matches){gsap.fromTo(path,{strokeDashoffset:1},{strokeDashoffset:0,duration:.9,ease:'power2.inOut',delay:.15});
      gsap.fromTo($$('i',mark),{scale:.4,opacity:0},{scale:1,opacity:1,duration:.7,stagger:.05,ease:'expo.out'});}
    ui.classList.add('live');document.body.classList.add('guide-on');
    track('guide_bulle',{etape:st.t});
    // sur mobile la bulle se replie toute seule pour libérer l'écran
    if(small.matches)miniTimer=setTimeout(()=>hideCard(false),9000);
    // dernière étape atteinte : la page est marquée comme vue
    const v=visible();if(st===v[v.length-1]){done.add(PAGE);LS.set(K_DONE,[...done]);}
  }
  function hideCard(showMini){
    clearTimeout(miniTimer);
    const end=()=>{card.hidden=true;shown=null;ui.classList.remove('live');document.body.classList.remove('guide-on');if(showMini&&!isOff())mini.hidden=false;};
    if(card.hidden){if(showMini&&!isOff())mini.hidden=false;return;}
    if(anim)gsap.to(card,{clipPath:'polygon(100% 0,100% 0,100% 100%,100% 100%)',duration:.5,ease:'expo.in',onComplete:end});else end();
    if(!showMini)mini.hidden=false;
  }
  function leave(){
    clearTimeout(miniTimer);
    const end=()=>{ui.remove();mark.remove();svg.remove();document.body.classList.remove('guide-on');};
    if(anim)gsap.to(ui,{y:30,opacity:0,duration:.45,ease:'expo.in',onComplete:end});else end();
  }

  $('.guide-x',ui).addEventListener('click',()=>{if(!shown)return;closed.add(shown.id);LS.set(K_CLOSED,[...closed]);track('guide_bulle_fermee',{etape:shown.t});hideCard(true);});
  $('.guide-off',ui).addEventListener('click',()=>run('off',shown||stops[0]));
  mini.addEventListener('click',()=>{const st=cur||visible()[0];if(!st)return;closed.delete(st.id);LS.set(K_CLOSED,[...closed]);started=true;show(st);});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&shown&&!$('dialog[open]'))hideCard(true);});

  /* ---------- suivi du défilement : l'étape active est la dernière dont le titre a passé 62 % de l'écran ---------- */
  function pick(){
    let best=null;
    for(const st of visible()){const lim=innerHeight*(st.o||(small.matches?.7:.62));if(st.el.getBoundingClientRect().top<lim)best=st;}
    // en bas de page, la dernière étape gagne
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-4){const v=visible();best=v[v.length-1];}
    return best;
  }
  function onScroll(){
    if(isOff()||!started)return;
    let st=pick();
    // pendant et juste après un saut « Suivant », la bulle visée reste affichée tant que le visiteur ne défile pas de lui-même
    if(forced){if(forcedY!==null&&Math.abs(scrollY-forcedY)>160)forced=null;else st=forced;}
    if(st===cur)return;cur=st;
    if(!st||closed.has(st.id)){hideCard(true);return;}
    if(document.body.classList.contains('menu-open'))return;
    show(st);
  }
  // le saut « Suivant » est terminé quand l'étape visée devient l'étape active, ou au bout de 2 s
  let forcedTimer=0,forcedY=null;
  addEventListener('scroll',()=>{if(!forced||forcedY!==null)return;clearTimeout(forcedTimer);forcedTimer=setTimeout(()=>{forcedY=scrollY;},600);},{passive:true});

  /* ---------- repère au trait (coins d'architecte) et ligne de rappel, sur grand écran ---------- */
  function frame(){
    requestAnimationFrame(frame);
    if(!shown||card.hidden||small.matches){mark.classList.remove('show');svg.classList.remove('show');return;}
    const rg=document.createRange();rg.selectNodeContents(shown.anchor);let r=rg.getBoundingClientRect();if(!r.width)r=shown.anchor.getBoundingClientRect();
    const inView=r.bottom>70&&r.top<innerHeight-40;
    mark.classList.toggle('show',inView);
    if(!inView){svg.classList.remove('show');return;}
    const pad=12,w=Math.min(r.width,innerWidth-24)+pad*2,h=r.height+pad*2;
    mark.style.transform=`translate(${r.left-pad}px,${r.top-pad}px)`;mark.style.width=w+'px';mark.style.height=h+'px';
    const c=card.getBoundingClientRect();
    const x1=c.right-Math.min(56,c.width/3),y1=c.top,x2=r.left+w-pad,y2=r.top+r.height/2;
    const show=y2<y1-30&&Math.abs(x1-x2)<420;   // la ligne ne traverse jamais toute la pagesvg.classList.toggle('show',show);
    if(show){const my=y1-(y1-y2)*.55;path.setAttribute('d',`M${x1} ${y1} V${my} H${Math.min(x2+18,innerWidth-8)} V${y2} H${x2}`);}
  }

  /* ---------- démarrage ---------- */
  let first=true;try{first=!sessionStorage.getItem('bc-guide-loaded');sessionStorage.setItem('bc-guide-loaded','1')}catch(e){}
  const delay=(PAGE==='index.html'&&first)?2600:1100;
  setTimeout(()=>{
    if(quiet){mini.hidden=false;if(anim)gsap.from(mini,{y:30,opacity:0,duration:.8,ease:'expo.out'});return;}
    started=true;onScroll();
    if(!shown&&!cur){mini.hidden=false;}
  },delay);
  addEventListener('scroll',()=>requestAnimationFrame(onScroll),{passive:true});
  if(window.bcLenis)window.bcLenis.on('scroll',onScroll);
  addEventListener('resize',()=>{cur=null;onScroll();});
  requestAnimationFrame(frame);
  // le menu mobile ou une fenêtre ouverte masquent le guide
  new MutationObserver(()=>ui.classList.toggle('away',document.body.classList.contains('menu-open'))).observe(document.body,{attributes:true,attributeFilter:['class']});
})();
