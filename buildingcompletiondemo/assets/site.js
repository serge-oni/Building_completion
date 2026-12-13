/* Building Completion — comportements communs et motion design */
(function(){
  const root=document.documentElement;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G=typeof gsap!=='undefined'&&typeof ScrollTrigger!=='undefined';
  const anim=G&&!reduce;
  const store={get:k=>{try{return sessionStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{sessionStorage.setItem(k,v)}catch(e){}}};
  const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
  if(!anim){root.classList.add('no-motion');$$('.loader,.curtain').forEach(e=>e.remove());}

  /* ---------- thème clair / sombre ---------- */
  const isDark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
  $$('.theme-toggle').forEach(b=>{
    const lab=()=>b.setAttribute('aria-label',isDark()?'Passer au thème clair':'Passer au thème sombre');lab();
    b.addEventListener('click',()=>{
      const next=isDark()?'light':'dark';
      const apply=()=>{root.dataset.theme=next;try{localStorage.setItem('bc-theme',next)}catch(e){}lab();if(G)ScrollTrigger.refresh();};
      if(anim){
        const c=$('.curtain');
        gsap.timeline().set(c,{clipPath:'polygon(100% 0,100% 0,100% 50%,100% 100%,100% 100%)'})
          .to(c,{clipPath:'polygon(100% 0,0% 0,-30% 50%,0% 100%,100% 100%)',duration:.55,ease:'expo.in'})
          .add(apply)
          .to(c,{clipPath:'polygon(0% 0,0% 0,-30% 50%,0% 100%,0% 100%)',duration:.6,ease:'expo.out'});
      }else apply();
    });
  });

  /* ---------- navigation ---------- */
  const burger=$('.burger');
  if(burger){burger.addEventListener('click',()=>{const o=document.body.classList.toggle('menu-open');burger.setAttribute('aria-expanded',o);burger.setAttribute('aria-label',o?'Fermer le menu':'Ouvrir le menu');});}
  const top=$('.top');let lastY=0;
  addEventListener('scroll',()=>{const y=scrollY;top.classList.toggle('scrolled',y>40);top.classList.toggle('hide',y>lastY&&y>400&&!document.body.classList.contains('menu-open'));lastY=y;},{passive:true});

  // rideau de transition entre les pages
  const curtain=$('.curtain');
  if(anim&&curtain){
    if(store.get('bc-curtain')==='1'){
      store.set('bc-curtain','0');
      gsap.fromTo(curtain,{clipPath:'polygon(0 0,100% 0,100% 50%,100% 100%,0 100%)'},{clipPath:'polygon(0 0,0 0,-30% 50%,0 100%,0 100%)',duration:.9,ease:'expo.inOut',delay:.05});
    }
    $$('a[href$=".html"],a[href*=".html#"]').forEach(a=>a.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||a.target==='_blank')return;
      const href=a.getAttribute('href');const here=location.pathname.split('/').pop()||'index.html';
      if(href.split('#')[0]===here)return;
      e.preventDefault();document.body.classList.remove('menu-open');store.set('bc-curtain','1');
      gsap.timeline({onComplete:()=>{location.href=href;}})
        .fromTo(curtain,{clipPath:'polygon(100% 0,100% 0,100% 50%,100% 100%,100% 100%)'},{clipPath:'polygon(100% 0,0% 0,-30% 50%,0% 100%,100% 100%)',duration:.7,ease:'expo.inOut'})
        .to('.curtain svg',{opacity:1,duration:.2},'-=.25');
    }));
  }

  /* ---------- visionneuse ---------- */
  const lb=$('.lightbox');let lbList=[],lbI=0;
  function lbShow(i){lbI=(i+lbList.length)%lbList.length;const it=lbList[lbI];const img=$('img',lb);img.src=it.src;img.alt=it.alt;$('p',lb).textContent=it.alt;
    if(anim)gsap.fromTo(img,{clipPath:'polygon(100% 0,100% 0,100% 100%,100% 100%)'},{clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)',duration:.8,ease:'expo.inOut'});}
  function lbOpen(list,i){lbList=list;lb.hidden=false;lbShow(i);$('.x',lb).focus();}
  if(lb){
    lb.addEventListener('click',e=>{if(e.target===lb||e.target.classList.contains('x'))lb.hidden=true;});
    $('.prev-lb',lb).addEventListener('click',()=>lbShow(lbI-1));$('.next-lb',lb).addEventListener('click',()=>lbShow(lbI+1));
    addEventListener('keydown',e=>{if(lb.hidden)return;if(e.key==='Escape')lb.hidden=true;if(e.key==='ArrowRight')lbShow(lbI+1);if(e.key==='ArrowLeft')lbShow(lbI-1);});
    $$('[data-lb]').forEach(el=>el.addEventListener('click',()=>{const vis=$$('.g:not(.out)');const list=vis.map(g=>{const i=$('img',g);return{src:i.src,alt:i.alt};});
      if(el.classList.contains('g'))lbOpen(list,vis.indexOf(el));else{const i=$('img',el);lbOpen([{src:i.src,alt:el.dataset.lb||i.alt}],0);}}));
  }

  /* ---------- filtres de galerie ---------- */
  const fbtn=$$('.filters button'),items=$$('.g');
  fbtn.forEach(b=>{const n=b.dataset.f==='all'?items.length:items.filter(i=>i.dataset.c===b.dataset.f).length;const s=document.createElement('sup');s.textContent=n;b.appendChild(s);
    b.addEventListener('click',()=>{fbtn.forEach(x=>x.setAttribute('aria-pressed',x===b));const f=b.dataset.f;
      items.forEach(it=>it.classList.toggle('out',!(f==='all'||it.dataset.c===f)));
      if(anim){gsap.fromTo(items.filter(i=>!i.classList.contains('out')),{clipPath:'polygon(0 0,0 0,0 100%,0 100%)'},{clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)',duration:.8,stagger:.04,ease:'expo.inOut'});ScrollTrigger.refresh();}
    });});

  /* ---------- avancement de chantier ---------- */
  $$('[data-stages]').forEach(box=>{
    const input=$('input[type=range]',box),imgs=$$('.stage img',box),lvl=$('.stage .lvl',box),cap=$('.stage .cap',box),btns=$$('.ticks button',box);
    const pcts=btns.map(b=>b.dataset.p),caps=imgs.map(i=>i.dataset.cap||'');
    function set(i){i=+i;input.value=i;imgs.forEach((im,k)=>im.classList.toggle('later',k>i));btns.forEach((b,k)=>b.classList.toggle('on',k===i));if(cap)cap.textContent=caps[i];
      const target=parseInt(pcts[i]);
      if(anim&&!isNaN(target)){const o={v:parseInt(lvl.textContent)||0};gsap.to(o,{v:target,duration:.8,ease:'expo.out',onUpdate:()=>lvl.textContent=Math.round(o.v)+' %'});}else lvl.textContent=pcts[i];}
    input.addEventListener('input',e=>set(e.target.value));btns.forEach((b,k)=>b.addEventListener('click',()=>set(k)));
  });

  /* ---------- conversion : WhatsApp d'abord, e-mail ensuite (cahier marketing) ---------- */
  const WA='237691440001',MAIL='direction@buildingcompletion.com';
  const PAGE=(($('main')||{}).dataset||{}).page||'ACC';
  const SVC={construction:['Construction neuve','CON'],renovation:['Rénovation','REN'],design:['Finitions et décoration','DES'],architecture:['Plans et architecture','ARC'],
    'site-planning':['Étude de terrain','SPL'],fournitures:['Mobilier et fournitures','FOU'],diaspora:["Projet depuis l'étranger",'DIA'],formation:['Formation','FOR']};
  const PAGES={ACC:'Accueil',MKT:'Catalogue',SRV:'Services',DIA:'Diaspora',REA:'Réalisations',APR:'À propos',CTC:'Contact',LEG:'Mentions légales','404':'Page 404'};
  const qs=new URLSearchParams(location.search);
  if(!store.get('bc-entry'))store.set('bc-entry',PAGE);                       // espace d'entrée : première page vue
  if(qs.get('utm_source')&&!store.get('bc-src'))store.set('bc-src',qs.get('utm_source'));
  const entry=()=>store.get('bc-entry')||PAGE,src=()=>store.get('bc-src')||'site';
  const code=k=>(SVC[k]||['','GEN'])[1];
  const waURL=t=>'https://wa.me/'+WA+'?text='+encodeURIComponent(t);
  const mailURL=(sub,body)=>'mailto:'+MAIL+'?subject='+encodeURIComponent(sub)+'&body='+encodeURIComponent(body);
  const track=(ev,data)=>{(window.dataLayer=window.dataLayer||[]).push(Object.assign({event:ev,page:PAGE,entree:entry(),source:src()},data||{}));};
  // message pré-rempli selon le service, la réalisation vue et l'espace d'entrée
  function waText(o){
    const svc=o.service||(PAGE==='DIA'?'diaspora':''),s=SVC[svc];let t;
    if(o.item)t=`Bonjour Building Completion, je suis intéressé(e) par « ${o.item} »${o.prix?' ('+o.prix+')':''}, vu dans votre catalogue.\nMon projet : …\nVille : …`;
    else if(o.projet)t=`Bonjour Building Completion, j'ai vu votre réalisation « ${o.projet} » sur votre site et je voudrais un projet similaire.\nVille : …\nBudget approximatif : …`;
    else if(svc==='diaspora')t="Bonjour Building Completion, je vis à l'étranger (pays : …) et je souhaite faire construire au Cameroun.\nTerrain : oui / non, situé à …\nPouvons-nous planifier un appel ?";
    else if(svc==='formation')t="Bonjour Building Completion, je souhaite recevoir le programme et les prochaines dates de vos formations (Archicad, Lumion, SketchUp, métiers du bâtiment).";
    else if(s)t=`Bonjour Building Completion, je suis intéressé(e) par votre service « ${s[0]} ».\nMon projet : …\nVille : …`;
    else if(PAGE==='REA')t="Bonjour Building Completion, j'ai vu vos réalisations et j'aimerais discuter d'un projet.\nType de travaux : …\nVille : …";
    else if(PAGE==='CTC')t="Bonjour Building Completion, je souhaite obtenir un devis gratuit.\nType de projet : …\nVille : …";
    else t="Bonjour Building Completion, j'ai un projet et je souhaite en parler avec un conseiller.\nType de projet : …\nVille : …";
    return t+`\n\n(Réf. BC-${o.ref||code(svc)}-${entry()})`;
  }
  /* ---------- v2 : mesure d'audience et journal des contacts (api/t.php sur LWS) ---------- */
  const LIVE=/^https?:$/.test(location.protocol);
  const beacon=(t,data)=>{if(!LIVE)return;const b=JSON.stringify(Object.assign({t,page:PAGE,path:location.pathname,entree:entry(),source:src(),ref:document.referrer},data||{}));
    try{if(navigator.sendBeacon&&navigator.sendBeacon('api/t.php',new Blob([b],{type:'text/plain'})))return;}catch(e){}
    fetch('api/t.php',{method:'POST',body:b,keepalive:true}).catch(()=>{});};
  beacon('vue');
  const lstore={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const CH={whatsapp:'clic_whatsapp',appel:'clic_telephone',mail:'clic_mail'};
  const chanOf=a=>a.dataset.contact||(a.matches('[data-wa],[data-out-wa]')?'whatsapp':/^tel:/.test(a.getAttribute('href')||'')?'appel':/^mailto:/.test(a.getAttribute('href')||'')?'mail':'');
  const where=a=>a.dataset.emplacement||(a.classList.contains('wa-fab')?'flottant':a.closest('.mbar')?'barre_mobile':a.closest('footer')?'pied_de_page':a.closest('.drawer')?'menu':a.closest('.item-dlg')?'catalogue':a.closest('.done')?'devis':'contenu');
  function logContact(ch,ctx,lead){
    track(CH[ch]||'clic_contact',{service:ctx.service||'',article:ctx.item||'',emplacement:ctx.emplacement});
    beacon('contact',{canal:ch,article:ctx.item||'',article_titre:ctx.itemTitle||'',service:ctx.service||'',emplacement:ctx.emplacement,
      nom:lead&&lead.nom||'',tel:lead&&lead.tel||'',consentement:lead&&lead.consent?1:0,origine:lead&&lead.origine||''});
  }
  // fenêtre « nom + téléphone » : le lien de contact reste désactivé tant que le formulaire n'est pas validé ou passé
  const gate=$('dialog.gate');let gateCtx=null;
  const knownLead=()=>lstore.get('bc-lead');
  const gateOpen=()=>gate&&typeof gate.showModal==='function'&&!knownLead()&&!store.get('bc-gate-skip');
  const CONTACT_SEL='a[data-wa],a[data-contact],a[href^="tel:"],a[href^="mailto:"]';
  // retire l'adresse des boutons de contact : aucun navigateur (ni fenêtre d'aperçu) ne peut partir vers WhatsApp sans le formulaire
  function disarm(scope){if(!gateOpen())return;$$(CONTACT_SEL,scope||document).forEach(a=>{if(a._lead)return;const h=a.getAttribute('href');
    if(h&&h!=='#contact'){a.dataset.href=h;a.setAttribute('href','#contact');a.removeAttribute('target');}});}
  function rearm(){$$('a[data-href]').forEach(a=>{a.setAttribute('href',a.dataset.href);if(/^https?:/.test(a.dataset.href))a.target='_blank';delete a.dataset.href;});}
  // prépare les boutons : désactivés tant que le formulaire est à remplir, sinon message déjà signé du nom du visiteur
  function prep(scope){if(gateOpen())return disarm(scope);const lead=knownLead();if(!lead)return;
    $$('a[data-wa],a[data-contact]',scope||document).forEach(a=>{const h=a.getAttribute('href')||'';if(/wa\.me|^mailto:/.test(h))a.setAttribute('href',personalise(h,lead));});}
  // ajoute le nom de la personne dans le message pré-rempli
  function personalise(href,lead){if(!lead||!lead.nom)return href;
    const hi=t=>{const r=t.replace(/^Bonjour Building Completion,\s*(Je m’appelle [^\n]*\n)?/,'');return `Bonjour Building Completion,\nJe m’appelle ${lead.nom}${lead.tel?' ('+lead.tel+')':''}.\n`+r.charAt(0).toUpperCase()+r.slice(1);};
    try{if(/^https:\/\/wa\.me\//.test(href)){const u=new URL(href);u.searchParams.set('text',hi(u.searchParams.get('text')||'Bonjour Building Completion, '));return u.toString();}
      if(/^mailto:/.test(href)){const [base,q]=href.split('?');const p=new URLSearchParams(q||'');p.set('body',hi(p.get('body')||'Bonjour Building Completion, '));return base+'?'+p.toString().replace(/\+/g,'%20');}}catch(e){}
    return href;}
  const LABEL={whatsapp:['Avant d’ouvrir WhatsApp','Ouvrir WhatsApp'],appel:['Avant de nous appeler','Appeler maintenant'],mail:['Avant d’écrire un e-mail','Écrire l’e-mail']};
  function go(href,lead){
    const h=personalise(href,lead),ext=/^https?:/.test(h);
    // étape 2 : un vrai lien, au cas où le navigateur bloque l'ouverture automatique
    const l=$('[data-gate-link]',gate);l.href=h;if(ext){l.target='_blank';l.rel='noopener';}else l.removeAttribute('target');
    $('span',l).textContent=(LABEL[gateCtx.ch]||[])[1]||'Continuer';
    $('[data-gate-hello]',gate).textContent=lead&&lead.nom?`Merci ${lead.nom.split(' ')[0]}.`:'C’est parti.';
    $$('[data-gate-step]',gate).forEach(s=>s.hidden=s.dataset.gateStep!=='2');
    try{if(ext){const w=window.open(h,'_blank');if(w){try{w.opener=null}catch(e){}setTimeout(()=>gate.open&&gate.close(),400);}}else{location.href=h;setTimeout(()=>gate.open&&gate.close(),900);}}catch(e){}
  }
  if(gate){const f=$('form',gate),err=$('.err',gate);
    const proceed=lead=>{const c=gateCtx;logContact(c.ch,c.ctx,lead);rearm();prep();go(c.href,lead);};
    f.addEventListener('submit',e=>{e.preventDefault();if(!gateCtx)return;const nom=f.elements.nom.value.trim(),tel=f.elements.tel.value.trim();
      if(nom.length<2||tel.replace(/\D/g,'').length<8){err.textContent='Indiquez votre nom et un numéro valide, ou passez cette étape.';return;}
      if(!f.elements.ok.checked){err.textContent='Cochez la case pour que nous puissions conserver vos coordonnées, ou passez cette étape.';return;}
      const lead={nom,tel,consent:1,origine:'fenetre'};lstore.set('bc-lead',lead);proceed(lead);});
    $('[data-gate-skip]',gate).addEventListener('click',()=>{if(!gateCtx)return;store.set('bc-gate-skip','1');proceed(null);});
    $('[data-gate-link]',gate).addEventListener('click',()=>setTimeout(()=>gate.close(),300));
    $('[data-gate-close]',gate).addEventListener('click',()=>gate.close());
    gate.addEventListener('close',()=>{gateCtx=null;});
  }
  // tous les boutons de contact du site passent par ici
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[data-wa],a[data-contact],a[data-out-wa],a[data-out-mail],a[href^="tel:"],a[href^="mailto:"],a[data-href]');if(!a||a.closest('dialog.gate'))return;
    const hh=a.dataset.href||a.getAttribute('href')||'';
    const ch=a.dataset.contact||(a.matches('[data-wa],[data-out-wa]')||/wa\.me/.test(hh)?'whatsapp':/^tel:/.test(hh)?'appel':/^mailto:/.test(hh)?'mail':'');if(!ch)return;
    const ctx={service:a.dataset.service||'',item:a.dataset.item||'',itemTitle:a.dataset.itemTitle||'',emplacement:where(a)};
    if(a._lead){logContact(ch,ctx,a._lead);return;}                       // le formulaire de devis a déjà le nom et le numéro
    const href=hh;
    if(!gateOpen()){logContact(ch,ctx,knownLead());if(a.dataset.href){e.preventDefault();rearm();go2(href);}return;}
    e.preventDefault();e.stopPropagation();
    gateCtx={ch,ctx,href};
    $$('[data-gate-step]',gate).forEach(s=>s.hidden=s.dataset.gateStep!=='1');$('.err',gate).textContent='';
    $('[data-gate-ch]',gate).textContent=(LABEL[ch]||['Avant de vous mettre en relation'])[0];
    gate.showModal();setTimeout(()=>$('form',gate).elements.nom.focus(),60);
  },true);
  function go2(h){if(/^https?:/.test(h)){const w=window.open(h,'_blank');if(w)try{w.opener=null}catch(e){}}else location.href=h;}
  $$('[data-wa]').forEach(a=>{a.href=waURL(waText({service:a.dataset.service,projet:a.dataset.projet}));});
  prep();

  /* ---------- v2 : catalogue ---------- */
  const mk=$('[data-items]');
  if(mk&&$('#catalogue-data')){
    let CAT=JSON.parse($('#catalogue-data').textContent);
    const CATN={prestation:'Prestations',article:'Mobilier et ouvrages',formation:'Formations'};
    const esc=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const fcfa=n=>Number(n).toLocaleString('fr-FR').replace(/\s/g,' ')+' FCFA';
    const priceHTML=c=>c.prix?`${c.prefixe?`<span class="p-pre">${esc(c.prefixe)}</span>`:''}<span class="p-val">${fcfa(c.prix)}</span><span class="p-unit">${esc(c.unite)}</span>`:'<span class="p-val">Sur devis</span>';
    const priceTxt=c=>c.prix?`${c.prefixe?c.prefixe.toLowerCase()+' ':''}${fcfa(c.prix).replace(/ | /g,' ')} ${c.unite||''}`.trim():'';
    const img=c=>/^(https?:|\/|uploads\/)/.test(c.image)?c.image:`assets/${c.image}.webp`;
    const render=()=>{mk.innerHTML=CAT.map(c=>`<article class="item" data-cat="${esc(c.cat)}" id="${esc(c.id)}"><button class="item-open" type="button" data-item="${esc(c.id)}" aria-label="Voir ${esc(c.titre)}"><div class="img"><img src="${esc(img(c))}" alt="" loading="lazy"></div><div class="body"><span class="mono tag">${CATN[c.cat]||''}</span><h3>${esc(c.titre)}</h3><p>${esc(c.accroche)}</p><div class="price">${priceHTML(c)}</div></div></button></article>`).join('');applyFilter();};
    let filter='all';
    const applyFilter=()=>$$('.item',mk).forEach(it=>it.hidden=filter!=='all'&&it.dataset.cat!==filter);
    $$('.chip').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.filter;$$('.chip').forEach(x=>x.classList.toggle('on',x===b));applyFilter();
      if(anim)gsap.from($$('.item:not([hidden])',mk),{y:30,opacity:0,duration:.6,stagger:.05,ease:'expo.out'});}));
    const dlg=$('.item-dlg');
    function openItem(id,push){const c=CAT.find(x=>x.id===id);if(!c||!dlg||typeof dlg.showModal!=='function')return;
      $('.dlg-img img',dlg).src=img(c);$('[data-f=cat]',dlg).textContent=CATN[c.cat]||'';$('[data-f=titre]',dlg).textContent=c.titre;
      $('[data-f=prix]',dlg).innerHTML=priceHTML(c);$('[data-f=description]',dlg).textContent=c.description||c.accroche;
      $('[data-f=details]',dlg).innerHTML=(c.details||[]).map(d=>`<li>${esc(d)}</li>`).join('');
      const ref='MKT-'+c.id.toUpperCase().slice(0,14);
      const body=waText({item:c.titre,prix:priceTxt(c),ref});
      $$('[data-contact]',dlg).forEach(a=>{a.dataset.item=c.id;a.dataset.itemTitle=c.titre;
        if(a.dataset.contact==='whatsapp')a.href=waURL(body);
        if(a.dataset.contact==='mail')a.href=mailURL(`[Catalogue] ${c.titre} – demande d’information`,body);});
      prep(dlg);
      if(!dlg.open)dlg.showModal();if(push!==false)history.replaceState(null,'','#'+c.id);
      beacon('article',{article:c.id,article_titre:c.titre});track('vue_article',{article:c.id});}
    mk.addEventListener('click',e=>{const b=e.target.closest('[data-item]');if(b)openItem(b.dataset.item);});
    $('[data-dlg-close]',dlg).addEventListener('click',()=>dlg.close());
    dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
    dlg.addEventListener('close',()=>history.replaceState(null,'',location.pathname+location.search));
    const fromHash=()=>{const id=decodeURIComponent(location.hash.slice(1));if(id)openItem(id,false);};
    // sur LWS : le catalogue modifié dans le back-office remplace la version publiée
    if(LIVE)fetch('api/catalogue.php',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(Array.isArray(j)&&j.length){CAT=j;render();}}).catch(()=>{}).finally(fromHash);
    else fromHash();
  }
  const fab=$('.wa-fab');
  if(fab){const showFab=()=>{if(scrollY>320||PAGE==='CTC')fab.classList.add('show');};addEventListener('scroll',showFab,{passive:true});showFab();
    setTimeout(()=>{fab.classList.add('show','tip-on');setTimeout(()=>fab.classList.remove('tip-on'),6000);},20000);}

  /* ---------- formulaires ---------- */
  const low1=t=>t.charAt(0).toLowerCase()+t.slice(1);
  const val=(f,n)=>{const el=f.elements[n];return el?String(el.value||'').trim():'';};
  function buildDevis(f){
    const d={};['service','ville','surface','delai','residence','budget','message','prenom','nom','tel','mail','canal'].forEach(n=>d[n]=val(f,n));
    const s=SVC[d.service]||['Projet','GEN'],n=new Date(),p=x=>String(x).padStart(2,'0');
    d.ref=`BC-${String(n.getFullYear()).slice(2)}${p(n.getMonth()+1)}${p(n.getDate())}-${s[1]}-${Math.random().toString(36).slice(2,6).toUpperCase()}`;
    d.subject=`[Devis] ${s[0]} · ${d.ville||'ville à préciser'} · ${d.delai} – ${d.prenom} ${d.nom} (${d.ref})`;
    d.body=[`Bonjour Building Completion, je suis ${d.prenom} ${d.nom}.`,`Je souhaite un devis : ${s[0]}.`,'',
      `• Ville du projet : ${d.ville||'—'}`,`• Surface : ${d.surface?d.surface+' m²':'—'}`,`• Début souhaité : ${d.delai}`,`• Je réside : ${low1(d.residence)}`,
      `• Budget indicatif : ${d.budget}`,`• Mon projet : ${d.message||'—'}`,`• Me recontacter par : ${d.canal}, ${d.tel}${d.mail?', '+d.mail:''}`,'',
      `Réf. ${d.ref} · entrée : ${PAGES[entry()]||entry()} · source : ${src()}`].join('\n');
    return d;
  }
  $$('form[data-multistep]').forEach(form=>{
    const sets=$$('fieldset',form),ind=$$('.steps-ind i',form),prev=$('.prev',form),next=$('.next',form),done=$('.done',form),err=$('.err',form),last=sets.length-1;let step=0;
    const pre=qs.get('service')||(entry()==='DIA'?'diaspora':'');const r=pre&&form.querySelector(`input[name=service][value="${pre}"]`);if(r)r.checked=true;
    function show(s){sets.forEach((f,k)=>f.hidden=k!==s);ind.forEach((d,k)=>d.classList.toggle('on',k<=s));prev.hidden=s===0;$('span',next).textContent=s===last?'Préparer ma demande':'Continuer';
      if(anim)gsap.from(sets[s].children,{y:24,opacity:0,duration:.6,stagger:.06,ease:'expo.out'});track('devis_etape_'+(s+1));}
    prev.addEventListener('click',()=>{step=Math.max(0,step-1);show(step);});
    form.addEventListener('submit',e=>{e.preventDefault();if(step<last){step++;show(step);return;}
      const req=$$('[data-required]',form).filter(i=>!i.value.trim());
      if(req.length){err.textContent='Indiquez votre prénom, votre nom et un numéro WhatsApp ou de téléphone pour que nous puissions vous répondre.';req[0].focus();return;}
      err.textContent='';const d=buildDevis(form);
      $$('[data-out]',done).forEach(o=>{const k=o.dataset.out;if(k!=='status')o.textContent=d[k]||'';});
      $('[data-out=ref]',done).textContent=d.ref;
      $('[data-out-wa]',done).href=waURL(d.body);$('[data-out-mail]',done).href=mailURL(d.subject,d.body);
      const dl={nom:(d.prenom+' '+d.nom).trim(),tel:d.tel,consent:1,origine:'devis'};$$('[data-out-wa],[data-out-mail]',done).forEach(b=>{b._lead=dl;b.dataset.service=d.service;});
      sets.forEach(f=>f.hidden=true);$('.form-nav',form).hidden=true;done.hidden=false;ind.forEach(x=>x.classList.add('on'));
      if(anim)gsap.from(done,{y:20,opacity:0,duration:.7,ease:'expo.out'});
      track('formulaire_envoye',{service:d.service,ref:d.ref});
      // sur l'hébergement LWS, contact.php envoie la demande à la direction et l'accusé de réception personnalisé
      if(/^https?:$/.test(location.protocol)&&!val(form,'site_web')){
        const fd=new FormData(form);fd.append('ref',d.ref);fd.append('subject',d.subject);fd.append('body',d.body);fd.append('entree',entry());fd.append('source',src());
        fetch('contact.php',{method:'POST',body:fd}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.ok)$('[data-out=status]',done).innerHTML=`Référence <b>${d.ref}</b>. Votre demande est arrivée chez la direction${d.mail?' et un e-mail de confirmation vous a été envoyé':''}. Pour aller plus vite, envoyez-la aussi sur WhatsApp.`;}).catch(()=>{});
      }
    });
  });
  $$('form[data-simple]').forEach(form=>{
    const err=$('.err',form);
    const build=()=>{const s=SVC[val(form,'service')]||['Projet','GEN'],ref=`BC-${s[1]}-${entry()}`;
      const t=[`Bonjour Building Completion, je suis ${val(form,'prenom')}.`,`Je souhaite parler de : ${s[0]}.`,`Ville du projet : ${val(form,'ville')||'…'}`,`Je réside : ${low1(val(form,'residence'))}`,val(form,'message')?`Mon projet : ${val(form,'message')}`:'','',`(Réf. ${ref})`].filter((x,i,a)=>x!==''||i===a.length-2).join('\n');
      return {t,sub:`[Contact] ${s[0]} · ${val(form,'ville')||'ville à préciser'} – ${val(form,'prenom')} (${ref})`,svc:val(form,'service')};};
    const ok=()=>{if(!val(form,'prenom')){err.textContent='Indiquez votre prénom pour personnaliser le message.';form.elements.prenom.focus();return false;}err.textContent='';return true;};
    const fl=()=>({nom:val(form,'prenom'),tel:val(form,'tel'),consent:val(form,'tel')?1:0,origine:'formulaire_express'});
    form.addEventListener('submit',e=>{e.preventDefault();if(!ok())return;const b=build();logContact('whatsapp',{service:b.svc,emplacement:'formulaire_express'},fl());window.open(waURL(b.t),'_blank','noopener');});
    const alt=$('[data-mail-alt]',form);if(alt)alt.addEventListener('click',()=>{if(!ok())return;const b=build();logContact('mail',{service:b.svc,emplacement:'formulaire_express'},fl());location.href=mailURL(b.sub,b.t);});
  });

  /* ---------- domaines : image qui suit le curseur ---------- */
  const fl=$('.exp-float');let fx=innerWidth/2,fy=innerHeight/2,cx=fx,cy=fy;
  if(fl){$$('.exp').forEach(x=>{x.addEventListener('mouseenter',()=>{$('img',fl).src=x.dataset.img;fl.classList.add('show');});x.addEventListener('mouseleave',()=>fl.classList.remove('show'));});}
  addEventListener('mousemove',e=>{fx=e.clientX;fy=e.clientY;},{passive:true});

  /* ---------- viseur de géomètre ---------- */
  const cur=$('.cursor');
  if(cur&&matchMedia('(pointer:fine)').matches&&!reduce){root.classList.add('has-cursor');
    document.addEventListener('mouseover',e=>cur.classList.toggle('big',!!e.target.closest('a,button,.exp,label,input,select,textarea')));
    (function loop(){cx+=(fx-cx)*.2;cy+=(fy-cy)*.2;cur.style.transform=`translate(${fx-18}px,${fy-18}px)`;if(fl){fl.style.left=cx+'px';fl.style.top=cy+'px';}requestAnimationFrame(loop);})();}

  /* ---------- état final sans animation ---------- */
  if(!anim){
    $$('.sheet .photo').forEach(p=>p.style.clipPath='none');$$('.cartouche .st').forEach(s=>s.textContent='Livré');
    $$('.step').forEach(s=>s.classList.add('on'));$$('.steps .rail i').forEach(i=>i.style.transform='none');
    return;
  }

  /* =================== MOTION DESIGN =================== */
  gsap.registerPlugin(ScrollTrigger);

  // défilement fluide
  let lenis=null;
  if(typeof Lenis!=='undefined'){
    lenis=new Lenis({duration:1.15,easing:t=>Math.min(1,1.001-Math.pow(2,-10*t))});
    window.bcLenis=lenis;lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const t=$(a.getAttribute('href'));if(t){e.preventDefault();lenis.scrollTo(t,{offset:-70});}}));
  }

  // barre d'avancement
  gsap.to('.progress',{scaleX:1,ease:'none',scrollTrigger:{trigger:document.body,start:'top top',end:'bottom bottom',scrub:.3}});

  const intro=gsap.timeline({defaults:{ease:'expo.out'}});
  let t0=.15;

  // préchargement : le logo se construit (accueil, une fois par visite)
  const loader=$('.loader');
  if(loader){
    if(store.get('bc-seen')==='1'||store.get('bc-curtain')==='0'&&false){loader.remove();}
    else{
      store.set('bc-seen','1');const pct=$('.pct',loader),c={v:0};
      intro.set('.l-frame',{strokeDasharray:1,strokeDashoffset:1}).set(['.l-t1','.l-t2'],{yPercent:60,opacity:0}).set('.l-ch',{xPercent:60,opacity:0})
        .to(c,{v:100,duration:1.9,ease:'power2.inOut',onUpdate:()=>pct.textContent=String(Math.round(c.v)).padStart(3,'0')+' %'},0)
        .to('.l-frame',{strokeDashoffset:0,duration:1.1,ease:'power2.inOut'},0)
        .to('.l-t1',{yPercent:0,opacity:1,duration:.8},.55).to('.l-t2',{yPercent:0,opacity:1,duration:.8},.7).to('.l-ch',{xPercent:0,opacity:1,duration:.9},1)
        .to(loader,{clipPath:'polygon(0 0,100% 0,100% 0,0 0)',duration:1,ease:'expo.inOut'},2.05).set(loader,{display:'none'});
      t0=2.3;
    }
  }

  // titres de page : lignes qui s'élèvent comme des assises
  if($$('h1 .line > span').length) intro.from('h1 .line > span',{yPercent:112,duration:1.2,stagger:.1},t0);
  if($$('.h-in').length) intro.from('.h-in',{y:24,opacity:0,duration:.9,stagger:.07},t0+.2);
  // coupe d'architecte qui se trace
  const traced=$$('.trace [pathLength]');
  if(traced.length){gsap.set(traced,{strokeDasharray:1,strokeDashoffset:1});intro.to(traced,{strokeDashoffset:0,duration:1.6,stagger:.05,ease:'power2.inOut'},t0+.3);
    if($$('.trace text,.trace circle').length) intro.from('.trace text, .trace circle',{opacity:0,duration:.6,stagger:.02},t0+1);}
  if($('.h-sheet')) intro.from('.h-sheet',{clipPath:'inset(0 0 100% 0)',duration:1.1,ease:'expo.inOut'},t0);
  if($$('.strip figure').length) intro.from('.strip figure',{clipPath:'polygon(0 0,0 0,0 100%,0 100%)',duration:1.2,stagger:.12,ease:'expo.inOut'},t0+.35);

  // accueil : du plan à l'ouvrage
  const sheet=$('.sheet');
  if(sheet){const st=$('.cartouche .st');
    gsap.timeline({scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom 20%',scrub:.6,onUpdate:s=>{st.textContent=s.progress>.55?'Livré':(s.progress>.15?'Chantier':'Plan');}}})
      .fromTo('.sheet .photo',{clipPath:'polygon(100% 0,100% 0,100% 50%,100% 100%,100% 100%)'},{clipPath:'polygon(100% 0,0% 0,-40% 50%,0% 100%,100% 100%)',ease:'none'})
      .to('.hero h1',{yPercent:-12,ease:'none'},0);}

  // mots qui s'allument au défilement
  $$('[data-words]').forEach(p=>{
    const words=p.textContent.trim().split(/\s+/);const hl=(p.dataset.words||'').toLowerCase().split(',').filter(Boolean);
    p.innerHTML=words.map(w=>`<span class="w${hl.some(h=>w.toLowerCase().startsWith(h))?' hl':''}">${w}</span>`).join(' ');
    const ws=$$('.w',p);
    ScrollTrigger.create({trigger:p,start:'top 80%',end:'bottom 45%',scrub:true,onUpdate:s=>{const n=Math.round(s.progress*ws.length);ws.forEach((w,i)=>w.classList.toggle('on',i<n));}});
  });

  // révélations
  $$('[data-reveal]').forEach(el=>{
    const kind=el.dataset.reveal;
    if(kind==='wipe') gsap.from(el,{clipPath:'polygon(0 0,0 0,0 100%,0 100%)',duration:1.2,ease:'expo.inOut',scrollTrigger:{trigger:el,start:'top 90%',once:true}});
    else if(kind==='stagger') gsap.from(el.children,{y:40,opacity:0,stagger:.08,duration:1,ease:'expo.out',scrollTrigger:{trigger:el,start:'top 88%',once:true}});
    else gsap.from(el,{y:50,opacity:0,duration:1.1,ease:'expo.out',scrollTrigger:{trigger:el,start:'top 88%',once:true}});
  });

  // compteurs + règle graduée
  $$('.fig').forEach(f=>{const n=$('[data-count]',f);if(!n)return;const to=+n.dataset.count,o={v:0};
    gsap.from($('.ruler',f),{scaleX:0,duration:1.4,ease:'expo.out',scrollTrigger:{trigger:f,start:'top 88%',once:true}});
    gsap.to(o,{v:to,duration:2,ease:'power3.out',scrollTrigger:{trigger:f,start:'top 88%',once:true},onStart:()=>n.textContent='0',onUpdate:()=>n.textContent=Math.round(o.v)});});

  // services : défilement horizontal épinglé (bureau)
  const mm=gsap.matchMedia();
  if($('.hscroll')){
    mm.add('(min-width: 901px)',()=>{const track=$('.hscroll');const dist=()=>track.scrollWidth-innerWidth;
      const tw=gsap.to(track,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:'.pin',start:'top 12%',end:()=>'+='+dist(),pin:true,scrub:.8,invalidateOnRefresh:true,anticipatePin:1}});
      $$('.svc .img img').forEach(img=>gsap.fromTo(img,{scale:1.25},{scale:1,ease:'none',scrollTrigger:{trigger:img,containerAnimation:tw,start:'left right',end:'right left',scrub:true}}));});
    mm.add('(max-width: 900px)',()=>{$$('.svc').forEach(s=>gsap.from(s,{y:60,opacity:0,duration:1,ease:'expo.out',scrollTrigger:{trigger:s,start:'top 90%',once:true}}));});
  }

  // rail de méthode
  $$('.steps').forEach(s=>{const r=$('.rail i',s);if(r)gsap.to(r,{scaleY:1,ease:'none',scrollTrigger:{trigger:s,start:'top 65%',end:'bottom 65%',scrub:.4}});});
  $$('.step').forEach(s=>ScrollTrigger.create({trigger:s,start:'top 65%',onEnter:()=>s.classList.add('on'),onLeaveBack:()=>s.classList.remove('on')}));

  // domaines d'expertise
  $$('.exp .t').forEach(t=>gsap.from(t,{xPercent:-8,opacity:0,duration:1.1,ease:'expo.out',scrollTrigger:{trigger:t,start:'top 94%',once:true}}));

  // images : volet diagonal façon chevron
  $$('.feat, .g').forEach(g=>gsap.from(g,{clipPath:'polygon(0 0,0 0,0 100%,0 100%)',duration:1.2,ease:'expo.inOut',scrollTrigger:{trigger:g,start:'top 94%',once:true}}));

  // parallaxe
  $$('[data-parallax]').forEach(el=>gsap.fromTo(el,{yPercent:-(+el.dataset.parallax||10)},{yPercent:+el.dataset.parallax||10,ease:'none',scrollTrigger:{trigger:el.parentElement,start:'top bottom',end:'bottom top',scrub:true}}));
  $$('.big-chev').forEach(c=>gsap.fromTo(c,{xPercent:30,rotate:-6},{xPercent:-10,rotate:0,ease:'none',scrollTrigger:{trigger:c.parentElement,start:'top bottom',end:'bottom top',scrub:true}}));
  $$('.band li').forEach((li,i)=>gsap.from(li,{x:40,opacity:0,duration:.9,delay:i*.08,ease:'expo.out',scrollTrigger:{trigger:li,start:'top 92%',once:true}}));

  // équipe, métiers
  $$('.team,.trades').forEach(g=>gsap.from(g.children,{y:50,opacity:0,stagger:.06,duration:1,ease:'expo.out',scrollTrigger:{trigger:g,start:'top 86%',once:true}}));

  // pied de page : le slogan s'élève
  gsap.from('.foot-big span',{yPercent:100,opacity:0,stagger:.12,duration:1.3,ease:'expo.out',scrollTrigger:{trigger:'footer',start:'top 85%',once:true}});

  addEventListener('load',()=>ScrollTrigger.refresh());
})();
