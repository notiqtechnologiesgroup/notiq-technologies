
// Notiq — nav toggle + gentle reveals + sticky CTA.
// GA4 lead tracking: email clicks and successful contact-form submissions.
(function(){
  function track(eventName,params){
    if(typeof window.gtag!=='function')return;
    var payload=params||{};
    payload.page_location=window.location.href;
    payload.page_title=document.title;
    payload.transport_type='beacon';
    window.gtag('event',eventName,payload);
  }
  window.NOTIQ_TRACK=track;
  document.addEventListener('click',function(e){
    var link=e.target&&e.target.closest?e.target.closest('a[href^="mailto:"]'):null;
    if(!link)return;
    track('email_click',{
      link_url:link.getAttribute('href')||'',
      link_text:(link.textContent||'').trim().replace(/\s+/g,' ').slice(0,120),
      cta_location:link.closest('footer')?'footer':(link.closest('header')?'header':'page')
    });
  });
})();
(function(){
  var burger=document.querySelector('.burger'),nav=document.querySelector('.menu-panel')||document.querySelector('.nav nav');
  function setMenuState(open){
    if(!burger)return;
    burger.setAttribute('aria-expanded',open?'true':'false');
    burger.setAttribute('aria-label',open?'Close menu':'Open menu');
  }
  function closeMenu(returnFocus){
    if(!nav||!nav.classList.contains('open'))return;
    nav.classList.remove('open');
    setMenuState(false);
    if(returnFocus&&burger)burger.focus();
  }
  if(burger&&nav){
    setMenuState(false);
    burger.addEventListener('click',function(){
      setMenuState(nav.classList.toggle('open'));
    });
    nav.addEventListener('click',function(e){if(e.target.closest('a'))closeMenu(false);});
    document.addEventListener('click',function(e){
      if(nav.classList.contains('open')&&!e.target.closest('.nav'))closeMenu(false);
    });
    document.addEventListener('keydown',function(e){
      if(e.key==='Escape'&&nav.classList.contains('open'))closeMenu(true);
    });
    // Menu sirf responsive hai: desktop width par panel band kar do.
    window.addEventListener('resize',function(){
      if(window.innerWidth>1180)closeMenu(false);
    });
  }

  // Navbar: deepen shadow/background on scroll only — size stays stable (rAF-throttled).
  var header=document.querySelector('header'),ticking=false;
  function navScroll(){
    var y=window.scrollY||0;
    if(header)header.classList.toggle('scrolled',y>24);
    ticking=false;
  }
  window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(navScroll);}},{passive:true});
  window.addEventListener('resize',navScroll);navScroll();
  var els=document.querySelectorAll('.reveal');
  var reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function revealFallback(){
    if(!('IntersectionObserver' in window)||reduced){
      els.forEach(function(el){el.classList.add('in')});
    }else{
      var io=new IntersectionObserver(function(entries){
        entries.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}});
      },{threshold:.08,rootMargin:'0px 0px -8% 0px'});
      els.forEach(function(el){io.observe(el)});
    }
  }

  // Premium GSAP motion (homepage). Transform/opacity only, once-only
  // ScrollTriggers, and a complete fallback if the CDN is unavailable.
  // Reduced-motion users get final states immediately: no timeline,
  // no marquee movement, no counters, no magnetic pull.
  if(reduced||!window.gsap||!window.ScrollTrigger||!document.querySelector('.hero')){
    revealFallback();
  }else{
    var gsap=window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);
    document.documentElement.classList.add('gsap-on');
    gsap.defaults({ease:'power3.out'});

    // Hero timeline: proof -> headline -> lead -> actions -> dashboard.
    var heroDash=document.querySelector('.hero .dash');
    var heroTl=gsap.timeline({defaults:{ease:'power3.out'}});
    heroTl
      .from('.hero .proof-pill',{autoAlpha:0,y:14,duration:.55})
      .from('.hero h1',{autoAlpha:0,y:34,duration:.85},'-=.32')
      .from('.hero .lead',{autoAlpha:0,y:24,duration:.7},'-=.52')
      .from('.hero .cta-row > *',{autoAlpha:0,y:18,duration:.55,stagger:.08},'-=.42')
      .from('.hero .hero-meta, .hero .svc-strip',{autoAlpha:0,y:12,duration:.5,stagger:.08},'-=.34');
    if(heroDash){
      heroTl.fromTo(heroDash,{autoAlpha:0,y:44,scale:.985},{autoAlpha:1,y:0,scale:1,duration:.95,onComplete:function(){heroDash.classList.add('in');}},'-=.28');
      // Gentle depth while leaving the hero; scrubbed transform only.
      gsap.to(heroDash,{y:-18,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.6}});
    }

    // Scroll reveals in small staggers instead of one-by-one pops.
    var revealTargets=Array.prototype.filter.call(els,function(el){return el!==heroDash;});
    gsap.set(revealTargets,{autoAlpha:0,y:28});
    window.ScrollTrigger.batch(revealTargets,{
      start:'top 88%',
      once:true,
      onEnter:function(batch){
        gsap.to(batch,{autoAlpha:1,y:0,duration:.75,stagger:.09,overwrite:true,
          onComplete:function(){batch.forEach(function(el){el.classList.add('in');gsap.set(el,{clearProps:'transform,opacity,visibility'});});}});
      }
    });
    // Section eyebrows/headings get a quieter, separate entrance.
    gsap.utils.toArray('main section:not(.hero) .eyebrow, main section:not(.hero) h2').forEach(function(el){
      gsap.from(el,{autoAlpha:0,y:20,duration:.7,scrollTrigger:{trigger:el,start:'top 90%',once:true}});
    });

    // Dashboard charts draw with scale transforms; layout never changes.
    gsap.utils.toArray('.dash').forEach(function(dash){
      var bars=dash.querySelectorAll('.bars i');
      var fills=dash.querySelectorAll('.hbar .fill');
      if(bars.length){
        gsap.from(bars,{scaleY:0,duration:.8,stagger:.045,ease:'power3.out',
          scrollTrigger:{trigger:dash,start:'top 82%',once:true}});
      }
      if(fills.length){
        gsap.from(fills,{scaleX:0,duration:.85,stagger:.08,ease:'power3.out',
          scrollTrigger:{trigger:dash,start:'top 78%',once:true}});
      }
    });

    // Counters preserve each value's exact prefix, decimals and suffix
    // (343+, 08, $18,420, 142.5K, 6.2%, 4.2x). Final text is restored
    // exactly at completion; screen readers keep the original value via
    // aria-label while the visual number counts.
    function animateCounter(el){
      var finalText=el.textContent.trim();
      var match=finalText.match(/^([^0-9]*)([0-9][0-9,]*(?:\.[0-9]+)?)(.*)$/);
      if(!match)return;
      var prefix=match[1],raw=match[2],suffix=match[3];
      var target=parseFloat(raw.replace(/,/g,''));
      var decimals=(raw.split('.')[1]||'').length;
      var padded=raw.length>1&&raw.charAt(0)==='0'&&raw.indexOf('.')===-1;
      var grouped=raw.indexOf(',')>-1;
      var state={value:0};
      el.setAttribute('aria-label',finalText);
      gsap.to(state,{value:target,duration:1.45,ease:'power2.out',
        scrollTrigger:{trigger:el,start:'top 90%',once:true},
        onUpdate:function(){
          var text=state.value.toFixed(decimals);
          if(grouped)text=Number(text).toLocaleString('en-US',{minimumFractionDigits:decimals,maximumFractionDigits:decimals});
          if(padded)text=text.padStart(raw.length,'0');
          el.textContent=prefix+text+suffix;
        },
        onComplete:function(){el.textContent=finalText;}
      });
    }
    document.querySelectorAll('.stat b, .kpi b').forEach(animateCounter);

    // Magnetic primary CTAs on precise pointers only. Touch, keyboard and
    // reduced-motion users are untouched; pull is capped at a few pixels.
    if(window.matchMedia('(hover:hover) and (pointer:fine)').matches){
      document.querySelectorAll('.hero .btn, .final .btn').forEach(function(btn){
        var xTo=gsap.quickTo(btn,'x',{duration:.35,ease:'power3.out'});
        var yTo=gsap.quickTo(btn,'y',{duration:.35,ease:'power3.out'});
        btn.addEventListener('pointermove',function(e){
          var r=btn.getBoundingClientRect();
          xTo(gsap.utils.clamp(-6,6,(e.clientX-(r.left+r.width/2))*.16));
          yTo(gsap.utils.clamp(-4,4,(e.clientY-(r.top+r.height/2))*.22));
        });
        btn.addEventListener('pointerleave',function(){
          gsap.to(btn,{x:0,y:0,duration:.65,ease:'elastic.out(1,.45)',overwrite:'auto'});
        });
      });
    }

    // Founder portrait depth, transform-only and desktop-safe.
    var founder=document.querySelector('.founder-img');
    if(founder){
      gsap.fromTo(founder,{y:18},{y:-18,ease:'none',
        scrollTrigger:{trigger:founder,start:'top bottom',end:'bottom top',scrub:.7}});
    }
  }


  // Marquees autoplay on screen (owner rule, incl. reduced motion);
  // pause only while off-screen or the tab is hidden, to save GPU.
  var marquees=document.querySelectorAll('.collab-marquee,.nqrev-viewport');
  function syncMarquees(){
    marquees.forEach(function(m){
      m.classList.toggle('is-offscreen',document.hidden||m.dataset.inView==='0');
    });
  }
  if(marquees.length&&'IntersectionObserver' in window){
    var mo=new IntersectionObserver(function(entries){
      entries.forEach(function(en){en.target.dataset.inView=en.isIntersecting?'1':'0';});
      syncMarquees();
    },{rootMargin:'120px 0px'});
    marquees.forEach(function(m){m.dataset.inView='1';mo.observe(m);});
    document.addEventListener('visibilitychange',syncMarquees);
  }

  // One primary action per viewport: hide the mobile sticky CTA whenever
  // an in-page primary button, the final CTA, or the footer is visible.
  var sticky=document.querySelector('.sticky-cta');
  var foot=document.querySelector('footer'),final=document.querySelector('.final');
  var primaryButtons=Array.prototype.slice.call(document.querySelectorAll('.btn-primary'));
  if(sticky&&'IntersectionObserver' in window){
    var visible=new Set();
    var so=new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting)visible.add(en.target);else visible.delete(en.target);
      });
      sticky.classList.toggle('hide',visible.size>0);
    },{threshold:.12});
    primaryButtons.forEach(function(btn){so.observe(btn);});
    if(final)so.observe(final);
    if(foot)so.observe(foot);
  }
})();

document.addEventListener('click',e=>{const t=e.target.closest('.btn,.nav nav a,.burger,.sticky-cta a');if(!t||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const r=t.getBoundingClientRect(),s=document.createElement('span');s.className='ripple';const d=Math.max(r.width,r.height);s.style.width=s.style.height=d+'px';s.style.left=(e.clientX-r.left-d/2)+'px';s.style.top=(e.clientY-r.top-d/2)+'px';t.appendChild(s);setTimeout(()=>s.remove(),550);});

// Services mega menu: hover/focus on desktop, accordion toggle on mobile.
(function(){
  var item=document.querySelector('.has-mega'),toggle=document.querySelector('.mega-toggle');
  if(!item||!toggle)return;
  function setOpen(open){
    item.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',open?'true':'false');
    toggle.setAttribute('aria-label',open?'Close services menu':'Open services menu');
  }
  toggle.addEventListener('click',function(e){e.stopPropagation();setOpen(!item.classList.contains('open'));});
  item.addEventListener('mouseenter',function(){if(window.innerWidth>1180)setOpen(true);});
  item.addEventListener('mouseleave',function(){if(window.innerWidth>1180&&!item.contains(document.activeElement))setOpen(false);});
  item.addEventListener('focusin',function(){if(window.innerWidth>1180)setOpen(true);});
  item.addEventListener('focusout',function(){setTimeout(function(){if(window.innerWidth>1180&&!item.contains(document.activeElement))setOpen(false);},0);});
  document.addEventListener('click',function(e){if(!item.contains(e.target))setOpen(false);});
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&item.classList.contains('open')){setOpen(false);toggle.focus();}
  });
  window.addEventListener('resize',function(){setOpen(false);});
})();

/* Trending motion automation: spotlight + tilt cards, gentle parallax and
   services marquee. Existing systems already provide GSAP reveal stagger,
   counters, magnetic CTAs and founder parallax.
   Everything here is transform/opacity based and reduced-motion safe. */
(function(){
  var reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer=window.matchMedia('(hover:hover) and (pointer:fine)').matches;

  document.querySelectorAll('.pillar,.svc-row,.dash,.step').forEach(function(card){
    card.classList.add('spotlight-card','tilt-card');
    if(reducedMotion||!finePointer)return;
    card.addEventListener('pointermove',function(e){
      var r=card.getBoundingClientRect();
      var x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      card.style.setProperty('--spot-x',(x*100)+'%');
      card.style.setProperty('--spot-y',(y*100)+'%');
      card.classList.add('is-tilting');
      card.style.setProperty('--tilt-x',((.5-y)*4).toFixed(2)+'deg');
      card.style.setProperty('--tilt-y',((x-.5)*5).toFixed(2)+'deg');
    });
    card.addEventListener('pointerleave',function(){
      card.classList.remove('is-tilting');
      card.style.setProperty('--tilt-x','0deg');
      card.style.setProperty('--tilt-y','0deg');
    });
  });

  if(reducedMotion)return;
  var media=Array.prototype.slice.call(document.querySelectorAll('.pillar-photo,.photo-wide,.final-photo'));
  media.forEach(function(el){el.classList.add('parallax-media');});
  var ticking=false;
  function parallax(){
    var vh=window.innerHeight||1;
    media.forEach(function(el){
      var r=el.getBoundingClientRect();
      if(r.bottom<0||r.top>vh)return;
      var progress=((r.top+r.height/2)-vh/2)/vh;
      var y=Math.max(-18,Math.min(18,progress*-24));
      el.style.setProperty('--parallax-y',y.toFixed(1)+'px');
    });
    ticking=false;
  }
  window.addEventListener('scroll',function(){
    if(!ticking){ticking=true;window.requestAnimationFrame(parallax);}
  },{passive:true});
  window.addEventListener('resize',parallax);
  parallax();
})();


/* FAQ accordion: one answer open at a time with a smooth height transition.
   Native <details> remains the no-JS fallback; reduced-motion users get an
   instant toggle. The first answer is open in the HTML (Prypco pattern). */
(function(){
  var faq=document.querySelector('[data-faq-accordion]');
  if(!faq)return;
  var items=Array.prototype.slice.call(faq.querySelectorAll('.faq-item'));
  var reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function finish(item){
    item.classList.remove('is-animating');
    item.style.height='';
    item.style.overflow='';
    if(item._faqAnimation){item._faqAnimation.cancel();item._faqAnimation=null;}
  }

  function closeItem(item,animate){
    if(!item.open)return;
    if(!animate||reducedMotion||!item.animate){finish(item);item.open=false;return;}
    var start=item.offsetHeight;
    var summary=item.querySelector('summary');
    var end=summary?summary.offsetHeight:start;
    finish(item);
    item.classList.add('is-animating');
    item.style.overflow='hidden';
    item._faqAnimation=item.animate(
      [{height:start+'px'},{height:end+'px'}],
      {duration:340,easing:'cubic-bezier(.2,0,0,1)',fill:'forwards'}
    );
    item._faqAnimation.onfinish=function(){item.open=false;finish(item);};
    item._faqAnimation.oncancel=function(){finish(item);};
  }

  function openItem(item){
    items.forEach(function(other){if(other!==item)closeItem(other,true);});
    if(item.open)return;
    if(reducedMotion||!item.animate){item.open=true;return;}
    var summary=item.querySelector('summary');
    var start=summary?summary.offsetHeight:item.offsetHeight;
    item.open=true;
    var end=item.scrollHeight;
    finish(item);
    item.classList.add('is-animating');
    item.style.overflow='hidden';
    item._faqAnimation=item.animate(
      [{height:start+'px'},{height:end+'px'}],
      {duration:420,easing:'cubic-bezier(.2,0,0,1)',fill:'forwards'}
    );
    item._faqAnimation.onfinish=function(){finish(item);};
    item._faqAnimation.oncancel=function(){finish(item);};
  }

  items.forEach(function(item){
    var summary=item.querySelector('summary');
    if(!summary)return;
    summary.addEventListener('click',function(event){
      event.preventDefault();
      if(item.open)closeItem(item,true);
      else openItem(item);
    });
  });
})();

/* Endpoint-ready forms (contact + newsletter).
   Contact is connected through Web3Forms for notiqtechnologies@gmail.com;
   its access key is public by design and only routes mail to that inbox.
   Newsletter is connected through the Brevo signup form (native POST in
   a new tab, where Brevo shows the confirmation). Double opt-in still
   needs Brevo phone verification before it can be enabled. There is no
   fake success state: contact success shows only after Web3Forms
   confirms acceptance, and errors keep the visitor's details in place. */
window.NOTIQ_FORM_CONFIG={
  contact:{provider:'web3forms',endpoint:'https://api.web3forms.com/submit',accessKey:'217999ff-fbdb-4839-a9e9-ec4b3cdbbee8'},
  newsletter:{provider:'brevo',endpoint:'https://062a355e.sibforms.com/serve/MUIFAJwiekWc6ill_MZAVHwqLTFS0PJT_3WZv2ONy8Sgl2028cPGn7nAVKlUO2kUWjm4VB4lm7MadHBXCQQX0SBhVzZyNTE6u84-v4j9XIz-k3vve9yRPyNw9t4bAOxZKqj0UG9eZ0LLPhNSUi4vJb4z-ue-lo6WyZUu_jEDfPF3ovqNuuo0K6NraAHtsEglT5HEy5zUm7uYxNhJRg=='}
};
(function(){
  var forms=document.querySelectorAll('[data-endpoint-form]');
  if(!forms.length)return;
  var emailRe=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setStatus(form,type,message){
    var box=form.querySelector('[data-form-status]')
      ||(form.parentElement?form.parentElement.querySelector('[data-form-status]'):null);
    if(!box)return;
    box.hidden=false;
    box.className='form-status is-'+type+(form.getAttribute('data-endpoint-form')==='newsletter'&&type!=='error'?' sr-only':'');
    box.setAttribute('role',type==='error'?'alert':'status');
    box.textContent=message;
  }
  function markInvalid(field,invalid){
    if(!field)return;
    if(invalid)field.setAttribute('aria-invalid','true');else field.removeAttribute('aria-invalid');
  }
  function validate(form,kind){
    var firstBad=null;
    function check(field,ok,message){
      markInvalid(field,!ok);
      if(!ok&&!firstBad)firstBad={field:field,message:message};
      return ok;
    }
    if(kind==='newsletter'){
      var email=form.querySelector('[name="EMAIL"],[name="email"]');
      check(email,!!email&&emailRe.test(email.value.trim()),'Please enter a valid email address.');
    }else{
      var name=form.querySelector('[name="name"]');
      var contact=form.querySelector('[name="contact"]');
      var goal=form.querySelector('[name="goal"]');
      check(name,!!name&&name.value.trim().length>=2,'Please enter your name.');
      var c=contact?contact.value.trim():'';
      var digits=c.replace(/\D/g,'').length;
      var contactOk=emailRe.test(c)||(digits>=7&&digits<=15);
      check(contact,contactOk,'Please enter a valid email address or WhatsApp number.');
      check(goal,!!goal&&goal.value.trim().length>=10,'Please add a line or two about your growth challenge (at least 10 characters).');
    }
    if(firstBad){
      setStatus(form,'error',firstBad.message);
      if(firstBad.field)firstBad.field.focus();
      return false;
    }
    return true;
  }
  function providerMessage(data){
    if(!data||typeof data!=='object')return '';
    var raw=data.message||data.error||'';
    if(Array.isArray(data.errors)&&data.errors.length)raw=data.errors[0].message||raw;
    return String(raw).replace(/<[^>]*>/g,'').trim();
  }
  function buildPayload(form,kind,cfg){
    var data=new FormData();
    if(kind==='newsletter'){
      var email=form.querySelector('[name="EMAIL"],[name="email"]').value.trim();
      if(cfg.provider==='brevo'){
        data.append('EMAIL',email);
        data.append('email_address_check','');
        data.append('locale','en');
      }else{
        data.append('email',email);
        data.append('embed','1');
      }
      return data;
    }
    var name=form.querySelector('[name="name"]').value.trim();
    var contact=form.querySelector('[name="contact"]').value.trim();
    var goal=form.querySelector('[name="goal"]').value.trim();
    var interests=Array.prototype.map.call(
      form.querySelectorAll('input[name="interest"]:checked'),
      function(i){return i.value;}
    ).join(', ')||'General growth discussion';
    data.append('access_key',cfg.accessKey);
    data.append('subject','Growth enquiry — '+name);
    data.append('from_name','Notiq Technologies website');
    data.append('name',name);
    data.append('contact',contact);
    if(emailRe.test(contact))data.append('replyto',contact);
    data.append('interested_in',interests);
    data.append('message',goal);
    data.append('botcheck','');
    return data;
  }

  Array.prototype.forEach.call(forms,function(form){
    var kind=form.getAttribute('data-endpoint-form');
    form.addEventListener('input',function(e){
      if(e.target&&e.target.setAttribute)markInvalid(e.target,false);
      var box=form.querySelector('[data-form-status]');
      if(box&&box.className.indexOf('is-error')!==-1){box.textContent='';box.className='form-status'+(kind==='newsletter'?' sr-only':'');box.setAttribute('role','status');}
    });
    form.addEventListener('submit',function(e){
      if(kind==='newsletter'){
        /* Native Brevo POST in a new tab: visible confirmation with no
           fetch/CORS/JS dependency. JS only adds instant status text. */
        if(form.getAttribute('data-submitting')==='true'){e.preventDefault();return;}
        if(!validate(form,kind)){e.preventDefault();return;}
        var nlEmail=form.querySelector('[name="EMAIL"],[name="email"]');
        if(nlEmail)nlEmail.value=nlEmail.value.trim();
        var hp=form.querySelector('[name="email_address_check"]');
        if(hp&&hp.value){e.preventDefault();setStatus(form,'error','Something looks automated in that submission, so it was not sent. Please try again.');return;}
        form.setAttribute('data-submitting','true');
        form.setAttribute('aria-busy','true');
        setStatus(form,'pending','Opening confirmation in a new tab…');
        var nlButton=form.querySelector('[type="submit"]');
        var nlLabel=nlButton?nlButton.querySelector('.btn-label'):null;
        if(nlLabel)nlLabel.textContent='Opening…';
        setTimeout(function(){form.removeAttribute('data-submitting');form.removeAttribute('aria-busy');if(nlLabel)nlLabel.textContent='Subscribe';},3000);
        return;
      }
      e.preventDefault();
      if(!validate(form,kind))return;
      var honeypot=form.querySelector('[name="botcheck"],[name="hp_website"],[name="email_address_check"]');
      if(honeypot&&((honeypot.type==='checkbox'&&honeypot.checked)||(honeypot.type!=='checkbox'&&honeypot.value))){
        setStatus(form,'error','Something looks automated in that submission, so it was not sent. Please try again.');
        return;
      }
      var cfg=(window.NOTIQ_FORM_CONFIG||{})[kind]||{};
      var configured=cfg.endpoint&&(kind!=='contact'||cfg.accessKey);
      if(!configured){
        setStatus(form,'error',kind==='newsletter'
          ?'Online signup is not connected yet, so nothing was sent. Please email notiqtechnologies@gmail.com and we will add you manually.'
          :'The online form is not connected yet, so your enquiry was not sent. Please use WhatsApp or email notiqtechnologies@gmail.com instead.');
        return;
      }
      var button=form.querySelector('[type="submit"]');
      var label=button?button.querySelector('.btn-label'):null;
      var originalLabel=label?label.textContent:'';
      if(button)button.disabled=true;
      form.setAttribute('aria-busy','true');
      if(label)label.textContent=kind==='newsletter'?'Subscribing…':'Sending…';
      setStatus(form,'pending',kind==='newsletter'?'Sending your signup…':'Sending your enquiry…');

      var url=cfg.endpoint;
      if(kind==='newsletter'&&cfg.provider==='brevo'&&url.indexOf('isAjax=')===-1){
        url+=(url.indexOf('?')===-1?'?':'&')+'isAjax=1';
      }
      var controller=('AbortController' in window)?new AbortController():null;
      var timer=controller?setTimeout(function(){controller.abort();},15000):null;
      var succeeded=false;
      fetch(url,{
        method:'POST',
        body:buildPayload(form,kind,cfg),
        headers:{'Accept':'application/json'},
        signal:controller?controller.signal:undefined
      }).then(function(response){
        return response.text().then(function(text){
          var data=null;
          try{data=text?JSON.parse(text):null;}catch(_err){data=null;}
          var rejected=data&&(data.success===false||data.error||(Array.isArray(data.errors)&&data.errors.length));
          if(!response.ok||rejected){
            throw new Error(providerMessage(data)||('Request failed ('+response.status+')'));
          }
          return data;
        });
      }).then(function(){
        succeeded=true;
        if(kind==='contact'&&typeof window.NOTIQ_TRACK==='function'){
          window.NOTIQ_TRACK('form_submit',{
            form_id:form.id||'contact-form',
            form_name:'contact',
            form_destination:cfg.endpoint||''
          });
        }
        form.reset();
        if(label)label.textContent=kind==='newsletter'?'Subscribed ✓':'Sent ✓';
        setStatus(form,'success',kind==='newsletter'
          ?'You are subscribed — welcome to Growth Notes for Founders. Your first issue will land in your inbox soon.'
          :'Thank you — your enquiry has been sent. We will reply within one working day.');
      }).catch(function(error){
        var why=(error&&error.name==='AbortError')?'the request timed out':(error&&error.message?error.message:'network error');
        setStatus(form,'error','Sorry, that did not go through ('+why+'). Your details are still here — please try again, or reach us on WhatsApp or at notiqtechnologies@gmail.com.');
      }).finally(function(){
        if(timer)clearTimeout(timer);
        if(button)button.disabled=false;
        form.removeAttribute('aria-busy');
        if(label){
          if(succeeded)setTimeout(function(){label.textContent=originalLabel;},4000);
          else label.textContent=originalLabel;
        }
      });
    });
  });
})();

/* Services carousel — rebuilt clean (12 Dec 2026).
   Native scroll-snap viewport: touch swipe is the browser's own,
   mouse drag adjusts scrollLeft, buttons/dots/autoplay scroll to
   card positions and loop at both ends. No transform track and no
   clones, so cards can never be translated out of view. In-card
   arrows stay ordinary links; only a genuine drag suppresses the
   click that follows it. */
(function(){
  var root=document.querySelector('[data-nq2-svc]');
  if(!root)return;
  var viewport=root.querySelector('[data-nq2-viewport]');
  var prev=root.querySelector('[data-nq2-prev]');
  var next=root.querySelector('[data-nq2-next]');
  var dots=Array.prototype.slice.call(root.querySelectorAll('[data-nq2-dot]'));
  var cards=Array.prototype.slice.call(viewport.querySelectorAll('.nq2-card'));
  var total=cards.length;
  if(!viewport||!prev||!next||total<2||dots.length!==total)return;

  var index=0, hoverPaused=false, focusPaused=false, inView=true;
  var dragging=false, dragMoved=false, suppressClickUntil=0, syncUntil=0;
  var autoplayTimer=null;

  function step(){return cards[0].offsetWidth+16;}
  function maxScroll(){return viewport.scrollWidth-viewport.clientWidth;}
  /* Last reachable scroll position: on desktop 4 cards are visible,
     so positions 5-8 clamp to the same end scroll. Navigation must
     wrap from that end position instead of stalling there. */
  function maxIndex(){return Math.max(0,Math.min(total-1,Math.round(maxScroll()/step())));}
  function setActive(i){
    index=((i%total)+total)%total;
    dots.forEach(function(dot,j){
      var on=j===index;
      dot.classList.toggle('is-active',on);
      if(on){dot.setAttribute('aria-current','true');}else{dot.removeAttribute('aria-current');}
    });
  }
  function goTo(i,smooth){
    setActive(i);
    syncUntil=Date.now()+700;
    viewport.scrollTo({left:Math.min(index*step(),maxScroll()),
      behavior:smooth===false?'auto':'smooth'});
    restartAutoplay();
  }
  function move(dir){
    var maxI=maxIndex();
    if(dir>0){goTo(index>=maxI?0:index+1);}
    else{goTo(index<=0?maxI:(index>maxI?maxI-1:index-1));}
  }

  prev.addEventListener('click',function(){move(-1);});
  next.addEventListener('click',function(){move(1);});
  dots.forEach(function(dot,i){
    dot.addEventListener('click',function(){goTo(i);});
  });
  root.addEventListener('keydown',function(e){
    if(e.key==='ArrowLeft'){e.preventDefault();move(-1);}
    else if(e.key==='ArrowRight'){e.preventDefault();move(1);}
    else if(e.key==='Home'){e.preventDefault();goTo(0);}
    else if(e.key==='End'){e.preventDefault();goTo(maxIndex());}
  });

  var scrollFrame=null;
  viewport.addEventListener('scroll',function(){
    if(dragging||Date.now()<syncUntil||scrollFrame)return;
    scrollFrame=window.requestAnimationFrame(function(){
      scrollFrame=null;
      setActive(Math.min(maxIndex(),Math.round(viewport.scrollLeft/step())));
    });
  },{passive:true});

  /* Mouse drag to scroll. Touch uses native swipe scrolling. */
  var startX=0,startScroll=0;
  viewport.addEventListener('pointerdown',function(e){
    if(e.pointerType!=='mouse'||e.button!==0)return;
    dragging=true;dragMoved=false;
    startX=e.clientX;startScroll=viewport.scrollLeft;
    root.classList.add('is-dragging');
    stopAutoplay();
  });
  window.addEventListener('pointermove',function(e){
    if(!dragging)return;
    var dx=e.clientX-startX;
    if(Math.abs(dx)>4)dragMoved=true;
    if(dragMoved)viewport.scrollLeft=startScroll-dx;
  });
  function endDrag(){
    if(!dragging)return;
    dragging=false;
    root.classList.remove('is-dragging');
    if(dragMoved){
      suppressClickUntil=Date.now()+350;
      goTo(Math.min(maxIndex(),Math.round(viewport.scrollLeft/step())));
    }else{
      restartAutoplay();
    }
    dragMoved=false;
  }
  window.addEventListener('pointerup',endDrag);
  window.addEventListener('pointercancel',endDrag);
  viewport.addEventListener('dragstart',function(e){e.preventDefault();});
  viewport.addEventListener('pointerdown',function(e){
    if(e.pointerType!=='mouse')stopAutoplay();
  },{passive:true});
  viewport.addEventListener('pointerup',function(e){
    if(e.pointerType!=='mouse')restartAutoplay();
  },{passive:true});
  viewport.addEventListener('pointercancel',function(e){
    if(e.pointerType!=='mouse')restartAutoplay();
  },{passive:true});
  document.addEventListener('click',function(e){
    if(Date.now()<suppressClickUntil&&viewport.contains(e.target)){
      suppressClickUntil=0;
      e.preventDefault();e.stopPropagation();
    }
  },true);

  function stopAutoplay(){
    if(autoplayTimer){window.clearInterval(autoplayTimer);autoplayTimer=null;}
  }
  function startAutoplay(){
    stopAutoplay();
    autoplayTimer=window.setInterval(function(){
      if(document.hidden||!inView||hoverPaused||focusPaused||dragging)return;
      move(1);
    },4500);
  }
  function restartAutoplay(){startAutoplay();}
  root.addEventListener('pointerenter',function(){hoverPaused=true;});
  root.addEventListener('pointerleave',function(){hoverPaused=false;});
  /* Only keyboard focus pauses autoplay; a mouse click on Next must
     not stop the carousel forever (Claude Fix 2). */
  root.addEventListener('focusin',function(e){
    focusPaused=!!(e.target.matches&&e.target.matches(':focus-visible'));
  });
  root.addEventListener('focusout',function(){
    window.setTimeout(function(){
      focusPaused=root.contains(document.activeElement)&&
        document.activeElement.matches(':focus-visible');
    },0);
  });
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(entries){
      inView=!!(entries[0]&&entries[0].isIntersecting);
    },{threshold:.15}).observe(root);
  }
  var resizeFrame=null;
  window.addEventListener('resize',function(){
    if(resizeFrame)window.cancelAnimationFrame(resizeFrame);
    resizeFrame=window.requestAnimationFrame(function(){
      resizeFrame=null;
      viewport.scrollLeft=Math.min(index*step(),maxScroll());
    });
  },{passive:true});

  setActive(0);
  startAutoplay();
})();

