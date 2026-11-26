"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Crown, Home as HomeIcon, Trophy, Headset, Menu, Bell, ChevronRight,
  ChartNoAxesColumnIncreasing, Dice5, Clock3, ShieldCheck, Sparkles, UserRound,
  LogOut, CalendarDays, FileText, Users, Shuffle, History, CircleHelp,
  Gem, ArrowRight, CheckCircle2, Ticket, LayoutDashboard, Eye, EyeOff
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Props = { pageKey: string };
type NavigationItem = { href: string; label: string; icon: LucideIcon };
const regions = [
  { slug:"delhi-ncr", name:"Delhi-NCR", city:"Synchronized twin market", old:"07", time:"06:00 AM–01:00 PM · result at 01:30 PM" },
  { slug:"mumbai", name:"Mumbai", city:"Synchronized twin market", old:"24", time:"01:30–09:00 PM · result at 09:30 PM" }
];
type Market = typeof regions[number];
const sessionSchedule = [
  { name:"Morning", betting:"06:00 AM–01:00 PM", correction:"01:00–01:30 PM", result:"01:30 PM" },
  { name:"Evening", betting:"01:30–09:00 PM", correction:"09:00–09:30 PM", result:"09:30 PM" }
] as const;
const navMain:NavigationItem[] = [
  {href:"/",label:"Home",icon:HomeIcon},
  {href:"/dashboard",label:"Dashboard",icon:LayoutDashboard},
  {href:"/games",label:"Twin Markets",icon:Dice5},
  {href:"/my-play",label:"My Play",icon:Ticket},
  {href:"/results",label:"Results",icon:History},
  {href:"/charts",label:"Charts",icon:ChartNoAxesColumnIncreasing},
  {href:"/points",label:"Demo Points",icon:Gem},
];
const navOther:NavigationItem[] = [
  {href:"/membership",label:"Membership",icon:Crown},
  {href:"/profile",label:"My Profile",icon:UserRound},
  {href:"/support",label:"Support",icon:Headset},
];
const adminNav:NavigationItem[] = [
  {href:"/admin",label:"Overview",icon:LayoutDashboard},
  {href:"/admin/draws",label:"Demo Draw",icon:Shuffle},
  {href:"/admin/sessions",label:"Sessions",icon:CalendarDays},
  {href:"/admin/users",label:"Users",icon:Users},
  {href:"/admin/results",label:"Results",icon:FileText},
  {href:"/admin/audit",label:"Audit Logs",icon:ShieldCheck},
];

export default function AppShell({pageKey}:Props) {
  const router = useRouter();
  const [language,setLanguage] = useState("EN");
  const [toast,setToast] = useState("");
  const [number,setNumber] = useState<number|null>(null);
  const [drawBusy,setDrawBusy] = useState(false);
  const [drawFinalized,setDrawFinalized] = useState(false);
  const [correctionValue,setCorrectionValue] = useState("");
  const [prediction,setPrediction] = useState("7");
  const [submitted,setSubmitted] = useState(false);
  const [mobileMenu,setMobileMenu] = useState(false);
  const [nickname,setNickname] = useState("Lucky_King");
  const [isDemoUser,setIsDemoUser] = useState(false);
  const [isDemoAdmin,setIsDemoAdmin] = useState(false);
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [confirmPassword,setConfirmPassword] = useState("");
  const [showPassword,setShowPassword] = useState(false);
  const [showConfirmPassword,setShowConfirmPassword] = useState(false);
  useEffect(()=>{
    setIsDemoUser(sessionStorage.getItem("bajigar-demo-user")==="true");
    setIsDemoAdmin(sessionStorage.getItem("bajigar-admin-preview")==="true");
  },[]);
  const [region,setRegion] = useState("Delhi-NCR");
  const [session,setSession] = useState("Morning");
  const [selectedMarkets,setSelectedMarkets] = useState(regions.map(market=>market.slug));
  const [parchiMode,setParchiMode] = useState<"single"|"jodi">("single");
  const [drawMode,setDrawMode] = useState<"single"|"jodi">("single");
  useEffect(()=>{
    setNumber(null);
    setDrawFinalized(false);
    setCorrectionValue("");
  },[region,session,drawMode]);
  const isAdminPage = pageKey==="admin" || pageKey.startsWith("admin/");
  const isAuth = pageKey==="login" || pageKey==="signup";
  const isAccountPage = ["dashboard","my-play","points","profile"].includes(pageKey);
  const publicNav = [
    ...navMain.filter(item=>["/","/games","/results","/charts"].includes(item.href)),
    ...navOther.filter(item=>item.href==="/support")
  ];
  const adminExploreNav = navMain.filter(item=>["/","/games","/results","/charts"].includes(item.href));
  const visibleNav = isDemoAdmin ? [...adminExploreNav,...adminNav] : isDemoUser ? [...navMain,...navOther] : publicNav;
  const title = useMemo(() => {
    const names:Record<string,string> = {
      home:"Home",dashboard:"Dashboard",games:"Twin Markets","games/delhi-ncr":"Delhi-NCR",
      "games/mumbai":"Mumbai",
      "my-play":"My Play",results:"Latest Results",charts:"Charts & Statistics",points:"Demo Points",
      membership:"Membership Plans",profile:"My Profile",support:"Help & Support",
      admin:"Admin Overview","admin/draws":"Independent Demo Draw","admin/sessions":"Session Management",
      "admin/users":"User Management","admin/results":"Result Management","admin/audit":"Audit Logs",
      login:"Welcome Back",signup:"Create Your Account"
    };
    return names[pageKey] || "BAJIGAR 007";
  },[pageKey]);

  const notify = (msg:string) => { setToast(msg); window.setTimeout(()=>setToast(""),2800); };
  const enterDemoUser = () => {
    sessionStorage.removeItem("bajigar-admin-preview");
    sessionStorage.setItem("bajigar-demo-user","true");
    setIsDemoAdmin(false);
    setIsDemoUser(true);
    router.push("/dashboard");
  };
  const enterDemoAdmin = () => {
    sessionStorage.removeItem("bajigar-demo-user");
    sessionStorage.setItem("bajigar-admin-preview","true");
    setIsDemoUser(false);
    setIsDemoAdmin(true);
    router.push("/admin");
  };
  const signOutDemoUser = () => {
    sessionStorage.removeItem("bajigar-demo-user");
    sessionStorage.removeItem("bajigar-admin-preview");
    setIsDemoUser(false);
    setIsDemoAdmin(false);
    router.push("/");
  };
  const startDemoDraw = () => {
    if(drawBusy) return;
    setDrawBusy(true); setNumber(null); setDrawFinalized(false); setCorrectionValue("");
    window.setTimeout(()=>{
      const values = new Uint32Array(1);
      window.crypto.getRandomValues(values);
      const result = values[0] % (drawMode==="single"?10:100);
      setNumber(result);
      setCorrectionValue(drawMode==="jodi"?String(result).padStart(2,"0"):String(result));
      setDrawBusy(false);
      notify("Demo result generated. This frontend preview is not a production draw service.");
    },1500);
  };
  const finalizeDemoResult = () => {
    const isValid = drawMode==="single"
      ? /^[0-9]$/.test(correctionValue)
      : /^\d{1,2}$/.test(correctionValue);
    if(!isValid) {
      notify(drawMode==="single"?"Enter a single digit from 0 to 9.":"Enter a Jodi number from 00 to 99.");
      return;
    }
    setNumber(Number(correctionValue));
    setDrawFinalized(true);
    notify("Demo result finalized locally. No result was published to a live service.");
  };
  const doSubmit = (e:React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    notify(`Free-play ${parchiMode==="single"?"Single":"Jodi"} prediction saved for ${selectedMarkets.length} market(s), locally for this preview only.`);
  };
  const passwordChecks = [
    {label:"At least 8 characters",valid:password.length>=8},
    {label:"Uppercase and lowercase letters",valid:/[A-Z]/.test(password)&&/[a-z]/.test(password)},
    {label:"At least one number",valid:/\d/.test(password)},
    {label:"At least one special character",valid:/[^A-Za-z0-9]/.test(password)}
  ];
  const passwordIsStrong = passwordChecks.every(check=>check.valid);

  const NavItem = ({item}:{item:NavigationItem}) => {
    const Icon=item.icon;
    const active = (item.href==="/" && pageKey==="home") || (item.href!=="/" && pageKey.startsWith(item.href.slice(1)));
    return <Link key={item.href} href={item.href} className={`nav-link ${active?"active":""}`}><Icon size={17}/><span>{item.label}</span></Link>;
  };

  const Sidebar = () => <aside className="sidebar">
    <Link href="/" className="brand"><span className="brand-mark"><Crown size={21}/></span><span>BAJIGAR <em>007</em></span></Link>
    <div className="nav-label">Explore</div>{(isDemoAdmin?adminExploreNav:isDemoUser?navMain:publicNav.filter(item=>["/","/games","/results","/charts"].includes(item.href))).map(item=>NavItem({item}))}
    {isDemoUser&&<><div className="nav-label">Account</div>{navOther.map(item=>NavItem({item}))}</>}
    {!isDemoUser&&!isDemoAdmin&&<><div className="nav-label">Help</div>{publicNav.filter(item=>item.href==="/support").map(item=>NavItem({item}))}</>}
    {isDemoAdmin&&<><div className="nav-label">Administration · Preview</div>{adminNav.map(item=>NavItem({item}))}</>}
    <div className="sidebar-bottom"><div style={{display:"flex",gap:8,alignItems:"center"}}><ShieldCheck size={17} color="#e9c36e"/><b style={{fontSize:11}}>Free-play preview</b></div><p className="muted" style={{fontSize:10,lineHeight:1.5,margin:"8px 0 0"}}>No cash wagering, deposits or withdrawals. Demo points have no monetary value.</p></div>
  </aside>;

  const Header = () => <header className="topbar">
    <div style={{display:"flex",alignItems:"center",gap:10}}>
      <button className="icon-btn" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Toggle menu" aria-expanded={mobileMenu} aria-controls="mobile-navigation"><Menu size={18}/></button>
      <div className="desktop-only"><div style={{fontSize:14,fontWeight:800}}>{title}</div><div className="muted" style={{fontSize:10,marginTop:3}}>{isDemoAdmin?"Administrator preview · Not secured":isDemoUser?`Demo account · ${nickname}`:"Free-play preview · Sign in to view your account"}</div></div>
    </div>
    <div className="top-actions">
      {isDemoUser&&<div className="points-pill"><Gem size={15}/><b>1,250 PTS</b></div>}
      <select aria-label="Language" value={language} onChange={e=>setLanguage(e.target.value)} style={{background:"#171020",border:"1px solid #38274b",borderRadius:10,color:"#d8cce7",padding:"9px 8px",fontSize:10}}>
        <option value="EN">EN</option><option value="HI">हिंदी</option><option value="HE">Hinglish</option>
      </select>
      {(isDemoUser||isDemoAdmin)?<><button className="icon-btn" aria-label="Notifications" onClick={()=>notify("You're all caught up.")}><Bell size={17}/></button>{isDemoUser&&<Link href="/profile" className="icon-btn desktop-only" aria-label="My profile"><UserRound size={17}/></Link>}<button className="icon-btn" aria-label="Sign out of demo preview" onClick={signOutDemoUser}><LogOut size={17}/></button></>:<><Link href="/login" className="btn secondary desktop-only" style={{padding:"9px 12px"}}>Login</Link><Link href="/signup" className="btn gold desktop-only" style={{padding:"9px 12px"}}>Sign up</Link></>}
    </div>
  </header>;

  const GameCard = ({g,priority=false}:{g:Market;priority?:boolean}) => <article key={g.slug} className="card game-card">
    <Image src="/images/matka-pot-card.webp" alt="Decorative Matka pot and numbered paper slips" width={640} height={360} priority={priority}/>
    <div className="game-card-content">
      <div className="game-title-row"><div><div className="game-title">{g.name}</div><div className="muted" style={{fontSize:10,marginTop:4}}>{g.city}</div></div><span className="badge">DEMO PREVIEW</span></div>
      <div className="old-new"><span className="num-box">{g.old}</span><ChevronRight size={17} color="#9b8ba9"/><span className="num-box new placeholder">--</span><span className="muted" style={{fontSize:9}}>DEMO RESULT</span></div>
      <div className="meta"><span><Clock3 size={11} style={{display:"inline",verticalAlign:"middle"}}/> {g.time}</span></div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:12,gap:8}}>
        <span className="muted" style={{fontSize:9}}>Free-play · no cash value</span>
        <Link href={`/games/${g.slug}`} className="btn" style={{padding:"8px 11px"}}>View Game <ArrowRight size={13}/></Link>
      </div>
    </div>
  </article>;

  const PageHeading = ({sub}:{sub:string}) => <><h1 className="page-title">{title}</h1><p className="page-sub">{sub}</p></>;

  const Home = () => <div>
    <section className="hero">
      <Image className="hero-img" src="/images/matka-hero.png" alt="Ornate Matka pot with numbered Parchi slips in a purple and gold setting" fill priority/>
      <div className="hero-shade"/>
      <div className="hero-copy">
        <div className="eyebrow">Delhi-NCR × Mumbai · Synchronized twin markets</div>
        <h1>BAJIGAR 007<br/><span style={{color:"#f3c65c"}}>Single & Jodi Parchi</span></h1>
        <p>Explore both markets and try Single (0–9) or Jodi (00–99) free-play predictions. Demo points have no cash value.</p>
        <Link href="/games" className="btn gold">Explore Markets <ArrowRight size={14}/></Link>
      </div>
    </section>
    <div className="ticker"><span className="live-dot"/><b style={{color:"#f08a9a"}}>TODAY&apos;S BOARD</b><span>Delhi-NCR · Morning</span><span className="muted">|</span><span>Mumbai · Evening</span><span className="muted">|</span><span>Illustrative demo data</span></div>
    <div className="quick-grid">
      <Link href="/games" className="quick"><Dice5 size={25}/><span>Twin Markets</span></Link>
      <Link href="/results" className="quick"><History size={25}/><span>Today&apos;s Results</span></Link>
      <Link href="/charts" className="quick"><ChartNoAxesColumnIncreasing size={25}/><span>Monthly Charts</span></Link>
      <Link href="/support" className="quick"><Headset size={25}/><span>Help & Support</span></Link>
    </div>
    <div className="section-head"><div><h2>Today&apos;s Board</h2><p>Both synchronized markets are available in either Parchi mode.</p></div><Link href="/games" className="muted" style={{fontSize:11}}>Open board <ArrowRight size={12} style={{display:"inline"}}/></Link></div>
    <div className="grid-2">{regions.map(g=>GameCard({g}))}</div>
    <div className="card" style={{marginTop:16}}><div className="panel-title">Correction & result times · IST</div><div className="list-row"><span>Morning</span><b>Correction 01:00–01:30 PM · result at 01:30 PM</b></div><div className="list-row"><span>Evening</span><b>Correction 09:00–09:30 PM · result at 09:30 PM</b></div></div>
    {isDemoUser&&<><div className="section-head"><div><h2>Your activity</h2><p>A quick look at your demo account.</p></div><Link href="/dashboard" className="muted" style={{fontSize:11}}>Dashboard <ArrowRight size={12} style={{display:"inline"}}/></Link></div><div className="stat-grid"><div className="stat"><span className="muted" style={{fontSize:10}}>Demo points</span><strong>1,250</strong><small>Non-redeemable</small></div><div className="stat"><span className="muted" style={{fontSize:10}}>Predictions today</span><strong>1 / 2</strong><small>One session remaining</small></div><div className="stat"><span className="muted" style={{fontSize:10}}>Achievements</span><strong>08</strong><small>Badges collected</small></div><div className="stat"><span className="muted" style={{fontSize:10}}>Membership</span><strong style={{fontSize:18}}>Free</strong><small>Explore membership</small></div></div></>}
  </div>;

  const Auth = ({signup=false}:{signup?:boolean}) => <div className="form-card">
    <div style={{textAlign:"center",marginBottom:22}}><div className="brand-mark logo-pulse" style={{margin:"0 auto 12px"}}><Crown size={22}/></div><h1 style={{fontSize:23,margin:"0 0 7px"}}>{signup?"Create your account":"Welcome back"}</h1><p className="muted" style={{fontSize:11,margin:0}}>{signup?"Join BAJIGAR 007's free-play community.":"Sign in to continue to your dashboard."}</p></div>
    {signup&&<div className="notice" style={{marginBottom:16}}>Temporary demo signup is enabled for testing. Production account verification should use an email OTP; email delivery is not connected in this frontend.</div>}
    <form onSubmit={e=>{
      e.preventDefault();
      if(signup&&(!passwordIsStrong||password!==confirmPassword)){
        notify(!passwordIsStrong?"Please meet every password strength requirement.":"Passwords do not match.");
        return;
      }
      notify(signup?"Demo signup checked locally. No account or email OTP was created or sent.":"Demo login is a preview only; no credentials are checked.");
    }}>
      {signup&&<><div className="field"><label htmlFor="full-name">Full name (private)</label><input id="full-name" required placeholder="Your full name"/></div><div className="field"><label htmlFor="nickname">Public nickname</label><input id="nickname" required placeholder="Choose a nickname"/></div></>}
      <div className="field"><label htmlFor="email">Email address</label><input id="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com"/></div>
      <div className="field"><label htmlFor="password">Password</label><div className="password-input"><input id="password" type={showPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} autoComplete={signup?"new-password":"current-password"} placeholder="At least 8 characters"/><button className="password-toggle" type="button" aria-label={showPassword?"Hide password":"Show password"} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={16}/>:<Eye size={16}/>}</button></div></div>
      {signup&&<><div className="password-checklist" aria-live="polite">{passwordChecks.map(check=><div key={check.label} className={check.valid?"password-check valid":"password-check"}><CheckCircle2 size={13}/>{check.label}</div>)}</div><div className="field"><label htmlFor="confirm-password">Confirm password</label><div className="password-input"><input id="confirm-password" type={showConfirmPassword?"text":"password"} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} required minLength={8} autoComplete="new-password" placeholder="Re-enter your password"/><button className="password-toggle" type="button" aria-label={showConfirmPassword?"Hide confirmation":"Show confirmation"} onClick={()=>setShowConfirmPassword(!showConfirmPassword)}>{showConfirmPassword?<EyeOff size={16}/>:<Eye size={16}/>}</button></div>{confirmPassword.length>0&&<small className={password===confirmPassword?"password-match":"password-mismatch"}>{password===confirmPassword?"Passwords match":"Passwords do not match"}</small>}</div></>}
      {!signup&&<div style={{textAlign:"right",fontSize:10,color:"#c29aff"}}><Link href="/support">Forgot password?</Link></div>}
      <button className="btn" type="submit" style={{width:"100%",marginTop:17}}>{signup?"Continue with demo signup":"Login"} <ArrowRight size={14}/></button>
    </form>
    {!signup&&<div className="demo-login"><p className="muted" style={{fontSize:10,margin:"0 0 9px"}}>Testing the prototype?</p><button className="btn secondary" type="button" onClick={enterDemoUser}>Continue as demo user</button><button className="btn secondary" type="button" onClick={enterDemoAdmin}>Open admin preview · not secured</button></div>}
    <p className="muted" style={{textAlign:"center",fontSize:11,marginTop:20}}>{signup?"Already registered? ":"New to BAJIGAR 007? "}<Link style={{color:"#d1a7ff",fontWeight:800}} href={signup?"/login":"/signup"}>{signup?"Login":"Create an account"}</Link></p>
    <p style={{fontSize:9,lineHeight:1.5,color:"#83778e",textAlign:"center"}}>Frontend demonstration only. No real account, database, password storage, or email verification is connected.</p>
  </div>;

  const AccountGate = () => <><PageHeading sub="Your demo profile is available after signing in."/><div className="card"><h2 className="panel-title">Sign in to view your account</h2><p className="muted" style={{fontSize:11}}>This preview keeps the public home separate from profile, points, and play history.</p><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><Link href="/login" className="btn">Login</Link><Link href="/signup" className="btn secondary">Create account</Link></div></div></>;
  const AdminGate = () => <><PageHeading sub="Administrative tools are hidden unless you enter the separate preview mode."/><div className="card" style={{maxWidth:600}}><h2 className="panel-title">Admin preview access</h2><p className="muted" style={{fontSize:11}}>This browser-only demo gate is not real authentication or authorization. Production admin controls and participant data must be protected by a secure backend.</p><button className="btn gold" onClick={enterDemoAdmin}>Enter admin preview</button><p className="muted" style={{fontSize:10,marginTop:12}}>The chart uses sample counts only. No live predictions or users are connected.</p></div></>;

  const Games = () => <><PageHeading sub="Both synchronized markets are available together. Choose Single or Jodi on the free-play board."/><div className="grid-2">{regions.map((g,index)=>GameCard({g,priority:index===0}))}</div><div className="card" style={{marginTop:16}}><div className="panel-title">Daily schedule · IST</div>{sessionSchedule.map(item=><div key={item.name}><div className="list-row"><span>{item.name} free-play window</span><b>{item.betting}</b></div><div className="list-row"><span>{item.name} correction window</span><b>{item.correction} · result at {item.result}</b></div></div>)}<p className="muted" style={{fontSize:10}}>Schedule shown for this UI preview. Predictions use non-redeemable demo points only; no wagering or cash prizes.</p></div></>;

  const GameDetail = () => {
    const g=regions.find(x=>pageKey.endsWith(x.slug))||regions[0];
    return <><PageHeading sub="Choose one or both synchronized markets and make a Single or Jodi free-play prediction."/><div className="grid-2">{regions.map((market,index)=>GameCard({g:market,priority:index===0}))}</div><div className="card" style={{marginTop:16}}><h2 className="panel-title">Free-play Parchi board</h2><p className="muted" style={{fontSize:11,marginTop:-6}}>Currently viewing {g.name}. Select either or both markets; both Parchi modes are available.</p><div className="market-select">{regions.map(market=><label className="market-option" key={market.slug}><input type="checkbox" checked={selectedMarkets.includes(market.slug)} onChange={e=>{setSelectedMarkets(current=>e.target.checked?[...current,market.slug]:current.filter(slug=>slug!==market.slug));setSubmitted(false);}}/><span><b>{market.name}</b><small>Synchronized market</small></span></label>)}</div><div className="mode-tabs" role="group" aria-label="Parchi mode"><button type="button" className={parchiMode==="single"?"mode-tab active":"mode-tab"} aria-pressed={parchiMode==="single"} onClick={()=>{setParchiMode("single");setPrediction("7");setSubmitted(false);}}>Single · 0–9</button><button type="button" className={parchiMode==="jodi"?"mode-tab active":"mode-tab"} aria-pressed={parchiMode==="jodi"} onClick={()=>{setParchiMode("jodi");setPrediction("07");setSubmitted(false);}}>Jodi · 00–99</button></div><form onSubmit={doSubmit}><div className="field"><span id="parchi-number-label" className="field-label">{parchiMode==="single"?"Select one digit":"Select a Jodi number"}</span>{parchiMode==="single"?<div className="number-grid single-grid" role="group" aria-labelledby="parchi-number-label">{Array.from({length:10},(_,i)=><button type="button" key={i} className={prediction===String(i)?"number-choice selected":"number-choice"} aria-pressed={prediction===String(i)} onClick={()=>{setPrediction(String(i));setSubmitted(false);}}>{i}</button>)}</div>:<div className="number-grid jodi-grid" role="group" aria-labelledby="parchi-number-label">{Array.from({length:100},(_,i)=>{const value=String(i).padStart(2,"0");return <button type="button" key={value} className={prediction===value?"number-choice selected":"number-choice"} aria-pressed={prediction===value} onClick={()=>{setPrediction(value);setSubmitted(false);}}>{value}</button>;})}</div>}</div><p className="muted" style={{fontSize:10}}>Free-play simulation only. Demo points have no cash value; results are independent of predictions.</p><button className="btn" disabled={submitted||selectedMarkets.length===0}>{submitted?"Demo prediction recorded":"Save free-play prediction"}</button>{selectedMarkets.length===0&&<p className="password-mismatch" role="alert">Select at least one market to continue.</p>}</form></div></>;
  };

  const AdminDraw = () => {
    const counts = drawMode==="single"
      ? [12,8,17,6,15,9,21,11,5,13]
      : Array.from({length:100},(_,i)=>(i*7+11)%23+1);
    const maxCount = Math.max(...counts);
    const schedule = sessionSchedule.find(item=>item.name===session) ?? sessionSchedule[0];
    return <><PageHeading sub="Generate an independent demo result, review its correction window, and finalize it. Sample prediction counts are visible only in this admin preview and never determine results."/><div className="grid-2"><div className="card"><h3 className="panel-title">Draw configuration</h3><div className="field"><label htmlFor="draw-market">Market</label><select id="draw-market" value={region} disabled={drawBusy} onChange={e=>setRegion(e.target.value)}>{regions.map(r=><option key={r.name}>{r.name}</option>)}</select></div><div className="field"><label htmlFor="draw-session">Session</label><select id="draw-session" value={session} disabled={drawBusy} onChange={e=>{setSession(e.target.value);setNumber(null);setDrawFinalized(false);}}><option>Morning</option><option>Evening</option></select></div><div className="field"><label htmlFor="draw-mode">Parchi mode</label><select id="draw-mode" value={drawMode} disabled={drawBusy} onChange={e=>{setDrawMode(e.target.value==="jodi"?"jodi":"single");setNumber(null);setDrawFinalized(false);}}><option value="single">Single · 0–9</option><option value="jodi">Jodi · 00–99</option></select></div><button className="btn gold" disabled={drawBusy} onClick={startDemoDraw}><Shuffle size={15} className={drawBusy?"draw-spinner":""}/>{drawBusy?"Selecting Parchi…":"Generate independent demo result"}</button><p className="muted" style={{fontSize:10,lineHeight:1.6,marginTop:13}}>Browser-only preview. Live result publication, role security, and schedule enforcement require a secured backend.</p></div><div className="card" style={{textAlign:"center",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:290}}><div className="game-icon" style={{width:68,height:68,borderRadius:20}}><Shuffle size={30}/></div><p className="eyebrow" style={{marginTop:17}}>{drawFinalized?"Finalized demo result":"Provisional demo result"}</p><div className={`demo-result-number ${drawBusy?"result-shuffling":number!==null?"result-reveal":""}`}>{drawBusy?"…":number===null?"—":drawMode==="jodi"?String(number).padStart(2,"0"):number}</div><p className="muted" style={{fontSize:11}}>{drawBusy?"Mixing slips independently":number!==null?`${region} · ${session} session · ${drawFinalized?"Finalized locally":"Awaiting correction / finalization"}`:"No demo result generated"}</p>{number!==null&&<div className="admin-correction"><div className="notice">Correction window: {schedule.correction} · scheduled result: {schedule.result} IST</div><div className="field"><label htmlFor="result-correction">Correct result before finalizing</label><input id="result-correction" type="text" inputMode="numeric" maxLength={drawMode==="jodi"?2:1} value={correctionValue} disabled={drawFinalized} onChange={e=>setCorrectionValue(e.target.value.replace(/\D/g,""))} aria-describedby="correction-help"/></div><small id="correction-help" className="muted">Enter {drawMode==="jodi"?"00–99":"0–9"}. This is a local demo correction only.</small><button type="button" className="btn gold" disabled={drawFinalized} onClick={finalizeDemoResult}>{drawFinalized?"Result finalized":"Finalize demo result"}</button></div>}</div></div><div className="card" style={{marginTop:15}}><h3 className="panel-title">Admin-only sample prediction counts by number</h3><p className="muted" style={{fontSize:10}}>Illustrative demo people per selected number—not live users or bets. This chart is not used to select or change the independently generated result.</p><div className="admin-count-grid" role="img" aria-label={`${drawMode==="single"?"Single":"Jodi"} illustrative participant counts by number`}>{counts.map((count,index)=>{const label=drawMode==="jodi"?String(index).padStart(2,"0"):String(index);return <div className="admin-count-item" key={label} title={`${label}: ${count} illustrative demo participants`}><span>{count}</span><div className="admin-count-track"><span style={{height:`${Math.round(count/maxCount*100)}%`}}/></div><small>{label}</small></div>;})}</div><div className="notice" style={{marginTop:12}}>For a real system, participant totals must come from an access-controlled, audited backend. Do not use this sample chart to determine outcomes.</div></div></>;
  };

  const Dashboard = () => <><PageHeading sub="Your profile, free-play activity and achievements at a glance."/><div className="stat-grid"><div className="stat"><small>Demo points</small><strong>1,250</strong><small>Non-redeemable</small></div><div className="stat"><small>Today&apos;s predictions</small><strong>1 / 2</strong><small>Daily limit</small></div><div className="stat"><small>Achievements</small><strong>08</strong><small>Badges earned</small></div><div className="stat"><small>Current plan</small><strong style={{fontSize:18}}>Free</strong><small>Member since today</small></div></div><div className="grid-2" style={{marginTop:15}}><div className="card"><h3 className="panel-title">Today&apos;s participation</h3><div className="progress"><span style={{width:"50%"}}/></div><p className="muted" style={{fontSize:10}}>1 of 2 free session opportunities used.</p><Link href="/games" className="btn">Explore markets</Link></div><div className="card"><h3 className="panel-title">Next session</h3><div style={{fontSize:24,fontWeight:900}}>01:30 PM</div><p className="muted" style={{fontSize:10}}>Evening free-play window · IST</p><span className="status wait">SCHEDULED</span></div></div><div className="card" style={{marginTop:15}}><h3 className="panel-title">Recent activity</h3><div className="list-row"><span>Delhi-NCR · Morning</span><b>Free-play prediction submitted</b></div><div className="list-row"><span>Daily login achievement</span><b style={{color:"#e8c36b"}}>+25 demo pts</b></div></div></>;

  const Results = () => <><PageHeading sub="Published demo draw results. Historical data is for entertainment and does not predict future outcomes."/><div className="grid-2">{regions.map(g=><div className="card" key={g.slug}><div className="muted" style={{fontSize:10}}>{g.city}</div><h3 style={{margin:"8px 0"}}>{g.name}</h3><div className="old-new"><span className="num-box">{g.old}</span><ChevronRight/><span className="num-box placeholder">XX</span></div><div className="meta">Last updated · Demo data</div></div>)}</div><div className="card" style={{marginTop:16}}><h3 className="panel-title">Result history</h3><div className="table-wrap"><table><thead><tr><th>Region</th><th>Session</th><th>Result</th><th>Date</th><th>Status</th></tr></thead><tbody>{regions.map((g,i)=><tr key={g.slug}><td>{g.name}</td><td>{i===0?"Morning":"Evening"}</td><td>{g.old}</td><td>19 Nov 2026</td><td><span className="badge">Demo</span></td></tr>)}</tbody></table></div></div></>;

  const Charts = () => <><PageHeading sub="Public date-wise monthly result history. All values shown here are clearly marked illustrative demo data."/><div className="grid-2"><div className="card"><h3 className="panel-title">Demo activity by market</h3>{regions.map((g,i)=><div key={g.slug} style={{margin:"18px 0"}}><div className="list-row" style={{border:0,padding:"0 0 8px"}}><span>{g.name}</span><b>{[72,48][i]}%</b></div><div className="progress"><span style={{width:`${[72,48][i]}%`}}/></div></div>)}</div><div className="card"><h3 className="panel-title">Recent activity</h3><div style={{height:180,display:"flex",alignItems:"end",gap:12,padding:"15px 8px"}}>{[35,55,42,77,60,88,53].map((v,i)=><div key={i} style={{flex:1,height:`${v}%`,borderRadius:"7px 7px 2px 2px",background:"linear-gradient(180deg,#d9ff4f,#a87920)",position:"relative"}}><span style={{position:"absolute",bottom:-19,left:"50%",transform:"translateX(-50%)",fontSize:9,color:"#8f849e"}}>{["M","T","W","T","F","S","S"][i]}</span></div>)}</div></div></div><div className="card" style={{marginTop:16}}><h3 className="panel-title">November 2026 · Monthly demo chart</h3><div className="table-wrap"><table><thead><tr><th>Date</th><th>Market</th><th>Morning Single</th><th>Evening Jodi</th><th>Data</th></tr></thead><tbody>{["25","24","23","22","21","20"].map((day,i)=><tr key={day}><td>{day} Nov 2026</td><td>{regions[i%2].name}</td><td>{["7","2","9","0","4","6"][i]}</td><td>{["07","42","91","08","33","65"][i]}</td><td><span className="badge">Illustrative</span></td></tr>)}</tbody></table></div></div><p className="muted" style={{fontSize:10,marginTop:13}}>Charts are illustrative only. Past outcomes do not influence or predict independent demo results.</p></>;

  const Points = () => <><PageHeading sub="A fictional engagement score for achievements. Demo points have no cash value."/><div className="card" style={{maxWidth:500}}><div className="muted" style={{fontSize:11}}>Available demo points</div><div style={{fontSize:38,fontWeight:900,color:"#f3ce76",margin:"8px 0"}}>1,250 <span style={{fontSize:12}}>PTS</span></div><span className="badge">Non-transferable · Non-redeemable</span><div className="list-row" style={{marginTop:16}}><span>Welcome allocation</span><b>+1,000</b></div><div className="list-row"><span>Daily login achievement</span><b>+25</b></div><div className="list-row"><span>Weekly activity badge</span><b>+225</b></div></div></>;

  const Membership = () => <><PageHeading sub="Optional cosmetic and convenience features. Membership never affects predictions or results."/><div className="grid-3">{[{name:"Free",price:"₹0",color:"#a99ab8",items:["Basic dashboard","Free-play access","Basic result history","Standard support"]},{name:"Gold Premium",price:"₹499",color:"#f0c66a",items:["Gold profile badge","Exclusive themes","Ad-free interface","Advanced history charts","Premium support"]},{name:"Diamond Premium",price:"₹999",color:"#a9c9ff",items:["All Gold benefits","Diamond profile badge","Exclusive themes","Saved chart filters","Priority support"]}].map((p,i)=><div className="card" key={p.name} style={{borderColor:i===1?"#84612f":i===2?"#4c6387":"#49365b"}}><div style={{display:"flex",alignItems:"center",gap:8,color:p.color}}>{i===2?<Gem/>:i===1?<Crown/>:<Sparkles/>}<b>{p.name}</b></div><div style={{fontSize:29,fontWeight:900,margin:"15px 0"}}>{p.price}<span className="muted" style={{fontSize:10,fontWeight:400}}>/ month</span></div>{p.items.map(x=><div className="list-row" key={x}><span>{x}</span><CheckCircle2 size={14} color="#7ad8a9"/></div>)}<button className={`btn ${i===1?"gold":"secondary"}`} style={{width:"100%",marginTop:15}} onClick={()=>notify("Membership checkout is a non-functional frontend placeholder.")}>{i===0?"Current plan":"Preview plan"}</button></div>)}</div><p className="muted" style={{fontSize:10,marginTop:14}}>Illustrative prices only. No payment processing is connected. Membership benefits are separate from points and game participation.</p></>;

  const Profile = () => <><PageHeading sub="Manage your private account details and public display identity."/><div className="card" style={{maxWidth:600}}><div style={{display:"flex",alignItems:"center",gap:13,marginBottom:20}}><div className="game-icon"><UserRound/></div><div><b>{nickname}</b><div className="muted" style={{fontSize:10}}>Public UID · MK10245</div></div></div><div className="field"><label htmlFor="profile-nickname">Public nickname</label><input id="profile-nickname" value={nickname} onChange={e=>setNickname(e.target.value)}/></div><div className="field"><label htmlFor="profile-email">Email address (private)</label><input id="profile-email" value="demo@example.com" readOnly/></div><div className="field"><label htmlFor="profile-language">Language preference</label><select id="profile-language" value={language} onChange={e=>setLanguage(e.target.value)}><option value="EN">English</option><option value="HI">हिंदी</option><option value="HE">Hinglish</option></select></div><button className="btn" onClick={()=>notify("Profile updated in local preview only.")}>Save changes</button></div></>;

  const Support = () => <><PageHeading sub="Find answers or send a support request."/><div className="grid-2"><div className="card"><CircleHelp size={24} color="#c49aff"/><h3 className="panel-title" style={{marginTop:12}}>Frequently asked questions</h3>{["How do I create an account?","How are demo points used?","When do sessions open?","How are Parchi results generated?"].map(q=><div className="list-row" key={q}><span>{q}</span><ChevronRight size={14}/></div>)}</div><div className="card"><h3 className="panel-title">Contact support</h3><div className="field"><label htmlFor="support-subject">Subject</label><input id="support-subject" placeholder="What do you need help with?"/></div><div className="field"><label htmlFor="support-message">Message</label><textarea id="support-message" rows={4} placeholder="Describe your question"/></div><button className="btn" onClick={()=>notify("Support form is a frontend demo; connect a backend to send tickets.")}>Submit request</button></div></div></>;

  const AdminOverview = () => <><PageHeading sub="Administrative controls and platform overview. Demo data only; secure backend authorization is not connected."/><div className="stat-grid"><div className="stat"><small>Registered users</small><strong>1,248</strong><small>Illustrative</small></div><div className="stat"><small>Active markets</small><strong>02</strong><small>Delhi-NCR + Mumbai</small></div><div className="stat"><small>Scheduled sessions</small><strong>02</strong><small>Demo schedule</small></div><div className="stat"><small>Draws published</small><strong>24</strong><small>Sample records</small></div></div><div className="grid-2" style={{marginTop:15}}><div className="card"><h3 className="panel-title">Independent demo draw</h3><p className="muted" style={{fontSize:11}}>Run an independently generated demo draw and inspect its sample audit history.</p><Link href="/admin/draws" className="btn">Open demo draw</Link></div><div className="card"><h3 className="panel-title">Session management</h3><p className="muted" style={{fontSize:11}}>Review the synchronized morning/evening schedule.</p><Link href="/admin/sessions" className="btn secondary">Manage sessions</Link></div></div></>;

  const AdminTable = ({kind}:{kind:"users"|"results"|"audit"}) => {
    const rows = kind==="users"?[["MK10245","Lucky_King","Active","Free"],["MK10246","Delhi_Rider","Active","Free"],["MK10247","Royal_Star","Paused","Free"]]:kind==="results"?[["Delhi-NCR","Morning","7","Illustrative"],["Mumbai","Evening","24","Illustrative"]]:[["DRAW-1024","Delhi-NCR","13:31 IST","Generated"],["DRAW-1023","Mumbai","21:31 IST","Generated"]];
    const headers=kind==="users"?["UID","Nickname","Status","Plan"]:kind==="results"?["Region","Session","Result","Status"]:["Draw ID","Region","Timestamp","Action"];
    return <><PageHeading sub="Illustrative administrative records. Connect secure backend authorization before production use."/><div className="card"><div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div></div></>;
  };

  const AdminSessions = () => <><PageHeading sub="Betting, correction, and result times shared by Delhi-NCR and Mumbai · IST."/><div className="card">{regions.map(g=><div className="list-row" key={g.slug}><div><b>{g.name}</b><div className="muted" style={{fontSize:10}}>Twin market · IST</div></div><div style={{textAlign:"right"}}><b>{g.time}</b><div><span className="badge">DEMO PREVIEW</span></div></div></div>)}{sessionSchedule.map(item=><div key={item.name} className="admin-schedule"><h3 className="panel-title">{item.name} session</h3><div className="list-row"><span>Free-play window</span><b>{item.betting}</b></div><div className="list-row"><span>Admin correction window</span><b>{item.correction}</b></div><div className="list-row"><span>Result finalization</span><b>{item.result} IST</b></div></div>)}<p className="muted" style={{fontSize:10}}>Preview schedule only; production correction windows must be enforced and audited by a secured server.</p></div></>;

  // Invoke these local render helpers directly so parent state updates preserve form DOM and focus.
  let content:React.ReactNode;
  if(pageKey==="home") content=Home();
  else if(pageKey==="login") content=Auth({});
  else if(pageKey==="signup") content=Auth({signup:true});
  else if(pageKey==="games") content=Games();
  else if(pageKey.startsWith("games/")) content=GameDetail();
  else if(pageKey==="dashboard") content=Dashboard();
  else if(pageKey==="my-play") content=<><PageHeading sub="Your free-play prediction history."/><div className="card"><div className="list-row"><span>Delhi-NCR · Morning · Single 7</span><span className="badge">Demo submitted</span></div><div className="list-row"><span>Daily activity challenge</span><span className="badge">Completed</span></div><p className="muted" style={{fontSize:10}}>No financial stakes or cash rewards are associated with this history.</p></div></>;
  else if(pageKey==="results"||pageKey==="admin/results") content=pageKey==="results"?Results():AdminTable({kind:"results"});
  else if(pageKey==="charts") content=Charts();
  else if(pageKey==="points") content=Points();
  else if(pageKey==="membership") content=Membership();
  else if(pageKey==="profile") content=Profile();
  else if(pageKey==="support") content=Support();
  else if(pageKey==="admin") content=AdminOverview();
  else if(pageKey==="admin/draws") content=AdminDraw();
  else if(pageKey==="admin/sessions") content=AdminSessions();
  else if(pageKey==="admin/users") content=AdminTable({kind:"users"});
  else if(pageKey==="admin/audit") content=AdminTable({kind:"audit"});
  else content=<><PageHeading sub="This page is part of the frontend prototype."/><div className="card"><p className="muted">Use the navigation to explore the available screens.</p><Link className="btn" href="/">Return home</Link></div></>;
  if(isAccountPage&&!isDemoUser) content=AccountGate();
  if(isAdminPage&&!isDemoAdmin) content=AdminGate();

  if(isAuth) return <main className="app-bg" style={{minHeight:"100vh",padding:"20px"}}><div style={{maxWidth:1100,margin:"0 auto"}}><Link href="/" className="brand"><span className="brand-mark logo-pulse"><Crown size={21}/></span><span>BAJIGAR <em style={{color:"#f3c65c",fontStyle:"normal"}}>007</em></span></Link>{Auth({signup:pageKey==="signup"})}</div>{toast&&<div className="toast">{toast}</div>}</main>;

  return <main className="app-bg"><div className="shell">{Sidebar()}<div className="main">{Header()}{mobileMenu&&<div id="mobile-navigation" className="card" style={{marginTop:10,display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:5}}>{visibleNav.map(item=><Link key={item.href} className="nav-link" href={item.href} onClick={()=>setMobileMenu(false)}><item.icon size={15}/>{item.label}</Link>)}</div>}{content}<footer style={{borderTop:"1px solid #2b2035",marginTop:30,padding:"18px 0",fontSize:10,color:"#81758d",display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><span>© 2026 BAJIGAR 007 · Frontend preview</span><span>Free-play simulation · No cash value</span></footer></div></div>
    <nav className="bottom-nav" aria-label="Primary navigation"><Link className={pageKey==="home"?"active":""} href="/"><HomeIcon/><span>Home</span></Link>{isDemoAdmin?<Link className={pageKey==="admin/draws"?"active":""} href="/admin/draws"><Shuffle/><span>Draw</span></Link>:isDemoUser?<Link className={pageKey==="my-play"?"active":""} href="/my-play"><Trophy/><span>My Play</span></Link>:<Link className={pageKey==="games"?"active":""} href="/games"><Dice5/><span>Markets</span></Link>}{isDemoAdmin?<Link className={pageKey==="admin/sessions"?"active":""} href="/admin/sessions"><CalendarDays/><span>Sessions</span></Link>:isDemoUser?<Link className={pageKey==="points"?"active":""} href="/points"><Gem/><span>Points</span></Link>:<Link className={pageKey==="charts"?"active":""} href="/charts"><ChartNoAxesColumnIncreasing/><span>Charts</span></Link>}<Link className={pageKey==="results"?"active":""} href="/results"><ChartNoAxesColumnIncreasing/><span>Results</span></Link>{isDemoAdmin?<Link className={pageKey==="admin"?"active":""} href="/admin"><ShieldCheck/><span>Admin</span></Link>:isDemoUser?<Link className={pageKey==="profile"?"active":""} href="/profile"><UserRound/><span>Account</span></Link>:<Link className={pageKey==="login"?"active":""} href="/login"><UserRound/><span>Login</span></Link>}</nav>
    {toast&&<div className="toast">{toast}</div>}
  </main>;
}
