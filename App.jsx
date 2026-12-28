import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, ArrowUpRight, Menu, X, Sparkles, ShieldCheck, CircleHelp, LogIn, Copy,
  LayoutDashboard, Bell, LogOut, Plus, Trash2, Check, XCircle, ImagePlus,
  Flag, MessageCircle, CreditCard, Clock3, Users, ChevronRight, Send, Youtube, Instagram, Mail, Globe
} from 'lucide-react';
import { supabase, isConfigured } from './supabase';

const ADMIN_EMAIL = 'educatedbadmosh@gmail.com';
const money = n => `₹${Number(n || 0).toLocaleString('en-IN')}`;

function Brand({small=false}) {
  return <a className={`brand ${small?'brand-small':''}`} href="#" aria-label="Search for Clients"><span className="brand-logo-wrap"><img className="brand-logo" src="https://drive.google.com/thumbnail?id=1muiX2F9R6jwb-8EqxU0fltBXrb6qkMCV&sz=w2000" alt="Search for Clients logo" /></span></a>;
}
function Notice({children, type='info'}) { return children ? <div className={`notice ${type}`}>{children}</div> : null; }

function ThemedSelect({value,onChange,placeholder,options}) {
  const [open,setOpen] = useState(false);
  const rootRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    const closeOutside = event => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    const closeEscape = event => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown',closeOutside);
    document.addEventListener('keydown',closeEscape);
    return () => {
      document.removeEventListener('pointerdown',closeOutside);
      document.removeEventListener('keydown',closeEscape);
    };
  },[open]);
  return <div className="theme-select" ref={rootRef}>
    <button type="button" className={`theme-select-trigger ${open?'is-open':''} ${value?'has-value':''}`} aria-haspopup="listbox" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>
      <span>{value||placeholder}</span><ChevronRight size={16} className="theme-select-chevron"/>
    </button>
    {open&&<div className="theme-select-menu" role="listbox">
      {options.map(option=><button type="button" role="option" aria-selected={value===option} className={`theme-select-option ${value===option?'selected':''}`} key={option} onClick={()=>{onChange(option);setOpen(false);}}>
        <span>{option}</span>{value===option&&<Check size={15}/>}
      </button>)}
    </div>}
  </div>;
}

export default function App() {
  const [session,setSession] = useState(null);
  const recoveryHandled = useRef(false);
  const [page,setPage] = useState('home');
  const [termsReturnPage,setTermsReturnPage] = useState('auth');
  const [authMode,setAuthMode] = useState('login');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [pendingEmailVerification,setPendingEmailVerification] = useState(false);
  const [emailOtp,setEmailOtp] = useState('');
  const [newPassword,setNewPassword] = useState('');
  const [confirmPassword,setConfirmPassword] = useState('');
  const [accepted,setAccepted] = useState(false);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState('');
  const [leads,setLeads] = useState([]);
  const [reports,setReports] = useState([]);
  const [subscription,setSubscription] = useState(null);
  const [payments,setPayments] = useState([]);
  const [leadForm,setLeadForm] = useState({client_name:'',source_platform:'YouTube',source_username:'',requirements:'',payout:'',work_type:'Short Video Editing',duration:'Long Term',audience:'paid'});
  const [reportLead,setReportLead] = useState(null);
  const [reportText,setReportText] = useState('');
  const [reportFiles,setReportFiles] = useState([]);
  const [paymentRef,setPaymentRef] = useState('');
  const [paymentProof,setPaymentProof] = useState(null);
  const [faqOpen,setFaqOpen] = useState(0);
  const [adminView,setAdminView] = useState('admin');
  const [signingOut,setSigningOut] = useState(false);
  const [members,setMembers] = useState([]);
  const [memberSubscriptions,setMemberSubscriptions] = useState([]);
  const [memberProfile,setMemberProfile] = useState(null);
  const [memberLogoutBusy,setMemberLogoutBusy] = useState('');
  const [onboardingForm,setOnboardingForm] = useState({editing_types:[],experience:'',software:[],short_review:''});
  const [otherSoftware,setOtherSoftware] = useState('');
  const [portfolioUrl,setPortfolioUrl] = useState('');

  const user = session?.user;
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;
  const subscriptionActive = subscription?.status === 'active' && (!subscription?.ends_at || new Date(subscription.ends_at) > new Date());
  const paid = isAdmin ? adminView === 'paid' : subscriptionActive;
  const adminWorkspace = isAdmin && adminView === 'admin';

  useEffect(() => {
    if (!isConfigured) return;
    supabase.auth.getSession().then(({data}) => {
      if (recoveryHandled.current) return;
      setSession(data.session);
      if (data.session) setPage(data.session.user?.email?.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'onboarding');
    });
    const {data:{subscription:authSub}} = supabase.auth.onAuthStateChange((event,next) => {
      setSession(next);
      if (event === 'PASSWORD_RECOVERY') { recoveryHandled.current = true; setSession(null); setPage('reset-password'); }
      else if (next) setPage(next.user?.email?.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'onboarding');
      else setPage('home');
    });
    return () => authSub.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) loadDashboard();
  }, [user?.id]);

  useEffect(() => {
    if (!user || isAdmin) return;
    const channel = supabase.channel('member-access-' + user.id)
      .on('postgres_changes',{event:'*',schema:'public',table:'member_access_control',filter:'user_id=eq.'+user.id},async payload => {
        if (payload.eventType === 'DELETE') return;
        setSigningOut(true);
        await supabase.auth.signOut({scope:'local'});
        setSession(null); setPage('home'); setSigningOut(false);
        setNotice('Your account session was ended by the administrator.');
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id,isAdmin]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    const channel = supabase.channel('admin-member-live-list')
      .on('postgres_changes',{event:'*',schema:'public',table:'member_profiles'},() => {
        supabase.from('member_profiles').select('*').order('created_at',{ascending:false})
          .then(({data,error}) => { if (!error) setMembers(data || []); });
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id,isAdmin]);

  async function loadDashboard() {
    const [{data:sub},{data:leadData},{data:reportData},{data:paymentData},{data:profile},{data:memberData},{data:accessMarker}] = await Promise.all([
      supabase.from('subscriptions').select('*').eq('user_id',user.id).maybeSingle(),
      supabase.from('client_leads').select('*').order('created_at',{ascending:false}),
      isAdmin ? supabase.from('scam_reports').select('*, client_leads(client_name, audience)').order('created_at',{ascending:false}) : Promise.resolve({data:[]}),
      isAdmin ? supabase.from('payment_requests').select('*').order('created_at',{ascending:false}) : Promise.resolve({data:[]}),
      supabase.from('member_profiles').select('*').eq('user_id',user.id).maybeSingle(),
      isAdmin ? supabase.from('member_profiles').select('*').order('created_at',{ascending:false}) : Promise.resolve({data:[]}),
      !isAdmin ? supabase.from('member_access_control').select('user_id').eq('user_id',user.id).maybeSingle() : Promise.resolve({data:null})
    ]);
    if (!isAdmin && accessMarker) {
      await supabase.auth.signOut({scope:'local'});
      setSession(null); setPage('home');
      setNotice('This account session was ended by the administrator.');
      return;
    }
    setSubscription(sub || null);
    setLeads(leadData || []);
    setMemberProfile(profile || null);
    if (isAdmin) {
      setMembers(memberData || []);
      const {data:allSubscriptions}=await supabase.from('subscriptions').select('user_id,status,ends_at');
      setMemberSubscriptions(allSubscriptions || []);
    }
    else if (!profile?.onboarding_completed && page !== 'reset-password') setPage('onboarding');
    else if (profile?.onboarding_completed && page === 'onboarding') setPage('dashboard');
    const reportsWithEvidence = await Promise.all((reportData || []).map(async report => {
      const evidence = await Promise.all((report.evidence_paths || []).map(async path => {
        const {data} = await supabase.storage.from('scam-evidence').createSignedUrl(path, 3600);
        return data?.signedUrl || null;
      }));
      return {...report, evidenceUrls:evidence.filter(Boolean)};
    }));
    const paymentsWithProof = await Promise.all((paymentData || []).map(async payment => {
      const {data} = await supabase.storage.from('payment-proofs').createSignedUrl(payment.proof_path, 3600);
      return {...payment, proofUrl:data?.signedUrl || null};
    }));
    setReports(reportsWithEvidence);
    setPayments(paymentsWithProof);
  }

  async function authenticate(e) {
    e.preventDefault(); setNotice('');
    if (!accepted) return setNotice('Please accept the Terms & Conditions to continue.');
    if (!isConfigured) return setNotice('Connect your Supabase project first. Add the two environment values from .env.example.');
    if (authMode === 'signup') {
      if (password.length < 6) return setNotice('Use a password with at least 6 characters.');
      setBusy(true);
      const {data,error} = await supabase.auth.signUp({email:email.trim(),password});
      setBusy(false);
      if (error) return setNotice(error.message);
      if (data.session) {
        await supabase.auth.signOut({scope:'local'});
        return setNotice('Email verification is not enabled in Supabase yet. Turn on Confirm email before allowing new sign-ups.');
      }
      setPendingEmailVerification(true);
      setEmailOtp('');
      setNotice('A 6-digit verification code has been sent to ' + email.trim() + '. Enter the code below to verify your email and continue.');
      return;
    }

    setBusy(true);
    const {data,error} = await supabase.auth.signInWithPassword({email:email.trim(),password});
    if (error) {
      setBusy(false);
      return setNotice(error.message);
    }
    setBusy(false);
    setSession(data.session);
    setNotice('');
    if (data.session.user?.email?.toLowerCase() === ADMIN_EMAIL) {
      setPage('admin');
    } else {
      const {data:profile} = await supabase.from('member_profiles').select('*').eq('user_id',data.session.user.id).maybeSingle();
      setMemberProfile(profile || null);
      const knownSoftware = ['Adobe Premiere Pro','Adobe After Effects','DaVinci Resolve','Final Cut Pro','CapCut','Filmora','Adobe Photoshop','Adobe Illustrator','Canva','Blender','VN Editor','Alight Motion'];
      const savedSoftware = profile?.software?.[0] || '';
      setOtherSoftware(savedSoftware && !knownSoftware.includes(savedSoftware) ? savedSoftware : '');
      setPortfolioUrl(profile?.portfolio_url || '');
      setOnboardingForm({
        editing_types:profile?.editing_types || [],
        experience:profile?.experience || '',
        software:savedSoftware && knownSoftware.includes(savedSoftware) ? [savedSoftware] : savedSoftware ? ['Other'] : [],
        short_review:profile?.short_review || ''
      });
      setPage(profile?.onboarding_completed ? 'dashboard' : 'onboarding');
    }
  }

  async function verifyEmailOtp(e) {
    e.preventDefault(); setNotice('');
    if (!/^\d{6}$/.test(emailOtp.trim())) return setNotice('Enter the 6-digit code sent to your email.');
    if (!isConfigured) return setNotice('Email verification is unavailable until Supabase is connected.');
    setBusy(true);
    const {data,error} = await supabase.auth.verifyOtp({email:email.trim(),token:emailOtp.trim(),type:'signup'});
    setBusy(false);
    if (error) return setNotice(error.message);
    setPendingEmailVerification(false);
    setEmailOtp('');
    setSession(data.session);
    setNotice('');
    setPage(data.user?.email?.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'onboarding');
  }

  async function resendEmailOtp() {
    if (!email.trim()) return setNotice('Enter your email address first.');
    setBusy(true); setNotice('');
    const {error} = await supabase.auth.resend({type:'signup',email:email.trim()});
    setBusy(false);
    setNotice(error ? error.message : 'A new verification code has been sent. Check your inbox and spam folder.');
  }

  async function sendPasswordReset() {
    setNotice('');
    if (!email.trim()) return setNotice('Enter your account email first.');
    if (!isConfigured) return setNotice('Password reset is unavailable until Supabase is connected.');
    setBusy(true);
    const {error} = await supabase.auth.resetPasswordForEmail(email.trim(), {redirectTo:window.location.origin});
    setBusy(false);
    setNotice(error ? error.message : 'Password reset email sent. Open the link in your inbox to choose a new password.');
  }
  async function saveNewPassword(e) {
    e.preventDefault(); setNotice('');
    if (newPassword.length < 8) return setNotice('Use a password with at least 8 characters.');
    if (newPassword !== confirmPassword) return setNotice('The passwords do not match.');
    setBusy(true);
    const {error} = await supabase.auth.updateUser({password:newPassword});
    setBusy(false);
    if (error) return setNotice(error.message);
    setPassword(''); setNewPassword(''); setConfirmPassword('');
    const {data:{session:updatedSession}} = await supabase.auth.getSession();
    setSession(updatedSession);
    setNotice('Password updated successfully.');
    setPage('dashboard');
  }

  async function submitOnboarding(e) {
    e.preventDefault();
    if (!onboardingForm.editing_types.length) return setNotice('Select at least one type of editing.');
    if (!onboardingForm.experience.trim()) return setNotice('Please add your editing experience.');
    if (!onboardingForm.software.length) return setNotice('Please select the editing software you use.');
    if (onboardingForm.software[0] === 'Other' && !otherSoftware.trim()) return setNotice('Please type the name of your editing software.');
    if (!onboardingForm.short_review.trim()) return setNotice('Please write a short review.');
    if (portfolioUrl.trim() && !/^https?:\/\//i.test(portfolioUrl.trim())) return setNotice('Portfolio link must start with https:// or http://.');
    setBusy(true); setNotice('');
    const software = onboardingForm.software[0] === 'Other' ? [otherSoftware.trim()] : onboardingForm.software;
    const {data,error} = await supabase.from('member_profiles').update({
      editing_types:onboardingForm.editing_types,
      experience:onboardingForm.experience.trim(),
      software,
      short_review:onboardingForm.short_review.trim(),
      portfolio_url:portfolioUrl.trim() || null,
      onboarding_completed:true,
      last_seen_at:new Date().toISOString()
    }).eq('user_id',user.id).select('*').single();
    setBusy(false);
    if (error) return setNotice(error.message);
    setMemberProfile(data); setPage('dashboard');
    setNotice('Your editor profile has been submitted. Welcome to your dashboard!');
  }

  async function forceLogoutMember(member) {
    if (!isAdmin || !member?.user_id) return;
    setMemberLogoutBusy(member.user_id); setNotice('');
    const {error} = await supabase.rpc('admin_force_logout_member',{target_user_id:member.user_id});
    setMemberLogoutBusy('');
    if (error) return setNotice(error.message);
    setNotice('Logout requested for ' + (member.email || 'the selected member') + '.');
    loadDashboard();
  }

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setNotice('');
    try {
      const {error} = await supabase.auth.signOut();
      if (error) {
        setNotice('Could not sign out: ' + error.message);
        return;
      }
      setSession(null);
      setMemberProfile(null);
      setPage('home');
      setAuthMode('login');
      setPendingEmailVerification(false);
      setEmailOtp('');
      setPassword('');
    } catch (error) {
      setNotice('Could not sign out. Please try again.');
    } finally {
      setSigningOut(false);
    }
  }
  async function addLead(e) {
    e.preventDefault();
    const payload = {...leadForm,source:leadForm.source_platform,discord_id:leadForm.source_platform==='Discord'?leadForm.source_username:null,created_by:user.id};
    const {error} = await supabase.from('client_leads').insert(payload);
    if (error) return setNotice(error.message);
    setLeadForm({client_name:'',source_platform:'YouTube',source_username:'',requirements:'',payout:'',work_type:'Short Video Editing',duration:'Long Term',audience:'paid'});
    setNotice('Client opportunity published.'); loadDashboard();
  }
  async function deleteLead(id) {
    const {error} = await supabase.from('client_leads').delete().eq('id',id);
    setNotice(error ? error.message : 'Post deleted.'); loadDashboard();
  }
  async function submitReport(e) {
    e.preventDefault();
    if (reportFiles.length < 2) return setNotice('Please attach at least two screenshots or images.');
    setBusy(true);
    const paths = [];
    for (const file of reportFiles) {
      const safeName = `${user.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
      const {error} = await supabase.storage.from('scam-evidence').upload(safeName,file,{upsert:false});
      if (error) { setBusy(false); return setNotice(error.message); }
      paths.push(safeName);
    }
    const {error} = await supabase.from('scam_reports').insert({lead_id:reportLead.id,reporter_id:user.id,description:reportText,evidence_paths:paths});
    setBusy(false);
    if (error) return setNotice(error.message);
    setReportLead(null); setReportText(''); setReportFiles([]); setNotice('Your report has been sent to the admin for review.');
  }
  async function reviewReport(report, accepted) {
    const {error} = await supabase.from('scam_reports').update({status:accepted?'accepted':'rejected',reviewed_at:new Date().toISOString(),reviewed_by:user.id}).eq('id',report.id);
    if (!error && accepted) await supabase.from('client_leads').delete().eq('id',report.lead_id);
    setNotice(error ? error.message : accepted ? 'Report accepted and post removed.' : 'Report rejected.');
    loadDashboard();
  }
  async function requestPayment(e) {
    e.preventDefault();
    if (!paymentProof) return setNotice('Please attach your payment screenshot.');
    setBusy(true);
    const path = `${user.id}/${crypto.randomUUID()}-${paymentProof.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
    const upload = await supabase.storage.from('payment-proofs').upload(path,paymentProof);
    if (upload.error) { setBusy(false); return setNotice(upload.error.message); }
    const {error} = await supabase.from('payment_requests').insert({user_id:user.id,plan:'Starter · 30 days',amount:49,upi_reference:paymentRef,proof_path:path});
    setBusy(false);
    setNotice(error ? error.message : 'Payment submitted. Your plan will activate after admin verification.');
  }
  async function reviewPayment(item, approve) {
    const {error} = await supabase.from('payment_requests').update({status:approve?'approved':'rejected',reviewed_at:new Date().toISOString(),reviewed_by:user.id}).eq('id',item.id);
    if (!error && approve) {
      const expires = new Date(); expires.setDate(expires.getDate()+30);
      await supabase.from('subscriptions').upsert({user_id:item.user_id,status:'active',plan:'Starter',starts_at:new Date().toISOString(),ends_at:expires.toISOString(),payment_request_id:item.id},{onConflict:'user_id'});
    }
    setNotice(error ? error.message : approve ? 'Payment approved. Subscription activated for 30 days.' : 'Payment rejected.');
    loadDashboard();
  }

  const visibleLeads = useMemo(() => leads.filter(l => (adminWorkspace) || l.audience === 'free' || (paid && l.audience === 'paid')), [leads,adminWorkspace,paid]);
  const faqs = [
    ['What is Search for Clients?', 'A focused platform where editors can discover client opportunities shared by the admin.'],
    ['How do I access client opportunities?', 'Free accounts see the free workspace. An active ₹49 subscription unlocks premium client opportunities for 30 days.'],
    ['How does account access work?', 'Create an account and sign in to enter the Free workspace. You can choose the ₹49 subscription from the workspace to request premium access.'],
    ['How do I report a suspicious client?', 'Open the report option on a listing, write a clear explanation, and attach at least two supporting images.']
  ];

  return <div className={`app-shell ${!user && page==='home' ? 'home-grid-flow' : ''}`}>
    <div className="starfield" aria-hidden="true"><span/><span/><span/></div>
    <div className="global-brand"><Brand/></div>
    {signingOut&&<div className="signout-transition" role="status" aria-label="Signing out"><div className="signout-orbit"><span/><span/><span/></div><b>Signing out</b></div>}
    {!user ? <>
      <header className="topbar"><nav><a href="#faq">FAQ</a><button className="nav-login" onClick={()=>{setAuthMode('login');setPage('auth')}}>Login <ArrowUpRight size={15}/></button></nav><button className="mobile-menu" onClick={()=>setPage('auth')}><Menu/></button></header>
      {page === 'reset-password' ? <main className="auth-wrap"><section className="auth-card"><div className="eyebrow"><span className="eyebrow-dot"></span> ACCOUNT SECURITY</div><h1>Set a new password</h1><p className="muted">Choose a new password for your Search for Clients account.</p><form className="form-stack" onSubmit={saveNewPassword}><label>New password<input type="password" minLength="8" required value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="At least 8 characters"/></label><label>Confirm new password<input type="password" minLength="8" required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Enter the password again"/></label><Notice>{notice}</Notice><button className="btn btn-primary full" disabled={busy}>{busy?'Updating…':'Update password'} <ArrowUpRight size={16}/></button></form></section></main> : page === 'terms' ? <TermsPage onBack={()=>setPage(termsReturnPage)}/> : page === 'auth' ? <main className="auth-wrap"><div className="auth-decoration"></div><section className="auth-card"><div className="eyebrow"><span className="eyebrow-dot"></span> YOUR NEXT OPPORTUNITY STARTS HERE</div><h1>{authMode==='login'?'Welcome back':'Create your account'}</h1><p className="muted">Sign in to continue to Search for Clients.</p><form onSubmit={pendingEmailVerification?verifyEmailOtp:authenticate} className="form-stack"><label>Email address<input type="email" required value={email} readOnly={pendingEmailVerification} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>{!pendingEmailVerification&&<><label>Password<input type="password" required minLength="6" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/></label>{authMode==='login'&&<button type="button" className="forgot-link" onClick={sendPasswordReset} disabled={busy}>Forgot password?</button>}<label className="check-row"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/><span>I agree to the <a href="#terms" onClick={e=>{e.preventDefault();setNotice('');setTermsReturnPage('auth');setPage('terms')}}>Terms & Conditions</a>.</span></label></>}{pendingEmailVerification&&<><label className="otp-field">Enter the 6-digit code sent to your email<input type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength="6" required value={emailOtp} onChange={e=>setEmailOtp(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="000000"/></label><div className="otp-actions"><button type="button" className="forgot-link" onClick={resendEmailOtp} disabled={busy}>Resend code</button><button type="button" className="forgot-link" onClick={()=>{setPendingEmailVerification(false);setEmailOtp('');setNotice('')}} disabled={busy}>Change email</button></div></>}<Notice>{notice}</Notice><button className="btn btn-primary full" disabled={busy}>{busy?'Please wait…':pendingEmailVerification?'Verify email & continue':authMode==='login'?'Login':'Next'} <ArrowUpRight size={17}/></button></form>{!pendingEmailVerification&&<p className="auth-switch">{authMode==='login'?"Don't have an account?":"Already have an account?"} <button onClick={()=>{setAuthMode(authMode==='login'?'signup':'login');setPendingEmailVerification(false);setEmailOtp('');setNotice('')}}>{authMode==='login'?'Sign up':'Login'}</button></p>}<button className="back-link" onClick={()=>setPage('home')}>← Back to home</button></section></main> :
      <><main className="hero"><div className="hero-glow glow-a"></div><div className="hero-glow glow-b"></div><div className="hero-content"><div className="eyebrow"><span className="eyebrow-dot"></span> A BETTER WAY TO FIND CLIENTS</div><h1 className="hero-title">Search for<br/><span>Clients.</span></h1><p className="hero-copy hero-promise">0% Commission. No Middleman.</p><div className="hero-actions"><button className="btn btn-primary" onClick={()=>{setAuthMode('signup');setPage('auth')}}>Get Started <ArrowUpRight size={18}/></button><a className="btn btn-secondary" href="mailto:educatedbadmosh@gmail.com">Contact Us <MessageCircle size={17}/></a></div><div className="hero-trust"><span><ShieldCheck size={16}/> Admin-reviewed listings</span><span><Sparkles size={16}/> Built for editors</span></div></div><div className="hero-art hero-image-art"><img className="hero-dashboard-image" src="/hero-dashboard.svg" alt="A client opportunity shown as accepted in the Search for Clients dashboard"/><div className="hero-image-caption"><span className="live-dot"/> CLIENT OPPORTUNITY · ACCEPTED</div></div></main><section className="feature-strip"><div><span className="feature-icon"><Search/></span><b>Find opportunities</b><small>Relevant client briefs in one place.</small></div><div><span className="feature-icon"><ShieldCheck/></span><b>Report suspicious posts</b><small>Help keep the community informed.</small></div><div><span className="feature-icon"><Users/></span><b>Built for editors</b><small>Spend more time doing your best work.</small></div></section><section className="faq-section" id="faq"><div className="section-heading"><div className="eyebrow">GOOD TO KNOW</div><h2>Frequently asked questions.</h2></div><div className="faq-list">{faqs.map(([q,a],i)=><div className="faq-item" key={q}><button onClick={()=>setFaqOpen(faqOpen===i?-1:i)}><span>{q}</span><span className="faq-plus">{faqOpen===i?'−':'+'}</span></button>{faqOpen===i&&<p>{a}</p>}</div>)}</div></section><footer className="footer"><span>© {new Date().getFullYear()} Search for Clients. All rights reserved.</span><a href="#terms" onClick={e=>{e.preventDefault();setTermsReturnPage('home');setPage('terms')}}>Terms & Conditions</a><a href="mailto:educatedbadmosh@gmail.com">Contact support <ArrowUpRight size={14}/></a></footer></>}
    </> : <div className="dashboard-layout"><aside className="sidebar"><div className="side-label">WORKSPACE</div><button className={`side-link ${page==='dashboard'?'active':''}`} onClick={()=>setPage('dashboard')}><LayoutDashboard size={17}/> My screen</button><button className={`side-link ${page==='subscription'?'active':''}`} onClick={()=>setPage('subscription')}><CreditCard size={17}/> Subscription Model</button>{adminWorkspace&&<><div className="side-label admin-label">ADMINISTRATION</div><button className={`side-link admin-nav ${page==='admin'?'active':''}`} onClick={()=>setPage('admin')}><ShieldCheck size={17}/> Admin Dashboard <span className="admin-nav-count">{reports.filter(r=>r.status==='pending').length + payments.filter(p=>p.status==='pending').length}</span></button><button className={`side-link admin-nav ${page==='members'?'active':''}`} onClick={()=>setPage('members')}><Users size={17}/> Members <span className="admin-nav-count">{members.length}</span></button></>}<div className="sidebar-bottom"><div className="user-mini"><div className="user-avatar">{user.email?.[0]?.toUpperCase()}</div><div><b>{user.email}</b><small>{adminWorkspace?'Administrator':paid?'Paid Version':'Free Version'}</small></div></div></div></aside><main className={`dashboard-main ${adminWorkspace?'dashboard-admin':paid?'dashboard-paid':'dashboard-free'}`}><header className="dash-top"><div className="dash-breadcrumb">Workspace <ChevronRight size={14}/> {page==='admin'?'Admin Dashboard':page==='members'?'Members':page==='onboarding'?'Editor profile':page==='subscription'?'Subscription Model':'My screen'}</div>{isAdmin&&<div className="admin-view-switch" aria-label="Admin workspace navigation"><button className={adminView==='admin'&&page==='admin'?'selected admin-choice':''} onClick={()=>{setAdminView('admin');setPage('admin')}}>Admin</button><button className={adminView==='free'?'selected':''} onClick={()=>{setAdminView('free');setPage('dashboard')}}>Free Access</button><button className={adminView==='paid'?'selected paid-choice':''} onClick={()=>{setAdminView('paid');setPage('dashboard')}}>Paid Access</button><button className={page==='members'?'selected admin-choice':''} onClick={()=>{setAdminView('admin');setPage('members')}}>Members</button></div>}<div className="dash-user"><span className={`status-pill ${paid?'premium-pill':''}`}>{adminWorkspace?'ADMIN':paid?'PAID VERSION':'FREE VERSION'}</span><div className="user-avatar">{user.email?.[0]?.toUpperCase()}</div><button className="top-logout" onClick={signOut} disabled={signingOut}><LogOut size={15}/> <span>{signingOut?'Signing out…':'Log out'}</span></button></div></header><div className="dash-content"><Notice>{notice}</Notice>
      {page==='onboarding'&&!isAdmin&&<section className="onboarding-page"><section className="onboarding-card"><div className="onboarding-orbit" aria-hidden="true"><span/><span/><span/></div><div className="eyebrow"><span className="eyebrow-dot"></span> EDITOR APPLICATION</div><h1>Tell us about yourself<span>.</span></h1><p className="onboarding-intro">Share a few details about your skills and experience. Your application will be visible to the admin team.</p><form className="onboarding-form" onSubmit={submitOnboarding}>
        <fieldset className="onboarding-fieldset"><legend>What type of editing have you done?</legend><p className="onboarding-help">Select all that apply.</p><div className="onboarding-options">{['Long Video Editing','Short Video Editing','Thumbnail Editing','Graphic Editing','Animation'].map(item=><label className={onboardingForm.editing_types.includes(item)?'onboarding-choice selected':''} key={item}><input type="checkbox" checked={onboardingForm.editing_types.includes(item)} onChange={e=>setOnboardingForm({...onboardingForm,editing_types:e.target.checked?[...onboardingForm.editing_types,item]:onboardingForm.editing_types.filter(v=>v!==item)})}/><span className="custom-check" aria-hidden="true"></span><span className="choice-text">{item}</span></label>)}</div></fieldset>
        <label className="onboarding-label">How much editing experience do you have?<ThemedSelect value={onboardingForm.experience} placeholder="Select your experience" options={['6 Months','1 Year','2 Years','3 Years','4+ Years']} onChange={value=>setOnboardingForm({...onboardingForm,experience:value})}/></label>
        <label className="onboarding-label">Which editing software do you use?<ThemedSelect value={onboardingForm.software[0]||''} placeholder="Select your editing software" options={['Adobe Premiere Pro','Adobe After Effects','DaVinci Resolve','Final Cut Pro','CapCut','Filmora','Adobe Photoshop','Adobe Illustrator','Canva','Blender','VN Editor','Alight Motion','Other']} onChange={value=>{setOnboardingForm({...onboardingForm,software:[value]});if(value!=='Other')setOtherSoftware('')}}/></label>
        {onboardingForm.software[0]==='Other'&&<label className="onboarding-label">Enter your editing software<input required value={otherSoftware} onChange={e=>setOtherSoftware(e.target.value)} placeholder="Type the software name"/></label>}
        <label className="onboarding-label about-yourself-label">Tell us about yourself<textarea className="onboarding-about" rows="5" required maxLength="700" value={onboardingForm.short_review} onChange={e=>setOnboardingForm({...onboardingForm,short_review:e.target.value})} placeholder="Introduce yourself, describe the editing work you have done, and share anything else you'd like us to know…"/></label>
        <label className="onboarding-label">Portfolio link <span className="portfolio-optional">(Optional)</span><input type="url" value={portfolioUrl} onChange={e=>setPortfolioUrl(e.target.value)} placeholder="https://your-portfolio.com"/></label>
        <Notice>{notice}</Notice><button className="btn btn-primary full onboarding-submit" disabled={busy}>{busy?'Submitting…':'Submit'} <ArrowUpRight size={17}/></button>
      </form></section></section>}

      {page==='members'&&adminWorkspace&&<section className="members-page">
        <div className="members-heading"><div><div className="eyebrow"><span className="eyebrow-dot"></span> ADMINISTRATION</div><h1 className="page-title">Member Directory<span>.</span></h1><p className="page-subtitle">A visual overview of every registered member and their editor profile.</p></div><div className="members-total"><Users size={20}/><b>{members.length}</b><span>MEMBERS</span></div></div>
        <div className="members-toolbar"><div><b>Registered accounts</b><small>Member information is private to the administrator. Passwords are never displayed.</small></div><button className="btn btn-secondary" onClick={loadDashboard}><Search size={14}/> Refresh directory</button></div>
        <div className="members-list">{members.length===0?<div className="empty-state compact"><Users/><h3>No members yet</h3><p>New accounts will appear here.</p></div>:members.map(member=>{const memberSub=memberSubscriptions.find(item=>item.user_id===member.user_id);const isPaidMember=memberSub?.status==='active'&&(!memberSub.ends_at||new Date(memberSub.ends_at)>new Date());const memberRole=(member.email||'').toLowerCase()===ADMIN_EMAIL?'ADMIN':isPaidMember?'PAID':'FREE';return <article className={`member-card member-card-${memberRole.toLowerCase()}`} key={member.user_id}>
          <div className="member-card-head"><div className="member-avatar">{(member.email||'?')[0].toUpperCase()}</div><div className="member-identity"><div className="member-name-line"><b>{member.email||'Email unavailable'}</b><span className={`member-role-tag member-role-${memberRole.toLowerCase()}`}>{memberRole}</span></div><div className="member-meta"><span><Clock3 size={12}/> Joined {new Date(member.created_at).toLocaleDateString('en-IN')}</span><span><Clock3 size={12}/> Last login {member.last_seen_at?new Date(member.last_seen_at).toLocaleString('en-IN'):'Not yet'}</span><span className={member.onboarding_completed?'profile-complete':'profile-pending'}>{member.onboarding_completed?'PROFILE COMPLETE':'PROFILE PENDING'}</span></div></div></div>
          <div className="member-profile-grid">
            <div className="member-info-tile"><span className="member-info-icon"><Sparkles size={15}/></span><div><small>EDITING SPECIALTIES</small><p>{member.editing_types?.length?member.editing_types.join(' · '):'Not submitted'}</p></div></div>
            <div className="member-info-tile"><span className="member-info-icon"><Clock3 size={15}/></span><div><small>EXPERIENCE</small><p>{member.experience||'Not submitted'}</p></div></div>
            <div className="member-info-tile"><span className="member-info-icon"><LayoutDashboard size={15}/></span><div><small>SOFTWARE & TOOLS</small><p>{member.software?.length?member.software.join(', '):'Not submitted'}</p></div></div>
            <div className="member-info-tile member-about-tile"><span className="member-info-icon"><MessageCircle size={15}/></span><div><small>ABOUT THE MEMBER</small><p>{member.short_review||'Not submitted'}</p></div></div>
            <div className="member-info-tile member-portfolio-tile"><span className="member-info-icon"><Globe size={15}/></span><div><small>PORTFOLIO</small><p>{member.portfolio_url?<a href={member.portfolio_url} target="_blank" rel="noreferrer">Open portfolio <ArrowUpRight size={13}/></a>:'Not provided'}</p></div></div>
          </div>
        </article>})}</div>
      </section>}{page==='dashboard'&&<><div className="dash-welcome"><div><div className="eyebrow">YOUR WORKSPACE</div><h1>Clients for Today<span>.</span></h1><p>Keep track of opportunities and your membership.</p></div><div className="dash-head-actions">{!paid&&<button className="btn btn-primary buy-subscription" onClick={()=>setPage('subscription')}>Buy subscription · ₹49 <ArrowUpRight size={16}/></button>}<div className="version-card"><span className="version-icon"><Sparkles size={18}/></span><div><small>CURRENT ACCESS</small><b>{adminWorkspace?'Admin':paid?'Paid Version':'Free Version'}</b></div></div></div></div><LeadList leads={visibleLeads} onReport={setReportLead} onDelete={isAdmin?deleteLead:null} paid={paid}/></>}
      {page==='subscription'&&<><div className="eyebrow">MEMBERSHIP</div><h1 className="page-title">Subscription Model<span>.</span></h1><p className="page-subtitle">Your access to the Search for Clients opportunity board.</p><div className="subscription-card"><div><span className="plan-label">STARTER · 30 DAYS</span><h2>₹49 <small>/ 30 days</small></h2><p>Access paid client opportunities while your membership is active.</p></div><div className="sub-status"><span className={`status-pill ${paid?'success':''}`}>{paid?'ACTIVE':'NOT ACTIVE'}</span>{subscription?.ends_at&&<small>Valid until {new Date(subscription.ends_at).toLocaleDateString('en-IN')}</small>}</div></div>{!paid&&!isAdmin&&<div className="payment-box"><h3>Purchase premium access</h3><p>Premium access costs ₹49 for 30 days. Submit your UPI transaction reference and payment screenshot. Access will be activated after admin approval.</p><form className="form-stack" onSubmit={requestPayment}><label>UPI transaction reference<input value={paymentRef} onChange={e=>setPaymentRef(e.target.value)} placeholder="Enter UPI reference / UTR" required/></label><label>Payment screenshot<input type="file" accept="image/*" onChange={e=>setPaymentProof(e.target.files?.[0]||null)} required/></label><button className="btn btn-primary" disabled={busy}>{busy?'Submitting…':'Submit for verification'} <ArrowUpRight size={16}/></button></form></div>}<div className="agent-card"><div className="agent-icon"><MessageCircle/></div><div><h3>Contact with our Agent</h3><p>Need help with your subscription or access?</p><a href="mailto:educatedbadmosh@gmail.com">Contact support <ArrowUpRight size={14}/></a></div></div><h2 className="subsection-title">Clients for Today</h2><LeadList leads={visibleLeads} onReport={setReportLead} onDelete={isAdmin?deleteLead:null} paid={paid}/></>}
      {page==='admin'&&adminWorkspace&&<><div className="eyebrow">CONTROL CENTRE</div><h1 className="page-title">Admin panel<span>.</span></h1><p className="page-subtitle">Publish opportunities, review reports and verify subscriptions.</p><div className="admin-stats"><div><small>TOTAL LISTINGS</small><b>{leads.length}</b></div><div><small>PENDING REPORTS</small><b>{reports.filter(r=>r.status==='pending').length}</b></div><div><small>PENDING PAYMENTS</small><b>{payments.filter(p=>p.status==='pending').length}</b></div></div><div className="admin-quickbar"><span><ShieldCheck size={16}/> Signed in as administrator</span><button onClick={loadDashboard}>Refresh dashboard <ArrowUpRight size={14}/></button></div><div className="admin-grid"><section className="panel"><div className="panel-heading"><h2><Plus size={18}/> Publish a client</h2><span className="tiny-label">NEW LISTING</span></div><form className="form-stack listing-form" onSubmit={addLead}>
<label>Client / brand name<input required value={leadForm.client_name} onChange={e=>setLeadForm({...leadForm,client_name:e.target.value})} placeholder="e.g. Creator or business name"/></label>
<label>Source platform<select value={leadForm.source_platform} onChange={e=>setLeadForm({...leadForm,source_platform:e.target.value,source_username:''})}><option value="YouTube">YouTube</option><option value="Instagram">Instagram</option><option value="Facebook">Facebook</option><option value="Email">Email</option><option value="Discord">Discord</option><option value="Other">Other</option></select></label>
<label>{leadForm.source_platform==='Discord'?'Discord ID':leadForm.source_platform==='Email'?'Email address':'Source username / contact'}<input required value={leadForm.source_username} onChange={e=>setLeadForm({...leadForm,source_username:e.target.value})} placeholder={leadForm.source_platform==='Discord'?'Enter the Discord ID':leadForm.source_platform==='Email'?'name@example.com':'@username or contact detail'}/></label>
<label>Requirements<textarea required rows="4" value={leadForm.requirements} onChange={e=>setLeadForm({...leadForm,requirements:e.target.value})} placeholder="Describe the editing requirements…"/></label>
<label>Payout<input required value={leadForm.payout} onChange={e=>setLeadForm({...leadForm,payout:e.target.value})} placeholder="e.g. ₹2,000 per video / negotiable"/></label>
<label>Work type<select required value={leadForm.work_type} onChange={e=>setLeadForm({...leadForm,work_type:e.target.value})}><option>Long Video Editing</option><option>Short Video Editing</option><option>Thumbnail Editing</option><option>Graphic Editing</option><option>Animation</option></select></label>
<label>Duration<select required value={leadForm.duration} onChange={e=>setLeadForm({...leadForm,duration:e.target.value})}><option>Long Term</option><option>Short Term</option><option>One Time</option></select></label>
<div className="audience-picker"><span className="field-help">Choose where this listing will appear</span><label className={leadForm.audience==='free'?'audience-option selected-free':''}><input type="checkbox" checked={leadForm.audience==='free'} onChange={()=>setLeadForm({...leadForm,audience:'free'})}/> Free version <small>White labels</small></label><label className={leadForm.audience==='paid'?'audience-option selected-paid':''}><input type="checkbox" checked={leadForm.audience==='paid'} onChange={()=>setLeadForm({...leadForm,audience:'paid'})}/> Paid version <small>Gold labels</small></label></div>
<button className="btn btn-primary">Publish opportunity <ArrowUpRight size={16}/></button></form></section><section className="panel"><div className="panel-heading"><h2><Flag size={18}/> Scam reports</h2><span className="count-pill">{reports.filter(r=>r.status==='pending').length} pending</span></div>{reports.length===0?<p className="muted">No reports submitted yet.</p>:reports.map(r=><div className="review-row" key={r.id}><div><b>{r.client_leads?.client_name||'Deleted listing'}</b><small>{r.description}</small><small>Submitted {new Date(r.created_at).toLocaleString('en-IN')} · Reporter {r.reporter_id}</small><div className="evidence-gallery">{(r.evidenceUrls||[]).map((url,i)=><a key={url} href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Scam report evidence ${i+1}`}/></a>)}</div><span className="tiny-label">{r.status}</span></div>{r.status==='pending'&&<div className="review-actions"><button title="Accept report and remove post" onClick={()=>reviewReport(r,true)}><Check size={16}/></button><button title="Reject report" onClick={()=>reviewReport(r,false)}><XCircle size={16}/></button></div>}</div>)}</section><section className="panel full-panel"><div className="panel-heading"><h2><CreditCard size={18}/> Payment verification</h2><span className="count-pill">{payments.filter(p=>p.status==='pending').length} pending</span></div>{payments.length===0?<p className="muted">No payment requests yet.</p>:payments.map(p=><div className="review-row" key={p.id}><div><b>{p.plan} · {money(p.amount)}</b><small>Reference: {p.upi_reference||'Not provided'} · User: {p.user_id}</small>{p.proofUrl&&<a className="proof-link" href={p.proofUrl} target="_blank" rel="noreferrer"><img src={p.proofUrl} alt="Payment proof"/> View payment proof</a>}<span className="tiny-label">{p.status}</span></div>{p.status==='pending'&&<div className="review-actions"><button title="Approve payment" onClick={()=>reviewPayment(p,true)}><Check size={16}/></button><button title="Reject payment" onClick={()=>reviewPayment(p,false)}><XCircle size={16}/></button></div>}</div>)}</section></div><section className="panel leads-admin"><div className="panel-heading"><h2><Users size={18}/> All client posts</h2><span className="count-pill">{leads.length} total</span></div><LeadList leads={leads} onDelete={deleteLead} admin/></section></>}
      {page==='admin'&&!adminWorkspace&&<div className="empty-state"><ShieldCheck/><h2>Access restricted</h2><p>This section is only available to the site administrator.</p></div>}
    </div></main></div>}
    {reportLead&&<div className="modal-backdrop"><section className="modal"><button className="modal-close" onClick={()=>setReportLead(null)}><X/></button><div className="eyebrow">COMMUNITY SAFETY</div><h2>Report for Scam</h2><p className="muted">Report: <b>{reportLead.client_name}</b>. Include enough context for the admin to review.</p><form className="form-stack" onSubmit={submitReport}><label>Describe why this post seems suspicious<textarea rows="4" required value={reportText} onChange={e=>setReportText(e.target.value)} placeholder="Explain what happened and why you are reporting this listing…"/></label><label>Evidence images (minimum 2)<input type="file" accept="image/*" multiple required onChange={e=>setReportFiles(Array.from(e.target.files||[]))}/><small className="field-help">{reportFiles.length} image(s) selected</small></label><Notice>{notice}</Notice><button className="btn btn-primary full" disabled={busy}>{busy?'Submitting…':'Submit report'} <Send size={16}/></button></form></section></div>}
  </div>;
}


function TermsPage({onBack}) {
  const sections = [
    ['1. Our role','Search for Clients is a platform that collects, identifies and presents client opportunities from different publicly available or submitted sources in one place. We aim to make discovery easier for users.'],
    ['2. No employment or agency relationship','Using this platform does not make you our employee, contractor, partner or agent. Search for Clients does not represent you in negotiations and does not act as an employer or recruitment agency.'],
    ['3. No guarantee of work','We do not guarantee that a listing will lead to a reply, interview, project, client relationship, payment or any specific result. Opportunities may change or become unavailable at any time.'],
    ['4. Verify every opportunity independently','You are responsible for checking the identity, background, requirements and legitimacy of every client before sharing information, accepting work or entering into an agreement. Use your own judgment and take appropriate precautions.'],
    ['5. Client dealings and payments','Any discussion, negotiation, agreement or transaction with a client is between you and that client. Search for Clients is not responsible for scams, misleading statements, ghosting, non-payment, delayed payment, disputes, changed project terms or work quality. We cannot guarantee recovery of money or resolution of a dispute.'],
    ['6. No commission or middleman','Unless clearly stated otherwise in a separate written agreement, we do not take a commission from your client payments and do not act as a middleman in your work arrangements.'],
    ['7. Reporting suspicious listings','You may report a listing that you believe is suspicious and provide a clear explanation with supporting evidence. Reports may be reviewed by the admin. Submitting a report does not guarantee that it will be accepted, that a listing will be removed, or that money or losses will be recovered.'],
    ['8. User conduct and account security','You must provide accurate account information, keep your login details secure, and use the platform lawfully and respectfully. Do not misuse listings, submit knowingly false reports, impersonate others or attempt unauthorized access.'],
    ['9. Listings and platform availability','We may review, edit, suspend or remove listings and may update, pause or discontinue platform features. We aim to keep the service available but do not guarantee uninterrupted or error-free access.'],
    ['10. Limitation of responsibility','To the extent permitted by applicable law, Search for Clients is not liable for indirect or consequential loss, lost opportunities, lost income or disputes arising from dealings between users and clients. Nothing in these terms excludes any liability that cannot legally be excluded.'],
    ['11. Acceptance and updates','By creating an account or using the platform, you confirm that you have read and agree to these Terms & Conditions. We may update these terms from time to time. Continued use after an update means you accept the revised terms.']
  ];
  return <main className="terms-wrap"><article className="terms-card">
    <button className="back-link terms-back" onClick={onBack}>← Back</button>
    <div className="eyebrow"><span className="eyebrow-dot"></span> PLEASE READ CAREFULLY</div>
    <h1>Terms & <span>Conditions.</span></h1>
    <p className="terms-intro">These terms explain the role of Search for Clients and the responsibilities of people using the platform. Please read them before creating an account.</p>
    {sections.map(([heading,body])=><section className="terms-point" key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
    <p className="terms-note">These terms are a general platform-use draft and should be reviewed for compliance with applicable laws before launch.</p>
    <button className="btn btn-primary" onClick={onBack}>I have read these terms <ArrowUpRight size={16}/></button>
  </article></main>;
}

function LeadList({leads,onReport,onDelete,admin=false,paid=false}) {
  const [copiedSource,setCopiedSource] = useState('');
  async function copySource(value) {
    if (!value) return;
    try { await navigator.clipboard.writeText(value); setCopiedSource(value); window.setTimeout(()=>setCopiedSource(''),1500); }
    catch { setCopiedSource('copy-error'); window.setTimeout(()=>setCopiedSource(''),1500); }
  }
  const sourceIcons = {YouTube:Youtube,Instagram:Instagram,Email:Mail,Discord:MessageCircle,Other:Globe};
  if (!leads.length) return <div className={`empty-state compact ${paid?'paid-empty-state':'free-empty-state'}`}><div className="empty-icon"><Search size={22}/></div><h3>No clients for today</h3><p>New opportunities will appear here when published.</p></div>;
  return <div className="lead-grid">{leads.map(lead=>{
    const platform = lead.source_platform || (lead.discord_id ? 'Discord' : lead.source || 'Other');
    const sourceValue = lead.source_username || lead.discord_id || '';
    const SourceIcon = sourceIcons[platform] || Globe;
    const audienceClass = lead.audience==='paid'?'paid-labels':'free-labels';
    return <article className={`lead-card ${audienceClass}`} key={lead.id}>
      <div className="lead-card-top"><div className="lead-top-badges"><span className="lead-category">{lead.audience==='paid'?'PAID LISTING':'FREE LISTING'}</span><span className="work-type-badge">{({'Long Video Editing':'LONG VIDEO EDITING','Short Video Editing':'SHORT VIDEO EDITING','Animation':'ANIMATION','Thumbnail Editing':'THUMBNAIL'}[lead.work_type] || String(lead.work_type || 'OTHER').toUpperCase())}</span></div><span className="lead-date">{new Date(lead.created_at).toLocaleDateString('en-IN')}</span></div>
      <div className="lead-field lead-name-field"><span className="field-chip">NAME</span><h3>{lead.client_name}</h3></div>
      <div className="lead-field"><span className="field-chip">SOURCE</span><div className="source-line"><SourceIcon size={15}/><b>{platform}</b>{sourceValue&&<span className="source-username">{sourceValue}</span>}{sourceValue&&<button type="button" className="copy-source" onClick={()=>copySource(sourceValue)} aria-label="Copy source contact"><Copy size={13}/>{copiedSource===sourceValue?'Copied':copiedSource==='copy-error'?'Retry':'Copy'}</button>}</div></div>
      <div className="lead-field requirements-field"><span className="field-chip">REQUIREMENTS</span><p>{lead.requirements}</p></div>
      <div className="lead-field payout-field"><span className="field-chip">PAYOUT</span><div className="lead-payout"><b>{lead.payout || 'To be discussed'}</b></div></div>
      <div className="lead-field"><span className="field-chip">DURATION</span><span className="duration-value">{lead.duration || 'Long Term'}</span></div>
      <div className="lead-actions">{onReport&&<button className="text-action" onClick={()=>onReport(lead)}><Flag size={14}/> Report for Scam</button>}{onDelete&&<button className="text-action danger" onClick={()=>onDelete(lead.id)}><Trash2 size={14}/> Delete</button>}</div>
    </article>;
  })}</div>;
}
