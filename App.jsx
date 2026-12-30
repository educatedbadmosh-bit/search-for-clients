import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, ArrowUpRight, Menu, X, Sparkles, ShieldCheck, CircleHelp, LogIn, Copy,
  LayoutDashboard, Bell, LogOut, Plus, Trash2, Check, XCircle, ImagePlus,
  Flag, MessageCircle, CreditCard, Clock3, Users, ChevronLeft, ChevronRight, Send, Youtube, Instagram, Mail, Globe
} from 'lucide-react';
import { supabase, isConfigured } from './supabase';

const ADMIN_EMAIL = 'educatedbadmosh@gmail.com';
const money = n => `₹${Number(n || 0).toLocaleString('en-IN')}`;


// Prevent mobile browsers with interrupted network requests from leaving
// authentication and checkout controls spinning indefinitely.
function withRequestTimeout(promise, label, milliseconds = 15000) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = window.setTimeout(() => reject(new Error(label)), milliseconds);
  });
  return Promise.race([promise, timeout]).finally(() => window.clearTimeout(timer));
}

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
  const [authReady,setAuthReady] = useState(false);
  const recoveryHandled = useRef(false);
  const [page,setPage] = useState('home');
  const pageHistory = useRef([]);
  const lastPageRef = useRef('home');
  const skipPageHistory = useRef(false);
  useEffect(() => {
    if (lastPageRef.current === page) return;
    if (!skipPageHistory.current) pageHistory.current.push(lastPageRef.current);
    lastPageRef.current = page;
    skipPageHistory.current = false;
  }, [page]);
  function goBackToPreviousPage() {
    const previous = pageHistory.current.pop() || (user ? 'dashboard' : 'home');
    if (previous === page) { skipPageHistory.current = false; return; }
    skipPageHistory.current = true;
    setPage(previous);
    setMenuOpen(false);
  }
  const [termsReturnPage,setTermsReturnPage] = useState('auth');
  const [authMode,setAuthMode] = useState('login');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [otpPending,setOtpPending] = useState(false);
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
  const [adminAccounts,setAdminAccounts] = useState([]);
  const [adminAccountsLoading,setAdminAccountsLoading] = useState(false);
  const [memberSegment,setMemberSegment] = useState('free');
  const [grantDurations,setGrantDurations] = useState({});
  const [grantingUser,setGrantingUser] = useState('');
  const [signingOut,setSigningOut] = useState(false);
  const [members,setMembers] = useState([]);
  const [memberSubscriptions,setMemberSubscriptions] = useState([]);
  const [gatewayOrders,setGatewayOrders] = useState([]);
  const [gatewayOrdersError,setGatewayOrdersError] = useState('');
  const [memberProfile,setMemberProfile] = useState(null);
  const [memberLogoutBusy,setMemberLogoutBusy] = useState('');
  const [onboardingForm,setOnboardingForm] = useState({editing_types:[],experience:'',software:[],short_review:''});
  const [otherSoftware,setOtherSoftware] = useState('');
  const [portfolioUrl,setPortfolioUrl] = useState('');
  const [menuOpen,setMenuOpen] = useState(false);
  const [onboardingSubmitting,setOnboardingSubmitting] = useState(false);
  const [showPremiumPrompt,setShowPremiumPrompt] = useState(false);

  const user = session?.user;
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;
  const subscriptionActive = subscription?.status === 'active' && (!subscription?.ends_at || new Date(subscription.ends_at) > new Date());
  const paid = isAdmin ? adminView === 'paid' : subscriptionActive;
  const adminWorkspace = isAdmin && adminView === 'admin';

  useEffect(() => {
    if (!isConfigured) { setAuthReady(true); return; }
    // Supabase emits INITIAL_SESSION only after it has restored its persisted
    // localStorage session. Use that event as the single source of truth so a
    // refresh cannot race getSession() against the auth listener.
    const {data:{subscription:authSub}} = supabase.auth.onAuthStateChange((event,next) => {
      if (event === 'PASSWORD_RECOVERY') {
        recoveryHandled.current = true;
        setSession(null);
        setPage('reset-password');
      } else {
        setSession(next);
        if (next?.user?.email?.toLowerCase() === ADMIN_EMAIL) setPage('admin');
        else if (next?.user) {
          setPage(current => ['reset-password','terms','subscription'].includes(current) ? current : 'dashboard');
        } else if (event === 'INITIAL_SESSION' || event === 'SIGNED_OUT') {
          setPage('home');
        }
      }
      setAuthReady(true);
    });
    return () => authSub.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) loadDashboard();
  }, [user?.id]);

  useEffect(() => {
    if (!user || isAdmin) return;
    const channel = supabase.channel('member-subscription-' + user.id)
      .on('postgres_changes',{event:'*',schema:'public',table:'subscriptions',filter:'user_id=eq.'+user.id},async () => {
        const {data,error}=await supabase.functions.invoke('famgateway-payments',{body:{action:'get_my_membership'}});
        if (!error) setSubscription(data?.subscription || null);
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id,isAdmin]);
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
    try {
      const [{data:sub},{data:leadData},{data:reportData},{data:paymentData},{data:profile},{data:memberData},{data:accessMarker}] = await Promise.all([
        supabase.functions.invoke('famgateway-payments',{body:{action:'get_my_membership'}}).then(({data,error})=>{if(error) throw error; return {data:data?.subscription || null};}),
        supabase.from('client_leads').select('*').order('created_at',{ascending:false}),
        isAdmin ? supabase.from('scam_reports').select('*, client_leads(client_name, audience)').order('created_at',{ascending:false}) : Promise.resolve({data:[]}),
        isAdmin ? supabase.from('payment_requests').select('*').order('created_at',{ascending:false}) : Promise.resolve({data:[]}),
        supabase.from('member_profiles').select('*').eq('user_id',user.id).maybeSingle(),
        isAdmin ? supabase.from('member_profiles').select('*').order('created_at',{ascending:false}) : Promise.resolve({data:[]}),
        !isAdmin ? supabase.from('member_access_control').select('user_id').eq('user_id',user.id).maybeSingle().then(({data,error})=>{if(error) throw error; return {data};}) : Promise.resolve({data:null})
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
        const {data:allSubscriptions}=await supabase.from('subscriptions').select('user_id,status,ends_at,plan');
        setMemberSubscriptions(allSubscriptions || []);
        const {data:gatewayData,error:gatewayError}=await supabase.functions.invoke('famgateway-payments',{body:{action:'admin_list'}});
        if (gatewayError) { setGatewayOrdersError(gatewayError.message || 'Could not load FamGateway transactions.'); }
        else { setGatewayOrders(gatewayData?.orders || []); setGatewayOrdersError(''); }
      }
      else if (!profile?.onboarding_completed) setPage(current => ['reset-password','terms','dashboard','subscription'].includes(current) ? current : 'onboarding');
      else setPage(current => ['reset-password','terms','subscription','dashboard'].includes(current) ? current : 'dashboard');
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
  
    } catch (error) {
      console.error('Dashboard loading failed:', error);
      // Keep authenticated members on a usable workspace if a secondary
      // dashboard query (for example access-control or listing data) fails.
      if (user?.id) {
        setPage(current => ['reset-password','terms','subscription','onboarding'].includes(current) ? current : 'dashboard');
        setNotice('You are logged in, but some dashboard data could not be loaded. Please refresh the page.');
      }
    }
  }

  async function authenticate(e) {
    e.preventDefault();
    setNotice('');
    if (busy) return;
    if (!accepted) return setNotice('Please accept the Terms & Conditions to continue.');
    if (!isConfigured) return setNotice('Connect your Supabase project first. Add the two environment values from your deployment settings.');
    if (!email.trim()) return setNotice('Enter your email address.');
    if (password.length < 6) return setNotice('Use a password with at least 6 characters.');

    setBusy(true);
    let authenticatedUser = null;
    try {
      if (authMode === 'signup') {
        const {data:accountCheck,error:checkError} = await withRequestTimeout(
          supabase.functions.invoke('famgateway-payments',{body:{action:'check_signup_email',email:email.trim()}}),
          'Could not check this email right now. Please try again.'
        );
        if (checkError) throw checkError;
        if (accountCheck?.exists) {
          setAuthMode('login');
          setOtpPending(false);
          setNotice('This email already has an account. No verification email was sent. Switch to Login and enter your password, or use Forgot password if needed.');
          return;
        }
        const {data,error} = await withRequestTimeout(supabase.auth.signUp({email:email.trim(),password}), 'Sign-up request timed out on this device. Check your connection, then try Chrome Incognito or switch networks.');
        if (error) throw error;
        if (!data.session) {
          setOtpPending(true);
          setEmailOtp('');
          setPage('verify-email');
          setNotice('We sent a verification code to your email. Enter the 8-digit code below to activate your account. Check your spam folder if it does not appear.');
          return;
        }
        authenticatedUser = data.session.user;
        setSession(data.session);
        setPage(authenticatedUser?.email?.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'onboarding');
        setNotice('');
        return;
      }

      const {data,error} = await withRequestTimeout(supabase.auth.signInWithPassword({email:email.trim(),password}), 'Login request timed out on this device. Check your connection, disable VPN or Private DNS temporarily, and try again.');
      if (error) throw error;
      if (!data.session?.user) throw new Error('Login succeeded but no active session was returned. Please try again.');

      authenticatedUser = data.session.user;
      setSession(data.session);
      setNotice('');
      if (authenticatedUser.email?.toLowerCase() === ADMIN_EMAIL) {
        setPage('admin');
        return;
      }

      // Select a visible member page before loading profile details. A profile
      // read failure must never leave an authenticated user on the hidden auth route.
      setPage('dashboard');
      const {data:profile,error:profileError} = await withRequestTimeout(supabase.from('member_profiles').select('*').eq('user_id',authenticatedUser.id).maybeSingle(), 'Your login worked, but loading your profile timed out. Your dashboard is open; refresh and try again.');
      if (profileError) {
        setNotice('You are logged in, but we could not load your profile details. Your dashboard is open; please refresh in a moment.');
        return;
      }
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
    } catch (error) {
      if (authenticatedUser) setPage('dashboard');
      setNotice(error?.message || 'We could not complete your request. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  async function verifySignupOtp(e) {
    e.preventDefault();
    setNotice('');
    if (busy) return;
    const token = emailOtp.trim();
    if (!/^\d{8}$/.test(token)) return setNotice('Enter the verification code from your email (8 digits).');
    setBusy(true);
    try {
      const {data,error} = await withRequestTimeout(
        supabase.auth.verifyOtp({email:email.trim(),token,type:'email'}),
        'Verification timed out. Check your connection and try again.'
      );
      if (error) throw error;
      if (!data.session?.user) throw new Error('Your email was verified, but no login session was returned. Please log in.');
      setOtpPending(false);
      setEmailOtp('');
      setSession(data.session);
      setNotice('');
      setPage(data.session.user.email?.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'onboarding');
    } catch (error) {
      setNotice(error?.message || 'That code could not be verified. Check it and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function resendSignupOtp() {
    if (busy) return;
    setNotice('');
    if (!email.trim()) return setNotice('Enter your email address first.');
    setBusy(true);
    try {
      const {error} = await withRequestTimeout(
        supabase.auth.resend({type:'signup',email:email.trim()}),
        'Resending the code timed out. Please try again.'
      );
      if (error) throw error;
      setEmailOtp('');
      setNotice('A new verification code has been sent. Check your inbox and spam folder.');
    } catch (error) {
      setNotice(error?.message || 'We could not resend the code. Please wait a moment and try again.');
    } finally {
      setBusy(false);
    }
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
    if (onboardingSubmitting) return;
    setNotice('');
    if (!user?.id) return setNotice('Your session has expired. Please log in again.');
    if (!onboardingForm.editing_types.length) return setNotice('Select at least one type of editing.');
    if (!onboardingForm.experience.trim()) return setNotice('Please add your editing experience.');
    if (!onboardingForm.software.length) return setNotice('Please select the editing software you use.');
    if (onboardingForm.software[0] === 'Other' && !otherSoftware.trim()) return setNotice('Please type the name of your editing software.');
    if (!onboardingForm.short_review.trim()) return setNotice('Please write a short review.');
    if (portfolioUrl.trim() && !/^https?:\/\//i.test(portfolioUrl.trim())) return setNotice('Portfolio link must start with https:// or http://.');
    setOnboardingSubmitting(true);
    try {
      const {data:{session:activeSession},error:sessionError}=await withRequestTimeout(supabase.auth.getSession(), 'Your login session check timed out. Please refresh and try again.');
      if(sessionError||!activeSession?.user?.id||activeSession.user.id!==user.id) throw new Error('Your login session is no longer active. Please log in again.');
      const software = onboardingForm.software[0] === 'Other' ? [otherSoftware.trim()] : onboardingForm.software;
      const {data,error} = await withRequestTimeout(supabase.from('member_profiles').upsert({
        user_id:user.id,
        email:user.email || null,
        editing_types:onboardingForm.editing_types,
        experience:onboardingForm.experience.trim(),
        software,
        short_review:onboardingForm.short_review.trim(),
        portfolio_url:portfolioUrl.trim() || null,
        onboarding_completed:true,
        last_seen_at:new Date().toISOString()
      },{onConflict:'user_id'}).select('*').single(), 'Profile submission timed out. Your details may have been saved; refresh the page before submitting again.');
      if (error) throw error;
      setMemberProfile(data);
      try {
        const {data:latestSubscription,error:subscriptionError}=await withRequestTimeout(supabase.from('subscriptions').select('*').eq('user_id',user.id).maybeSingle(), 'Membership status check timed out.');
        if (!subscriptionError) setSubscription(latestSubscription || null);
      } catch (subscriptionCheckError) { console.warn('Membership status refresh failed:', subscriptionCheckError); }
      setPage('dashboard');
      setNotice('Your editor profile has been submitted. Welcome to your dashboard!');
      const activePaid = subscription?.status === 'active' && (!subscription?.ends_at || new Date(subscription.ends_at) > new Date());
      setShowPremiumPrompt(!activePaid);
    } catch (error) {
      setNotice(error?.message || 'We could not submit your profile. Please try again.');
    } finally {
      setOnboardingSubmitting(false);
    }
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

  async function createFamGatewayOrder() {
    if (!user) { setAuthMode('signup'); setPage('auth'); return null; }
    const {data,error} = await withRequestTimeout(supabase.functions.invoke('famgateway-payments',{body:{action:'create'}}), 'Payment request timed out from this device. Switch networks or try Chrome Incognito.');
    if (error) throw new Error(error.message || 'Could not create payment order.');
    if (!data?.order_id || !data?.qr_url || !data?.checkout_url) throw new Error(data?.error || 'FamGateway did not return a valid QR checkout.');
    return data;
  }
  async function deleteMemberNotification(member) {
    if (!isAdmin || !member?.user_id) return;
    const confirmed = window.confirm('Remove the member notification for ' + (member.email || member.user_id) + '? Their login account and subscription will remain. If they sign in again, they can complete their member profile again.');
    if (!confirmed) return;
    setNotice('Removing member notification…');
    try {
      const {data,error}=await supabase.functions.invoke('famgateway-payments',{body:{action:'admin_delete_member_notification',user_id:member.user_id}});
      if (error) throw error;
      if (data?.status!=='member_card_removed') throw new Error(data?.error || 'The member notification was not removed.');
      setNotice('Member notification removed. The account is still active.');
      await loadDashboard();
    } catch (error) { setNotice(error?.message || 'Could not remove this member notification.'); }
  }

  async function deleteMemberUser(member) {
    if (!isAdmin || !member?.user_id) return;
    const confirmed = window.confirm('Permanently delete the entire account for ' + (member.email || member.user_id) + '? This removes their login, profile, membership, notifications and payment records. They must sign up again and complete email OTP verification. This cannot be undone.');
    if (!confirmed) return;
    setNotice('Deleting member account…');
    try {
      const {data,error}=await supabase.functions.invoke('famgateway-payments',{body:{action:'admin_delete_member',user_id:member.user_id}});
      if (error) throw error;
      if (data?.status!=='deleted') throw new Error(data?.error || 'The account was not deleted.');
      setNotice('Member account permanently deleted. They will need to sign up and verify their email again.');
      await loadDashboard();
    } catch (error) { setNotice(error?.message || 'Could not delete this member account.'); }
  }

  async function loadAdminAccounts() {
    if (!isAdmin) return;
    setAdminAccountsLoading(true);
    try {
      const {data,error}=await supabase.functions.invoke('famgateway-payments',{body:{action:'admin_list_accounts'}});
      if (error) throw error;
      setAdminAccounts(data?.users || []);
    } catch (error) { setNotice(error?.message || 'Could not load registered accounts.'); }
    finally { setAdminAccountsLoading(false); }
  }

  async function grantPremiumAccess(targetUser) {
    if (!isAdmin || !targetUser?.id) return;
    const duration=grantDurations[targetUser.id] || '7 days';
    setGrantingUser(targetUser.id);
    setNotice('Granting Premium access…');
    try {
      const {data,error}=await supabase.functions.invoke('famgateway-payments',{body:{action:'admin_grant_premium',user_id:targetUser.id,duration}});
      if (error) throw error;
      if (data?.status!=='success') throw new Error(data?.error || 'Premium access could not be granted.');
      setNotice('Premium access granted to ' + targetUser.email + ' for ' + duration + '.');
      await Promise.all([loadAdminAccounts(),loadDashboard()]);
      if (data?.ends_at) {
        setMemberSubscriptions(current => [...current.filter(item => item.user_id !== targetUser.id), {user_id:targetUser.id,status:'active',ends_at:data.ends_at,plan:data.plan}]);
      }
    } catch (error) { setNotice(error?.message || 'Could not grant Premium access.'); }
    finally { setGrantingUser(''); }
  }
  async function revokePremiumAccess(targetUser) {
    if (!isAdmin || !targetUser?.id) return;
    const current = memberSubscriptions.find(item => item.user_id === targetUser.id);
    if (!current?.plan?.startsWith('Admin Grant')) {
      setNotice('Only administrator-granted Premium access can be revoked here.');
      return;
    }
    if (!window.confirm('Revoke the free Premium access granted to ' + targetUser.email + '?')) return;
    setGrantingUser(targetUser.id);
    setNotice('Revoking granted Premium access…');
    try {
      const {data,error}=await supabase.functions.invoke('famgateway-payments',{body:{action:'admin_revoke_premium',user_id:targetUser.id}});
      if (error) throw error;
      if (data?.status!=='success') throw new Error(data?.error || 'Premium access could not be revoked.');
      setMemberSubscriptions(current => current.map(item => item.user_id === targetUser.id ? {...item,status:'inactive',ends_at:new Date().toISOString()} : item));
      setNotice('Granted free Premium access has been revoked for ' + targetUser.email + '.');
      await Promise.all([loadAdminAccounts(),loadDashboard()]);
    } catch (error) { setNotice(error?.message || 'Could not revoke Premium access.'); }
    finally { setGrantingUser(''); }
  }

  async function adminVerifyGatewayOrder(orderId) {
    if (!isAdmin || !orderId) return;
    setNotice('Checking payment directly with FamGateway…');
    try {
      const {data,error}=await supabase.functions.invoke('famgateway-payments',{body:{action:'verify',order_id:orderId}});
      if (error) throw error;
      if (data?.status==='success') setNotice('FamGateway confirmed payment. Premium membership is active.');
      else if (data?.status==='expired') setNotice('This payment order has expired. The customer must create a new order.');
      else setNotice('FamGateway still reports this payment as pending. No Premium access has been granted.');
      await loadDashboard();
    } catch (error) { setNotice(error?.message || 'Could not verify this payment with FamGateway.'); }
  }

  async function verifyFamGatewayOrder(orderId) {
    if (!user || !orderId) return null;
    const {data,error} = await supabase.functions.invoke('famgateway-payments',{body:{action:'verify',order_id:orderId}});
    if (error) throw new Error(error.message || 'Could not verify payment status.');
    if (data?.status === 'success') {
      await loadDashboard();
      return data;
    }
    return data;
  }

  const visibleLeads = useMemo(() => {
    if (adminWorkspace) return leads;
    const now = Date.now();
    const monthStart = new Date();
    monthStart.setDate(1); monthStart.setHours(0,0,0,0);
    const monthly = leads.filter(l => new Date(l.created_at) >= monthStart);
    const available = monthly.filter(l => l.audience === 'free' || (l.audience === 'paid' && (paid || now - new Date(l.created_at).getTime() >= 24 * 60 * 60 * 1000)));
    return available.slice(0, paid ? available.length : 5);
  }, [leads,adminWorkspace,paid]);
  const faqs = [
    ['What is Search for Clients?', 'Search for Clients is a focused platform where editors can discover client requirements. It does not provide guaranteed or verified genuine clients.'],
    ['How do I access client opportunities?', 'You can access client requirements through two plans. The Free Plan includes a limited number of client requirements per month. With the Premium Plan, new client requirements are added to your dashboard every day.'],
    ['What if a client ghosts me, does not pay me, or stops replying?', 'Search for Clients is a client-requirement posting website. It is not responsible for anything a client does to you (for example, ghosting, blocking you, or not paying you). Any work agreement and payment arrangement is between you and the client.'],
    ['How do I report a suspicious client?', 'If a client ghosts you, behaves suspiciously, or does not pay you, you can help warn other editors by reporting that listing from your dashboard. Attach at least two screenshots of your chat as evidence. After the report is reviewed and verified by the admin, the listing will be removed.'],
    ['Do I have to pay any commission to a middleman?', 'No. Search for Clients does not act as a middleman and does not take any commission. The commission is 0%, and we do not participate in your dealings with the client.'],
    ['Who makes the deal with the client?', 'Editors can access the client source and ID details provided in a listing and contact the client directly to make their own deals. Search for Clients is not responsible for agreements or deals made between an editor and a client.']
  ];

  if (isConfigured && !authReady) return <div className="auth-restore-screen"><div className="auth-restore-spinner"/><p>Restoring your session…</p></div>;

  return <div className={`app-shell ${!user && page==='home' ? 'home-grid-flow' : ''}`}>
    <div className="starfield" aria-hidden="true"><span/><span/><span/></div>
    <div className="global-brand">
      <div className="global-brand-row">
        <button type="button" className="global-brand-trigger" aria-label="Open navigation menu" aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}><Brand/></button>

      </div>
      {page!=='home'&&<button type="button" className="global-back-button" onClick={goBackToPreviousPage}><ChevronLeft size={13}/> Back</button>}
      {showPremiumPrompt&&user&&!isAdmin&&!paid&&page==='dashboard'&&<div className="premium-prompt-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setShowPremiumPrompt(false);}}><section className="premium-prompt-card" role="dialog" aria-modal="true" aria-labelledby="premium-prompt-title"><button type="button" className="premium-prompt-close" aria-label="Close Premium offer" onClick={()=>setShowPremiumPrompt(false)}><X size={19}/></button><div className="premium-prompt-kicker"><Sparkles size={14}/> PREMIUM MEMBERSHIP</div><div className="premium-prompt-price">₹49 <small>/ month</small></div><h2 id="premium-prompt-title">Go Premium<span>.</span></h2><p className="premium-prompt-copy">Get access to client opportunities earlier than Free members.</p><ul><li><Check size={15}/> Every day new clients</li><li><Check size={15}/> Earlier access to new client listings</li><li><Check size={15}/> Full client source details</li><li><Check size={15}/> All Free Plan features included</li></ul><button type="button" className="premium-prompt-cta" onClick={()=>{setShowPremiumPrompt(false);setPage('subscription');}}>Go Premium for ₹49 <ArrowUpRight size={16}/></button><small className="premium-prompt-footnote">One-month membership · Cancel by not renewing</small></section></div>}
      {menuOpen&&<><button className="brand-menu-backdrop" aria-label="Close menu" onClick={()=>setMenuOpen(false)}></button><nav className="brand-menu" aria-label="Workspace navigation">
        {isAdmin?<><div className="brand-menu-label">ADMIN WORKSPACE</div>
          <button onClick={()=>{setAdminView('admin');setPage('admin');setMenuOpen(false)}}><ShieldCheck size={16}/> Admin Dashboard</button>
          <button onClick={()=>{setAdminView('free');setPage('dashboard');setMenuOpen(false)}}><LayoutDashboard size={16}/> Free User Column</button>
          <button onClick={()=>{setAdminView('paid');setPage('dashboard');setMenuOpen(false)}}><Sparkles size={16}/> Paid User Column</button>
          <button onClick={()=>{setAdminView('admin');setPage('members');setMenuOpen(false)}}><Users size={16}/> Members</button>
          <button onClick={()=>{setAdminView('admin');setPage('premium');setMenuOpen(false);loadAdminAccounts()}}><Sparkles size={16}/> Premium Access</button>
        </>:<>
          <div className="brand-menu-label">WORKSPACE</div>
          <button onClick={()=>{setPage('dashboard');setMenuOpen(false)}}><LayoutDashboard size={16}/> My screen</button>
          <button onClick={()=>{setPage('subscription');setMenuOpen(false)}}><CreditCard size={16}/> Subscription Model</button>
          <button onClick={()=>{setTermsReturnPage(page);setPage('terms');setMenuOpen(false)}}><ShieldCheck size={16}/> Terms & Conditions</button>
          <a href="mailto:searchforclients.help@gmail.com" onClick={()=>setMenuOpen(false)}><Mail size={16}/> Contact Us</a>
        </>}
      </nav></>}
    </div>
    {signingOut&&<div className="signout-transition" role="status" aria-label="Signing out"><div className="signout-orbit"><span/><span/><span/></div><b>Signing out</b></div>}
    {!user ? <>
      <header className="topbar"><nav><a href="#faq">FAQ</a><button className="nav-login" onClick={()=>{setAuthMode('login');setPage('auth')}}>Login <ArrowUpRight size={15}/></button></nav><button className="mobile-menu" onClick={()=>setPage('auth')}><Menu/></button></header>
      {page === 'reset-password' ? <main className="auth-wrap"><section className="auth-card"><div className="eyebrow"><span className="eyebrow-dot"></span> ACCOUNT SECURITY</div><h1>Set a new password</h1><p className="muted">Choose a new password for your Search for Clients account.</p><form className="form-stack" onSubmit={saveNewPassword}><label>New password<input type="password" minLength="8" required value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="At least 8 characters"/></label><label>Confirm new password<input type="password" minLength="8" required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Enter the password again"/></label><Notice>{notice}</Notice><button className="btn btn-primary full" disabled={busy}>{busy?'Updating…':'Update password'} <ArrowUpRight size={16}/></button></form></section></main> : page === 'terms' ? <TermsPage onBack={()=>setPage(termsReturnPage)}/> : page === 'verify-email' ? <main className="auth-wrap"><div className="auth-decoration"></div><section className="auth-card"><div className="eyebrow"><span className="eyebrow-dot"></span> EMAIL VERIFICATION</div><h1>Check your <span>inbox.</span></h1><p className="muted">We sent a 8-digit code to <b>{email}</b>. Enter it below to verify your email and sign in.</p><form onSubmit={verifySignupOtp} className="form-stack"><label>Verification code (8 digits)<input type="text" inputMode="numeric" autoComplete="one-time-code" required maxLength="8" pattern="[0-9]{8}" value={emailOtp} onChange={e=>setEmailOtp(e.target.value.replace(/\D/g,'').slice(0,8))} placeholder="Enter verification code"/></label><Notice>{notice}</Notice><button type="submit" className="btn btn-primary full" disabled={busy}>{busy?'Verifying…':'Verify email & continue'} <ArrowUpRight size={17}/></button></form><p className="auth-switch">Didn't receive the code? <button type="button" onClick={resendSignupOtp} disabled={busy}>Resend code</button></p><button className="back-link" onClick={()=>{setOtpPending(false);setEmailOtp('');setNotice('');setPage('auth')}}>← Back to sign up</button></section></main> : page === 'auth' ? <main className="auth-wrap"><div className="auth-decoration"></div><section className="auth-card"><div className="eyebrow"><span className="eyebrow-dot"></span> YOUR NEXT OPPORTUNITY STARTS HERE</div><h1>{authMode==='login'?'Welcome back':'Create your account'}</h1><p className="muted">Sign in to continue to Search for Clients.</p><form onSubmit={authenticate} className="form-stack"><label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>{<><label>Password<input type="password" required minLength="6" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/></label>{authMode==='login'&&<button type="button" className="forgot-link" onClick={sendPasswordReset} disabled={busy}>Forgot password?</button>}<label className="check-row"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/><span>I agree to the <a href="#terms" onClick={e=>{e.preventDefault();setNotice('');setTermsReturnPage('auth');setPage('terms')}}>Terms & Conditions</a>.</span></label></>}<Notice>{notice}</Notice><button className="btn btn-primary full" disabled={busy}>{busy?'Please wait…':authMode==='login'?'Login':'Create account'} <ArrowUpRight size={17}/></button></form><p className="auth-switch">{authMode==='login'?"Don't have an account?":"Already have an account?"} <button onClick={()=>{setAuthMode(authMode==='login'?'signup':'login');setNotice('')}}>{authMode==='login'?'Sign up':'Login'}</button></p><button className="back-link" onClick={()=>setPage('home')}>← Back to home</button></section></main> :
      <><main className="hero"><div className="hero-glow glow-a"></div><div className="hero-glow glow-b"></div><div className="hero-content"><div className="eyebrow"><span className="eyebrow-dot"></span> A BETTER WAY TO FIND CLIENTS</div><h1 className="hero-title">Search for<br/><span>Clients.</span></h1><p className="hero-copy hero-promise">0% Commission. No Middleman.</p><div className="hero-actions"><button className="btn btn-primary" onClick={()=>{setAuthMode('signup');setPage('auth')}}>Get Started <ArrowUpRight size={18}/></button><a className="btn btn-secondary" href="mailto:searchforclients.help@gmail.com">Contact Us <MessageCircle size={17}/></a></div><div className="hero-trust"><span><ShieldCheck size={16}/> Admin-reviewed listings</span><span><Sparkles size={16}/> Built for editors</span></div></div></main><section className="feature-strip"><div><span className="feature-icon"><Search/></span><b>Find opportunities</b><small>Relevant client briefs in one place.</small></div><div><span className="feature-icon"><ShieldCheck/></span><b>Report suspicious posts</b><small>Help keep the community informed.</small></div><div><span className="feature-icon"><Users/></span><b>Built for editors</b><small>Spend more time doing your best work.</small></div></section><section className="pricing-section home-pricing" id="plans"><div className="section-heading"><div className="eyebrow">CHOOSE YOUR ACCESS</div><h2>Find the plan that fits.</h2><p>Start free, or unlock more client opportunities with Premium.</p></div><div className="plan-grid"><article className="plan-card free-plan-card"><div className="plan-card-head"><span className="plan-label">FREE PLAN</span><span className="plan-pill">FREE</span></div><div className="plan-price"><strong>₹0</strong><span>/ month</span></div><ul className="plan-benefits"><li>Limited clients / month</li><li>Browse free client opportunities</li><li>Get clients after Premium users.</li><li>Get normal client listings</li><li>View full client source details</li></ul><button className="btn btn-secondary full" onClick={()=>{setAuthMode('signup');setPage('auth')}}>Get Free Access <ArrowUpRight size={16}/></button><small className="plan-disclaimer"><span aria-hidden="true">✦</span> Client requirements only — no guaranteed clients.</small></article><button type="button" className="plan-card premium-plan-card" onClick={()=>{if(user){setPage('subscription')}else{setAuthMode('signup');setPage('auth')}}} aria-label="Open Premium Plan subscription for ₹49"><div className="plan-card-head"><span className="plan-label">PAID PLAN</span><span className="premium-shine">PREMIUM</span></div><div className="plan-price"><strong>₹49</strong><span>/ month</span></div><ul className="plan-benefits"><li>New clients / day</li><li>Unlock premium client listings</li><li>View full client source details</li><li>Get clients before Free users</li><li>Includes all Free Plan features</li></ul><span className="btn premium-plan-cta full">Choose Premium <ArrowUpRight size={16}/></span><small className="plan-disclaimer"><span aria-hidden="true">✦</span> Client requirements only — no guaranteed clients.</small></button></div></section><section className="faq-section" id="faq"><div className="section-heading"><div className="eyebrow">GOOD TO KNOW</div><h2>Frequently asked questions.</h2></div><div className="faq-list">{faqs.map(([q,a],i)=><div className="faq-item" key={q}><button onClick={()=>setFaqOpen(faqOpen===i?-1:i)}><span>{q}</span><span className="faq-plus">{faqOpen===i?'−':'+'}</span></button>{faqOpen===i&&<p>{a}</p>}</div>)}</div></section><footer className="footer"><span>© {new Date().getFullYear()} Search for Clients. All rights reserved.</span><a href="#terms" onClick={e=>{e.preventDefault();setTermsReturnPage('home');setPage('terms')}}>Terms & Conditions</a><a href="mailto:searchforclients.help@gmail.com">Contact support <ArrowUpRight size={14}/></a></footer></>}
    </> : <div className="dashboard-layout"><main className={`dashboard-main ${adminWorkspace?'dashboard-admin':paid?'dashboard-paid':'dashboard-free'}`}><header className={`dash-top ${page==='subscription'?'subscription-header':''}`}>{isAdmin&&<div className="admin-view-switch" aria-label="Admin workspace navigation"><button className={adminView==='admin'&&page==='admin'?'selected admin-choice':''} onClick={()=>{setAdminView('admin');setPage('admin')}}>Admin</button><button className={adminView==='free'?'selected':''} onClick={()=>{setAdminView('free');setPage('dashboard')}}>Free Access</button><button className={adminView==='paid'?'selected paid-choice':''} onClick={()=>{setAdminView('paid');setPage('dashboard')}}>Paid Access</button><button className={page==='members'?'selected admin-choice':''} onClick={()=>{setAdminView('admin');setPage('members')}}>Members</button><button className={page==='premium'?'selected admin-choice':''} onClick={()=>{setAdminView('admin');setPage('premium');loadAdminAccounts()}}>Premium</button><button className={page==='transactions'?'selected admin-choice':''} onClick={()=>{setAdminView('admin');setPage('transactions')}}>Transactions</button></div>}<div className="dash-user"><span className={`status-pill ${paid?'premium-pill':''}`}>{adminWorkspace?'ADMIN':paid?'PREMIUM ACCESS':'FREE VERSION'}</span><div className="user-avatar" title={user.email||"Account"} aria-label={user.email||"Account"}>{user.email?.[0]?.toUpperCase()}</div><button className="top-logout" onClick={signOut} disabled={signingOut}><LogOut size={15}/> <span>{signingOut?'Signing out…':'Log out'}</span></button></div></header><div className="dash-content"><Notice>{notice}</Notice>
      {page==='faq'&&<section className="workspace-faq"><div className="eyebrow">GOOD TO KNOW</div><h1 className="page-title">Frequently asked questions<span>.</span></h1><div className="faq-list">{faqs.map(([q,a],i)=><div className="faq-item" key={q}><button onClick={()=>setFaqOpen(faqOpen===i?-1:i)}><span>{q}</span><span className="faq-plus">{faqOpen===i?'−':'+'}</span></button>{faqOpen===i&&<p>{a}</p>}</div>)}</div></section>}
      {page==='onboarding'&&!isAdmin&&<section className="onboarding-page"><section className="onboarding-card"><div className="onboarding-orbit" aria-hidden="true"><span/><span/><span/></div><div className="eyebrow"><span className="eyebrow-dot"></span> EDITOR APPLICATION</div><h1>Tell us about yourself<span>.</span></h1><p className="onboarding-intro">Share a few details about your skills and experience. Your application will be visible to the admin team.</p><form className="onboarding-form" onSubmit={submitOnboarding}>
        <fieldset className="onboarding-fieldset"><legend>What type of editing have you done?</legend><p className="onboarding-help">Select all that apply.</p><div className="onboarding-options">{['Long Video Editing','Short Video Editing','Thumbnail Editing','Graphic Editing','Animation'].map(item=><label className={onboardingForm.editing_types.includes(item)?'onboarding-choice selected':''} key={item}><input className="onboarding-native-checkbox" type="checkbox" checked={onboardingForm.editing_types.includes(item)} onChange={e=>setOnboardingForm({...onboardingForm,editing_types:e.target.checked?[...onboardingForm.editing_types,item]:onboardingForm.editing_types.filter(v=>v!==item)})}/><span className="choice-text">{item}</span></label>)}</div></fieldset>
        <label className="onboarding-label">How much editing experience do you have?<ThemedSelect value={onboardingForm.experience} placeholder="Select your experience" options={['6 Months','1 Year','2 Years','3 Years','4+ Years']} onChange={value=>setOnboardingForm({...onboardingForm,experience:value})}/></label>
        <label className="onboarding-label">Which editing software do you use?<ThemedSelect value={onboardingForm.software[0]||''} placeholder="Select your editing software" options={['Adobe Premiere Pro','Adobe After Effects','DaVinci Resolve','Final Cut Pro','CapCut','Filmora','Adobe Photoshop','Adobe Illustrator','Canva','Blender','VN Editor','Alight Motion','Other']} onChange={value=>{setOnboardingForm({...onboardingForm,software:[value]});if(value!=='Other')setOtherSoftware('')}}/></label>
        {onboardingForm.software[0]==='Other'&&<label className="onboarding-label">Enter your editing software<input required value={otherSoftware} onChange={e=>setOtherSoftware(e.target.value)} placeholder="Type the software name"/></label>}
        <label className="onboarding-label about-yourself-label">Tell us about yourself<textarea className="onboarding-about" rows="5" required maxLength="700" value={onboardingForm.short_review} onChange={e=>setOnboardingForm({...onboardingForm,short_review:e.target.value})} placeholder="Introduce yourself, describe the editing work you have done, and share anything else you'd like us to know…"/></label>
        <label className="onboarding-label">Portfolio link <span className="portfolio-optional">(Optional)</span><input type="url" value={portfolioUrl} onChange={e=>setPortfolioUrl(e.target.value)} placeholder="https://your-portfolio.com"/></label>
        <Notice>{notice}</Notice><button type="submit" className={`btn btn-primary full onboarding-submit ${onboardingSubmitting?'is-submitting':''}`} disabled={onboardingSubmitting}>{onboardingSubmitting?<><span className="onboarding-submit-spinner" aria-hidden="true"></span> Submitting…</>:'Submit'} {!onboardingSubmitting&&<ArrowUpRight size={17}/>}</button>
      </form></section></section>}

      {page==='members'&&adminWorkspace&&<section className="members-page">
        <div className="members-heading"><div><div className="eyebrow"><span className="eyebrow-dot"></span> ADMINISTRATION</div><h1 className="page-title">Member Directory<span>.</span></h1><p className="page-subtitle">Browse free and Premium members separately.</p></div><div className="members-total"><Users size={20}/><b>{members.length}</b><span>MEMBERS</span></div></div>
        <div className="member-segment-tabs" role="tablist" aria-label="Member categories"><button type="button" className={memberSegment==='free'?'selected':''} onClick={()=>setMemberSegment('free')}>Free Members</button><button type="button" className={memberSegment==='premium'?'selected':''} onClick={()=>setMemberSegment('premium')}>Premium Members</button></div>
        <div className="members-toolbar"><div><b>Registered accounts</b><small>Member information is private to the administrator. Passwords are never displayed.</small></div><button className="btn btn-secondary" onClick={loadDashboard}><Search size={14}/> Refresh directory</button></div>
        <div className="members-list">{members.filter(member=>{const sub=memberSubscriptions.find(item=>item.user_id===member.user_id);const active=sub?.status==='active'&&(!sub.ends_at||new Date(sub.ends_at)>new Date());return memberSegment==='premium'?active:!active}).length===0?<div className="empty-state compact"><Users/><h3>{memberSegment==='premium'?'No Premium members yet':'No Free members yet'}</h3><p>{memberSegment==='premium'?'Premium accounts will appear here.':'New free accounts will appear here.'}</p></div>:members.filter(member=>{const sub=memberSubscriptions.find(item=>item.user_id===member.user_id);const active=sub?.status==='active'&&(!sub.ends_at||new Date(sub.ends_at)>new Date());return memberSegment==='premium'?active:!active}).map(member=>{const memberSub=memberSubscriptions.find(item=>item.user_id===member.user_id);const isPaidMember=memberSub?.status==='active'&&(!memberSub.ends_at||new Date(memberSub.ends_at)>new Date());const memberRole=(member.email||'').toLowerCase()===ADMIN_EMAIL?'ADMIN':isPaidMember?'PAID':'FREE';return <article className={`member-card member-card-${memberRole.toLowerCase()}`} key={member.user_id}>
          <div className="member-card-head"><div className="member-avatar">{(member.email||'?')[0].toUpperCase()}</div><div className="member-identity"><div className="member-name-line"><b>{member.email||'Email unavailable'}</b><span className={`member-role-tag member-role-${memberRole.toLowerCase()}`}>{memberRole}</span></div><div className="member-meta"><span><Clock3 size={12}/> Joined {new Date(member.created_at).toLocaleDateString('en-IN')}</span><span><Clock3 size={12}/> Last login {member.last_seen_at?new Date(member.last_seen_at).toLocaleString('en-IN'):'Not yet'}</span><span className={member.onboarding_completed?'profile-complete':'profile-pending'}>{member.onboarding_completed?'PROFILE COMPLETE':'PROFILE PENDING'}</span></div><div className="member-admin-actions"><button type="button" className="btn btn-secondary member-delete-notification" onClick={()=>deleteMemberNotification(member)} disabled={(member.email||'').toLowerCase()===ADMIN_EMAIL}>Delete notification</button><button type="button" className="btn btn-danger member-delete-user" onClick={()=>deleteMemberUser(member)} disabled={(member.email||'').toLowerCase()===ADMIN_EMAIL}>Delete user</button></div></div></div>
          <div className="member-profile-grid">
            <div className="member-info-tile"><span className="member-info-icon"><Sparkles size={15}/></span><div><small>EDITING SPECIALTIES</small><p>{member.editing_types?.length?member.editing_types.join(' · '):'Not submitted'}</p></div></div>
            <div className="member-info-tile"><span className="member-info-icon"><Clock3 size={15}/></span><div><small>EXPERIENCE</small><p>{member.experience||'Not submitted'}</p></div></div>
            <div className="member-info-tile"><span className="member-info-icon"><LayoutDashboard size={15}/></span><div><small>SOFTWARE & TOOLS</small><p>{member.software?.length?member.software.join(', '):'Not submitted'}</p></div></div>
            <div className="member-info-tile member-about-tile"><span className="member-info-icon"><MessageCircle size={15}/></span><div><small>ABOUT THE MEMBER</small><p>{member.short_review||'Not submitted'}</p></div></div>
            <div className="member-info-tile member-portfolio-tile"><span className="member-info-icon"><Globe size={15}/></span><div><small>PORTFOLIO</small><p>{member.portfolio_url?<a href={member.portfolio_url} target="_blank" rel="noreferrer">Open portfolio <ArrowUpRight size={13}/></a>:'Not provided'}</p></div></div>
          </div>
        </article>})}</div>
      </section>}{page==='premium'&&adminWorkspace&&<section className="members-page admin-premium-grants">
        <div className="members-heading"><div><div className="eyebrow"><span className="eyebrow-dot"></span> ADMINISTRATOR TOOLS</div><h1 className="page-title">Premium Access<span>.</span></h1><p className="page-subtitle">Grant temporary Premium access to any registered account without creating a payment or requiring payment verification.</p></div><div className="members-total"><Sparkles size={20}/><b>{adminAccounts.length}</b><span>ACCOUNTS</span></div></div>
        <div className="members-toolbar"><div><b>Registered email accounts</b><small>Choose an access duration and grant Premium directly.</small></div><button className="btn btn-secondary" onClick={loadAdminAccounts} disabled={adminAccountsLoading}><Search size={14}/> {adminAccountsLoading?'Loading…':'Refresh accounts'}</button></div>
        {adminAccountsLoading&&adminAccounts.length===0?<div className="empty-state compact"><p>Loading registered accounts…</p></div>:adminAccounts.length===0?<div className="empty-state compact"><Users/><h3>No registered accounts found</h3><p>Accounts will appear here after signup.</p></div>:<div className="premium-grant-list">{adminAccounts.map(account=>{const sub=memberSubscriptions.find(item=>item.user_id===account.id);const active=sub?.status==='active'&&(!sub.ends_at||new Date(sub.ends_at)>new Date());return <article className="premium-grant-row" key={account.id}><div className="premium-grant-identity"><b>{account.email}</b><small>{active?'Premium active until '+new Date(sub.ends_at).toLocaleString('en-IN'):'Free access'} · Joined {new Date(account.created_at).toLocaleDateString('en-IN')}</small></div><div className="premium-grant-controls"><select aria-label={'Premium duration for '+account.email} value={grantDurations[account.id]||'7 days'} onChange={e=>setGrantDurations(current=>({...current,[account.id]:e.target.value}))}><option value="1 hour">1 hour</option><option value="24 hours">24 hours</option><option value="7 days">7 days</option><option value="30 days">30 days</option></select><button type="button" className="btn btn-primary" onClick={()=>grantPremiumAccess(account)} disabled={grantingUser===account.id || account.email?.toLowerCase()===ADMIN_EMAIL}>{grantingUser===account.id?'Please wait…':active?'Extend Premium':'Give Premium access'}</button>{active&&sub?.plan?.startsWith('Admin Grant')&&<button type="button" className="btn btn-danger" onClick={()=>revokePremiumAccess(account)} disabled={grantingUser===account.id}>{grantingUser===account.id?'Please wait…':'Revoke'}</button>}</div></article>})}</div>}
      </section>}{page==='dashboard'&&<><div className="dash-welcome"><div><div className="eyebrow">YOUR WORKSPACE</div><h1>Clients for Today<span>.</span></h1><p>Keep track of opportunities and your membership.</p></div><div className="dash-head-actions">{!paid&&<button className="btn btn-primary buy-subscription" onClick={()=>setPage('subscription')}>Upgrade to Premium · ₹49 <ArrowUpRight size={16}/></button>}<div className="version-card"><span className="version-icon"><Sparkles size={18}/></span><div><small>CURRENT ACCESS</small><b>{adminWorkspace?'Admin':paid?'Premium Access':'Free Version'}</b></div></div></div></div><LeadList leads={visibleLeads} onReport={setReportLead} onDelete={isAdmin?deleteLead:null} paid={paid}/></>}
      {page==='subscription'&&<PremiumCheckoutPage onBack={()=>setPage('dashboard')} isLoggedIn={!!user} onLogin={()=>{setAuthMode('login');setPage('auth')}} createOrder={createFamGatewayOrder} verifyOrder={verifyFamGatewayOrder} />}
      {page==='admin'&&adminWorkspace&&<><div className="eyebrow">CONTROL CENTRE</div><h1 className="page-title">Admin panel<span>.</span></h1><p className="page-subtitle">Publish opportunities, review reports and verify subscriptions.</p><div className="admin-stats"><div><small>TOTAL LISTINGS</small><b>{leads.length}</b></div><div><small>PENDING REPORTS</small><b>{reports.filter(r=>r.status==='pending').length}</b></div><div><small>PENDING PAYMENTS</small><b>{payments.filter(p=>p.status==='pending').length}</b></div></div><div className="admin-quickbar"><span><ShieldCheck size={16}/> Signed in as administrator</span><button onClick={loadDashboard}>Refresh dashboard <ArrowUpRight size={14}/></button></div><div className="admin-grid"><section className="panel"><div className="panel-heading"><h2><Plus size={18}/> Publish a client</h2><span className="tiny-label">NEW LISTING</span></div><form className="form-stack listing-form" onSubmit={addLead}>
<label>Client / brand name<input required value={leadForm.client_name} onChange={e=>setLeadForm({...leadForm,client_name:e.target.value})} placeholder="e.g. Creator or business name"/></label>
<label>Source platform<select value={leadForm.source_platform} onChange={e=>setLeadForm({...leadForm,source_platform:e.target.value,source_username:''})}><option value="YouTube">YouTube</option><option value="Instagram">Instagram</option><option value="Facebook">Facebook</option><option value="Email">Email</option><option value="Discord">Discord</option><option value="Other">Other</option></select></label>
<label>{leadForm.source_platform==='Discord'?'Discord ID':leadForm.source_platform==='Email'?'Email address':'Source username / contact'}<input required value={leadForm.source_username} onChange={e=>setLeadForm({...leadForm,source_username:e.target.value})} placeholder={leadForm.source_platform==='Discord'?'Enter the Discord ID':leadForm.source_platform==='Email'?'name@example.com':'@username or contact detail'}/></label>
<label>Requirements<textarea required rows="4" value={leadForm.requirements} onChange={e=>setLeadForm({...leadForm,requirements:e.target.value})} placeholder="Describe the editing requirements…"/></label>
<label>Payout<input required value={leadForm.payout} onChange={e=>setLeadForm({...leadForm,payout:e.target.value})} placeholder="e.g. ₹2,000 per video / negotiable"/></label>
<label>Work type<select required value={leadForm.work_type} onChange={e=>setLeadForm({...leadForm,work_type:e.target.value})}><option>Long Video Editing</option><option>Short Video Editing</option><option>Thumbnail Editing</option><option>Graphic Editing</option><option>Animation</option></select></label>
<label>Duration<select required value={leadForm.duration} onChange={e=>setLeadForm({...leadForm,duration:e.target.value})}><option>Long Term</option><option>Short Term</option><option>One Time</option></select></label>
<label>Publish opportunity for<select required value={leadForm.audience} onChange={e=>setLeadForm({...leadForm,audience:e.target.value})}><option value="free">Free Members (White label)</option><option value="paid">Paid Members (Golden label)</option></select></label>

<button className="btn btn-primary">Publish opportunity <ArrowUpRight size={16}/></button></form></section><section className="panel"><div className="panel-heading"><h2><Flag size={18}/> Scam reports</h2><span className="count-pill">{reports.filter(r=>r.status==='pending').length} pending</span></div>{reports.length===0?<p className="muted">No reports submitted yet.</p>:reports.map(r=><div className="review-row" key={r.id}><div><b>{r.client_leads?.client_name||'Deleted listing'}</b><small>{r.description}</small><small>Submitted {new Date(r.created_at).toLocaleString('en-IN')} · Reporter {r.reporter_id}</small><div className="evidence-gallery">{(r.evidenceUrls||[]).map((url,i)=><a key={url} href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Scam report evidence ${i+1}`}/></a>)}</div><span className="tiny-label">{r.status}</span></div>{r.status==='pending'&&<div className="review-actions"><button title="Accept report and remove post" onClick={()=>reviewReport(r,true)}><Check size={16}/></button><button title="Reject report" onClick={()=>reviewReport(r,false)}><XCircle size={16}/></button></div>}</div>)}</section></div><section className="panel leads-admin"><div className="panel-heading"><h2><Users size={18}/> All client posts</h2><span className="count-pill">{leads.length} total</span></div><LeadList leads={leads} onDelete={deleteLead} admin/></section></>}
      {page==='transactions'&&adminWorkspace&&<section className="transactions-page"><div className="eyebrow">PAYMENT CENTRE</div><h1 className="page-title">Transactions<span>.</span></h1><p className="page-subtitle">Review payment records and verify FamGateway transactions. Premium is activated only after gateway confirmation.</p><div className="admin-stats"><div><small>TOTAL GATEWAY ORDERS</small><b>{gatewayOrders.length}</b></div><div><small>PENDING GATEWAY ORDERS</small><b>{gatewayOrders.filter(order=>order.status==='pending').length}</b></div><div><small>CONFIRMED PAYMENTS</small><b>{gatewayOrders.filter(order=>order.status==='success').length}</b></div></div><section className="panel full-panel gateway-admin-panel"><div className="panel-heading"><h2><CreditCard size={18}/> FamGateway transactions</h2><span className="count-pill">{gatewayOrders.filter(order=>order.status==='pending').length} pending</span></div><p className="muted">Live server-side payment records. Use Verify with gateway to check the transaction; never approve a payment based only on a screenshot.</p>{gatewayOrdersError&&<Notice type="error">{gatewayOrdersError}</Notice>}{gatewayOrders.length===0?<p className="muted">No FamGateway orders have been created yet.</p>:gatewayOrders.map(order=><div className="review-row" key={order.order_id}><div><b>{order.user_email || 'Member account'} · {money(order.payable_amount || order.amount)}</b><small>Order: {order.order_id}</small><small>Created: {new Date(order.created_at).toLocaleString('en-IN')} · {order.transaction_id ? `Transaction: ${order.transaction_id}` : 'Transaction not confirmed yet'}</small><small>Payment: <strong>{String(order.status).toUpperCase()}</strong> · Membership: <strong>{order.subscription_active ? `PREMIUM ACTIVE${order.subscription_ends_at ? ` until ${new Date(order.subscription_ends_at).toLocaleDateString('en-IN')}` : ''}` : 'NOT ACTIVE'}</strong></small></div><div className="review-actions">{order.status==='pending'&&<button type="button" title="Verify this order with FamGateway" onClick={()=>adminVerifyGatewayOrder(order.order_id)}>Verify</button>}</div></div>)}</section><section className="panel full-panel"><div className="panel-heading"><h2><CreditCard size={18}/> Payment verification</h2><span className="count-pill">{payments.filter(p=>p.status==='pending').length} pending</span></div>{payments.length===0?<p className="muted">No payment requests yet.</p>:payments.map(p=><div className="review-row" key={p.id}><div><b>{p.plan} · {money(p.amount)}</b><small>Reference: {p.upi_reference||'Not provided'} · User: {p.user_id}</small>{p.proofUrl&&<a className="proof-link" href={p.proofUrl} target="_blank" rel="noreferrer"><img src={p.proofUrl} alt="Payment proof"/> View payment proof</a>}<span className="tiny-label">{p.status}</span></div>{p.status==='pending'&&<div className="review-actions"><button title="Approve payment" onClick={()=>reviewPayment(p,true)}><Check size={16}/></button><button title="Reject payment" onClick={()=>reviewPayment(p,false)}><XCircle size={16}/></button></div>}</div>)}</section></section>}{page==='admin'&&!adminWorkspace&&<div className="empty-state"><ShieldCheck/><h2>Access restricted</h2><p>This section is only available to the site administrator.</p></div>}
    </div></main></div>}
    {reportLead&&<div className="modal-backdrop"><section className="modal"><button className="modal-close" onClick={()=>setReportLead(null)}><X/></button><div className="eyebrow">COMMUNITY SAFETY</div><h2>Report for Scam</h2><p className="muted">Report: <b>{reportLead.client_name}</b>. Include enough context for the admin to review.</p><form className="form-stack" onSubmit={submitReport}><label>Describe why this post seems suspicious<textarea rows="4" required value={reportText} onChange={e=>setReportText(e.target.value)} placeholder="Explain what happened and why you are reporting this listing…"/></label><label>Evidence images (minimum 2)<input type="file" accept="image/*" multiple required onChange={e=>setReportFiles(Array.from(e.target.files||[]))}/><small className="field-help">{reportFiles.length} image(s) selected</small></label><Notice>{notice}</Notice><button className="btn btn-primary full" disabled={busy}>{busy?'Submitting…':'Submit report'} <Send size={16}/></button></form></section></div>}
  </div>;
}



function PremiumCheckoutPage({onBack,isLoggedIn,onLogin,createOrder,verifyOrder}) {
  const [order,setOrder] = useState(null);
  const [loading,setLoading] = useState(false);
  const [checking,setChecking] = useState(false);
  const [paymentState,setPaymentState] = useState('idle');
  const [error,setError] = useState('');
  const [confirmed,setConfirmed] = useState(false);
  const [qrImageFailed,setQrImageFailed] = useState(false);

  async function generateOrder() {
    if (loading) return;
    setLoading(true);
    setError('');
    setPaymentState('creating');
    setOrder(null);
    setQrImageFailed(false);
    setConfirmed(false);
    let timeoutId;
    try {
      const timeout = new Promise((_, reject) => {
        timeoutId = window.setTimeout(() => reject(new Error('Payment server did not respond within 20 seconds. The order request may be stuck between the website and FamGateway. Please try again; if it repeats, contact support with this message.')), 20000);
      });
      const created = await Promise.race([createOrder(), timeout]);
      if (!created?.order_id || !created?.qr_url || !created?.checkout_url) {
        throw new Error('FamGateway response is missing the order ID, QR image, or checkout link.');
      }
      setOrder(created);
      setPaymentState('pending');
    } catch (e) {
      setError(e?.message || 'Unable to create a FamGateway order.');
      setPaymentState('error');
    } finally {
      if (timeoutId) window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }


  useEffect(() => {
    if (isLoggedIn && paymentState==='idle') generateOrder();
  }, [isLoggedIn]);

  useEffect(() => {
    if (!order?.order_id || paymentState!=='pending') return;
    let active=true;
    const check=async()=>{
      if(!active) return;
      setChecking(true);
      try {
        const result=await verifyOrder(order.order_id);
        if(!active) return;
        if(result?.status==='success') { setPaymentState('success'); setConfirmed(true); }
        else if(result?.status==='expired') setPaymentState('expired');
      } catch(e) { if(active) setError(e.message || 'Payment status check failed.'); }
      finally { if(active) setChecking(false); }
    };
    const timer=window.setInterval(check,5000);
    check();
    return ()=>{active=false;window.clearInterval(timer);};
  }, [order?.order_id,paymentState]);

  return <section className="premium-checkout">
    <button className="back-link" onClick={onBack}>← Back to workspace</button>
    <div className="checkout-heading"><div className="eyebrow">PREMIUM MEMBERSHIP</div><h1>Premium <span>Plan.</span></h1><p>Get earlier access to new client opportunities.</p></div>
    <div className="checkout-panel">
      <div className="checkout-plan"><span className="premium-shine">PAID PLAN</span><div className="checkout-price">₹49 <small>/ month</small></div><ul className="plan-benefits"><li>New clients / day</li><li>Unlock premium client listings</li><li>View full client source details</li><li>Get clients earlier than others</li><li>Includes all Free Plan features</li></ul></div>
      <div className="checkout-qr-panel">
        <div className="checkout-provider">FAMGATEWAY PAYMENT</div>
        {order?.qr_url&&paymentState!=='success'&&<>{!qrImageFailed?<a className="live-qr-frame" href={order.checkout_url} target="_blank" rel="noreferrer"><img className="live-payment-qr" src={order.qr_url} alt="Scan this FamGateway UPI payment QR code" onError={()=>setQrImageFailed(true)}/></a>:<div className="qr-placeholder"><div className="qr-placeholder-inner"><CreditCard size={32}/></div><b>QR image could not load in this browser</b><p>Open the secure FamGateway checkout below. It can display the payment QR independently.</p></div>}<button type="button" className="btn btn-secondary full save-payment-qr" onClick={async()=>{try{const response=await fetch(order.qr_url,{mode:'cors'});if(!response.ok)throw new Error('QR download unavailable');const blob=await response.blob();const objectUrl=URL.createObjectURL(blob);const link=document.createElement('a');link.href=objectUrl;link.download=`search-for-clients-premium-${order.order_id}.png`;document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(objectUrl);}catch(error){window.open(order.qr_url,'_blank','noopener,noreferrer');setError('Your browser opened the QR image. Use the image menu to download or save it.');}}}><ImagePlus size={15}/> Save QR to phone</button></>}
        {paymentState==='success'?<div className="payment-success-state"><span className="payment-success-icon">✓</span><b>Payment confirmed</b><p>Your Premium access is now active.</p></div>:order?.checkout_url&&paymentState==='pending'?<><b>Scan to pay ₹{order.payable_amount || '49.00'}</b><p>Scan the QR using a UPI app, or open the secure hosted checkout.</p><a className="btn btn-primary full checkout-open-link" href={order.checkout_url} target="_blank" rel="noopener noreferrer">Open FamGateway checkout <ArrowUpRight size={16}/></a>{order.upi_intent&&<button type="button" className="btn btn-primary full checkout-upi-link" onClick={()=>{window.location.href=order.upi_intent;}} aria-label={`Pay ₹${order.payable_amount || '49.00'} using an installed UPI app`}>Pay with UPI app <ArrowUpRight size={16}/></button>}<small className="checkout-poll-status">{checking?'Checking payment status…':'Waiting for payment confirmation'}</small></>:paymentState==='expired'?<><b>Payment session expired</b><p>Generate a fresh QR to continue.</p><button className="btn btn-primary full" onClick={generateOrder} disabled={loading}>Generate new QR</button></>:<><div className="qr-placeholder"><div className="qr-placeholder-inner"><CreditCard size={32}/></div></div><b>{loading?'Preparing secure payment…':paymentState==='error'?'Payment setup needs attention':'Secure UPI checkout'}</b><p>{error || (!isLoggedIn?'Sign in to create your payment order.':'A secure payment QR will be generated for your account.')}</p>{isLoggedIn?<button className="btn btn-primary full" onClick={generateOrder} disabled={loading}>{loading?'Creating order…':'Try again'} <ArrowUpRight size={16}/></button>:<button className="btn btn-primary full" onClick={onLogin}>Login to continue <ArrowUpRight size={16}/></button>}</>}
      </div>
    </div>
    {confirmed&&<p className="checkout-note">Premium membership activated successfully.</p>}
    <p className="checkout-note">Need help? <a href="mailto:searchforclients.help@gmail.com">Contact support <ArrowUpRight size={13}/></a></p>
  </section>;
}

function TermsPage({onBack}) {
  const sections = [
    ['1. What is Search for Clients?','Search for Clients is a focused platform where editors can discover client requirements posted on the website. It helps editors find and review opportunities in one place. Search for Clients does not provide guaranteed clients or guarantee that any listed client is genuine or verified.'],
    ['2. No employment, agency or middleman relationship','Using this platform does not make you our employee, contractor, partner or agent. Search for Clients does not represent you in negotiations, does not act as an employer or recruitment agency, and is not a middleman between editors and clients. Editors contact clients and make their own arrangements directly.'],
    ['3. Plans, subscriptions and client requirements','Client requirements are available through two plans. The Free Plan provides a limited number of client requirements per month. The Premium Plan provides access to new client requirements added to the dashboard every day. Search for Clients charges a Premium subscription fee to provide access to a greater number of client requirements. The quality of client requirements and the information provided in listings are the same in both plans; Premium does not mean that clients are more genuine, verified or guaranteed.'],
    ['4. No guarantee of work or payment','We do not guarantee that a listing will lead to a reply, interview, project, client relationship, payment or any specific result. A client may not respond, may change the requirements, or may choose not to proceed. Opportunities may change or become unavailable at any time.'],
    ['5. Verify every opportunity independently','You are responsible for checking the identity, background, requirements and legitimacy of every client before sharing information, accepting work or entering into an agreement. Use your own judgment and take appropriate precautions.'],
    ['6. Client dealings, agreements and payments','Any discussion, negotiation, agreement, work arrangement or transaction with a client is directly between you and that client. Search for Clients is not responsible for anything a client does, including ghosting, blocking you, failing to reply, refusing or delaying payment, misleading statements, disputes or changes to project terms. We cannot guarantee recovery of money or resolution of a dispute.'],
    ['7. No commission','Search for Clients does not take any commission from your client payments. The commission charged by Search for Clients is 0%. We do not act as a middleman and do not participate in or manage agreements or payments between editors and clients.'],
    ['8. Client privacy','Search for Clients does not provide private or confidential personal information about clients. Listings may display source or contact details made available for the purpose of contacting the client, but users must respect privacy and must not misuse or redistribute information.'],
    ['9. Reporting suspicious listings','If a client behaves suspiciously, ghosts you, blocks you or does not pay you, you may report the relevant listing from your dashboard. Include a clear explanation and at least two screenshots of your chat as supporting evidence. Reports are subject to admin review and verification. A listing may be removed after the report is verified. Reporting a listing does not guarantee recovery of money or resolution of a dispute.'],
    ['10. User conduct and account security','You must provide accurate account information, keep your login details secure, and use the platform lawfully and respectfully. Do not misuse listings, submit knowingly false reports, impersonate others or attempt unauthorized access.'],
    ['11. Listings and platform availability','We may review, edit, suspend or remove listings and may update, pause or discontinue platform features. We aim to keep the service available but do not guarantee uninterrupted or error-free access.'],
    ['12. Limitation of responsibility','To the extent permitted by applicable law, Search for Clients is not liable for indirect or consequential loss, lost opportunities, lost income or disputes arising from dealings between users and clients. Nothing in these terms excludes any liability that cannot legally be excluded.'],
    ['13. Acceptance and updates','By creating an account or using the platform, you confirm that you have read and agree to these Terms & Conditions. We may update these terms from time to time. Continued use after an update means you accept the revised terms.']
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
      <div className="lead-disclaimer"><span aria-hidden="true">★</span> This is a client requirement post. It is not a guaranteed and verified client.</div>
      <div className="lead-actions">{onReport&&<button className="text-action" onClick={()=>onReport(lead)}><Flag size={14}/> Report for Scam</button>}{onDelete&&<button className="text-action danger" onClick={()=>onDelete(lead.id)}><Trash2 size={14}/> Delete</button>}</div>
    </article>;
  })}</div>;
}
