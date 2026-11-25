"use client";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Crown, Home, Trophy, Wallet, Landmark, Headset, Menu, Bell, Search, ChevronRight,
  ChartNoAxesColumnIncreasing, Dice5, Clock3, ShieldCheck, Sparkles, UserRound,
  Settings, LogOut, CalendarDays, FileText, Users, Shuffle, History, CircleHelp,
  Gem, Languages, LockKeyhole, ArrowRight, CheckCircle2, SlidersHorizontal, Ticket,
  LayoutDashboard, BadgeCheck, Gift, X
} from "lucide-react";

type Props = { pageKey: string };
const regions = [
  { slug:"delhi-bazar", name:"Delhi Bazar", city:"Northern Region", old:"29", status:"Open", time:"09:00 AM – 11:00 AM", tint:"green" },
  { slug:"bombay-bazar", name:"Bombay Bazar", city:"Western Region", old:"84", status:"Wait", time:"05:00 PM – 07:00 PM", tint:"rose" },
  { slug:"sonari-bazaar", name:"Sonari Bazaar", city:"Northeastern Region", old:"63", status:"Closed", time:"05:00 PM – 07:00 PM", tint:"violet" }
];
const navMain = [
  {href:"/",label:"Home",icon:Home},
  {href:"/dashboard",label:"Dashboard",icon:LayoutDashboard},
  {href:"/games",label:"Regional Games",icon:Dice5},
  {href:"/my-play",label:"My Play",icon:Ticket},
  {href:"/results",label:"Results",icon:History},
  {href:"/charts",label:"Charts",icon:ChartNoAxesColumnIncreasing},
  {href:"/points",label:"Demo Points",icon:Gem},
];
const navOther = [
  {href:"/membership",label:"Membership",icon:Crown},
  {href:"/profile",label:"My Profile",icon:UserRound},
  {href:"/support",label:"Support",icon:Headset},
];
const adminNav = [
  {href:"/admin",label:"Overview",icon:LayoutDashboard},
  {href:"/admin/draws",label:"Parchi Draw",icon:Shuffle},
  {href:"/admin/sessions",label:"Sessions",icon:CalendarDays},
  {href:"/admin/users",label:"Users",icon:Users},
  {href:"/admin/results",label:"Results",icon:FileText},
  {href:"/admin/audit",label:"Audit Logs",icon:ShieldCheck},
];

export default function AppShell({pageKey}:Props) {
  const [language,setLanguage] = useState("EN");
  const [toast,setToast] = useState("");
  const [number,setNumber] = useState<number|null>(null);
  const [drawBusy,setDrawBusy] = useState(false);
  const [prediction,setPrediction] = useState("7");
  const [submitted,setSubmitted] = useState(false);
  const [mobileMenu,setMobileMenu] = useState(false);
  const [query,setQuery] = useState("");
  const [nickname,setNickname] = useState("Lucky_King");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [region,setRegion] = useState("Delhi Bazar");
  const [session,setSession] = useState("Morning");
  const [activeTab,setActiveTab] = useState("All");
  const isAdmin = pageKey.startsWith("admin");
  const isAuth = pageKey==="login" || pageKey==="signup";
  const current = pageKey==="home" ? "/" : `/${pageKey}`;
  const title = useMemo(() => {
    const names:Record<string,string> = {
      home:"Home",dashboard:"Dashboard",games:"Regional Games","games/delhi-bazar":"Delhi Bazar",
      "games/bombay-bazar":"Bombay Bazar","games/sonari-bazaar":"Sonari Bazaar",
      "my-play":"My Play",results:"Latest Results",charts:"Charts & Statistics",points:"Demo Points",
      membership:"Membership Plans",profile:"My Profile",support:"Help & Support",
      admin:"Admin Overview","admin/draws":"Random Parchi Draw","admin/sessions":"Session Management",
      "admin/users":"User Management","admin/results":"Result Management","admin/audit":"Audit Logs",
      login:"Welcome Back",signup:"Create Your Account"
    };
    return names[pageKey] || "BAJIGAR 365";
  },[pageKey]);

  const notify = (msg:string) => { setToast(msg); window.setTimeout(()=>setToast(""),2800); };
  const startDemoDraw = () => {
    if(drawBusy) return;
    setDrawBusy(true); setNumber(null);
    window.setTimeout(()=>{
      const values = new Uint32Array(1);
      window.crypto.getRandomValues(values);
      setNumber((values[0] % 10) + 1);
      setDrawBusy(false);
      notify("Demo result generated. This frontend preview is not a production draw service.");
    },1500);
  };
  const doSubmit = (e:React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    notify("Demo prediction saved locally for this preview only.");
  };

  const NavItem = ({item}:{item:any}) => {
    const Icon=item.icon;
    const active = (item.href==="/" && pageKey==="home") || (item.href!=="/" && pageKey.startsWith(item.href.slice(1)));
    return <Link href={item.href} className={`nav-link ${active?"active":""}`}><Icon size={17}/><span>{item.label}</span></Link>;
  };

  const Sidebar = () => <aside className="sidebar">
    <Link href="/" className="brand"><span className="brand-mark"><Crown size={21}/></span><span>BAJIGAR <em>365</em></span></Link>
    <div className="nav-label">Workspace</div>{navMain.map((item)=><NavItem key={item.href} item={item}/>)}
    <div className="nav-label">Account</div>{navOther.map((item)=><NavItem key={item.href} item={item}/>)}
    <div className="nav-label">Administration</div>{adminNav.map((item)=><NavItem key={item.href} item={item}/>)}
    <div className="sidebar-bottom"><div style={{display:"flex",gap:8,alignItems:"center"}}><ShieldCheck size={17} color="#e9c36e"/><b style={{fontSize:11}}>Free-play preview</b></div><p className="muted" style={{fontSize:10,lineHeight:1.5,margin:"8px 0 0"}}>No cash wagering, deposits or withdrawals. Demo points have no monetary value.</p></div>
  </aside>;

  const Header = () => <header className="topbar">
    <div style={{display:"flex",alignItems:"center",gap:10}}>
      <button className="icon-btn" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Toggle menu"><Menu size={18}/></button>
      <div className="desktop-only"><div style={{fontSize:14,fontWeight:800}}>{title}</div><div className="muted" style={{fontSize:10,marginTop:3}}>Good evening, {nickname}</div></div>
    </div>
    <div className="top-actions">
      <div className="points-pill"><Gem size={15}/><b>1,250 PTS</b></div>
      <select aria-label="Language" value={language} onChange={e=>setLanguage(e.target.value)} style={{background:"#171020",border:"1px solid #38274b",borderRadius:10,color:"#d8cce7",padding:"9px 8px",fontSize:10}}>
        <option value="EN">EN</option><option value="HI">हिंदी</option><option value="HE">Hinglish</option>
      </select>
      <button className="icon-btn" aria-label="Notifications" onClick={()=>notify("You're all caught up.")}><Bell size={17}/></button>
      <Link href="/profile" className="icon-btn desktop-only"><UserRound size={17}/></Link>
    </div>
  </header>;

  const GameCard = ({g}:{g:any}) => <article className="card game-card">
    <Image src="/images/matka-pot-card.webp" alt="Decorative Matka pot and numbered paper slips" width={640} height={360}/>
    <div className="game-card-content">
      <div className="game-title-row"><div><div className="game-title">{g.name}</div><div className="muted" style={{fontSize:10,marginTop:4}}>{g.city}</div></div><span className={`status ${g.status==="Open"?"open":g.status==="Wait"?"wait":"closed"}`}>{g.status==="Open"?"● LIVE":g.status==="Wait"?"◷ WAIT":"● CLOSED"}</span></div>
      <div className="old-new"><span className="num-box">{g.old}</span><ChevronRight size={17} color="#9b8ba9"/><span className="num-box new placeholder">XX</span><span className="muted" style={{fontSize:9}}>LATEST</span></div>
      <div className="meta"><span><Clock3 size={11} style={{display:"inline",verticalAlign:"middle"}}/> {g.time}</span></div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:12,gap:8}}>
        <span className="muted" style={{fontSize:9}}>Free-play draw simulation</span>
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
        <div className="eyebrow">A traditional draw, reimagined</div>
        <h1>BAJIGAR 365<br/><span style={{color:"#f3c65c"}}>Matka Parchi</span></h1>
        <p>Explore regional draw sessions, watch the Parchi reveal and follow your free-play achievements.</p>
        <Link href="/games" className="btn gold">Explore Regions <ArrowRight size={14}/></Link>
      </div>
    </section>
    <div className="ticker"><span className="live-dot"/><b style={{color:"#f08a9a"}}>LIVE UPDATES</b><span>Delhi Bazar · Morning session</span><span className="muted">|</span><span>Bombay Bazar · Evening session</span><span className="muted">|</span><span>Demo results only</span></div>
    <div className="quick-grid">
      <Link href="/my-play" className="quick"><Ticket size={25}/><span>My Play</span></Link>
      <Link href="/points" className="quick"><Gem size={25}/><span>Demo Points</span></Link>
      <Link href="/games" className="quick"><Dice5 size={25}/><span>Matka</span></Link>
      <Link href="/charts" className="quick"><ChartNoAxesColumnIncreasing size={25}/><span>Charts</span></Link>
    </div>
    <div className="section-head"><div><h2>Regional Matka Games</h2><p>Choose a region to explore its free-play sessions.</p></div><Link href="/games" className="muted" style={{fontSize:11}}>View all <ArrowRight size={12} style={{display:"inline"}}/></Link></div>
    <div className="grid-3">{regions.map(g=><GameCard key={g.slug} g={g}/>)}</div>
    <div className="section-head"><div><h2>Your activity</h2><p>A quick look at your demo account.</p></div><Link href="/dashboard" className="muted" style={{fontSize:11}}>Dashboard <ArrowRight size={12} style={{display:"inline"}}/></Link></div>
    <div className="stat-grid">
      <div className="stat"><span className="muted" style={{fontSize:10}}>Demo points</span><strong>1,250</strong><small>Non-redeemable</small></div>
      <div className="stat"><span className="muted" style={{fontSize:10}}>Predictions today</span><strong>1 / 2</strong><small>One session remaining</small></div>
      <div className="stat"><span className="muted" style={{fontSize:10}}>Achievements</span><strong>08</strong><small>Badges collected</small></div>
      <div className="stat"><span className="muted" style={{fontSize:10}}>Membership</span><strong style={{fontSize:18}}>Free</strong><small>Explore membership</small></div>
    </div>
  </div>;

  const Auth = ({signup=false}:{signup?:boolean}) => <div className="form-card">
    <div style={{textAlign:"center",marginBottom:22}}><div className="brand-mark" style={{margin:"0 auto 12px"}}><Crown size={22}/></div><h1 style={{fontSize:23,margin:"0 0 7px"}}>{signup?"Create your account":"Welcome back"}</h1><p className="muted" style={{fontSize:11,margin:0}}>{signup?"Join BAJIGAR 365's free-play community.":"Sign in to continue to your dashboard."}</p></div>
    <form onSubmit={e=>{e.preventDefault();notify(signup?"Demo registration submitted. Connect a backend before real account creation.":"Demo login submitted. Authentication is not connected in this frontend preview.");}}>
      {signup&&<><div className="field"><label>Full name (private)</label><input required placeholder="Your full name"/></div><div className="field"><label>Public nickname</label><input required placeholder="Choose a nickname"/></div></>}
      <div className="field"><label>{signup?"Email address":"Email or User ID"}</label><input type={signup?"email":"text"} required placeholder={signup?"you@example.com":"Email or MK10245"}/></div>
      {signup&&<div className="field"><label>Phone number (optional)</label><input placeholder="+91"/></div>}
      <div className="field"><label>Password</label><input type="password" required minLength={8} placeholder="At least 8 characters"/></div>
      {signup&&<div className="field"><label>Confirm password</label><input type="password" required minLength={8} placeholder="Re-enter password"/></div>}
      {!signup&&<div style={{textAlign:"right",fontSize:10,color:"#c29aff"}}><Link href="/support">Forgot password?</Link></div>}
      <button className="btn" type="submit" style={{width:"100%",marginTop:17}}>{signup?"Create Account":"Login"} <ArrowRight size={14}/></button>
    </form>
    <p className="muted" style={{textAlign:"center",fontSize:11,marginTop:20}}>{signup?"Already registered? ":"New to BAJIGAR 365? "}<Link style={{color:"#d1a7ff",fontWeight:800}} href={signup?"/login":"/signup"}>{signup?"Login":"Create an account"}</Link></p>
    <p style={{fontSize:9,lineHeight:1.5,color:"#83778e",textAlign:"center"}}>Frontend demonstration only. No real account or payment processing is connected.</p>
  </div>;

  const Games = () => <><PageHeading sub="Browse the fictional regional categories and their scheduled sessions."/><div className="grid-3">{regions.map(g=><GameCard key={g.slug} g={g}/>)}</div><div className="card" style={{marginTop:16}}><div className="panel-title">Session schedule</div><div className="list-row"><span>Morning session</span><b>09:00 AM – 11:00 AM IST</b></div><div className="list-row"><span>Evening session</span><b>05:00 PM – 07:00 PM IST</b></div><p className="muted" style={{fontSize:10}}>One free prediction per session, maximum two per IST calendar day. Sessions are illustrative and may be configured by the platform operator.</p></div></>;

  const GameDetail = () => {
    const g=regions.find(x=>pageKey.endsWith(x.slug))||regions[0];
    return <><PageHeading sub={`${g.city} · Free-play Matka Parchi simulation`}/><div className="card" style={{padding:0,overflow:"hidden"}}><Image src="/images/matka-hero.png" alt="Matka Parchi draw illustration" width={1500} height={1000} style={{width:"100%",height:190,objectFit:"cover"}}/><div style={{padding:18}}><div className="game-title-row"><h2 style={{margin:0}}>{g.name}</h2><span className={`status ${g.status==="Open"?"open":g.status==="Wait"?"wait":"closed"}`}>{g.status}</span></div><p className="muted" style={{fontSize:11}}>Morning: 09:00–11:00 IST · Evening: 17:00–19:00 IST</p><div className="old-new"><span className="num-box">{g.old}</span><ChevronRight/><span className="num-box placeholder">XX</span><span className="muted" style={{fontSize:9}}>LATEST RESULT</span></div><div className="card" style={{marginTop:18}}><h3 className="panel-title">Free number prediction</h3><form onSubmit={doSubmit}><div className="field"><label>Choose a demo number (1–10)</label><select value={prediction} onChange={e=>{setPrediction(e.target.value);setSubmitted(false);}}>{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></div><p className="muted" style={{fontSize:10}}>Demo only. No stake, payment, cash prize or redeemable reward.</p><button className="btn" disabled={submitted||g.status!=="Open"}>{submitted?"Demo prediction recorded":"Submit free prediction"}</button></form></div></div></div></>;
  };

  const AdminDraw = () => <><PageHeading sub="Start a demonstration draw for an eligible regional session. Outcomes are generated independently; admins cannot choose the number."/><div className="grid-2"><div className="card"><h3 className="panel-title">Draw configuration</h3><div className="field"><label>Regional category</label><select value={region} onChange={e=>setRegion(e.target.value)}>{regions.map(r=><option key={r.name}>{r.name}</option>)}</select></div><div className="field"><label>Session</label><select value={session} onChange={e=>setSession(e.target.value)}><option>Morning</option><option>Evening</option></select></div><div className="field"><label>Draw type</label><input value="Animated Matka Parchi · Number 1–10" readOnly/></div><button className="btn gold" disabled={drawBusy} onClick={startDemoDraw}><Shuffle size={15}/>{drawBusy?"Selecting Parchi…":"Start demo Parchi draw"}</button><p className="muted" style={{fontSize:10,lineHeight:1.6,marginTop:13}}>Frontend-only demonstration. The browser generates a preview number; production draws require a secured backend, immutable records and independent audit.</p></div><div className="card" style={{textAlign:"center",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:290}}><div className={`game-icon`} style={{width:68,height:68,borderRadius:20}}><Shuffle size={30}/></div><p className="eyebrow" style={{marginTop:17}}>Selected Parchi</p><div style={{fontSize:52,fontWeight:900,color:"#f4cc70",margin:"8px 0"}}>{drawBusy?"…":number??"—"}</div><p className="muted" style={{fontSize:11}}>{drawBusy?"Mixing slips and selecting one":number?`${region} · ${session} session · Demo result`:"No demo draw started"}</p></div></div></>;

  const Dashboard = () => <><PageHeading sub="Your profile, free-play activity and achievements at a glance."/><div className="stat-grid"><div className="stat"><small>Demo points</small><strong>1,250</strong><small>Non-redeemable</small></div><div className="stat"><small>Today's predictions</small><strong>1 / 2</strong><small>Daily limit</small></div><div className="stat"><small>Achievements</small><strong>08</strong><small>Badges earned</small></div><div className="stat"><small>Current plan</small><strong style={{fontSize:18}}>Free</strong><small>Member since today</small></div></div><div className="grid-2" style={{marginTop:15}}><div className="card"><h3 className="panel-title">Today's participation</h3><div className="progress"><span style={{width:"50%"}}/></div><p className="muted" style={{fontSize:10}}>1 of 2 free session opportunities used.</p><Link href="/games" className="btn">Explore games</Link></div><div className="card"><h3 className="panel-title">Next session</h3><div style={{fontSize:24,fontWeight:900}}>05:00 PM</div><p className="muted" style={{fontSize:10}}>Evening session · IST</p><span className="status wait">SCHEDULED</span></div></div><div className="card" style={{marginTop:15}}><h3 className="panel-title">Recent activity</h3><div className="list-row"><span>Delhi Bazar · Morning</span><b>Prediction submitted</b></div><div className="list-row"><span>Daily login achievement</span><b style={{color:"#e8c36b"}}>+25 demo pts</b></div></div></>;

  const Results = () => <><PageHeading sub="Published demo draw results. Historical data is for entertainment and does not predict future outcomes."/><div className="grid-3">{regions.map(g=><div className="card" key={g.slug}><div className="muted" style={{fontSize:10}}>{g.city}</div><h3 style={{margin:"8px 0"}}>{g.name}</h3><div className="old-new"><span className="num-box">{g.old}</span><ChevronRight/><span className="num-box placeholder">XX</span></div><div className="meta">Last updated · Demo data</div></div>)}</div><div className="card" style={{marginTop:16}}><h3 className="panel-title">Result history</h3><div className="table-wrap"><table><thead><tr><th>Region</th><th>Session</th><th>Result</th><th>Date</th><th>Status</th></tr></thead><tbody>{regions.map((g,i)=><tr key={g.slug}><td>{g.name}</td><td>{i===0?"Morning":"Evening"}</td><td>{g.old}</td><td>19 Nov 2026</td><td><span className="badge">Demo</span></td></tr>)}</tbody></table></div></div></>;

  const Charts = () => <><PageHeading sub="Simple historical visualizations using illustrative demo data."/><div className="grid-2"><div className="card"><h3 className="panel-title">Demo activity by region</h3>{regions.map((g,i)=><div key={g.slug} style={{margin:"18px 0"}}><div className="list-row" style={{border:0,padding:"0 0 8px"}}><span>{g.name}</span><b>{[72,48,61][i]}%</b></div><div className="progress"><span style={{width:`${[72,48,61][i]}%`}}/></div></div>)}</div><div className="card"><h3 className="panel-title">Recent activity</h3><div style={{height:180,display:"flex",alignItems:"end",gap:12,padding:"15px 8px"}}>{[35,55,42,77,60,88,53].map((v,i)=><div key={i} style={{flex:1,height:`${v}%`,borderRadius:"7px 7px 2px 2px",background:"linear-gradient(180deg,#bd8aff,#5e2aa5)",position:"relative"}}><span style={{position:"absolute",bottom:-19,left:"50%",transform:"translateX(-50%)",fontSize:9,color:"#8f849e"}}>{["M","T","W","T","F","S","S"][i]}</span></div>)}</div></div></div><p className="muted" style={{fontSize:10,marginTop:13}}>Charts are illustrative only. Past outcomes do not influence or predict future random draws.</p></>;

  const Points = () => <><PageHeading sub="A fictional engagement score for achievements. Demo points have no cash value."/><div className="card" style={{maxWidth:500}}><div className="muted" style={{fontSize:11}}>Available demo points</div><div style={{fontSize:38,fontWeight:900,color:"#f3ce76",margin:"8px 0"}}>1,250 <span style={{fontSize:12}}>PTS</span></div><span className="badge">Non-transferable · Non-redeemable</span><div className="list-row" style={{marginTop:16}}><span>Welcome allocation</span><b>+1,000</b></div><div className="list-row"><span>Daily login achievement</span><b>+25</b></div><div className="list-row"><span>Weekly activity badge</span><b>+225</b></div></div></>;

  const Membership = () => <><PageHeading sub="Optional cosmetic and convenience features. Membership never affects predictions or results."/><div className="grid-3">{[{name:"Free",price:"₹0",color:"#a99ab8",items:["Basic dashboard","Free-play access","Basic result history","Standard support"]},{name:"Gold Premium",price:"₹499",color:"#f0c66a",items:["Gold profile badge","Exclusive themes","Ad-free interface","Advanced history charts","Premium support"]},{name:"Diamond Premium",price:"₹999",color:"#a9c9ff",items:["All Gold benefits","Diamond profile badge","Exclusive themes","Saved chart filters","Priority support"]}].map((p,i)=><div className="card" key={p.name} style={{borderColor:i===1?"#84612f":i===2?"#4c6387":"#49365b"}}><div style={{display:"flex",alignItems:"center",gap:8,color:p.color}}>{i===2?<Gem/>:i===1?<Crown/>:<Sparkles/>}<b>{p.name}</b></div><div style={{fontSize:29,fontWeight:900,margin:"15px 0"}}>{p.price}<span className="muted" style={{fontSize:10,fontWeight:400}}>/ month</span></div>{p.items.map(x=><div className="list-row" key={x}><span>{x}</span><CheckCircle2 size={14} color="#7ad8a9"/></div>)}<button className={`btn ${i===1?"gold":"secondary"}`} style={{width:"100%",marginTop:15}} onClick={()=>notify("Membership checkout is a non-functional frontend placeholder.")}>{i===0?"Current plan":"Preview plan"}</button></div>)}</div><p className="muted" style={{fontSize:10,marginTop:14}}>Illustrative prices only. No payment processing is connected. Membership benefits are separate from points and game participation.</p></>;

  const Profile = () => <><PageHeading sub="Manage your private account details and public display identity."/><div className="card" style={{maxWidth:600}}><div style={{display:"flex",alignItems:"center",gap:13,marginBottom:20}}><div className="game-icon"><UserRound/></div><div><b>{nickname}</b><div className="muted" style={{fontSize:10}}>Public UID · MK10245</div></div></div><div className="field"><label>Public nickname</label><input value={nickname} onChange={e=>setNickname(e.target.value)}/></div><div className="field"><label>Email address (private)</label><input value="demo@example.com" readOnly/></div><div className="field"><label>Language preference</label><select value={language} onChange={e=>setLanguage(e.target.value)}><option value="EN">English</option><option value="HI">हिंदी</option><option value="HE">Hinglish</option></select></div><button className="btn" onClick={()=>notify("Profile updated in local preview only.")}>Save changes</button></div></>;

  const Support = () => <><PageHeading sub="Find answers or send a support request."/><div className="grid-2"><div className="card"><CircleHelp size={24} color="#c49aff"/><h3 className="panel-title" style={{marginTop:12}}>Frequently asked questions</h3>{["How do I create an account?","How are demo points used?","When do sessions open?","How are Parchi results generated?"].map(q=><div className="list-row" key={q}><span>{q}</span><ChevronRight size={14}/></div>)}</div><div className="card"><h3 className="panel-title">Contact support</h3><div className="field"><label>Subject</label><input placeholder="What do you need help with?"/></div><div className="field"><label>Message</label><input placeholder="Describe your question"/></div><button className="btn" onClick={()=>notify("Support form is a frontend demo; connect a backend to send tickets.")}>Submit request</button></div></div></>;

  const AdminOverview = () => <><PageHeading sub="Administrative controls and platform overview. Demo data only."/><div className="stat-grid"><div className="stat"><small>Registered users</small><strong>1,248</strong><small>Illustrative</small></div><div className="stat"><small>Active regions</small><strong>03</strong><small>Fictional categories</small></div><div className="stat"><small>Open sessions</small><strong>01</strong><small>Demo schedule</small></div><div className="stat"><small>Draws published</small><strong>24</strong><small>Sample records</small></div></div><div className="grid-2" style={{marginTop:15}}><div className="card"><h3 className="panel-title">Draw management</h3><p className="muted" style={{fontSize:11}}>Start a demo draw, review the generated result and inspect audit history.</p><Link href="/admin/draws" className="btn">Open Parchi Draw</Link></div><div className="card"><h3 className="panel-title">Session management</h3><p className="muted" style={{fontSize:11}}>Review morning/evening schedules and regional availability.</p><Link href="/admin/sessions" className="btn secondary">Manage sessions</Link></div></div></>;

  const AdminTable = ({kind}:{kind:string}) => {
    const rows = kind==="users"?[["MK10245","Lucky_King","Active","Free"],["MK10246","Delhi_Rider","Active","Gold"],["MK10247","Royal_Star","Paused","Free"]]:kind==="results"?[["Delhi Bazar","Morning","7","Published"],["Bombay Bazar","Evening","4","Published"],["Sonari Bazaar","Morning","9","Published"]]:[["DRAW-1024","Delhi Bazar","19:02 IST","Generated"],["DRAW-1023","Bombay Bazar","17:04 IST","Published"],["DRAW-1022","Sonari Bazaar","09:10 IST","Published"]];
    const headers=kind==="users"?["UID","Nickname","Status","Plan"]:kind==="results"?["Region","Session","Result","Status"]:["Draw ID","Region","Timestamp","Action"];
    return <><PageHeading sub="Illustrative administrative records. Connect secure backend authorization before production use."/><div className="card"><div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div></div></>;
  };

  const AdminSessions = () => <><PageHeading sub="Review regional morning and evening session schedules."/><div className="card">{regions.map(g=><div className="list-row" key={g.slug}><div><b>{g.name}</b><div className="muted" style={{fontSize:10}}>{g.city}</div></div><div style={{textAlign:"right"}}><b>{g.time}</b><div><span className={`status ${g.status==="Open"?"open":g.status==="Wait"?"wait":"closed"}`}>{g.status}</span></div></div></div>)}</div></>;

  let content:any;
  if(pageKey==="home") content=<Home/>;
  else if(pageKey==="login") content=<Auth/>;
  else if(pageKey==="signup") content=<Auth signup/>;
  else if(pageKey==="games") content=<Games/>;
  else if(pageKey.startsWith("games/")) content=<GameDetail/>;
  else if(pageKey==="dashboard") content=<Dashboard/>;
  else if(pageKey==="my-play") content=<><PageHeading sub="Your free-play prediction history."/><div className="card"><div className="list-row"><span>Delhi Bazar · Morning · 7</span><span className="badge">Demo submitted</span></div><div className="list-row"><span>Daily activity challenge</span><span className="badge">Completed</span></div><p className="muted" style={{fontSize:10}}>No financial stakes or cash rewards are associated with this history.</p></div></>;
  else if(pageKey==="results"||pageKey==="admin/results") content=pageKey==="results"?<Results/>:<AdminTable kind="results"/>;
  else if(pageKey==="charts") content=<Charts/>;
  else if(pageKey==="points") content=<Points/>;
  else if(pageKey==="membership") content=<Membership/>;
  else if(pageKey==="profile") content=<Profile/>;
  else if(pageKey==="support") content=<Support/>;
  else if(pageKey==="admin") content=<AdminOverview/>;
  else if(pageKey==="admin/draws") content=<AdminDraw/>;
  else if(pageKey==="admin/sessions") content=<AdminSessions/>;
  else if(pageKey==="admin/users") content=<AdminTable kind="users"/>;
  else if(pageKey==="admin/audit") content=<AdminTable kind="audit"/>;
  else content=<><PageHeading sub="This page is part of the frontend prototype."/><div className="card"><p className="muted">Use the navigation to explore the available screens.</p><Link className="btn" href="/">Return home</Link></div></>;

  if(isAuth) return <main className="app-bg" style={{minHeight:"100vh",padding:"20px"}}><div style={{maxWidth:1100,margin:"0 auto"}}><Link href="/" className="brand"><span className="brand-mark"><Crown size={21}/></span><span>BAJIGAR <em style={{color:"#f3c65c",fontStyle:"normal"}}>365</em></span></Link><Auth signup={pageKey==="signup"}/></div>{toast&&<div className="toast">{toast}</div>}</main>;

  return <main className="app-bg"><div className="shell"><Sidebar/><div className="main"><Header/>{mobileMenu&&<div className="card" style={{marginTop:10,display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:5}}>{[...navMain,...navOther,...adminNav].map(item=><Link key={item.href} className="nav-link" href={item.href} onClick={()=>setMobileMenu(false)}><item.icon size={15}/>{item.label}</Link>)}</div>}{content}<footer style={{borderTop:"1px solid #2b2035",marginTop:30,padding:"18px 0",fontSize:10,color:"#81758d",display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><span>© 2026 BAJIGAR 365 · Frontend preview</span><span>Free-play simulation · No cash value</span></footer></div></div>
    <nav className="bottom-nav"><Link className={pageKey==="home"?"active":""} href="/"><Home/><span>Home</span></Link><Link className={pageKey==="my-play"?"active":""} href="/my-play"><Trophy/><span>My Play</span></Link><Link className={pageKey==="points"?"active":""} href="/points"><Gem/><span>Points</span></Link><Link className={pageKey==="results"?"active":""} href="/results"><ChartNoAxesColumnIncreasing/><span>Results</span></Link><Link className={pageKey==="support"?"active":""} href="/support"><Headset/><span>Support</span></Link></nav>
    {toast&&<div className="toast">{toast}</div>}
  </main>;
}
