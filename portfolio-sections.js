import {initSpotlightCard} from './spotlight-card.js?v=20261126-1';

const copy={
  pt:{
    statement:'Crio experiências digitais onde design, tecnologia e criatividade se encontram.',
    servicesLabel:'SERVIÇOS',servicesEyebrow:'DA IDEIA À ENTREGA',servicesTitle:'Boas ideias.<br>Bem <em>construídas.</em>',
    servicesCopy:'Design, código e movimento. Três formas de dar vida a uma ideia, com atenção a cada detalhe.',
    webTitle:'Sites &<br>experiências',webCopy:'Interfaces com personalidade, navegação clara e movimento na medida certa. Feitas para funcionar bem em qualquer tela.',
    designTitle:'Design &<br>direção de arte',designCopy:'Uma linguagem visual que conecta identidade e interface. Da primeira referência a um sistema que faz sentido como um todo.',
    motionTitle:'Edição &<br>movimento',motionCopy:'Imagens que encontram ritmo. Edição e motion para transformar uma mensagem em uma história que prende o olhar.',
    serviceCta:'Vamos conversar',serviceNote:'Um projeto pode conectar as três áreas. A direção é sempre a sua ideia.',
    contactLabel:'CONTATO',availability:'Aberto a novos projetos',contactKicker:'A PRÓXIMA IDEIA PODE SER A SUA.',
    contactLine1:'Vamos dar forma',contactLine2:'à próxima ideia.',contactCopy:'Um site, uma identidade ou uma história em movimento. Me conta o que você tem em mente e a gente começa por aí.',
    contactPanel:'VAMOS CONVERSAR',contactOther:'Outros canais de contato',backToTop:'Voltar ao início',copy:'Copiar e-mail',copied:'E-mail copiado',copyFailed:'Não foi possível copiar. Use o link acima.',
    details:{web:['Sites responsivos','Interfaces','Interações'],design:['Identidade visual','UI / UX','Direção de arte'],motion:['Edição de vídeo','Motion design','Narrativa visual']}
  },
  en:{
    statement:'I build digital experiences where design, technology and creativity intersect.',
    servicesLabel:'SERVICES',servicesEyebrow:'FROM IDEA TO DELIVERY',servicesTitle:'Good ideas.<br>Well <em>crafted.</em>',
    servicesCopy:'Design, code and motion. Three ways to bring an idea to life, with care in every detail.',
    webTitle:'Websites &<br>experiences',webCopy:'Interfaces with personality, clear navigation and purposeful motion. Built to work beautifully on every screen.',
    designTitle:'Design &<br>art direction',designCopy:'A visual language that connects identity and interface. From the first reference to a system that works as a whole.',
    motionTitle:'Editing &<br>motion',motionCopy:'Images that find their rhythm. Editing and motion that turn a message into a story worth watching.',
    serviceCta:"Let's talk",serviceNote:'One project can connect all three disciplines. Your idea always sets the direction.',
    contactLabel:'CONTACT',availability:'Open to new projects',contactKicker:'THE NEXT IDEA COULD BE YOURS.',
    contactLine1:"Let's give shape",contactLine2:'to your next idea.',contactCopy:"A website, an identity or a story in motion. Tell me what you have in mind, and we'll take it from there.",
    contactPanel:"LET'S TALK",contactOther:'More ways to get in touch',backToTop:'Back to the top',copy:'Copy email',copied:'Email copied',copyFailed:'Could not copy. Use the email link above.',
    details:{web:['Responsive websites','Interfaces','Interactions'],design:['Visual identity','UI / UX','Art direction'],motion:['Video editing','Motion design','Visual storytelling']}
  }
};

export function initPortfolioSections({gsap,ScrollTrigger}){
  const interlude=document.querySelector('.interlude'),services=document.querySelector('.expertise'),contact=document.querySelector('.reachout');
  if(!interlude||!services||!contact)return;

  const abort=new AbortController(),{signal}=abort,media=gsap.matchMedia();
  const text=interlude.querySelector('[data-statement]'),cards=[...services.querySelectorAll('.expertise__card')];
  const spotlights=cards.map(initSpotlightCard),observers=[],animations=[];
  let statementTween,refreshFrame=0,copyTimer=0,formStatusTimer=0,copyState='copy',languageCode;

  const lang=()=>document.documentElement.lang==='en'?'en':'pt';

  function rebuildStatement(reduced){
    statementTween?.scrollTrigger?.kill();
    statementTween?.kill();
    text.replaceChildren();

    const sentence=copy[lang()].statement;
    text.setAttribute('aria-label',sentence);

    const words=sentence.split(' ').map((word,index)=>{
      if(index)text.append(document.createTextNode(' '));

      const clip=document.createElement('span'),span=document.createElement('span');
      clip.className='interlude__clip';
      clip.setAttribute('aria-hidden','true');
      span.className='interlude__word';
      span.textContent=word;
      span.style.setProperty('--reveal',reduced?'112%':'0%');

      if(['design','technology','creativity','tecnologia','criatividade'].includes(word.replace(/[,.]/g,'')))span.classList.add('is-accent');

      clip.append(span);
      text.append(clip);
      return span;
    });

    if(reduced){
      gsap.set(words,{'--reveal':'112%'});
      return;
    }

    statementTween=gsap.fromTo(words,{'--reveal':'0%'},{
      '--reveal':'112%',
      duration:1,
      stagger:.7,
      ease:'none',
      scrollTrigger:{
        trigger:text,
        start:'top 80%',
        end:'bottom 48%',
        scrub:.3,
        invalidateOnRefresh:true
      }
    });
  }

  function updateLanguage(){
    const locale=lang(),c=copy[locale];
    languageCode=locale;

    document.querySelectorAll('[data-section-text]').forEach(el=>{
      const value=c[el.dataset.sectionText];
      if(value!==undefined)el.innerHTML=value;
    });

    services.querySelectorAll('[data-service-details]').forEach(list=>{
      list.replaceChildren(...c.details[list.dataset.serviceDetails].map(value=>{
        const item=document.createElement('li');
        item.textContent=value;
        return item;
      }));
    });

    const copyEmailLabel=contact.querySelector('[data-copy-email-label]');
    if(copyEmailLabel)copyEmailLabel.textContent=c[copyState];

    rebuildStatement(matchMedia('(prefers-reduced-motion:reduce)').matches);
    cancelAnimationFrame(refreshFrame);
    refreshFrame=requestAnimationFrame(()=>ScrollTrigger.refresh());
  }

  function enterOnView(root,elements,reduced,make){
    if(reduced){
      gsap.set(elements,{autoAlpha:1,y:0,clearProps:'transform,clipPath'});
      return;
    }

    gsap.set(elements,{autoAlpha:0,y:26});

    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting))return;
      observer.disconnect();
      animations.push(make());
    },{threshold:.12});

    observer.observe(root);
    observers.push(observer);
  }

  document.addEventListener('portfolio-language-change',updateLanguage,{signal});
  updateLanguage();

  media.add({
    reduced:'(prefers-reduced-motion:reduce)',
    normal:'(prefers-reduced-motion:no-preference)'
  },ctx=>{
    const reduced=ctx.conditions.reduced;
    rebuildStatement(reduced);

    const serviceIntro=[
      services.querySelector('.expertise__title'),
      services.querySelector('.expertise__description')
    ];

    enterOnView(services,serviceIntro,reduced,()=>gsap.to(serviceIntro,{
      autoAlpha:1,y:0,duration:.9,stagger:.12,ease:'power3.out'
    }));

    cards.forEach(card=>{
      enterOnView(card,[card],reduced,()=>{
        const timeline=gsap.timeline().to(card,{
          autoAlpha:1,y:0,duration:.85,ease:'power3.out'
        });

        card.querySelectorAll('[data-service-stroke]').forEach(group=>{
          const shapes=group.matches('g')?[...group.children]:[group];

          shapes.forEach(shape=>{
            if(!shape.getTotalLength)return;
            const length=shape.getTotalLength();

            timeline.fromTo(shape,{
              strokeDasharray:length,
              strokeDashoffset:length
            },{
              strokeDashoffset:0,
              duration:1.1,
              ease:'power2.inOut'
            },.12);
          });
        });

        return timeline;
      });
    });

    return()=>{
      observers.splice(0).forEach(observer=>observer.disconnect());
      animations.splice(0).forEach(tween=>tween.kill());
    };
  });

  // CONTACT PANEL
  const panel=contact.querySelector('.reachout__panel');
  const ctaButton=contact.querySelector('.cssbuttons-io-button');
  const closePanelBtn=contact.querySelector('.reachout__close-panel');
  const messageCard=contact.querySelector('.reachout__message-card');

  // ==========================================
  // CONTACT AUDIO SYSTEM
  // ==========================================

  const contactSounds={
    typing:new Audio('assets/Audios/Escrita.ogg'),
    bubble:new Audio('assets/Audios/Balao.ogg'),
    sent:new Audio('assets/Audios/Enviado.ogg'),
    open: new Audio('assets/Audios/contatoabrir.ogg'),
    close: new Audio('assets/Audios/contatofechar.ogg')
  };

  contactSounds.typing.preload='auto';
  contactSounds.bubble.preload='auto';
  contactSounds.sent.preload='auto';

  contactSounds.typing.volume=0.35;
  contactSounds.bubble.volume=0.55;
  contactSounds.sent.volume=0.5;

  function playContactSound(sound){
    if(!sound)return;

    try{
      sound.currentTime=0;

      const playback=sound.play();

      if(playback&&typeof playback.catch==='function'){
        playback.catch(()=>{});
      }
    }catch(error){
      // Audio errors must never interrupt the contact form.
    }
  }

  // Typing sound limiter.
  let lastTypingSoundAt=0;

  function playTypingSound(){
    const now=performance.now();

    // Avoid excessively frequent typing sounds.
    if(now-lastTypingSoundAt<110)return;

    lastTypingSoundAt=now;
    playContactSound(contactSounds.typing);
  }

  const getCurrentTime=()=>{
    return new Intl.DateTimeFormat('pt-BR',{
      hour:'2-digit',
      minute:'2-digit',
      hour12:false
    }).format(new Date());
  };

  // Live clock beside the Dynamic Island.
  const statusTime=contact.querySelector('.reachout__status-time');

  const updateStatusTime=()=>{
    if(statusTime)statusTime.textContent=getCurrentTime();
  };

  updateStatusTime();
  const clockInterval=window.setInterval(updateStatusTime,1000);

  let panelEntrance=null;
  let sentBubbleAnimation=null;
  let contactMorph=null;
  let morphTimeline=null;

  window.__contactMorphDebug = () => ({
    contactMorph,
    pieces: contactMorph?.group?.pieces?.size,
    timelineActive: morphTimeline?.isActive(),
    panelOpen: panel?.classList.contains('is-open')
  });

  // ==========================================
  // EB ASSISTANT — GSAP SEQUENCE
  // ==========================================

  let assistantTimeline=null;
  let assistantLoaderTween=null;


function animateAssistant(){
  const assistant = contact.querySelector('.eb-assistant');
  if(!assistant) return;

  const user = assistant.querySelector('[data-chat-user]');
  const message = assistant.querySelector('[data-chat-assistant]');
  const thinking = assistant.querySelector('[data-chat-thinking]');
  const latticeDots = [...assistant.querySelectorAll('.eb-assistant__lattice span')];
  const response = assistant.querySelector('[data-chat-response]');
  const intro = response?.querySelector('p');
  const links = [...assistant.querySelectorAll('.eb-assistant__link')];
  const ending = assistant.querySelector('.eb-assistant__ending');

  const promptText = assistant.querySelector('[data-chat-prompt-text]');
  const sendButton = assistant.querySelector('[data-chat-send]');

  if(
    !user || !message || !thinking ||
    !latticeDots.length || !response || !intro ||
    !promptText || !sendButton
  ) return;

  // Interrompe qualquer sequência anterior.
  assistantTimeline?.kill();
  assistantLoaderTween?.kill();

  assistantTimeline = null;
  assistantLoaderTween = null;

  // Guarda os textos originais.
  if(!user.dataset.fullText){
    user.dataset.fullText = user.textContent.trim();
  }

  if(!intro.dataset.fullText){
    intro.dataset.fullText = intro.textContent.trim();
  }

  const userText = user.dataset.fullText;
  const fullResponse = intro.dataset.fullText;

  const reduced = matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  // Estado inicial.
  user.textContent = '';
  promptText.textContent = '';
  intro.textContent = '';

  if(reduced){
    user.textContent = userText;
    intro.textContent = fullResponse;

    gsap.set([user,message,...links,ending].filter(Boolean),{
      autoAlpha:1,
      x:0,
      y:0
    });

    gsap.set(thinking,{display:'none',autoAlpha:0});
    gsap.set(response,{display:'block',autoAlpha:1});
    gsap.set(promptText,{autoAlpha:0});

    return;
  }

  gsap.set(user,{
    autoAlpha:0,
    y:12
  });

  gsap.set(message,{
    autoAlpha:0,
    y:12
  });

  gsap.set(thinking,{
    display:'none',
    autoAlpha:0
  });

  gsap.set(response,{
    display:'block',
    autoAlpha:0
  });

  gsap.set(promptText,{
    autoAlpha:1,
    y:0
  });

  gsap.set(sendButton,{
    scale:1,
    rotation:0,
    transformOrigin:'center'
  });

  gsap.set(latticeDots,{
    scale:.55,
    opacity:.25,
    transformOrigin:'center'
  });

  gsap.set(links,{
    autoAlpha:0,
    y:9
  });

  if(ending){
    gsap.set(ending,{
      autoAlpha:0,
      y:7
    });
  }

  // Sequência principal.
  assistantTimeline = gsap.timeline();

  // 1. A mensagem começa a ser digitada na Prompt Bar.
  const promptProgress = {value:0};

  assistantTimeline
    .to({},{
      duration:.45
    })

    .to(promptProgress,{
      value:userText.length,
      duration:Math.max(1.5,userText.length*.055),
      ease:'none',

      onUpdate:()=>{
        const count = Math.floor(promptProgress.value);

        promptText.textContent = userText.slice(0,count);

        playTypingSound();
      }
    })

    // 2. O botão de envio é pressionado.
    .to(sendButton,{
      scale:.82,
      rotation:-8,
      duration:.12,
      ease:'power2.in'
    })

    .call(()=>{
      playContactSound(contactSounds.sent);
    })

    .to(sendButton,{
      scale:1,
      rotation:0,
      duration:.25,
      ease:'back.out(2)'
    })

    // 3. A mensagem sai da Prompt Bar.
    .to(promptText,{
      y:-9,
      autoAlpha:0,
      duration:.22,
      ease:'power2.in'
    })

.call(()=>{
  user.textContent = userText;
  promptText.textContent = 'Ask anything...';

  gsap.set(promptText,{
    y:0,
    autoAlpha:.55
  });

  const userChars = splitAssistantText(user,userText);

  gsap.set(userChars,{
    y:16,
    opacity:0,
    filter:'blur(4px)'
  });

  user.dataset.splitReady = 'true';
})

.to(user,{
  autoAlpha:1,
  y:0,
  duration:.2
})

.fromTo(
  user.querySelectorAll('.eb-assistant__split-char'),
  {
    y:16,
    opacity:0,
    filter:'blur(4px)'
  },
  {
    y:0,
    opacity:1,
    filter:'blur(0px)',
    duration:.48,
    stagger:.012,
    ease:'power3.out'
  },
  '<'
)

    .call(()=>{
      playContactSound(contactSounds.bubble);
    })

    // 5. O EB Assistant aparece.
    .to(message,{
      autoAlpha:1,
      y:0,
      duration:.45,
      ease:'power3.out'
    },'+=.25')

    // Exibe o estado de pensamento.
    .set(thinking,{
      display:'flex',
      autoAlpha:1,
      y:0
    })

    // 6. Lattice Loader animado.
    .call(()=>{
      assistantLoaderTween = gsap.to(latticeDots,{
        scale:1.2,
        opacity:1,
        duration:.48,
        stagger:{
          each:.025,
          from:'center'
        },
        repeat:-1,
        yoyo:true,
        ease:'sine.inOut'
      });
    })

    // Tempo de pensamento.
    .to({},{
      duration:2.1
    })

    // 7. Finaliza o pensamento.
    .call(()=>{
      assistantLoaderTween?.kill();
      assistantLoaderTween = null;
    })

    .to(thinking,{
      autoAlpha:0,
      y:-5,
      duration:.3,
      ease:'power2.out'
    })

    .set(thinking,{
      display:'none'
    })

    // A resposta aparece.
    .to(response,{
      autoAlpha:1,
      duration:.3,
      ease:'power2.out'
    });

  // 8. Resposta digitada automaticamente.
  const responseProgress = {value:0};

// Split Text: revelação dos caracteres da resposta.
assistantTimeline.call(()=>{
  const responseChars = splitAssistantText(intro,fullResponse);

  gsap.fromTo(responseChars,{
    y:18,
    opacity:0,
    filter:'blur(5px)'
  },{
    y:0,
    opacity:1,
    filter:'blur(0px)',
    duration:.5,
    stagger:.012,
    ease:'power3.out',
    onUpdate:keepAssistantScroll
  });
});

  // 9. Links aparecem em sequência.
  if(links.length){
    assistantTimeline.to(links,{
      autoAlpha:1,
      y:0,
      duration:.4,
      stagger:.14,
      ease:'power3.out'
    },'+=.08');
  }

  // 10. Mensagem final.
  if(ending){
    assistantTimeline.to(ending,{
      autoAlpha:1,
      y:0,
      duration:.35,
      ease:'power3.out'
    },'+=.08');
  }
}

  function stopAssistantAnimation(){
    assistantTimeline?.kill();
    assistantLoaderTween?.kill();

    assistantTimeline=null;
    assistantLoaderTween=null;
  }

function createContactMorph(){
  if(
    !window.GlassGroup ||
    !ctaButton ||
    !panel
  ) return null;

  const group = window.GlassGroup(document.body,{
    merge:0,
    refraction:1.3,
    depth:24,
    frost:18,
    saturation:1.4,
    brightness:1.05,
    shine:1,
    shadow:.5,
    tint:'rgba(12, 19, 30, .72)',
    tintOpacity:.7,
    style:{
      position:'fixed',
      inset:'0',
      width:'100%',
      height:'100%',
      pointerEvents:'none',
      zIndex:'999'
    }
  });

  const createPiece = (radius = 14) => {
    return group.createSurface({
      width:1,
      height:1,
      borderRadius:radius,
      bare:true,
      interactive:false,
      intro:false,
      adaptive:false,
      style:{
        position:'fixed',
        left:'0',
        top:'0',
        width:'1px',
        height:'1px',
        pointerEvents:'none',
        background:'transparent'
      }
    });
  };

  const buttonGlass = createPiece(14);
  const panelGlass = createPiece(13);

  return {
    group,
    buttonGlass,
    panelGlass,
    destroy(){
      buttonGlass.destroy();
      panelGlass.destroy();
      group.destroy();
    }
  };
}

function getMorphBounds(element){
  const rect = element.getBoundingClientRect();

  return {
    left:rect.left,
    top:rect.top,
    width:rect.width,
    height:rect.height,
    radius:parseFloat(getComputedStyle(element).borderRadius) || 14
  };
}

function playContactMorph(start){
  if(!ctaButton || !panel) return;

  morphTimeline?.kill();

  contactMorph?.destroy();
  contactMorph = createContactMorph();

  console.log('[MORPH DEBUG] criação:', contactMorph);

  if(!contactMorph) {
    console.error('[MORPH DEBUG] createContactMorph retornou null');
    return;
  }

  console.log('[MORPH DEBUG] peças:', contactMorph.group.pieces.size);

  const {
    group,
    buttonGlass,
    panelGlass
  } = contactMorph;
  const canvas = group.element.querySelector('canvas');

console.log('[GLASS CANVAS CHECK]', {
  canvasExists: !!canvas,
  canvasWidth: canvas?.width,
  canvasHeight: canvas?.height,
  canvasRect: canvas?.getBoundingClientRect().toJSON(),
  canvasStyle: canvas ? {
    display: getComputedStyle(canvas).display,
    opacity: getComputedStyle(canvas).opacity,
    visibility: getComputedStyle(canvas).visibility,
    zIndex: getComputedStyle(canvas).zIndex
  } : null,
  groupStyle: {
    position: getComputedStyle(group.element).position,
    zIndex: getComputedStyle(group.element).zIndex,
    opacity: getComputedStyle(group.element).opacity
  }
});

  const end = getMorphBounds(panel);
  console.log('[MORPH RECT]', {
    button: buttonGlass.element.getBoundingClientRect().toJSON(),
    panel: panelGlass.element.getBoundingClientRect().toJSON(),
    group: group.element.getBoundingClientRect().toJSON(),
    stage: group.element.querySelector('canvas')?.getBoundingClientRect().toJSON()
  });

  const setBounds = (surface, bounds) => {
    gsap.set(surface.element,{
      position:'fixed',
      left:bounds.left,
      top:bounds.top,
      width:bounds.width,
      height:bounds.height,
      borderRadius:bounds.radius,
      opacity:1
    });

    surface.update({
      width:bounds.width,
      height:bounds.height,
      borderRadius:bounds.radius
    });
  };

  const updateBounds = (surface, bounds) => {
    surface.update({
      width:bounds.width,
      height:bounds.height,
      borderRadius:bounds.radius
    });
  };

  const buttonStart = {...start};
  const panelStart = {
    left:start.left + start.width / 2,
    top:start.top + start.height / 2,
    width:1,
    height:1,
    radius:14
  };

  setBounds(buttonGlass,panelStart);
  setBounds(panelGlass,panelStart);

  const progress = {value:0};

  group.update({merge:0});

  morphTimeline = gsap.timeline({
    onComplete:()=>{
      gsap.to(
        [buttonGlass.element,panelGlass.element],
        {
          opacity:0,
          duration:.18,
          onComplete:()=>{
            contactMorph?.destroy();
            contactMorph=null;
          }
        }
      );
    }
  });
  console.log('[MORPH DEBUG] timeline criada:', morphTimeline);
  console.log('[MORPH DEBUG] peças:', group.pieces.size);
  console.log('[MORPH DEBUG] início:', start);
  console.log('[MORPH DEBUG] destino:', end);

  morphTimeline
    .to(progress,{
      value:1,
      duration:.85,
      ease:'power3.inOut',
      onUpdate:()=>{
        const p=progress.value;

        const current={
          left:gsap.utils.interpolate(
            buttonStart.left,end.left,p
          ),
          top:gsap.utils.interpolate(
            buttonStart.top,end.top,p
          ),
          width:gsap.utils.interpolate(
            buttonStart.width,end.width,p
          ),
          height:gsap.utils.interpolate(
            buttonStart.height,end.height,p
          ),
          radius:gsap.utils.interpolate(
            14,13,p
          )
        };
        setBounds(buttonGlass,current);
        updateBounds(buttonGlass,current);

        setBounds(panelGlass,current);
        updateBounds(panelGlass,current);
        if (p > 0.45 && p < 0.46) {
          console.log('[MORPH SIZE CHECK]', {
            expected: {
              width: current.width,
              height: current.height
            },
            button: buttonGlass.element.getBoundingClientRect().toJSON(),
            panel: panelGlass.element.getBoundingClientRect().toJSON(),
            styles: {
              button: getComputedStyle(buttonGlass.element).cssText,
              panel: getComputedStyle(panelGlass.element).cssText
            }
          });
        }
        group.update({
          merge:16 + Math.sin(p*Math.PI)*35
        });
      }
    });
}
  function openPanel(){
    playContactSound(contactSounds.open);
    if(!panel||panel.classList.contains('is-open'))return;

    const morphStart = getMorphBounds(ctaButton);

    panel.classList.add('is-open');

    requestAnimationFrame(()=>{
      requestAnimationFrame(()=>{
        playContactMorph(morphStart);
      });
    });

    closePanelBtn?.focus();

    function splitAssistantText(element, text){
  element.textContent = '';
  element.setAttribute('aria-label', text);

  const chars = [];

  const wrapper = document.createElement('span');
  wrapper.setAttribute('aria-hidden', 'true');

  [...text].forEach(char => {
    const span = document.createElement('span');

    span.className = 'eb-assistant__split-char';
    span.textContent = char === ' ' ? '\u00A0' : char;

    wrapper.appendChild(span);
    chars.push(span);
  });

  element.appendChild(wrapper);

  return chars;
}

function keepAssistantScroll(){
  const conversation = contact.querySelector(
    '.eb-assistant__conversation'
  );

  if(!conversation) return;

  conversation.scrollTop = conversation.scrollHeight;
}
    // Start the Safari assistant independently.
    animateAssistant();

    if(!messageCard)return;

    panelEntrance?.kill();

    const header=messageCard.querySelector('.reachout__chat-header');
    const bubbleRow=messageCard.querySelector('.reachout__bubble-row--received');
    const formBubble=bubbleRow?.querySelector('.reachout__bubble--received')||bubbleRow;
    const fields=[...messageCard.querySelectorAll('.reachout__field')];
    const button=messageCard.querySelector('.reachout__send');
    const formBottom=messageCard.querySelector('.reachout__form-bottom');

    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

    if(reduced){
      gsap.set([messageCard,header,bubbleRow,formBubble,...fields,formBottom,button].filter(Boolean),{
        clearProps:'all',
        autoAlpha:1,
        x:0,
        y:0,
        scale:1,
        rotation:0,
        skewX:0
      });

      playContactSound(contactSounds.bubble);
      return;
    }

    gsap.set([messageCard,header,bubbleRow,formBubble,...fields,formBottom,button].filter(Boolean),{
      clearProps:'all'
    });

    gsap.set(messageCard,{
      autoAlpha:0,
      y:12,
      scale:.985,
      transformOrigin:'50% 50%'
    });

    if(header)gsap.set(header,{autoAlpha:0,y:9});

    if(bubbleRow)gsap.set(bubbleRow,{autoAlpha:1,y:0});

    if(formBubble){
      gsap.set(formBubble,{
        autoAlpha:1,
        scaleX:.035,
        scaleY:.18,
        rotation:-8,
        skewX:-12,
        x:-12,
        y:9,
        transformOrigin:'left bottom'
      });
    }

    gsap.set([...fields,formBottom,button].filter(Boolean),{
      autoAlpha:0,
      y:8
    });

    panelEntrance=gsap.timeline();

    panelEntrance
      .to(messageCard,{
        autoAlpha:1,
        y:0,
        scale:1,
        duration:.42,
        ease:'power3.out'
      });

    if(header){
      panelEntrance.to(header,{
        autoAlpha:1,
        y:0,
        duration:.32,
        ease:'power3.out'
      },'-=.20');
    }

    if(formBubble){
      panelEntrance
        .to(formBubble,{
          scaleX:1.09,
          scaleY:.88,
          rotation:2,
          skewX:3,
          x:0,
          y:0,
          duration:.32,
          ease:'power4.out'
        },'-=.04')
        .to(formBubble,{
          scaleX:1,
          scaleY:1,
          rotation:0,
          skewX:0,
          duration:.48,
          ease:'elastic.out(1, .52)'
        });

      // Play exactly when the form bubble starts appearing.
      panelEntrance.call(()=>{
        playContactSound(contactSounds.bubble);
      },null,'<');
    }

    panelEntrance
      .to(fields,{
        autoAlpha:1,
        y:0,
        duration:.32,
        stagger:.055,
        ease:'power3.out'
      },'-=.24')
      .to([formBottom,button].filter(Boolean),{
        autoAlpha:1,
        y:0,
        duration:.34,
        stagger:.07,
        ease:'power3.out'
      },'-=.16');

      assistantTimeline.call(keepAssistantScroll);
  }

  function closePanel(){
    playContactSound(contactSounds.close);
    if(!panel)return;

    panelEntrance?.kill();
    panelEntrance=null;
    stopAssistantAnimation();

    const animatedParts=messageCard?.querySelectorAll(
      '.reachout__chat-header, .reachout__bubble-row--received, .reachout__bubble--received, .reachout__field, .reachout__form-bottom, .reachout__send'
    );

    if(animatedParts?.length){
      gsap.set(animatedParts,{clearProps:'opacity,visibility,transform'});
    }

    if(messageCard){
      gsap.set(messageCard,{clearProps:'opacity,visibility,transform'});
    }

    panel.classList.remove('is-open');
    ctaButton?.focus();
  }

  ctaButton?.addEventListener('click',openPanel,{signal});
  closePanelBtn?.addEventListener('click',closePanel,{signal});

  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&panel?.classList.contains('is-open')){
      closePanel();
    }
  },{signal});

  document.addEventListener('click',event=>{
    if(
      panel?.classList.contains('is-open')&&
      !panel.contains(event.target)&&
      !ctaButton?.contains(event.target)
    ){
      closePanel();
    }
  },{signal});

  // CONTACT FORM
  const contactForm=contact.querySelector('#contact-form');
  const formStatus=contact.querySelector('#contact-form-status');
  const sentBubble=contact.querySelector('#contact-sent-bubble');
  const sentLabel=contact.querySelector('#contact-sent-label');

  // Typing sound: only when the user types in text fields.
  contactForm?.addEventListener('input',event=>{
    const target=event.target;

    if(
      target.matches('input[type="text"], input[type="email"], textarea')
    ){
      playTypingSound();
    }
  },{signal});

  function animateSentBubble(){
    if(!sentBubble)return;

    sentBubbleAnimation?.kill();
    sentBubble.hidden=false;

    // Play only after EmailJS has confirmed successful delivery.
    playContactSound(contactSounds.sent);

    const checks=[...sentBubble.querySelectorAll(
      '[data-sent-check], .reachout__sent-check, .reachout__check'
    )];

    const label=sentLabel||sentBubble.querySelector('.reachout__sent-label');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const elements=[sentBubble,label,...checks].filter(Boolean);

    gsap.set(elements,{clearProps:'all'});

    if(reduced){
      gsap.set(elements,{
        autoAlpha:1,
        x:0,
        y:0,
        scale:1,
        rotation:0,
        skewX:0
      });
      return;
    }

    gsap.set(sentBubble,{
      autoAlpha:1,
      scaleX:.035,
      scaleY:.18,
      rotation:8,
      skewX:12,
      x:14,
      y:10,
      transformOrigin:'right bottom'
    });

    if(label){
      gsap.set(label,{autoAlpha:0,x:5,y:3});
    }

    if(checks.length){
      gsap.set(checks,{
        autoAlpha:0,
        scale:.25,
        rotation:-25,
        x:3,
        y:3,
        transformOrigin:'center'
      });
    }

    sentBubbleAnimation=gsap.timeline();

    sentBubbleAnimation
      .to(sentBubble,{
        scaleX:1.09,
        scaleY:.88,
        rotation:-2,
        skewX:-3,
        x:0,
        y:0,
        duration:.32,
        ease:'power4.out'
      })
      .to(sentBubble,{
        scaleX:1,
        scaleY:1,
        rotation:0,
        skewX:0,
        duration:.48,
        ease:'elastic.out(1, .52)'
      });

    if(label){
      sentBubbleAnimation.to(label,{
        autoAlpha:1,
        x:0,
        y:0,
        duration:.28,
        ease:'power3.out'
      },'-=.24');
    }

    if(checks.length){
      sentBubbleAnimation.to(checks,{
        autoAlpha:1,
        scale:1,
        rotation:0,
        x:0,
        y:0,
        duration:.32,
        stagger:.09,
        ease:'back.out(2)'
      },'-=.10');
    }
  }

  const EMAILJS_SERVICE_ID='service_na4ca1o';
  const EMAILJS_TEMPLATE_ID='template_yy89isd';
  const EMAILJS_PUBLIC_KEY='Y27lc6UI_JqbXK-uV';

  const statusDot=formStatus?.querySelector('span');

  const setFormStatus=(message,state='')=>{
    if(!formStatus||!statusDot)return;

    formStatus.className=`reachout__form-status ${state}`;

    const statusText=document.createElement('small');
    statusText.textContent=message;

    formStatus.replaceChildren(statusDot,statusText);
  };

  const formMessages={
    pt:{
      loading:'Enviando mensagem...',
      success:'Mensagem enviada com sucesso!',
      error:'Não foi possível enviar. Tente novamente.',
      ready:'Pronto para enviar',
      sending:'Enviando...',
      send:'Enviar mensagem',
      sent:'Enviado ✓',
      retry:'Tentar novamente'
    },
    en:{
      loading:'Sending message...',
      success:'Message sent successfully!',
      error:'Could not send. Please try again.',
      ready:'Ready to send',
      sending:'Sending...',
      send:'Send message',
      sent:'Sent ✓',
      retry:'Try again'
    }
  };

  contactForm?.addEventListener('submit',async event=>{
    event.preventDefault();

    if(!contactForm.reportValidity())return;

    const sendButton=contactForm.querySelector('.reachout__send');
    const buttonText=sendButton?.querySelector('span');

    if(!sendButton||!buttonText)return;

    const messages=formMessages[lang()];
    const formData=new FormData(contactForm);

    const templateParams={
      from_name:formData.get('from_name'),
      reply_to:formData.get('reply_to'),
      subject:formData.get('subject'),
      message:formData.get('message')
    };

    clearTimeout(formStatusTimer);

    sendButton.disabled=true;
    buttonText.textContent=messages.sending;
    setFormStatus(messages.loading);

    try{
      if(!window.emailjs){
        throw new Error('EmailJS não foi carregado.');
      }

      if(
        EMAILJS_SERVICE_ID==='SEU_SERVICE_ID'||
        EMAILJS_TEMPLATE_ID==='SEU_TEMPLATE_ID'||
        EMAILJS_PUBLIC_KEY==='SUA_PUBLIC_KEY'
      ){
        throw new Error('Configure as credenciais do EmailJS.');
      }

      await window.emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        templateParams,
        {publicKey:EMAILJS_PUBLIC_KEY}
      );

      contactForm.reset();
      setFormStatus(messages.success,'is-success');

      // Store the local time only after EmailJS confirms the send.
      if(sentBubble){
        if(sentLabel){
          sentLabel.textContent=lang()==='en'?'Sent!':'Enviado!';
        }

        const sentTime=sentBubble.querySelector('.reachout__sent-time');
        if(sentTime)sentTime.textContent=getCurrentTime();

        sentBubble.hidden=true;

        requestAnimationFrame(()=>{
          animateSentBubble();

          const chatThread=contact.querySelector('.reachout__chat-thread');
          if(!chatThread)return;

          requestAnimationFrame(()=>{
            chatThread.scrollTo({
              top:chatThread.scrollHeight,
              behavior:'smooth'
            });
          });
        });
      }

      buttonText.textContent=messages.sent;

      formStatusTimer=setTimeout(()=>{
        buttonText.textContent=messages.send;
        setFormStatus(messages.ready);
      },4000);

    }catch(error){
      console.error('Erro ao enviar contato:',error);
      setFormStatus(messages.error,'is-error');
      buttonText.textContent=messages.retry;

    }finally{
      sendButton.disabled=false;
    }
  },{signal});

  cards.forEach(card=>{
    const float=card.querySelector('[data-service-float]');
    const playhead=card.querySelector('[data-service-playhead]');

    function hover(active){
      if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;

      if(float){
        gsap.to(float,{
          y:active?-7:0,
          duration:.6,
          ease:'power3.out',
          overwrite:'auto'
        });
      }

      if(playhead){
        gsap.to(playhead,{
          x:active?78:0,
          duration:1.1,
          ease:'power2.inOut',
          overwrite:'auto'
        });
      }
    }

    card.addEventListener('pointerenter',()=>hover(true),{signal});
    card.addEventListener('pointerleave',()=>hover(false),{signal});
    card.addEventListener('focusin',()=>hover(true),{signal});
    card.addEventListener('focusout',event=>{
      if(!card.contains(event.relatedTarget))hover(false);
    },{signal});
  });

  const copyEmailButton=contact.querySelector('[data-copy-email]');
  const copyEmailLabel=contact.querySelector('[data-copy-email-label]');

  copyEmailButton?.addEventListener('click',async()=>{
    clearTimeout(copyTimer);

    try{
      await navigator.clipboard.writeText('enzobicalhocontato@gmail.com');
      copyState='copied';
    }catch{
      copyState='copyFailed';
    }

    if(copyEmailLabel)copyEmailLabel.textContent=copy[lang()][copyState];

    copyTimer=setTimeout(()=>{
      copyState='copy';
      if(copyEmailLabel)copyEmailLabel.textContent=copy[lang()].copy;
    },2500);
  },{signal});

  const yearEl=contact.querySelector('[data-copyright-year]');
  if(yearEl)yearEl.textContent=new Date().getFullYear();

  function dispose(){
    panelEntrance?.kill();
    sentBubbleAnimation?.kill();
    stopAssistantAnimation();

    window.clearInterval(clockInterval);

    Object.values(contactSounds).forEach(sound=>{
      sound.pause();
      sound.currentTime=0;
    });

    abort.abort();
    media.revert();
    statementTween?.scrollTrigger?.kill();
    statementTween?.kill();
    cancelAnimationFrame(refreshFrame);
    clearTimeout(copyTimer);
    clearTimeout(formStatusTimer);
    observers.forEach(observer=>observer.disconnect());
    animations.forEach(tween=>tween.kill());
    spotlights.forEach(spotlight=>spotlight.dispose());

    gsap.killTweensOf(
      services.querySelectorAll('[data-service-float],[data-service-playhead]')
    );
  }

  window.addEventListener('pagehide',event=>{
    if(!event.persisted)dispose();
  },{signal});

  interlude.statement={
    get text(){return copy[lang()].statement;},
    get tween(){return statementTween;}
  };

  return {dispose};
}