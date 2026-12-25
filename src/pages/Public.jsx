import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Store, Briefcase } from 'lucide-react';
import { postJson } from '../lib/api';
import { track, trackCustom } from '../lib/pixel';
import { Field, Btn, digits } from '../ui';

const roles = { salon: ['Salon', 'salon', Store, 'Register your salon and find skilled professionals'], worker: ['Job Seeker', 'worker', Briefcase, 'Find salon jobs and build your career'] };
const Center = ({ children }) => <div className="space-y-4">{children}</div>;

export function Register({ role, onDone, onBack }) {
  const [f, set] = useState({ name: '', phone: '', password: '', confirm: '', terms: false });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const bind = (k) => ({ value: f[k], error: errors[k], onChange: (e) => set({ ...f, [k]: k === 'phone' ? digits(e.target.value, 10) : e.target.value }) });
  const info = { user_type: role === 'salon' ? 'salon' : 'candidate' };
  async function submit(e) {
    e.preventDefault();
    trackCustom('RegisterButtonClick', info);
    const x = {};
    if (!f.name.trim()) x.name = 'Full name is required';
    if (f.phone.length !== 10) x.phone = 'Please enter exactly 10 digits';
    if (f.password.length < 8) x.password = 'Minimum 8 characters';
    if (f.confirm !== f.password) x.confirm = 'Passwords do not match';
    if (!f.terms) x.terms = 'Please accept the terms';
    setErrors(x); setError('');
    if (Object.keys(x).length) return;
    setBusy(true);
    try {
      const r = await postJson('/auth/register-salonmaster', { name: f.name.trim(), password: f.password, domain_type: role, whatsapp_number: f.phone });
      localStorage.clear();
      if (r.data?.userId) localStorage.setItem('userId', r.data.userId);
      const otp = r.otp || r.data?.otp;
      if (import.meta.env.DEV && otp) { console.log('DEV OTP', otp); toast(`DEV OTP: ${otp}`); }
      track('Lead', info);
      onDone(f.phone);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <Center>
      <p className="text-sm"><span className="rounded-full bg-card px-3 py-1 font-semibold text-deep">Registering as: {roles[role][0]}</span> <button type="button" onClick={() => { trackCustom('ChangeRoleClick', info); onBack(); }} className="ml-2 underline">Change role</button></p>
      <div><h1 className="text-2xl font-bold">Register to Continue</h1><p className="text-muted">Create your account to start your onboarding</p></div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">{error}</p>}
      <form onSubmit={submit} className="space-y-3" noValidate>
        <Field label="Full Name" autoComplete="name" {...bind('name')} />
        <Field label="WhatsApp Number" inputMode="numeric" {...bind('phone')} />
        <Field label="Password" type="password" autoComplete="new-password" {...bind('password')} />
        <Field label="Confirm Password" type="password" autoComplete="new-password" {...bind('confirm')} />
        <label className="flex gap-2 text-sm"><input type="checkbox" className="accent-brand" checked={f.terms} onChange={(e) => set({ ...f, terms: e.target.checked })} />I agree to Terms & Privacy Policy</label>
        {errors.terms && <p className="text-xs text-red-600">{errors.terms}</p>}
        <div className="grid"><Btn busy={busy} busyText="Creating your account...">Register</Btn></div>
      </form>
      <p className="text-center text-sm">Already have an account? <a className="font-semibold text-deep" href="https://thesalonmaster.com/" target="_blank" rel="noopener noreferrer" onClick={() => trackCustom('LoginClick', info)}>Login</a></p>
    </Center>
  );
}

export function Verify({ phone, onDone, onBack }) {
  const [otp, setOtp] = useState(['', '', '', '']);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(30);
  const boxes = useRef([]);
  useEffect(() => { if (wait > 0) { const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); } }, [wait]);
  function type(i, raw) {
    const d = digits(raw, 4);
    const next = [...otp];
    if (!d) next[i] = '';
    else (d.length > 1 && d[0] === otp[i] && d.length === 2 ? d[1] : d).split('').forEach((c, j) => { if (i + j < 4) next[i + j] = c; });
    setOtp(next);
    if (d) boxes.current[Math.min(i + (d.length > 2 ? d.length : 1), 3)].focus();
  }
  async function verify(e) {
    e.preventDefault();
    trackCustom('VerifyButtonClick');
    if (otp.join('').length !== 4) return toast.error('4-digit OTP daalein');
    setBusy(true);
    try {
      const { data } = await postJson('/auth/verify-otp-salonmaster', { whatsapp_number: phone, otp: otp.join(''), deviceToken: '' });
      const type_ = data.user.domain_type;
      Object.entries({ token: data.accessToken, userId: data.user.id, userType: type_, isLoggedIn: 'true', userName: data.user.name || '', phone: phone }).forEach(([k, v]) => localStorage.setItem(k, v));
      track('CompleteRegistration', { user_type: type_ === 'salon' ? 'salon' : 'candidate' });
      onDone();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  }
  async function resend() {
    trackCustom('ResendOtpClick');
    setWait(30);
    try { await postJson('/auth/resend-otp-salonmaster', { whatsapp_number: phone }); toast.success('OTP dobara bhej diya'); }
    catch (err) { toast.error(err.message); setWait(0); }
  }
  return (
    <Center>
      <h1 className="text-2xl font-bold">Verify Your WhatsApp Number</h1>
      <p className="text-muted">OTP sent to +91 ••••••{phone.slice(-4)} <button type="button" className="underline" onClick={() => { trackCustom('ChangeNumberClick'); onBack(); }}>Change</button></p>
      <form onSubmit={verify} className="space-y-4">
        <div className="flex justify-center gap-3">{otp.map((v, i) => <input key={i} ref={(el) => (boxes.current[i] = el)} aria-label={`OTP digit ${i + 1}`} inputMode="numeric" autoComplete={i ? 'off' : 'one-time-code'} autoFocus={!i} value={v} className="inp !w-14 text-center text-2xl"
          onChange={(e) => type(i, e.target.value)} onFocus={(e) => e.target.select()} onPaste={(e) => { e.preventDefault(); type(0, e.clipboardData.getData('text')); }}
          onKeyDown={(e) => e.key === 'Backspace' && !v && i && boxes.current[i - 1].focus()} />)}</div>
        <div className="grid"><Btn busy={busy} busyText="Verifying...">Verify</Btn></div>
      </form>
      <button className="w-full text-sm text-deep disabled:text-muted" disabled={wait > 0} onClick={resend}>{wait > 0 ? `Resend OTP in ${wait}s` : 'Resend OTP'}</button>
    </Center>
  );
}