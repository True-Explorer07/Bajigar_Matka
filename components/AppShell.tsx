"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  balanceAfterDemoStake,
  DEMO_SESSION_STORAGE_KEY,
  parseDemoSession,
  TEST_DEMO_STARTING_TOKENS,
  type DemoPrediction,
  type DemoSession,
  type DemoSessionUser,
} from "@/lib/demo-session";
import {
  Crown, Home as HomeIcon, Trophy, Headset, Menu, Bell, ChevronRight,
  ChartNoAxesColumnIncreasing, Dice5, Clock3, ShieldCheck, Sparkles, UserRound,
  LogOut, CalendarDays, FileText, Users, Shuffle, History, CircleHelp,
  Gem, ArrowRight, CheckCircle2, Ticket, LayoutDashboard, Eye, EyeOff
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { MAXIMUM_PREDICTION_STAKE, MINIMUM_PREDICTION_STAKE } from "@/lib/prediction-rules";
import { getIstScheduleTime, getOpenBettingSession } from "@/lib/schedule";

type Props = { pageKey: string; demoSignupEnabled: boolean };
type NavigationItem = { href: string; label: string; icon: LucideIcon };
type PublishedResult = {
  id:string; market:string; session:string; mode:string; drawDate:string; result:string|null; finalizedAt:string|null;
};
type AdminAnalyticsItem = {
  market:string; session:string; mode:string; number:string; participants:number; predictions:number; totalStake:number;
};
type UserPrediction = {
  id:string; market:string; session:string; mode:string; number:string; stake:number; status:string; createdAt:string;
};
type AuthUser = {
  id:string; email:string; name:string; nickname:string; role:"USER"|"ADMIN"; isDemo:boolean; emailVerified:boolean; tokenBalance:number;
};
type AdminUserOption = {
  id:string; email:string; nickname:string; role:"USER"|"ADMIN"; emailVerifiedAt:string|null; tokenBalance:number;
};
type AdminAuditItem = {
  id:string; action:string; targetType:string; targetId:string|null; metadata:Record<string,unknown>|null; createdAt:string; actor:{email:string;nickname:string}|null;
};
const regions = [
  { slug:"delhi-ncr", name:"Delhi-NCR", city:"Synchronized twin market", time:"Morning 06:00 AM–01:00 PM · Evening 01:30–09:00 PM IST" },
  { slug:"mumbai", name:"Mumbai", city:"Synchronized twin market", time:"Morning 06:00 AM–01:00 PM · Evening 01:30–09:00 PM IST" }
];
type Market = typeof regions[number];
const sessionSchedule = [
  { name:"Morning", betting:"06:00 AM–01:00 PM", result:"01:30 PM" },
  { name:"Evening", betting:"01:30–09:00 PM", result:"09:30 PM" }
] as const;
const demoFirstNames = ["Aarav","Ananya","Ishaan","Kavya","Reyansh","Meera","Vivaan","Aadhya"];
const demoLastNames = ["Sharma","Patel","Singh","Mehta","Rao","Kapoor","Das","Nair"];
const navMain:NavigationItem[] = [
  {href:"/",label:"Home",icon:HomeIcon},
  {href:"/dashboard",label:"Dashboard",icon:LayoutDashboard},
  {href:"/games",label:"Twin Markets",icon:Dice5},
  {href:"/my-play",label:"My Play",icon:Ticket},
  {href:"/results",label:"Results",icon:History},
  {href:"/charts",label:"Charts",icon:ChartNoAxesColumnIncreasing},
  {href:"/points",label:"Token Balance",icon:Gem},
];
const navOther:NavigationItem[] = [
  {href:"/membership",label:"Membership",icon:Crown},
  {href:"/profile",label:"My Profile",icon:UserRound},
  {href:"/support",label:"Support",icon:Headset},
];
const adminNav:NavigationItem[] = [
  {href:"/admin",label:"Overview",icon:LayoutDashboard},
  {href:"/admin/draws",label:"Draw Control",icon:Shuffle},
  {href:"/admin/sessions",label:"Sessions",icon:CalendarDays},
  {href:"/admin/users",label:"Users",icon:Users},
  {href:"/admin/results",label:"Results",icon:FileText},
  {href:"/admin/audit",label:"Audit Logs",icon:ShieldCheck},
];

export default function AppShell({pageKey,demoSignupEnabled}:Props) {
  const router = useRouter();
  const [language,setLanguage] = useState("EN");
  const [toast,setToast] = useState("");
  const [prediction,setPrediction] = useState("7");
  const [submitted,setSubmitted] = useState(false);
  const [predictionIdempotencyKey,setPredictionIdempotencyKey] = useState("");
  const [stake,setStake] = useState(String(MINIMUM_PREDICTION_STAKE));
  const [submissionBusy,setSubmissionBusy] = useState(false);
  const [mobileMenu,setMobileMenu] = useState(false);
  const [nickname,setNickname] = useState("Lucky_King");
  const [authUser,setAuthUser] = useState<AuthUser|null>(null);
  const [publishedResults,setPublishedResults] = useState<PublishedResult[]>([]);
  const [userPredictions,setUserPredictions] = useState<UserPrediction[]>([]);
  const [predictionHistoryError,setPredictionHistoryError] = useState("");
  const [authLoading,setAuthLoading] = useState(true);
  const isUser=authUser?.role==="USER";
  const isAdmin=authUser?.role==="ADMIN";
  const isAdminPage = pageKey==="admin" || pageKey.startsWith("admin/");
  const showAdminNavigation = isAdmin && isAdminPage;
  const [authStep,setAuthStep] = useState<"credentials"|"otp">("credentials");
  const [otp,setOtp] = useState("");
  const [authBusy,setAuthBusy] = useState(false);
  const [authError,setAuthError] = useState("");
  const [fullName,setFullName] = useState("");
  const [authNickname,setAuthNickname] = useState("");
  const [email,setEmail] = useState("");
  const [adminMarket,setAdminMarket] = useState<"DELHI_NCR"|"MUMBAI">("DELHI_NCR");
  const [adminSession,setAdminSession] = useState<"MORNING"|"EVENING">("MORNING");
  const [adminMode,setAdminMode] = useState<"SINGLE"|"JODI">("SINGLE");
  const [adminResult,setAdminResult] = useState("");
  const [adminReason,setAdminReason] = useState("");
  const [adminDraw,setAdminDraw] = useState<{id:string;result:string;status:string}|null>(null);
  const [adminAnalytics,setAdminAnalytics] = useState<AdminAnalyticsItem[]>([]);
  const [adminAnalyticsError,setAdminAnalyticsError] = useState("");
  const [adminUsers,setAdminUsers] = useState<AdminUserOption[]>([]);
  const [adminAudit,setAdminAudit] = useState<AdminAuditItem[]>([]);
  const [adminAuditError,setAdminAuditError] = useState("");
  const [adjustUserId,setAdjustUserId] = useState("");
  const [adjustAmount,setAdjustAmount] = useState("");
  const [adjustReason,setAdjustReason] = useState("");
  const [adjustmentKey,setAdjustmentKey] = useState("");
  const [adjustmentBusy,setAdjustmentBusy] = useState(false);
  const [password,setPassword] = useState("");
  const [confirmPassword,setConfirmPassword] = useState("");
  const [showPassword,setShowPassword] = useState(false);
  const [showConfirmPassword,setShowConfirmPassword] = useState(false);
  const [heroMotionEnabled,setHeroMotionEnabled] = useState(false);
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const latestResultVideoRef = useRef<HTMLVideoElement>(null);
  useEffect(()=>{
    try {
      const saved = sessionStorage.getItem(DEMO_SESSION_STORAGE_KEY);
      if (!demoSignupEnabled) {
        if (saved) sessionStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
      } else {
        const demoSession = parseDemoSession(saved);
        if (demoSession) {
          setAuthUser(demoSession.user);
          setNickname(demoSession.user.nickname);
          setUserPredictions(demoSession.predictions);
          setAuthLoading(false);
          return;
        }
        if (saved) sessionStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
      }
    } catch (error) {
      console.error("Temporary demo session could not be restored.",error);
    }
    fetch("/api/auth/me")
      .then(async response=>{
        if(!response.ok) throw new Error("Could not load the signed-in account.");
        const data=await response.json();
        if(data.user&&!sessionStorage.getItem(DEMO_SESSION_STORAGE_KEY)) {
          setAuthUser(data.user);
          setNickname(data.user.nickname);
        }
      })
      .catch(error=>console.error("Session lookup failed.",error))
      .finally(()=>setAuthLoading(false));
  },[demoSignupEnabled]);
  useEffect(()=>{
    if(!["home","games","results"].includes(pageKey)&&!pageKey.startsWith("games/")) return;
    fetch("/api/results")
      .then(async response=>{
        if(!response.ok) throw new Error("Could not load published results.");
        const data=await response.json();
        setPublishedResults(data.results);
      })
      .catch(error=>console.error("Published result lookup failed.",error));
  },[pageKey]);
  useEffect(()=>{
    const motionPreference=window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotionPreference=()=>{
      const enabled=!motionPreference.matches;
      setHeroMotionEnabled(enabled);
      const video=heroVideoRef.current;
      const latestResultVideo=latestResultVideoRef.current;
      if(!enabled) {
        video?.pause();
        latestResultVideo?.pause();
      } else {
        if(video) void video.play().catch(error=>console.error("Homepage video playback failed.",error));
        if(latestResultVideo) void latestResultVideo.play().catch(error=>console.error("Latest result animation playback failed.",error));
      }
    };
    syncMotionPreference();
    motionPreference.addEventListener("change",syncMotionPreference);
    return ()=>motionPreference.removeEventListener("change",syncMotionPreference);
  },[]);
  useEffect(()=>{
    if(authUser?.role!=="ADMIN"||!isAdminPage) return;
    fetch(`/api/admin/draws?market=${adminMarket}&session=${adminSession}&mode=${adminMode}`)
      .then(async response=>{
        const data=await response.json();
        if(!response.ok) throw new Error(data.error||"Draw could not be loaded.");
        setAdminDraw(data.draw);
        setAdminResult(data.draw?.result||"");
      })
      .catch(error=>console.error("Admin draw lookup failed.",error));
  },[authUser?.role,isAdminPage,adminMarket,adminSession,adminMode]);
  useEffect(()=>{
    if(authUser?.role!=="ADMIN"||!isAdminPage) return;
    fetch("/api/admin/users")
      .then(async response=>{
        const data=await response.json();
        if(!response.ok) throw new Error(data.error||"User list could not be loaded.");
        setAdminUsers(data.users);
        setAdjustUserId(current=>current||data.users.find((item:AdminUserOption)=>item.role==="USER")?.id||"");
      })
      .catch(error=>console.error("Admin user list request failed.",error));
    fetch("/api/admin/analytics")
      .then(async response=>{
        const data=await response.json();
        if(!response.ok) throw new Error(data.error||"Participant analytics could not be loaded.");
        setAdminAnalytics(data.data);
        setAdminAnalyticsError("");
      })
      .catch(error=>setAdminAnalyticsError(error instanceof Error?error.message:"Participant analytics could not be loaded."));
    fetch("/api/admin/audit")
      .then(async response=>{
        const data=await response.json();
        if(!response.ok) throw new Error(data.error||"Audit history could not be loaded.");
        setAdminAudit(data.events);
      })
      .catch(error=>setAdminAuditError(error instanceof Error?error.message:"Audit history could not be loaded."));
  },[authUser?.role,isAdminPage]);
  useEffect(()=>{
    if(pageKey!=="my-play"||authUser?.role!=="USER"||authUser.isDemo) return;
    fetch("/api/predictions")
      .then(async response=>{
        const data=await response.json();
        if(!response.ok) throw new Error(data.error||"Prediction history could not be loaded.");
        setUserPredictions(data.predictions);
        setPredictionHistoryError("");
      })
      .catch(error=>setPredictionHistoryError(error instanceof Error?error.message:"Prediction history could not be loaded."));
  },[pageKey,authUser?.role,authUser?.isDemo]);
  const [session,setSession] = useState<"Morning"|"Evening">("Morning");
  const [scheduleMinuteOfDay,setScheduleMinuteOfDay] = useState<number|null>(null);
  const [selectedMarkets,setSelectedMarkets] = useState(regions.map(market=>market.slug));
  const [parchiMode,setParchiMode] = useState<"single"|"jodi">("single");
  useEffect(()=>{
    if(!pageKey.startsWith("games")) {
      setScheduleMinuteOfDay(null);
      return;
    }
    const synchronizeSchedule=()=>{
      const {minuteOfDay}=getIstScheduleTime();
      const openSession=getOpenBettingSession(minuteOfDay);
      setScheduleMinuteOfDay(minuteOfDay);
      if(openSession) setSession(openSession==="MORNING"?"Morning":"Evening");
    };
    synchronizeSchedule();
    const interval=window.setInterval(synchronizeSchedule,15_000);
    return ()=>window.clearInterval(interval);
  },[pageKey]);
  const openBettingSession=scheduleMinuteOfDay===null?null:getOpenBettingSession(scheduleMinuteOfDay);
  const isAuth = pageKey==="login" || pageKey==="signup";
  const isAccountPage = ["dashboard","my-play","points","profile"].includes(pageKey);
  const publicNav = [
    ...navMain.filter(item=>["/","/games","/results","/charts"].includes(item.href)),
    ...navOther.filter(item=>item.href==="/support")
  ];
  const adminExploreNav = navMain.filter(item=>["/","/games","/results","/charts"].includes(item.href));
  const visibleNav = showAdminNavigation ? [...adminExploreNav,...adminNav] : isAdmin ? adminExploreNav : isUser ? [...navMain,...navOther] : publicNav;
  const title = useMemo(() => {
    const names:Record<string,string> = {
      home:"Home",dashboard:"Dashboard",games:"Twin Markets","games/delhi-ncr":"Delhi-NCR",
      "games/mumbai":"Mumbai",
      "my-play":"My Play",results:"Latest Results",charts:"Charts & Statistics",points:"Token Balance",
      membership:"Membership Plans",profile:"My Profile",support:"Help & Support",
      admin:"Admin Overview","admin/draws":"Independent Draw Control","admin/sessions":"Session Management",
      "admin/users":"User Management","admin/results":"Result Management","admin/audit":"Audit Logs",
      login:"Welcome Back",signup:"Create Your Account"
    };
    return names[pageKey] || "BAJIGAR 007";
  },[pageKey]);

  const notify = (msg:string) => { setToast(msg); window.setTimeout(()=>setToast(""),2800); };
  const signOutDemoUser = async () => {
    if(authUser?.isDemo) {
      try {
        sessionStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
      } catch(error) {
        notify(error instanceof Error?error.message:"Temporary demo session could not be cleared.");
        return;
      }
      setAuthUser(null);
      setUserPredictions([]);
      setPredictionHistoryError("");
      router.push("/");
      return;
    }
    try {
      const response=await fetch("/api/auth/logout",{method:"POST"});
      if(!response.ok) throw new Error((await response.json()).error||"Sign out failed.");
      setAuthUser(null);
      setUserPredictions([]);
      router.push("/");
      router.refresh();
    } catch(error) {
      notify(error instanceof Error?error.message:"Sign out failed.");
    }
  };
  const finishSignIn = async (redirectTo?:string) => {
    const current=await fetch("/api/auth/me");
    const session=await current.json();
    if(!current.ok||!session.user) throw new Error(session.error||"Your account session could not be loaded.");
    setAuthUser(session.user);
    setNickname(session.user.nickname);
    router.push(redirectTo||"/dashboard");
    router.refresh();
  };
  const enterDemoAccount = () => {
    setAuthBusy(true);
    setAuthError("");
    try {
      const currentSession=parseDemoSession(sessionStorage.getItem(DEMO_SESSION_STORAGE_KEY));
      if(currentSession) {
        setAuthUser(currentSession.user);
        setNickname(currentSession.user.nickname);
        setUserPredictions(currentSession.predictions);
        setAuthLoading(false);
        router.push("/dashboard");
        return;
      }
      const firstName=demoFirstNames[Math.floor(Math.random()*demoFirstNames.length)];
      const lastName=demoLastNames[Math.floor(Math.random()*demoLastNames.length)];
      const id=crypto.randomUUID();
      const user:DemoSessionUser={
        id:`demo-${id}`,
        email:"",
        name:`${firstName} ${lastName}`,
        nickname:`${firstName}_${id.slice(0,6)}`,
        role:"USER",
        isDemo:true,
        emailVerified:false,
        tokenBalance:TEST_DEMO_STARTING_TOKENS,
      };
      const demoSession:DemoSession={user,predictions:[]};
      sessionStorage.setItem(DEMO_SESSION_STORAGE_KEY,JSON.stringify(demoSession));
      setAuthUser(user);
      setNickname(user.nickname);
      setUserPredictions([]);
      setPredictionHistoryError("");
      setAuthLoading(false);
      router.push("/dashboard");
    } catch(error) {
      setAuthError(error instanceof Error?error.message:"Demo access could not be started.");
    } finally {
      setAuthBusy(false);
    }
  };
  const generateAdminDraw = async () => {
    try {
      const response=await fetch("/api/admin/draws",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({market:adminMarket,session:adminSession,mode:adminMode})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"A result could not be generated.");
      setAdminDraw(data);
      setAdminResult(data.result);
      notify("Independent result generated for correction.");
      void refreshAdminAnalytics();
    } catch(error) {
      notify(error instanceof Error?error.message:"A result could not be generated.");
    }
  };
  const correctAdminDraw = async () => {
    if(!adminDraw) return;
    try {
      const response=await fetch(`/api/admin/draws/${adminDraw.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({result:adminResult,reason:adminReason})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"The correction could not be saved.");
      setAdminDraw(data);
      setAdminReason("");
      notify("Result correction saved and audited.");
    } catch(error) {
      notify(error instanceof Error?error.message:"The correction could not be saved.");
    }
  };
  const finalizeAdminDraw = async () => {
    if(!adminDraw) return;
    try {
      const response=await fetch(`/api/admin/draws/${adminDraw.id}/finalize`,{method:"POST"});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"The result could not be finalized.");
      setAdminDraw(data);
      notify(`Result published. ${data.winnerCount} winning prediction(s) settled.`);
      const resultsResponse=await fetch("/api/results");
      const results=await resultsResponse.json();
      if(resultsResponse.ok) setPublishedResults(results.results);
      void refreshAdminAnalytics();
    } catch(error) {
      notify(error instanceof Error?error.message:"The result could not be finalized.");
    }
  };
  const refreshAdminAnalytics = async () => {
    try {
      const response=await fetch("/api/admin/analytics");
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Participant analytics could not be loaded.");
      setAdminAnalytics(data.data);
      setAdminAnalyticsError("");
    } catch(error) {
      setAdminAnalyticsError(error instanceof Error?error.message:"Participant analytics could not be loaded.");
    }
  };
  const adjustUserTokens = async () => {
    if(!adjustUserId) return;
    setAdjustmentBusy(true);
    const idempotencyKey=adjustmentKey||crypto.randomUUID();
    setAdjustmentKey(idempotencyKey);
    try {
      const response=await fetch(`/api/admin/users/${adjustUserId}/tokens`,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({amount:Number(adjustAmount),reason:adjustReason,idempotencyKey}),
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Token balance could not be adjusted.");
      setAdminUsers(users=>users.map(user=>user.id===adjustUserId?{...user,tokenBalance:data.balance}:user));
      setAdjustReason("");
      setAdjustAmount("");
      setAdjustmentKey("");
      notify(`Token balance updated to ${data.balance}.`);
    } catch(error) {
      notify(error instanceof Error?error.message:"Token balance could not be adjusted.");
    } finally {
      setAdjustmentBusy(false);
    }
  };
  const doSubmit = async (e:React.FormEvent) => {
    e.preventDefault();
    if(!authUser) {
      notify("Sign in to submit a prediction.");
      router.push("/login");
      return;
    }
    const selectedSession=session==="Morning"?"MORNING":"EVENING";
    const {minuteOfDay}=getIstScheduleTime();
    const currentSession=getOpenBettingSession(minuteOfDay);
    setScheduleMinuteOfDay(minuteOfDay);
    if(currentSession!==selectedSession) {
      if(currentSession) setSession(currentSession==="MORNING"?"Morning":"Evening");
      notify(currentSession
        ?`Only the ${currentSession==="MORNING"?"morning":"evening"} session is open for both regions right now.`
        :"Betting is currently closed for both regions.");
      return;
    }
    setSubmissionBusy(true);
    try {
      if(authUser.isDemo) {
        const demoSession=parseDemoSession(sessionStorage.getItem(DEMO_SESSION_STORAGE_KEY));
        if(!demoSession||demoSession.user.id!==authUser.id) {
          throw new Error("The temporary demo session expired. Start a new demo account.");
        }
        const stakeAmount=Number(stake);
        const balance=balanceAfterDemoStake(authUser.tokenBalance,stakeAmount,selectedMarkets.length);
        const createdAt=new Date().toISOString();
        const newPredictions:DemoPrediction[]=selectedMarkets.map(market=>({
          id:`demo-pick-${crypto.randomUUID()}`,
          market:market==="delhi-ncr"?"DELHI_NCR":"MUMBAI",
          session:session==="Morning"?"MORNING":"EVENING",
          mode:parchiMode==="single"?"SINGLE":"JODI",
          number:prediction,
          stake:stakeAmount,
          status:"SIMULATED",
          createdAt,
        }));
        const updatedSession:DemoSession={
          user:{...demoSession.user,tokenBalance:balance},
          predictions:[...demoSession.predictions,...newPredictions],
        };
        sessionStorage.setItem(DEMO_SESSION_STORAGE_KEY,JSON.stringify(updatedSession));
        setAuthUser(updatedSession.user);
        setUserPredictions(updatedSession.predictions);
        setPredictionIdempotencyKey("");
        setSubmitted(true);
        notify(`Demo picks simulated. ${balance} temporary tokens remain.`);
        return;
      }

      const idempotencyKey=predictionIdempotencyKey||crypto.randomUUID();
      setPredictionIdempotencyKey(idempotencyKey);
      const response=await fetch("/api/predictions",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          markets:selectedMarkets.map(market=>market==="delhi-ncr"?"DELHI_NCR":"MUMBAI"),
          session:session==="Morning"?"MORNING":"EVENING",
          mode:parchiMode==="single"?"SINGLE":"JODI",
          number:prediction,
          stake:Number(stake),
          idempotencyKey,
        }),
      });
      const result=await response.json();
      if(!response.ok) throw new Error(result.error||"Prediction could not be submitted.");
      setSubmitted(true);
      setPredictionIdempotencyKey("");
      setAuthUser(current=>current?{...current,tokenBalance:result.tokenBalance}:current);
      notify(`Prediction submitted. ${result.tokenBalance} tokens remain.`);
    } catch(error) {
      notify(error instanceof Error?error.message:"Prediction could not be submitted.");
    } finally {
      setSubmissionBusy(false);
    }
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

  useEffect(()=>{
    if(isAdminPage&&!authLoading&&!isAdmin) router.replace("/");
  },[isAdminPage,authLoading,isAdmin,router]);

  const Sidebar = () => <aside className="sidebar">
    <Link href="/" className="brand"><span className="brand-mark"><Crown size={21}/></span><span>BAJIGAR <em>007</em></span></Link>
    <div className="nav-label">Explore</div>{(isAdmin?adminExploreNav:isUser?navMain:publicNav.filter(item=>["/","/games","/results","/charts"].includes(item.href))).map(item=>NavItem({item}))}
    {isUser&&<><div className="nav-label">Account</div>{navOther.map(item=>NavItem({item}))}</>}
    {!isUser&&!isAdmin&&<><div className="nav-label">Help</div>{publicNav.filter(item=>item.href==="/support").map(item=>NavItem({item}))}</>}
    {showAdminNavigation&&<><div className="nav-label">Administration</div>{adminNav.map(item=>NavItem({item}))}</>}
    <div className="sidebar-bottom"><div style={{display:"flex",gap:8,alignItems:"center"}}><ShieldCheck size={17} color="#e9c36e"/><b style={{fontSize:11}}>Token-based free play</b></div><p className="muted" style={{fontSize:10,lineHeight:1.5,margin:"8px 0 0"}}>Tokens have no cash value and cannot be redeemed.</p></div>
  </aside>;

  const Header = () => <header className="topbar">
    <div style={{display:"flex",alignItems:"center",gap:10}}>
      <button className="icon-btn" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Toggle menu" aria-expanded={mobileMenu} aria-controls="mobile-navigation"><Menu size={18}/></button>
      <div className="desktop-only"><div style={{fontSize:14,fontWeight:800}}>{isAdminPage&&!showAdminNavigation?"BAJIGAR 007":title}</div><div className="muted" style={{fontSize:10,marginTop:3}}>{showAdminNavigation?"Administrator tools":isUser?`Signed in as ${nickname}`:isAdmin?"Free-play · synchronized markets":"Sign in to access your account"}</div></div>
    </div>
    <div className="top-actions">
      {isUser&&<div className="points-pill"><Gem size={15}/><b>{authUser.tokenBalance} TOKENS</b></div>}
      <select aria-label="Language" value={language} onChange={e=>setLanguage(e.target.value)} style={{background:"#171020",border:"1px solid #38274b",borderRadius:10,color:"#d8cce7",padding:"9px 8px",fontSize:10}}>
        <option value="EN">EN</option><option value="HI">हिंदी</option><option value="HE">Hinglish</option>
      </select>
      {(isUser||isAdmin)?<><button className="icon-btn" aria-label="Notifications" onClick={()=>notify("You're all caught up.")}><Bell size={17}/></button>{isUser&&<Link href="/profile" className="icon-btn desktop-only" aria-label="My profile"><UserRound size={17}/></Link>}<button className="icon-btn" aria-label="Sign out" onClick={signOutDemoUser}><LogOut size={17}/></button></>:<><Link href="/login" className="btn secondary desktop-only" style={{padding:"9px 12px"}}>Login</Link><Link href="/signup" className="btn gold desktop-only" style={{padding:"9px 12px"}}>Sign up</Link></>}
    </div>
  </header>;

  const GameCard = ({g,priority=false}:{g:Market;priority?:boolean}) => {
    const marketCode=g.slug==="delhi-ncr"?"DELHI_NCR":"MUMBAI";
    const latestResult=publishedResults.find(result=>result.market===marketCode);
    return <article key={g.slug} className="card game-card">
    <Image src="/images/matka-pot-card.webp" alt="Decorative Matka pot and numbered paper slips" width={640} height={360} priority={priority}/>
    <div className="game-card-content">
      <div className="game-title-row"><div><div className="game-title">{g.name}</div><div className="muted" style={{fontSize:10,marginTop:4}}>{g.city}</div></div><span className="badge">{latestResult?"PUBLISHED":"AWAITING RESULT"}</span></div>
      <div className="old-new"><span className="num-box">{latestResult?.result??"--"}</span><ChevronRight size={17} color="#9b8ba9"/><span className="num-box new placeholder">--</span><span className="muted" style={{fontSize:9}}>NEXT RESULT</span></div>
      <div className="meta"><span><Clock3 size={11} style={{display:"inline",verticalAlign:"middle"}}/> {g.time}</span></div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:12,gap:8}}>
        <span className="muted" style={{fontSize:9}}>Free-play · no cash value</span>
        <Link href={`/games/${g.slug}`} className="btn" style={{padding:"8px 11px"}}>View Game <ArrowRight size={13}/></Link>
      </div>
    </div>
  </article>;
  };

  const PageHeading = ({sub}:{sub:string}) => <><h1 className="page-title">{title}</h1><p className="page-sub">{sub}</p></>;

  const Home = () => <div>
    <section className="hero">
      <video ref={heroVideoRef} className="hero-video" autoPlay={heroMotionEnabled} muted loop playsInline preload="metadata" poster="/images/matka-hero.png" aria-hidden="true">
        <source src="/videos/Brand_page_animated.mp4" type="video/mp4"/>
      </video>
      <div className="hero-shade"/>
      <div className="hero-copy">
        <div className="eyebrow">Delhi-NCR × Mumbai · Synchronized twin markets</div>
        <h1>BAJIGAR 007<br/><span style={{color:"#f3c65c"}}>Single & Jodi Parchi</span></h1>
        <p>Explore both markets and try Single (0–9) or Jodi (00–99) free-play predictions. Demo points have no cash value.</p>
        <Link href="/games" className="btn gold">Explore Markets <ArrowRight size={14}/></Link>
      </div>
    </section>
    <div className="ticker"><span className="live-dot"/><b style={{color:"#f08a9a"}}>TODAY&apos;S BOARD</b><span>Delhi-NCR &amp; Mumbai · same IST sessions</span><span className="muted">|</span><span>Results shown after server finalization</span></div>
    <div className="quick-grid">
      <Link href="/games" className="quick"><Dice5 size={25}/><span>Twin Markets</span></Link>
      <Link href="/results" className="quick"><History size={25}/><span>Today&apos;s Results</span></Link>
      <Link href="/charts" className="quick"><ChartNoAxesColumnIncreasing size={25}/><span>Monthly Charts</span></Link>
      <Link href="/support" className="quick"><Headset size={25}/><span>Help & Support</span></Link>
    </div>
    <div className="section-head"><div><h2>Today&apos;s Board</h2><p>Both synchronized markets are available in either Parchi mode.</p></div><Link href="/games" className="muted" style={{fontSize:11}}>Open board <ArrowRight size={12} style={{display:"inline"}}/></Link></div>
    <div className="grid-2">{regions.map(g=>GameCard({g}))}</div>
    <div className="card" style={{marginTop:16}}><div className="panel-title">Result announcement · IST</div><div className="list-row"><span>Morning</span><b>Result at 01:30 PM</b></div><div className="list-row"><span>Evening</span><b>Result at 09:30 PM</b></div></div>
    {isUser&&<><div className="section-head"><div><h2>Your account</h2><p>Your current non-redeemable token balance.</p></div><Link href="/dashboard" className="muted" style={{fontSize:11}}>Dashboard <ArrowRight size={12} style={{display:"inline"}}/></Link></div><div className="stat-grid"><div className="stat"><span className="muted" style={{fontSize:10}}>Available tokens</span><strong>{authUser.tokenBalance}</strong><small>Non-redeemable</small></div></div></>}
  </div>;

  const Auth = ({signup=false}:{signup?:boolean}) => <div className="form-card">
    <div style={{textAlign:"center",marginBottom:22}}><div className="brand-mark logo-pulse" style={{margin:"0 auto 12px"}}><Crown size={22}/></div><h1 style={{fontSize:23,margin:"0 0 7px"}}>{signup?(authStep==="otp"?"Verify your email":"Create your account"):"Welcome back"}</h1><p className="muted" style={{fontSize:11,margin:0}}>{signup?(authStep==="otp"?"Enter the 6-digit code sent to your email.":"Create an account to use your non-redeemable play tokens."):"Sign in to continue to your account."}</p></div>
    {authError&&<div className="notice" role="alert" style={{marginBottom:16}}>{authError}</div>}
    <form onSubmit={async e=>{
      e.preventDefault();
      setAuthError("");
      if(signup&&authStep==="credentials"&&(!passwordIsStrong||password!==confirmPassword)){
        setAuthError(!passwordIsStrong?"Please meet every password strength requirement.":"Passwords do not match.");
        return;
      }
      setAuthBusy(true);
      try {
        const path=signup?(authStep==="otp"?"/api/auth/verify-otp":"/api/auth/register"):"/api/auth/login";
        const payload=signup
          ?authStep==="otp"?{email,otp}:{name:fullName,nickname:authNickname,email,password}
          :{email,password};
        const response=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
        const result=await response.json();
        if(!response.ok) throw new Error(result.error||"The request could not be completed.");
        if(signup&&authStep==="credentials") {
          setAuthStep("otp");
          setPassword("");
          setConfirmPassword("");
          return;
        }
        await finishSignIn(result.redirectTo);
      } catch(error) {
        setAuthError(error instanceof Error?error.message:"The request could not be completed.");
      } finally {
        setAuthBusy(false);
      }
    }}>
      {signup&&authStep==="credentials"&&<><div className="field"><label htmlFor="full-name">Full name</label><input id="full-name" value={fullName} onChange={e=>setFullName(e.target.value)} required maxLength={80} autoComplete="name" placeholder="Your name"/></div><div className="field"><label htmlFor="nickname">Public nickname</label><input id="nickname" value={authNickname} onChange={e=>setAuthNickname(e.target.value)} required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" placeholder="Letters, numbers, underscores"/></div></>}
      {signup&&authStep==="otp"?<div className="field"><label htmlFor="email-otp">Email verification code</label><input id="email-otp" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))} required pattern="[0-9]{6}" maxLength={6} placeholder="6-digit code"/></div>:<><div className="field"><label htmlFor="email">Email address</label><input id="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com"/></div>
      {(!signup||authStep==="credentials")&&<><div className="field"><label htmlFor="password">Password</label><div className="password-input"><input id="password" type={showPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} autoComplete={signup?"new-password":"current-password"} placeholder="At least 8 characters"/><button className="password-toggle" type="button" aria-label={showPassword?"Hide password":"Show password"} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={16}/>:<Eye size={16}/>}</button></div></div>
      {signup&&<><div className="password-checklist" aria-live="polite">{passwordChecks.map(check=><div key={check.label} className={check.valid?"password-check valid":"password-check"}><CheckCircle2 size={13}/>{check.label}</div>)}</div><div className="field"><label htmlFor="confirm-password">Confirm password</label><div className="password-input"><input id="confirm-password" type={showConfirmPassword?"text":"password"} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} required minLength={8} autoComplete="new-password" placeholder="Re-enter your password"/><button className="password-toggle" type="button" aria-label={showConfirmPassword?"Hide confirmation":"Show confirmation"} onClick={()=>setShowConfirmPassword(!showConfirmPassword)}>{showConfirmPassword?<EyeOff size={16}/>:<Eye size={16}/>}</button></div>{confirmPassword.length>0&&<small className={password===confirmPassword?"password-match":"password-mismatch"}>{password===confirmPassword?"Passwords match":"Passwords do not match"}</small>}</div></>}
      {!signup&&<div style={{textAlign:"right",fontSize:10,color:"#c29aff"}}><Link href="/support">Forgot password?</Link></div>}</>}
      </>}
      <button className="btn" type="submit" disabled={authBusy} style={{width:"100%",marginTop:17}}>{authBusy?"Please wait…":signup?(authStep==="otp"?"Verify email":"Create account"):"Login"} <ArrowRight size={14}/></button>
    </form>
    {signup&&demoSignupEnabled&&<div className="demo-access"><span>OR</span><button className="btn secondary" type="button" disabled={authBusy} onClick={enterDemoAccount}>{authBusy?"Opening demo…":"Continue as demo"} <ArrowRight size={14}/></button><small>No signup, email, password, or database record. Uses a random profile and 1,000 temporary tokens; simulated play stays in this tab.</small></div>}
    {signup&&authStep==="otp"&&<div style={{textAlign:"center"}}><p className="muted" style={{fontSize:10}}>Code sent to {email}. Check spam if it is not in your inbox.</p><button className="btn secondary" type="button" disabled={authBusy} onClick={async()=>{setAuthBusy(true);setAuthError("");try{const response=await fetch("/api/auth/resend-otp",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not resend the code.");notify(data.message);}catch(error){setAuthError(error instanceof Error?error.message:"Could not resend the code.");}finally{setAuthBusy(false);}}}>Resend verification code</button></div>}
    <p className="muted" style={{textAlign:"center",fontSize:11,marginTop:20}}>{signup?"Already registered? ":"New to BAJIGAR 007? "}<Link style={{color:"#d1a7ff",fontWeight:800}} href={signup?"/login":"/signup"}>{signup?"Login":"Create an account"}</Link></p>
    <p style={{fontSize:9,lineHeight:1.5,color:"#83778e",textAlign:"center"}}>Token-based free play only. Tokens cannot be exchanged for cash or prizes.</p>
  </div>;

  const AccountGate = () => <><PageHeading sub="Your account is available after signing in."/><div className="card"><h2 className="panel-title">Sign in to view your account</h2><p className="muted" style={{fontSize:11}}>Your balance and account data are tied to your verified account.</p><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><Link href="/login" className="btn">Login</Link><Link href="/signup" className="btn secondary">Create account</Link></div></div></>;
  const AdminUnavailable = () => {
    const values=Array.from({length:adminMode==="SINGLE"?10:100},(_,index)=>{
      const number=adminMode==="SINGLE"?String(index):String(index).padStart(2,"0");
      const item=adminAnalytics.find(row=>row.market===adminMarket&&row.session===adminSession&&row.mode===adminMode&&row.number===number);
      return {number,participants:item?.participants??0,predictions:item?.predictions??0,totalStake:item?.totalStake??0};
    });
    const maxParticipants=Math.max(1,...values.map(value=>value.participants));
    const targetUser=adminUsers.find(user=>user.id===adjustUserId);
    return <>
      <PageHeading sub="Independent server-side results, audited corrections, token settlement, and access-controlled participant analytics."/>
      <div className="grid-2">
        <div className="card">
          <h2 className="panel-title">Draw control</h2>
          <div className="field"><label htmlFor="admin-market">Market</label><select id="admin-market" value={adminMarket} onChange={event=>{if(event.target.value==="DELHI_NCR"||event.target.value==="MUMBAI")setAdminMarket(event.target.value);}}><option value="DELHI_NCR">Delhi-NCR</option><option value="MUMBAI">Mumbai</option></select></div>
          <div className="field"><label htmlFor="admin-session">Session</label><select id="admin-session" value={adminSession} onChange={event=>{if(event.target.value==="MORNING"||event.target.value==="EVENING")setAdminSession(event.target.value);}}><option value="MORNING">Morning</option><option value="EVENING">Evening</option></select></div>
          <div className="field"><label htmlFor="admin-mode">Parchi mode</label><select id="admin-mode" value={adminMode} onChange={event=>{if(event.target.value==="SINGLE"||event.target.value==="JODI")setAdminMode(event.target.value);}}><option value="SINGLE">Single · 0–9</option><option value="JODI">Jodi · 00–99</option></select></div>
          <button className="btn gold" onClick={generateAdminDraw} disabled={adminDraw?.status==="FINALIZED"}>Generate independent result</button>
          {adminDraw&&<>
            <div className="notice" style={{marginTop:12}}>Draft result: <b>{adminDraw.result}</b> · {adminDraw.status}</div>
            <div className="field"><label htmlFor="admin-correction">Correction result</label><input id="admin-correction" value={adminResult} maxLength={adminMode==="SINGLE"?1:2} inputMode="numeric" onChange={event=>setAdminResult(event.target.value.replace(/\D/g,""))}/></div>
            <div className="field"><label htmlFor="admin-correction-reason">Reason for correction</label><input id="admin-correction-reason" value={adminReason} minLength={8} maxLength={300} onChange={event=>setAdminReason(event.target.value)} placeholder="Required for audit"/></div>
            <button className="btn secondary" onClick={correctAdminDraw} disabled={adminDraw.status!=="DRAFT"}>Save correction</button>
            <button className="btn" style={{marginTop:8}} onClick={finalizeAdminDraw} disabled={adminDraw.status!=="DRAFT"}>Finalize and publish result</button>
          </>}
        </div>
        <div className="card">
          <h2 className="panel-title">Today&apos;s participant analytics · IST</h2>
          <p className="muted" style={{fontSize:10}}>Real grouped prediction counts. These numbers are informational only and never affect independently generated outcomes.</p>
          <button className="btn secondary" onClick={()=>void refreshAdminAnalytics()}>Refresh counts</button>
          {adminAnalyticsError&&<p className="password-mismatch" role="alert">{adminAnalyticsError}</p>}
          <div className="admin-count-grid" role="img" aria-label="Actual participants by selected number">{values.map(value=><div className="admin-count-item" key={value.number} title={`${value.number}: ${value.participants} participants, ${value.predictions} predictions, ${value.totalStake} tokens`}><span>{value.participants}</span><div className="admin-count-track"><span style={{height:`${Math.round(value.participants/maxParticipants*100)}%`}}/></div><small>{value.number}</small></div>)}</div>
        </div>
      </div>
      <div className="card" style={{marginTop:15}}>
        <h2 className="panel-title">Adjust account tokens</h2>
        <p className="muted" style={{fontSize:10}}>Every adjustment requires a reason and is written to the immutable token ledger and audit log.</p>
        <div className="field"><label htmlFor="adjust-user">Account</label><select id="adjust-user" value={adjustUserId} onChange={event=>setAdjustUserId(event.target.value)}>{adminUsers.filter(user=>user.role==="USER").map(user=><option key={user.id} value={user.id}>{user.nickname} · {user.email}</option>)}</select></div>
        {targetUser&&<p className="muted" style={{fontSize:10}}>Current balance: {targetUser.tokenBalance} tokens</p>}
        <div className="field"><label htmlFor="adjust-amount">Token change (positive or negative)</label><input id="adjust-amount" type="number" step="1" min="-100000" max="100000" value={adjustAmount} onChange={event=>setAdjustAmount(event.target.value)} required/></div>
        <div className="field"><label htmlFor="adjust-reason">Reason</label><input id="adjust-reason" value={adjustReason} onChange={event=>setAdjustReason(event.target.value)} minLength={8} maxLength={300} required/></div>
        <button className="btn gold" onClick={adjustUserTokens} disabled={!adjustUserId||!adjustAmount||!adjustReason||adjustmentBusy}>{adjustmentBusy?"Saving…":"Save token adjustment"}</button>
        {adjustmentKey&&<p className="muted" style={{fontSize:10}}>This request keeps its idempotency key until it succeeds. Verify the account balance before starting another request after an unclear network outcome.</p>}
        {adjustmentKey&&<button className="btn secondary" style={{marginTop:8}} onClick={()=>{if(window.confirm("Only reset this key after checking whether the previous adjustment was committed."))setAdjustmentKey("");}}>Start a new adjustment request</button>}
      </div>
      <div className="card" style={{marginTop:15}}>
        <h2 className="panel-title">Immutable audit history</h2>
        {adminAuditError&&<p className="password-mismatch" role="alert">{adminAuditError}</p>}
        {adminAudit.length===0?<p className="muted" style={{fontSize:11}}>No audit events have been recorded.</p>:<div className="table-wrap"><table><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th><th>Details</th></tr></thead><tbody>{adminAudit.map(event=><tr key={event.id}><td>{new Date(event.createdAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})}</td><td>{event.actor?.nickname||event.actor?.email||"System"}</td><td>{event.action}</td><td>{event.targetType} · {event.targetId||"—"}</td><td>{event.metadata?JSON.stringify(event.metadata):"—"}</td></tr>)}</tbody></table></div>}
      </div>
    </>;
  };

  const Games = () => <><PageHeading sub="Both synchronized markets are available together. Choose Single or Jodi on the free-play board."/><div className="grid-2">{regions.map((g,index)=>GameCard({g,priority:index===0}))}</div><div className="card" style={{marginTop:16}}><div className="panel-title">Daily schedule · IST</div>{sessionSchedule.map(item=><div key={item.name}><div className="list-row"><span>{item.name} betting & result</span><b>{item.betting} · result at {item.result}</b></div></div>)}<p className="muted" style={{fontSize:10}}>Predictions use non-redeemable tokens only. Results do not depend on prediction analytics.</p></div></>;

  const GameDetail = () => {
    const g=regions.find(x=>pageKey.endsWith(x.slug))||regions[0];
    const selectedSession=session==="Morning"?"MORNING":"EVENING";
    const sessionStatus=scheduleMinuteOfDay===null
      ?"Checking the shared IST schedule…"
      :openBettingSession
        ?`The ${openBettingSession==="MORNING"?"morning":"evening"} session is open for both Delhi-NCR and Mumbai.`
        :"Betting is currently closed for both Delhi-NCR and Mumbai.";
    return <>
      <PageHeading sub="Choose one or both synchronized markets and make a Single or Jodi free-play prediction."/>
      <div className="grid-2">{regions.map((market,index)=>GameCard({g:market,priority:index===0}))}</div>
      <div className="card" style={{marginTop:16}}>
        <h2 className="panel-title">Free-play Parchi board</h2>
        <p className="muted" style={{fontSize:11,marginTop:-6}}>Currently viewing {g.name}. Select either or both markets; both Parchi modes use the same session window.</p>
        <div className="market-select">{regions.map(market=><label className="market-option" key={market.slug}><input type="checkbox" checked={selectedMarkets.includes(market.slug)} onChange={e=>{setSelectedMarkets(current=>e.target.checked?[...current,market.slug]:current.filter(slug=>slug!==market.slug));setSubmitted(false);}}/><span><b>{market.name}</b><small>Synchronized market</small></span></label>)}</div>
        <div className="mode-tabs" role="group" aria-label="Parchi mode">
          <button type="button" className={parchiMode==="single"?"mode-tab active":"mode-tab"} aria-pressed={parchiMode==="single"} onClick={()=>{setParchiMode("single");setPrediction("7");setSubmitted(false);}}>Single · 0–9</button>
          <button type="button" className={parchiMode==="jodi"?"mode-tab active":"mode-tab"} aria-pressed={parchiMode==="jodi"} onClick={()=>{setParchiMode("jodi");setPrediction("07");setSubmitted(false);}}>Jodi · 00–99</button>
        </div>
        <form onSubmit={doSubmit}>
          <div className="field">
            <label htmlFor="prediction-session">Session</label>
            <select id="prediction-session" value={session} disabled={openBettingSession===null} onChange={e=>{if(e.target.value==="Morning"||e.target.value==="Evening")setSession(e.target.value);}}>
              <option value="Morning" disabled={openBettingSession!=="MORNING"}>Morning · 06:00 AM–01:00 PM IST</option>
              <option value="Evening" disabled={openBettingSession!=="EVENING"}>Evening · 01:30 PM–09:00 PM IST</option>
            </select>
          </div>
          <p className="muted" role="status" style={{fontSize:10}}>{sessionStatus}</p>
          <div className="field">
            <span id="parchi-number-label" className="field-label">{parchiMode==="single"?"Select one digit":"Select a Jodi number"}</span>
            {parchiMode==="single"
              ?<div className="number-grid single-grid" role="group" aria-labelledby="parchi-number-label">{Array.from({length:10},(_,i)=><button type="button" key={i} className={prediction===String(i)?"number-choice selected":"number-choice"} aria-pressed={prediction===String(i)} onClick={()=>{setPrediction(String(i));setSubmitted(false);}}>{i}</button>)}</div>
              :<div className="number-grid jodi-grid" role="group" aria-labelledby="parchi-number-label">{Array.from({length:100},(_,i)=>{const value=String(i).padStart(2,"0");return <button type="button" key={value} className={prediction===value?"number-choice selected":"number-choice"} aria-pressed={prediction===value} onClick={()=>{setPrediction(value);setSubmitted(false);}}>{value}</button>;})}</div>}
          </div>
          <div className="field">
            <label htmlFor="prediction-stake">Token stake per selected market</label>
            <input id="prediction-stake" type="number" min={MINIMUM_PREDICTION_STAKE} max={MAXIMUM_PREDICTION_STAKE} step="1" value={stake} onChange={e=>setStake(e.target.value)} required/>
            <small className="muted">Minimum {MINIMUM_PREDICTION_STAKE} tokens; applies to each selected market.</small>
          </div>
          <p className="muted" style={{fontSize:10}}>Stake is deducted when accepted. Tokens have no cash value; results are independent of predictions and participant counts.</p>
          <button className="btn" disabled={submitted||submissionBusy||selectedMarkets.length===0||openBettingSession!==selectedSession}>{submissionBusy?"Submitting…":submitted?"Prediction submitted":"Submit prediction"}</button>
          {selectedMarkets.length===0&&<p className="password-mismatch" role="alert">Select at least one market to continue.</p>}
        </form>
      </div>
    </>;
  };

  const Dashboard = () => <><PageHeading sub={authUser?.isDemo?"Temporary demo account · session-only free play.":"Your account balance and free-play access."}/>{authUser?.isDemo&&<div className="notice" style={{marginBottom:14}}>Demo profile and simulated picks are stored only in this browser tab. They are not sent to the server and clear when you sign out or close the tab.</div>}<div className="stat-grid"><div className="stat"><small>Available tokens</small><strong>{authUser?.tokenBalance??0}</strong><small>Non-redeemable · no cash value</small></div></div><div className="card" style={{marginTop:15}}><h3 className="panel-title">Place a prediction</h3><p className="muted" style={{fontSize:11}}>{authUser?.isDemo?"Explore the free-play board to simulate picks with temporary tokens.":"Choose either market and mode; the token stake is checked and deducted atomically by the server."}</p><Link href="/games" className="btn">Explore markets</Link></div></>;

  const Results = () => {
    const latestPublishedResult=publishedResults.find(result=>result.result!==null);
    return <><PageHeading sub="Finalized results published by the server. Past outcomes do not predict future results."/>
      {latestPublishedResult?.result&&<section className="latest-result" aria-label="Latest published result">
        <video ref={latestResultVideoRef} className="latest-result-video" autoPlay={heroMotionEnabled} muted loop playsInline preload="metadata" poster="/images/winning_number_background.jpg" aria-hidden="true">
          <source src="/videos/wining_animated.mp4" type="video/mp4"/>
        </video>
        <div className="latest-result-shade"/>
        <div className="latest-result-content">
          <div><span className="latest-result-kicker">LATEST PUBLISHED RESULT</span><h2>{latestPublishedResult.market==="DELHI_NCR"?"Delhi-NCR":"Mumbai"} · {latestPublishedResult.session==="MORNING"?"Morning":"Evening"} {latestPublishedResult.mode==="SINGLE"?"Single":"Jodi"}</h2><p>Official free-play result · no cash value</p></div>
          <strong className="latest-result-number" aria-label={`Published result ${latestPublishedResult.result}`}>{latestPublishedResult.result}</strong>
        </div>
      </section>}
      <div className="card"><h3 className="panel-title">Published result history</h3>{publishedResults.length===0?<p className="muted" style={{fontSize:11}}>No finalized results are available yet.</p>:<div className="table-wrap"><table><thead><tr><th>Market</th><th>Session</th><th>Mode</th><th>Result</th><th>Date</th></tr></thead><tbody>{publishedResults.map(result=><tr key={result.id}><td>{result.market==="DELHI_NCR"?"Delhi-NCR":"Mumbai"}</td><td>{result.session==="MORNING"?"Morning":"Evening"}</td><td>{result.mode==="SINGLE"?"Single":"Jodi"}</td><td>{result.result}</td><td>{new Date(result.drawDate).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"})}</td></tr>)}</tbody></table></div>}</div>
    </>;
  };

  const Charts = () => <><PageHeading sub="Public date-wise monthly result history. All values shown here are clearly marked illustrative demo data."/><div className="grid-2"><div className="card"><h3 className="panel-title">Demo activity by market</h3>{regions.map((g,i)=><div key={g.slug} style={{margin:"18px 0"}}><div className="list-row" style={{border:0,padding:"0 0 8px"}}><span>{g.name}</span><b>{[72,48][i]}%</b></div><div className="progress"><span style={{width:`${[72,48][i]}%`}}/></div></div>)}</div><div className="card"><h3 className="panel-title">Recent activity</h3><div style={{height:180,display:"flex",alignItems:"end",gap:12,padding:"15px 8px"}}>{[35,55,42,77,60,88,53].map((v,i)=><div key={i} style={{flex:1,height:`${v}%`,borderRadius:"7px 7px 2px 2px",background:"linear-gradient(180deg,#d9ff4f,#a87920)",position:"relative"}}><span style={{position:"absolute",bottom:-19,left:"50%",transform:"translateX(-50%)",fontSize:9,color:"#8f849e"}}>{["M","T","W","T","F","S","S"][i]}</span></div>)}</div></div></div><div className="card" style={{marginTop:16}}><h3 className="panel-title">November 2026 · Monthly demo chart</h3><div className="table-wrap"><table><thead><tr><th>Date</th><th>Market</th><th>Morning Single</th><th>Evening Jodi</th><th>Data</th></tr></thead><tbody>{["25","24","23","22","21","20"].map((day,i)=><tr key={day}><td>{day} Nov 2026</td><td>{regions[i%2].name}</td><td>{["7","2","9","0","4","6"][i]}</td><td>{["07","42","91","08","33","65"][i]}</td><td><span className="badge">Illustrative</span></td></tr>)}</tbody></table></div></div><p className="muted" style={{fontSize:10,marginTop:13}}>Charts are illustrative only. Past outcomes do not influence or predict independent demo results.</p></>;

  const Points = () => <><PageHeading sub={authUser?.isDemo?"Temporary token balance for this browser session.":"Token balance from your account ledger. Tokens have no cash value."}/><div className="card" style={{maxWidth:500}}><div className="muted" style={{fontSize:11}}>Available tokens</div><div style={{fontSize:38,fontWeight:900,color:"#f3ce76",margin:"8px 0"}}>{authUser?.tokenBalance??0} <span style={{fontSize:12}}>TOKENS</span></div><span className="badge">Non-transferable · Non-redeemable</span></div></>;

  const Membership = () => <><PageHeading sub="Optional cosmetic and convenience features. Membership never affects predictions or results."/><div className="grid-3">{[{name:"Free",price:"₹0",color:"#a99ab8",items:["Basic dashboard","Free-play access","Basic result history","Standard support"]},{name:"Gold Premium",price:"₹499",color:"#f0c66a",items:["Gold profile badge","Exclusive themes","Ad-free interface","Advanced history charts","Premium support"]},{name:"Diamond Premium",price:"₹999",color:"#a9c9ff",items:["All Gold benefits","Diamond profile badge","Exclusive themes","Saved chart filters","Priority support"]}].map((p,i)=><div className="card" key={p.name} style={{borderColor:i===1?"#84612f":i===2?"#4c6387":"#49365b"}}><div style={{display:"flex",alignItems:"center",gap:8,color:p.color}}>{i===2?<Gem/>:i===1?<Crown/>:<Sparkles/>}<b>{p.name}</b></div><div style={{fontSize:29,fontWeight:900,margin:"15px 0"}}>{p.price}<span className="muted" style={{fontSize:10,fontWeight:400}}>/ month</span></div>{p.items.map(x=><div className="list-row" key={x}><span>{x}</span><CheckCircle2 size={14} color="#7ad8a9"/></div>)}<button className={`btn ${i===1?"gold":"secondary"}`} style={{width:"100%",marginTop:15}} onClick={()=>notify("Membership checkout is a non-functional frontend placeholder.")}>{i===0?"Current plan":"Preview plan"}</button></div>)}</div><p className="muted" style={{fontSize:10,marginTop:14}}>Illustrative prices only. No payment processing is connected. Membership benefits are separate from points and game participation.</p></>;

  const Profile = () => <><PageHeading sub="Your account details."/><div className="card" style={{maxWidth:600}}><div style={{display:"flex",alignItems:"center",gap:13,marginBottom:20}}><div className="game-icon"><UserRound/></div><div><b>{authUser?.nickname}</b><div className="muted" style={{fontSize:10}}>{authUser?.isDemo?"Temporary demo session · not a registered account":authUser?.emailVerified?"Verified account":"Account not verified"}</div></div></div><div className="field"><label htmlFor="profile-name">Name</label><input id="profile-name" value={authUser?.name??""} readOnly/></div>{authUser?.isDemo?<div className="notice">No email or password was collected or stored.</div>:<div className="field"><label htmlFor="profile-email">Email address (private)</label><input id="profile-email" value={authUser?.email??""} readOnly/></div>}<div className="field"><label htmlFor="profile-language">Language preference</label><select id="profile-language" value={language} onChange={e=>setLanguage(e.target.value)}><option value="EN">English</option><option value="HI">हिंदी</option><option value="HE">Hinglish</option></select></div></div></>;

  const Support = () => <><PageHeading sub="Find answers or send a support request."/><div className="grid-2"><div className="card"><CircleHelp size={24} color="#c49aff"/><h3 className="panel-title" style={{marginTop:12}}>Frequently asked questions</h3>{["How do I create an account?","How are demo points used?","When do sessions open?","How are Parchi results generated?"].map(q=><div className="list-row" key={q}><span>{q}</span><ChevronRight size={14}/></div>)}</div><div className="card"><h3 className="panel-title">Contact support</h3><div className="field"><label htmlFor="support-subject">Subject</label><input id="support-subject" placeholder="What do you need help with?"/></div><div className="field"><label htmlFor="support-message">Message</label><textarea id="support-message" rows={4} placeholder="Describe your question"/></div><button className="btn" onClick={()=>notify("Support form is a frontend demo; connect a backend to send tickets.")}>Submit request</button></div></div></>;

  // Invoke these local render helpers directly so parent state updates preserve form DOM and focus.
  let content:React.ReactNode;
  if(pageKey==="home") content=Home();
  else if(pageKey==="login") content=Auth({});
  else if(pageKey==="signup") content=Auth({signup:true});
  else if(pageKey==="games") content=Games();
  else if(pageKey.startsWith("games/")) content=GameDetail();
  else if(pageKey==="dashboard") content=Dashboard();
  else if(pageKey==="my-play") content=<><PageHeading sub="Your free-play prediction history."/><div className="card">{predictionHistoryError&&<p className="password-mismatch" role="alert">{predictionHistoryError}</p>}{userPredictions.length===0?<p className="muted" style={{fontSize:11}}>No predictions have been submitted yet.</p>:<div className="table-wrap"><table><thead><tr><th>Market</th><th>Session</th><th>Mode</th><th>Number</th><th>Stake</th><th>Status</th></tr></thead><tbody>{userPredictions.map(item=><tr key={item.id}><td>{item.market==="DELHI_NCR"?"Delhi-NCR":"Mumbai"}</td><td>{item.session==="MORNING"?"Morning":"Evening"}</td><td>{item.mode}</td><td>{item.number}</td><td>{item.stake}</td><td>{item.status}</td></tr>)}</tbody></table></div>}</div></>;
  else if(pageKey==="results") content=Results();
  else if(pageKey==="charts") content=Charts();
  else if(pageKey==="points") content=Points();
  else if(pageKey==="membership") content=Membership();
  else if(pageKey==="profile") content=Profile();
  else if(pageKey==="support") content=Support();
  else if(isAdminPage) content=showAdminNavigation?AdminUnavailable():null;
  else content=<><PageHeading sub="This page is part of the frontend prototype."/><div className="card"><p className="muted">Use the navigation to explore the available screens.</p><Link className="btn" href="/">Return home</Link></div></>;
  if(isAccountPage&&authLoading) content=<div className="card" role="status">Loading your account…</div>;
  else if(isAccountPage&&!isUser) content=AccountGate();
  if(isAdminPage&&!showAdminNavigation) content=null;

  if(isAuth) return <main className="app-bg" style={{minHeight:"100vh",padding:"20px"}}><div style={{maxWidth:1100,margin:"0 auto"}}><Link href="/" className="brand"><span className="brand-mark logo-pulse"><Crown size={21}/></span><span>BAJIGAR <em style={{color:"#f3c65c",fontStyle:"normal"}}>007</em></span></Link>{Auth({signup:pageKey==="signup"})}</div>{toast&&<div className="toast">{toast}</div>}</main>;

  return <main className="app-bg"><div className="shell">{Sidebar()}<div className="main">{Header()}{authUser?.isDemo&&pageKey!=="dashboard"&&<div className="notice" role="status" style={{marginTop:10}}>Temporary demo session · simulated picks and tokens stay in this tab only.</div>}{mobileMenu&&<div id="mobile-navigation" className="card" style={{marginTop:10,display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:5}}>{visibleNav.map(item=><Link key={item.href} className="nav-link" href={item.href} onClick={()=>setMobileMenu(false)}><item.icon size={15}/>{item.label}</Link>)}</div>}{content}<footer style={{borderTop:"1px solid #2b2035",marginTop:30,padding:"18px 0",fontSize:10,color:"#81758d",display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><span>© 2026 BAJIGAR 007</span><span>Free play · Tokens have no cash value</span></footer></div></div>
    <nav className="bottom-nav" aria-label="Primary navigation"><Link className={pageKey==="home"?"active":""} href="/"><HomeIcon/><span>Home</span></Link>{showAdminNavigation?<Link className={pageKey==="admin/draws"?"active":""} href="/admin/draws"><Shuffle/><span>Draw</span></Link>:isUser?<Link className={pageKey==="my-play"?"active":""} href="/my-play"><Trophy/><span>My Play</span></Link>:<Link className={pageKey==="games"?"active":""} href="/games"><Dice5/><span>Markets</span></Link>}{showAdminNavigation?<Link className={pageKey==="admin/sessions"?"active":""} href="/admin/sessions"><CalendarDays/><span>Sessions</span></Link>:isUser?<Link className={pageKey==="points"?"active":""} href="/points"><Gem/><span>Tokens</span></Link>:<Link className={pageKey==="charts"?"active":""} href="/charts"><ChartNoAxesColumnIncreasing/><span>Charts</span></Link>}<Link className={pageKey==="results"?"active":""} href="/results"><ChartNoAxesColumnIncreasing/><span>Results</span></Link>{showAdminNavigation?<Link className={pageKey==="admin"?"active":""} href="/admin"><ShieldCheck/><span>Admin</span></Link>:isUser?<Link className={pageKey==="profile"?"active":""} href="/profile"><UserRound/><span>Account</span></Link>:isAdmin?<Link className={pageKey==="games"?"active":""} href="/games"><Dice5/><span>Markets</span></Link>:<Link className={pageKey==="login"?"active":""} href="/login"><UserRound/><span>Login</span></Link>}</nav>
    {toast&&<div className="toast">{toast}</div>}
  </main>;
}
