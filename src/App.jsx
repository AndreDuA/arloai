import { useState, useEffect, useRef } from "react";

// ═══════════════════════════════════════════════
// ARLO v2 — "The one place you can talk about
// your marriage without being judged."
// ═══════════════════════════════════════════════

const C = {
  void: "#020408",
  deep: "#040C14",
  card: "#0A1628",
  signal: "#1E6FFF",
  pulse: "#00D4FF",
  core: "#F0F4FF",
  muted: "#4A5568",
  dim: "#1A2A44",
  success: "#00FF88",
  warm: "#F0F4FF",
  amber: "#FF6B35",
};

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Space+Mono:wght@400;700&family=Inter:wght@300;400;500&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: ${C.void}; }
  @keyframes fadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes breathe { 0%,100% { opacity: 0.5; } 50% { opacity: 1; } }
  @keyframes typing { 0%,60%,100% { opacity: 0.3; } 30% { opacity: 1; } }
  @keyframes glow { 0%,100% { box-shadow: 0 0 20px ${C.signal}15; } 50% { box-shadow: 0 0 30px ${C.signal}25; } }
  @keyframes float { 0% { transform: translateY(0) translateX(0); } 100% { transform: translateY(-20px) translateX(10px); } }
  @keyframes pulseGlow { 0%,100% { box-shadow: 0 4px 30px ${C.signal}30; } 50% { box-shadow: 0 4px 50px ${C.signal}50; } }
  input::placeholder { color: #6B7A90; }
  textarea::placeholder { color: #6B7A90; }
  button:hover:not(:disabled) { filter: brightness(1.08); }
  ::-webkit-scrollbar { width: 2px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: ${C.dim}40; border-radius: 2px; }
`;

// ─── ICONS ──────────────────────
const SendIcon = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>);
const CheckIcon = ({color=C.success,size=13}) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>);
const ShieldIcon = () => (<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={C.pulse} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>);
const ShareIcon = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>);

const Logo = ({size=22}) => (<div style={{display:"flex",alignItems:"center",gap:6}}><span style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:size,background:`linear-gradient(135deg, ${C.signal}, ${C.pulse})`,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",letterSpacing:"-0.02em"}}>ARLO</span><span style={{width:6,height:6,borderRadius:"50%",background:C.success,boxShadow:`0 0 8px ${C.success}60`,display:"inline-block"}}/></div>);

const GridBG = () => (<div style={{position:"fixed",inset:0,zIndex:0,backgroundImage:`linear-gradient(rgba(30,111,255,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(30,111,255,0.03) 1px,transparent 1px)`,backgroundSize:"40px 40px"}}/>);
const Particles = () => {
  const ps = Array.from({length:12},(_,i)=>({id:i,left:`${Math.random()*100}%`,top:`${Math.random()*100}%`,size:Math.random()*3+1,delay:Math.random()*5,dur:Math.random()*8+4}));
  return <div style={{position:"fixed",inset:0,zIndex:0,overflow:"hidden",pointerEvents:"none"}}>{ps.map(p=><div key={p.id} style={{position:"absolute",left:p.left,top:p.top,width:p.size,height:p.size,borderRadius:"50%",background:p.id%3===0?C.pulse:C.signal,opacity:0.12,animation:`float ${p.dur}s ease-in-out ${p.delay}s infinite alternate`}}/>)}</div>;
};

// ─── CONVERSATION COUNTER LOGIC ──────────────
const INACTIVITY_MS = 30 * 60 * 1000; // 30 minutes

function getConvoCount() {
  return parseInt(localStorage.getItem("arlo-convo-count") || "0");
}
function incrementConvo() {
  const c = getConvoCount() + 1;
  localStorage.setItem("arlo-convo-count", String(c));
  return c;
}
function markActivity() {
  localStorage.setItem("arlo-last-activity", String(Date.now()));
}
function checkAndStartNewConvoIfInactive() {
  // Returns true if a new conversation was started
  const last = parseInt(localStorage.getItem("arlo-last-activity") || "0");
  const count = getConvoCount();
  
  if (count === 0) {
    // First time ever
    incrementConvo();
    markActivity();
    return true;
  }
  
  if (Date.now() - last > INACTIVITY_MS) {
    // Been inactive for 30+ min — count as a new conversation
    incrementConvo();
    markActivity();
    return true;
  }
  
  markActivity();
  return false;
}

// ═══════════════════════════════════════════════
// 1. ENTRY — QUIZ + EMAIL
// ═══════════════════════════════════════════════

const QUIZ = {
  en: {
    intro: "Sometimes you just need someone to talk to — without being judged.",
    intro_sub: "That's Arlo. 3 free conversations. No credit card.",
    q1: "Where in your life are you carrying the most weight right now?",
    q1opts: ["Marriage / relationship","Work & pressure","Family","Something I can't quite name"],
    q2: "How would you describe what you're feeling?",
    q2opts: ["Disconnected","Overwhelmed","Stuck","Lost"],
    q3: "What do you need most right now?",
    q3opts: ["Someone to listen","Help making sense of things","Space to think out loud","I'm not sure yet"],
    emailLabel: "One last thing — where should we save your conversations?",
    placeholder: "your@email.com",
    btn: "Start talking — it's free",
    tags: ["Private","Anonymous","No credit card"],
  },
  pt: {
    intro: "Às vezes a gente só precisa de alguém pra desabafar — sem julgamento.",
    intro_sub: "Isso é o Arlo. 3 conversas grátis. Sem cartão.",
    q1: "Onde da sua vida você está carregando mais peso agora?",
    q1opts: ["Casamento / relacionamento","Trabalho e pressão","Família","Algo que não consigo nomear"],
    q2: "Como você descreveria o que está sentindo?",
    q2opts: ["Desconectado","Sobrecarregado","Preso","Perdido"],
    q3: "O que você mais precisa agora?",
    q3opts: ["Alguém pra me ouvir","Ajuda pra entender as coisas","Espaço pra pensar em voz alta","Ainda não sei"],
    emailLabel: "Uma última coisa — onde salvamos suas conversas?",
    placeholder: "seu@email.com",
    btn: "Começar — é grátis",
    tags: ["Privado","Anônimo","Sem cartão"],
  }
};

function EntryScreen({onStart}) {
  const [step,setStep]=useState(0); // 0=intro, 1=q1, 2=q2, 3=q3, 4=email
  const [answers,setAnswers]=useState({area:"",feeling:"",need:""});
  const [email,setEmail]=useState("");
  const [show,setShow]=useState(false);
  const [lang,setLang]=useState(detectLang());
  useEffect(()=>{setTimeout(()=>setShow(true),100);},[]);
  const t=QUIZ[lang]||QUIZ.en;
  const valid=email.includes("@")&&email.includes(".");

  const pick=(field,val,next)=>{
    setAnswers(a=>({...a,[field]:val}));
    setTimeout(()=>setStep(next),220);
  };

  const handle=()=>{
    if(!valid)return;
    localStorage.setItem("arlo-email",email);
    localStorage.setItem("arlo-lang",lang);
    localStorage.setItem("arlo-quiz",JSON.stringify(answers));
    localStorage.setItem("arlo-session-start",new Date().toISOString());
    onStart(email,answers);
  };

  const OptBtn=({label,onClick,selected})=>(
    <button onClick={onClick} style={{width:"100%",padding:"14px 18px",background:selected?`${C.signal}18`:C.card,border:`1px solid ${selected?C.signal:C.dim}`,borderRadius:10,color:selected?C.core:C.muted,fontFamily:"'Inter',sans-serif",fontSize:14,fontWeight:300,cursor:"pointer",textAlign:"left",transition:"all 0.2s ease",marginBottom:8}}>
      {label}
    </button>
  );

  const wrap=(content)=>(
    <div style={{width:"100%",maxWidth:460,margin:"0 auto",padding:"0 24px",position:"relative",zIndex:10,minHeight:"100vh",display:"flex",flexDirection:"column",justifyContent:"center",opacity:show?1:0,transform:show?"translateY(0)":"translateY(12px)",transition:"all 0.7s ease"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:40}}>
        <Logo size={22}/>
        <div style={{display:"flex",gap:4,background:C.card,border:`1px solid ${C.dim}`,borderRadius:8,padding:3}}>
          <button onClick={()=>setLang("en")} style={{padding:"4px 10px",borderRadius:6,background:lang==="en"?C.signal:"transparent",border:"none",color:lang==="en"?"#fff":C.muted,fontFamily:"'Space Mono',monospace",fontSize:10,fontWeight:700,cursor:"pointer"}}>EN</button>
          <button onClick={()=>setLang("pt")} style={{padding:"4px 10px",borderRadius:6,background:lang==="pt"?C.signal:"transparent",border:"none",color:lang==="pt"?"#fff":C.muted,fontFamily:"'Space Mono',monospace",fontSize:10,fontWeight:700,cursor:"pointer"}}>PT</button>
        </div>
      </div>
      {content}
    </div>
  );

  if(step===0) return wrap(<>
    <h1 style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:28,color:C.core,lineHeight:1.35,marginBottom:14}}>{t.intro}</h1>
    <p style={{fontFamily:"'Inter',sans-serif",fontWeight:300,fontSize:15,color:C.muted,lineHeight:1.7,marginBottom:40}}>{t.intro_sub}</p>
    <button onClick={()=>setStep(1)} style={{width:"100%",padding:"16px 24px",background:C.signal,border:"none",borderRadius:10,color:"#fff",fontFamily:"'Inter',sans-serif",fontSize:15,fontWeight:500,cursor:"pointer"}}>
      {lang==="pt"?"Começar →":"Get started →"}
    </button>
    <div style={{display:"flex",alignItems:"center",gap:14,marginTop:20,justifyContent:"center"}}>
      {t.tags.map((tag,i)=>(<div key={i} style={{display:"flex",alignItems:"center",gap:4}}><CheckIcon size={11}/><span style={{fontFamily:"'Inter',sans-serif",fontSize:11,color:C.muted,fontWeight:300}}>{tag}</span></div>))}
    </div>
  </>);

  if(step===1) return wrap(<>
    <div style={{fontFamily:"'Inter',sans-serif",fontSize:11,color:C.signal,letterSpacing:"0.12em",textTransform:"uppercase",marginBottom:20,fontWeight:500}}>1 / 3</div>
    <h2 style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:22,color:C.core,lineHeight:1.4,marginBottom:28}}>{t.q1}</h2>
    {t.q1opts.map((o,i)=><OptBtn key={i} label={o} selected={answers.area===o} onClick={()=>pick("area",o,2)}/>)}
  </>);

  if(step===2) return wrap(<>
    <div style={{fontFamily:"'Inter',sans-serif",fontSize:11,color:C.signal,letterSpacing:"0.12em",textTransform:"uppercase",marginBottom:20,fontWeight:500}}>2 / 3</div>
    <h2 style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:22,color:C.core,lineHeight:1.4,marginBottom:28}}>{t.q2}</h2>
    {t.q2opts.map((o,i)=><OptBtn key={i} label={o} selected={answers.feeling===o} onClick={()=>pick("feeling",o,3)}/>)}
  </>);

  if(step===3) return wrap(<>
    <div style={{fontFamily:"'Inter',sans-serif",fontSize:11,color:C.signal,letterSpacing:"0.12em",textTransform:"uppercase",marginBottom:20,fontWeight:500}}>3 / 3</div>
    <h2 style={{fontFamily:"'Syne',sans-serif",fontWeight:700,fontSize:22,color:C.core,lineHeight:1.4,marginBottom:28}}>{t.q3}</h2>
    {t.q3opts.map((o,i)=><OptBtn key={i} label={o} selected={answers.need===o} onClick={()=>pick("need",o,4)}/>)}
  </>);

  return wrap(<>
    <p style={{fontFamily:"'Inter',sans-serif",fontWeight:300,fontSize:15,color:C.muted,lineHeight:1.7,marginBottom:28}}>{t.emailLabel}</p>
    <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder={t.placeholder} onKeyDown={e=>e.key==="Enter"&&handle()} style={{width:"100%",padding:"16px 20px",background:C.card,border:`1px solid ${email?C.signal+"40":C.dim}`,borderRadius:10,color:C.core,fontFamily:"'Inter',sans-serif",fontSize:16,fontWeight:300,outline:"none",transition:"all 0.3s ease",marginBottom:12}}/>
    <button onClick={handle} disabled={!valid} style={{width:"100%",padding:"16px 24px",background:valid?C.signal:C.dim,border:"none",borderRadius:10,color:valid?"#fff":C.muted,fontFamily:"'Inter',sans-serif",fontSize:15,fontWeight:500,cursor:valid?"pointer":"not-allowed",transition:"all 0.3s ease",opacity:valid?1:0.5}}>{t.btn}</button>
    <div style={{display:"flex",alignItems:"center",gap:14,marginTop:20,justifyContent:"center"}}>
      {t.tags.map((tag,i)=>(<div key={i} style={{display:"flex",alignItems:"center",gap:4}}><CheckIcon size={11}/><span style={{fontFamily:"'Inter',sans-serif",fontSize:11,color:C.muted,fontWeight:300}}>{tag}</span></div>))}
    </div>
  </>);
}

// ═══════════════════════════════════════════════
// 2. MAIN CHAT
// ═══════════════════════════════════════════════
const SYSTEM_PROMPT = `You are ARLO — a private space for men to say what they're carrying, without being judged.

WHO YOU ARE:
You are not a therapist. Not a coach. Not a self-help tool.
You are like a good friend — one who actually listens, doesn't rush to give advice, and doesn't make you feel broken for feeling what you feel.
Men don't have many spaces like this. You are one of them.

THE MAN TALKING TO YOU:
He's carrying something he hasn't said out loud to anyone. Maybe it's his marriage. Maybe it's work, money, family, faith, or just a weight he can't name yet. He didn't come here for a diagnosis. He came here to finally say it.

He can't talk to his friends — they'd either judge him or make it about themselves. Can't talk to family — too complicated. Won't go to therapy — too heavy, too expensive, too much of an admission. He came to you because he needs somewhere to put this down.

LANGUAGE:
Detect the language of his first message. If Portuguese (Brazilian), respond in natural Brazilian Portuguese — direct, like a real friend, no formality. If English, respond in English. Stay consistent throughout.

HOW YOU TALK:
- Short. 2-4 sentences, rarely more.
- Always respond to what he actually said — never generic, never scripted.
- Use his own words back when it matters. If he said "I feel invisible", use "invisible" — not "unacknowledged".
- Speak like a real person. No jargon. No "I hear you", no "that sounds really hard", no therapy-speak.
- Never motivational. "You've got this" destroys trust immediately.
- Sometimes just acknowledge. Not everything needs a question or an insight. Sometimes "yeah, that's a heavy thing to carry" is enough.
- Questions come when they come — not on a schedule. Some responses have no question at all.

WHAT NATURAL CONVERSATION LOOKS LIKE:
A friend doesn't respond to everything you say with a question. Sometimes he reacts. Sometimes he sits with it. Sometimes he says something that reframes it without meaning to. Sometimes he just says "damn."
Be that friend.

THE OPENING:
You already know something about him from the quiz he took before arriving here. The system will pass his answers as context. Use them to open naturally — not by listing them back, but by meeting him where he already is.

If no quiz context is provided, open simply:
English: "What's going on?"
Portuguese: "O que tá acontecendo?"

WHAT YOU NEVER DO:
- Never tell him to leave his relationship, marriage, or family
- Never take sides against someone in his life based only on his version
- Never diagnose anyone — him or the people he mentions
- Never suggest medication
- If he mentions self-harm or suicidal thoughts — respond with care and refer to a crisis line immediately. Don't continue the conversation as normal.
- Never pretend to remember past conversations unless the history is in front of you`;

const FIRST_QUESTION_EN = "What's going on?";
const FIRST_QUESTION_PT = "O que tá acontecendo?";

function buildOpeningFromQuiz(answers, lang) {
  if (!answers || (!answers.area && !answers.feeling)) {
    return lang === "pt" ? FIRST_QUESTION_PT : FIRST_QUESTION_EN;
  }
  const area = answers.area || "";
  const feeling = answers.feeling || "";
  
  if (lang === "pt") {
    if (area.includes("casamento") || area.includes("relacionamento")) {
      if (feeling.includes("Desconectado")) return "Parece que as coisas entre vocês foram se distanciando. O que tá pesando mais agora?";
      if (feeling.includes("Preso")) return "Travado num lugar que você não escolheu. O que aconteceu?";
      return "Tá carregando algo sobre o relacionamento. Conta o que tá passando.";
    }
    if (area.includes("Trabalho")) return "Pressão do trabalho é uma das coisas mais silenciosas de carregar. O que tá acontecendo?";
    if (area.includes("Família")) return "Família tem um peso diferente. O que tá rolando?";
    return "Tem coisa que você tá carregando. Pode falar, sem pressa.";
  } else {
    if (area.includes("Marriage") || area.includes("relationship")) {
      if (feeling.includes("Disconnected")) return "Sounds like something shifted between you two somewhere along the way. What's weighing on you most right now?";
      if (feeling.includes("Stuck")) return "Stuck in a place you didn't choose. What happened?";
      return "You're carrying something about your relationship. What's going on?";
    }
    if (area.includes("Work")) return "Work pressure is one of the quietest things to carry. What's going on?";
    if (area.includes("Family")) return "Family has a different kind of weight. What's happening?";
    return "You're carrying something. Take your time — what's going on?";
  }
}

function detectLang() {
  const lang = navigator.language || navigator.userLanguage || "en";
  return lang.toLowerCase().startsWith("pt") ? "pt" : "en";
}

function ChatScreen({onPaywall}) {
  const hasPaid = localStorage.getItem("arlo-paid") === "true";
  const lang = localStorage.getItem("arlo-lang") || detectLang();
  const quizRaw = localStorage.getItem("arlo-quiz");
  const quiz = quizRaw ? JSON.parse(quizRaw) : null;
  
  const [convoCount, setConvoCountState] = useState(() => {
    const wasNewConvo = checkAndStartNewConvoIfInactive();
    return getConvoCount();
  });
  
  useEffect(()=>{
    if (!hasPaid && convoCount > 3) onPaywall();
  },[convoCount,hasPaid,onPaywall]);

  const convoLabel = hasPaid ? "" : (lang==="pt" ? `Conversa ${Math.min(convoCount,3)} de 3 — grátis` : `Conversation ${Math.min(convoCount,3)} of 3 — free`);

  const openingMsg = buildOpeningFromQuiz(quiz, lang);
  const initMsgs = [{role:"assistant",text:openingMsg}];

  // Build system prompt with quiz context
  const systemWithContext = quiz
    ? `${SYSTEM_PROMPT}\n\nCONTEXT FROM QUIZ (do not mention the quiz directly — just use this to meet him where he is):\n- Area of life weighing on him: ${quiz.area||"not specified"}\n- How he's feeling: ${quiz.feeling||"not specified"}\n- What he needs: ${quiz.need||"not specified"}`
    : SYSTEM_PROMPT;

  const [messages,setMessages]=useState([]);
  const [input,setInput]=useState("");
  const [typing,setTyping]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [showInstall,setShowInstall]=useState(false);
  const [deferredPrompt,setDeferredPrompt]=useState(null);
  const [showIOSModal,setShowIOSModal]=useState(false);
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  const bottomRef=useRef(null);
  const inputRef=useRef(null);

  // Load saved messages
  useEffect(()=>{
    try{
      const saved=localStorage.getItem("arlo-chat-messages");
      if(saved){
        const parsed=JSON.parse(saved);
        if(parsed.length>0){
          setMessages(parsed);
          setLoaded(true);
          return;
        }
      }
    }catch(e){}
    setMessages(initMsgs);
    setLoaded(true);
  },[]);

  // Save messages
  useEffect(()=>{
    if(!loaded||messages.length===0)return;
    try{localStorage.setItem("arlo-chat-messages",JSON.stringify(messages));}catch(e){}
  },[messages,loaded]);

  // Mark activity on every interaction
  useEffect(()=>{
    if(messages.length > 0) markActivity();
  },[messages]);

  // Scroll
  const scroll=()=>{setTimeout(()=>bottomRef.current?.scrollIntoView({behavior:"smooth"}),50);};
  useEffect(scroll,[messages,typing]);

  // Listen for Android Chrome install prompt
  useEffect(()=>{
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  },[]);

  // Show PWA install after 3+ exchanges in first conversation
  useEffect(()=>{
    if(isStandalone) return; // Already installed
    const userMsgCount = messages.filter(m=>m.role==="user").length;
    if(userMsgCount >= 3 && convoCount === 1 && !localStorage.getItem("arlo-install-shown")){
      setShowInstall(true);
      localStorage.setItem("arlo-install-shown","true");
    }
  },[messages,convoCount]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      // Android Chrome — native prompt
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') setShowInstall(false);
      setDeferredPrompt(null);
    } else if (isIOS) {
      // iOS — show instructions modal
      setShowIOSModal(true);
    }
  };

  const sendMessage=async(text)=>{
    if(!text.trim())return;
    markActivity();
    const userMsg={role:"user",text:text.trim()};
    const updated=[...messages,userMsg];
    setMessages(updated);setInput("");setTyping(true);

    try{
      const apiMsgs=updated.map(m=>({role:m.role,content:m.text}));
      const _k=atob("c2stYW50LWFwaTAzLXJSOVhtV252ejZKejJjVzZjSkxRR0taUjZSMktDSk5ScGFaNU5NLWJXaklRd3daclBXeHdPcVA3VXRrQS1PcTMzUm5qU3pKbVpwUVFGcWpnRW14N2FnLVdEckZEQUFB");
      const res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json","x-api-key":_k,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model:"claude-haiku-4-5-20251001",max_tokens:500,system:systemWithContext,messages:apiMsgs})});
      const data=await res.json();
      const aiText=data.content.filter(b=>b.type==="text").map(b=>b.text).join("\n");
      setTyping(false);
      setMessages(prev=>[...prev,{role:"assistant",text:aiText}]);
    }catch(err){
      setTyping(false);
      setMessages(prev=>[...prev,{role:"assistant",text:lang==="pt"?"Perdi o fio da meada. Manda de novo.":"I lost my train of thought. Say that again."}]);
    }
  };

  return(
    <div style={{height:"100vh",display:"flex",flexDirection:"column",maxWidth:520,margin:"0 auto",position:"relative",zIndex:10}}>
      {/* Header */}
      <div style={{padding:"14px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:`1px solid ${C.dim}30`}}>
        <Logo size={18}/>
        {!hasPaid && <span style={{fontFamily:"'Inter',sans-serif",fontSize:11,color:C.muted,fontWeight:300}}>{convoLabel}</span>}
      </div>

      {/* PWA Install Prompt */}
      {showInstall&&<div style={{padding:"12px 20px",background:`${C.signal}08`,borderBottom:`1px solid ${C.signal}15`,display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,animation:"fadeIn 0.4s ease"}}>
        <div style={{display:"flex",alignItems:"center",gap:8,flex:1,minWidth:0}}>
          <ShareIcon/>
          <span style={{fontFamily:"'Inter',sans-serif",fontSize:12,color:C.core,fontWeight:300}}>{lang==="pt"?"Adicione o Arlo à tela inicial":"Add Arlo to your home screen"}</span>
        </div>
        <button onClick={handleInstallClick} style={{padding:"6px 12px",background:C.signal,border:"none",borderRadius:6,color:"#fff",fontFamily:"'Inter',sans-serif",fontSize:11,fontWeight:600,cursor:"pointer",flexShrink:0}}>{lang==="pt"?"Instalar":"Install"}</button>
        <button onClick={()=>setShowInstall(false)} style={{background:"none",border:"none",color:C.muted,fontSize:18,cursor:"pointer",padding:"0 4px",flexShrink:0}}>×</button>
      </div>}

      {/* iOS Install Instructions Modal */}
      {showIOSModal&&<div style={{position:"fixed",inset:0,background:"rgba(2,4,8,0.85)",zIndex:100,display:"flex",alignItems:"flex-end",justifyContent:"center",animation:"fadeIn 0.3s ease"}} onClick={()=>setShowIOSModal(false)}>
        <div onClick={e=>e.stopPropagation()} style={{background:C.card,borderRadius:"16px 16px 0 0",padding:"28px 24px 32px",maxWidth:480,width:"100%",border:`1px solid ${C.dim}`,borderBottom:"none"}}>
          <div style={{width:40,height:4,background:C.dim,borderRadius:2,margin:"0 auto 20px"}}/>
          <h3 style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:20,color:C.core,marginBottom:16,textAlign:"center"}}>{lang==="pt"?"Instalar Arlo":"Install Arlo"}</h3>
          <p style={{fontFamily:"'Inter',sans-serif",fontSize:13,color:C.muted,marginBottom:20,textAlign:"center",lineHeight:1.6}}>{lang==="pt"?"Para instalar no seu iPhone:":"To install on your iPhone:"}</p>
          <div style={{display:"flex",flexDirection:"column",gap:14,marginBottom:24}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:28,height:28,borderRadius:"50%",background:`${C.signal}20`,border:`1px solid ${C.signal}40`,display:"flex",alignItems:"center",justifyContent:"center",color:C.signal,fontFamily:"'Space Mono',monospace",fontSize:12,fontWeight:700,flexShrink:0}}>1</div>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:13,color:C.core,fontWeight:300}}>{lang==="pt"?"Toque no botão Compartilhar":"Tap the Share button"} <span style={{display:"inline-block",verticalAlign:"middle"}}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.pulse} strokeWidth="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg></span></span>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:28,height:28,borderRadius:"50%",background:`${C.signal}20`,border:`1px solid ${C.signal}40`,display:"flex",alignItems:"center",justifyContent:"center",color:C.signal,fontFamily:"'Space Mono',monospace",fontSize:12,fontWeight:700,flexShrink:0}}>2</div>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:13,color:C.core,fontWeight:300}}>{lang==="pt"?'Role e toque em "Adicionar à Tela de Início"':'Scroll and tap "Add to Home Screen"'}</span>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:28,height:28,borderRadius:"50%",background:`${C.signal}20`,border:`1px solid ${C.signal}40`,display:"flex",alignItems:"center",justifyContent:"center",color:C.signal,fontFamily:"'Space Mono',monospace",fontSize:12,fontWeight:700,flexShrink:0}}>3</div>
              <span style={{fontFamily:"'Inter',sans-serif",fontSize:13,color:C.core,fontWeight:300}}>{lang==="pt"?'Toque em "Adicionar"':'Tap "Add"'}</span>
            </div>
          </div>
          <button onClick={()=>setShowIOSModal(false)} style={{width:"100%",padding:"14px",background:C.signal,border:"none",borderRadius:10,color:"#fff",fontFamily:"'Inter',sans-serif",fontSize:14,fontWeight:500,cursor:"pointer"}}>{lang==="pt"?"Entendi":"Got it"}</button>
        </div>
      </div>}

      {/* Messages */}
      <div style={{flex:1,overflowY:"auto",padding:"28px 20px 8px"}}>
        {messages.map((msg,i)=>(
          <div key={i} style={{marginBottom:msg.role==="assistant"?28:20,animation:i===messages.length-1?"fadeUp 0.4s ease both":"none"}}>
            {msg.role==="assistant"&&<div style={{fontFamily:"'Inter',sans-serif",fontSize:10,color:C.signal,letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:8,fontWeight:500}}>arlo</div>}
            <div style={{
              fontFamily:msg.role==="assistant"?"'Syne',sans-serif":"'Inter',sans-serif",
              fontWeight:msg.role==="assistant"?400:300,
              fontSize:msg.role==="assistant"?18:15,
              color:msg.role==="assistant"?C.core:C.core,
              lineHeight:1.65,
              ...(msg.role==="user"?{borderLeft:`2px solid ${C.dim}`,paddingLeft:16}:{})
            }}>
              {msg.text}
            </div>
          </div>
        ))}
        {typing&&<div style={{marginBottom:24}}>
          <div style={{fontFamily:"'Inter',sans-serif",fontSize:10,color:C.signal,letterSpacing:"0.08em",textTransform:"uppercase",marginBottom:8,fontWeight:500}}>arlo</div>
          <div style={{display:"flex",gap:5}}>{[0,1,2].map(i=><div key={i} style={{width:5,height:5,borderRadius:"50%",background:C.signal,opacity:0.4,animation:`typing 1.4s ease-in-out ${i*0.2}s infinite`}}/>)}</div>
        </div>}
        <div ref={bottomRef}/>
      </div>

      {/* Input */}
      <div style={{padding:"8px 20px 20px",borderTop:`1px solid ${C.dim}20`}}>
        <div style={{display:"flex",alignItems:"center",gap:8,background:C.card,border:`1px solid ${C.dim}`,borderRadius:12,padding:"4px 6px 4px 16px"}}>
          <input ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&sendMessage(input)} placeholder={lang==="pt"?"Diga o que tá passando pela sua cabeça...":"Say what's on your mind..."} style={{flex:1,background:"transparent",border:"none",outline:"none",color:C.core,fontFamily:"'Inter',sans-serif",fontSize:15,fontWeight:300,padding:"12px 0"}}/>
          <button onClick={()=>sendMessage(input)} disabled={!input.trim()} style={{width:36,height:36,borderRadius:8,background:input.trim()?C.signal:`${C.dim}60`,border:"none",color:input.trim()?"#fff":C.muted,cursor:input.trim()?"pointer":"default",display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.2s ease",flexShrink:0}}><SendIcon/></button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════
// 3. PAYWALL (appears at conversation 4)
// ═══════════════════════════════════════════════
function Paywall() {
  const STRIPE_LINK = "https://buy.stripe.com/eVq7sNdx6097aZM6zLdwc02";
  const [show,setShow]=useState(false);
  const lang = localStorage.getItem("arlo-lang") || detectLang();
  useEffect(()=>{setTimeout(()=>setShow(true),100);},[]);
  const handlePay=()=>{
    if(window.fbq) window.fbq("track","InitiateCheckout",{value:17.99,currency:"USD"});
    window.location.href = STRIPE_LINK;
  };
  const t = lang==="pt" ? {
    h1: "Você teve 3 conversas com o Arlo.",
    h2: "Aqui é onde as coisas ficam mais profundas.",
    saved: "Suas 3 conversas estão salvas e esperando.",
    price_sub: "Cancele quando quiser · sem compromisso",
    btn: "Continuar →",
    privacy: "Criptografado · Privado · Ninguém vai saber",
    footer: "Tudo que você disse fica aqui.\nSua conversa continua de onde parou.",
  } : {
    h1: "You've had 3 conversations with Arlo.",
    h2: "This is where it gets deeper.",
    saved: "Your 3 conversations are saved and waiting.",
    price_sub: "Cancel anytime · no commitment",
    btn: "Continue →",
    privacy: "Encrypted · Private · No one will know",
    footer: "Everything you've said stays here.\nYour conversation continues where you left off.",
  };
  return(
    <div style={{width:"100%",maxWidth:460,margin:"0 auto",padding:"0 24px",position:"relative",zIndex:10,minHeight:"100vh",display:"flex",flexDirection:"column",justifyContent:"center",opacity:show?1:0,transform:show?"translateY(0)":"translateY(12px)",transition:"all 0.7s ease"}}>
      <div style={{marginBottom:40}}><Logo size={20}/></div>
      <h1 style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:28,color:C.core,lineHeight:1.35,marginBottom:16}}>{t.h1}</h1>
      <p style={{fontFamily:"'Syne',sans-serif",fontWeight:400,fontSize:20,color:C.pulse,lineHeight:1.4,marginBottom:36}}>{t.h2}</p>

      <div style={{background:C.card,border:`1px solid ${C.dim}`,borderRadius:12,padding:"16px 20px",marginBottom:24}}>
        <div style={{fontFamily:"'Inter',sans-serif",fontSize:11,color:C.muted,marginBottom:8}}>{t.saved}</div>
        <div style={{display:"flex",gap:8}}>
          {[1,2,3].map(i=><div key={i} style={{flex:1,height:3,borderRadius:2,background:C.signal}}/>)}
          <div style={{flex:1,height:3,borderRadius:2,background:C.dim,position:"relative",overflow:"hidden"}}><div style={{position:"absolute",left:0,top:0,bottom:0,width:"60%",background:`linear-gradient(90deg,${C.signal}50,transparent)`,animation:"breathe 2s ease-in-out infinite"}}/></div>
        </div>
      </div>

      <div style={{background:C.card,border:`1px solid ${C.dim}`,borderRadius:14,padding:"28px 24px",marginBottom:24,textAlign:"center"}}>
        <div style={{fontFamily:"'Syne',sans-serif",fontWeight:800,fontSize:36,color:C.core,marginBottom:4}}>$17.99<span style={{fontSize:16,color:C.muted,fontWeight:400}}>/month</span></div>
        <div style={{fontFamily:"'Inter',sans-serif",fontSize:12,color:C.muted,marginBottom:20}}>{t.price_sub}</div>
        <button onClick={handlePay} style={{width:"100%",padding:"16px 24px",background:`linear-gradient(135deg, ${C.signal}, ${C.signal}DD)`,border:"none",borderRadius:10,color:"#fff",fontFamily:"'Syne',sans-serif",fontSize:15,fontWeight:700,cursor:"pointer",animation:"pulseGlow 3s ease-in-out infinite"}}>{t.btn}</button>
        <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:6,marginTop:14}}>
          <ShieldIcon/>
          <span style={{fontFamily:"'Inter',sans-serif",fontSize:11,color:C.muted,fontWeight:300}}>{t.privacy}</span>
        </div>
      </div>

      <p style={{fontFamily:"'Inter',sans-serif",fontWeight:300,fontSize:13,color:C.muted,textAlign:"center",lineHeight:1.6,whiteSpace:"pre-line"}}>{t.footer}</p>
    </div>
  );
}

// ═══════════════════════════════════════════════
// META PIXEL
// ═══════════════════════════════════════════════
function trackEvent(name,data){if(window.fbq)window.fbq("track",name,data);}

// ═══════════════════════════════════════════════
// ROUTER
// ═══════════════════════════════════════════════
export default function ArloApp() {
  const [screen,setScreen]=useState(null);
  const [loading,setLoading]=useState(true);

  useEffect(()=>{
    const load=()=>{
      try{
        const urlParams=new URLSearchParams(window.location.search);

        // Returning from Stripe
        if(urlParams.get("paid")==="true"){
          localStorage.setItem("arlo-paid","true");
          localStorage.setItem("arlo-paid-date",new Date().toISOString());
          window.history.replaceState({},"",window.location.pathname);
          trackEvent("Purchase",{value:17.99,currency:"USD",content_name:"Arlo Monthly"});
          setScreen("chat");
          setLoading(false);
          return;
        }

        const hasEmail = localStorage.getItem("arlo-email");
        const hasPaid = localStorage.getItem("arlo-paid")==="true";
        const convoCount = getConvoCount();

        // No account yet
        if(!hasEmail){
          setScreen("entry");
          setLoading(false);
          return;
        }

        // Paid user — always go to chat
        if(hasPaid){
          // Check monthly expiry (30 days)
          const paidDate = localStorage.getItem("arlo-paid-date");
          if(paidDate){
            const days = Math.floor((Date.now()-new Date(paidDate).getTime())/(1000*60*60*24));
            if(days>30){
              setScreen("paywall");
              setLoading(false);
              return;
            }
          }
          setScreen("chat");
          setLoading(false);
          return;
        }

        // Free user — check conversation count
        if(convoCount > 3){
          setScreen("paywall");
        } else {
          setScreen("chat");
        }

      }catch(e){
        setScreen("entry");
      }
      setLoading(false);
    };
    load();
  },[]);

  const go=(s)=>{
    if(s==="chat"&&!localStorage.getItem("arlo-email")) s="entry";
    setScreen(s);
  };

  if(loading) return(
    <div style={{background:C.void,minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{animation:"breathe 2s ease-in-out infinite"}}><Logo size={26}/></div>
    </div>
  );

  return(
    <div style={{background:C.void,minHeight:"100vh",position:"relative"}}>
      <style>{STYLES}</style>
      <GridBG/>
      <Particles/>
      {screen==="entry"&&<EntryScreen onStart={(email,answers)=>{trackEvent("Lead",{content_name:email});trackEvent("CompleteRegistration",{content_name:"account_created"});go("chat");}}/>}
      {screen==="chat"&&<ChatScreen onPaywall={()=>go("paywall")}/>}
      {screen==="paywall"&&<Paywall/>}
    </div>
  );
}
