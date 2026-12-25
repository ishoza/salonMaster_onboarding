import { useEffect, useState } from 'react';
import { LogOut, Pencil, BadgeCheck } from 'lucide-react';
import { Store, Briefcase } from 'lucide-react';
import { getJson, fileUrl } from './lib/api';
import { trackCustom } from './lib/pixel';
import { Register, Verify } from './pages/Public';
import Salon, { parseAddress } from './pages/Salon';
import Candidate from './pages/Candidate';

const read = (s, k) => { try { return JSON.parse(s.getItem(k)); } catch { return null; } };
const start = () => localStorage.getItem('token') ? (read(localStorage, 'profile') ? 'view' : 'form') : read(sessionStorage, 'pending') ? 'otp' : 'role';
export const APP = 'https://play.google.com/store/apps/details?id=com.aashindia.salonmasterx';
export const SITE = 'https://thesalonmaster.com/';

function View({ salon, onEdit }) {
  const [p, setP] = useState(() => read(localStorage, 'profile') || {});
  useEffect(() => {
    getJson(salon ? '/salon' : '/candidate').then((r) => { const c = Array.isArray(r.data) ? r.data[0] : r.data?.candidate || r.data; if (c?.name || c?.brand_name || c?.salon_name) setP((old) => ({ ...old, ...c })); }).catch(() => {});
  }, [salon]);
  const a = parseAddress(p.address);
  const pic = fileUrl([p.image_path, p.profile_image_url, p.profile_image, p.profileImage, p.image].find((x) => typeof x === 'string' && x));
  const name = salon ? p.brand_name : p.name;
  const info = { user_type: salon ? 'salon' : 'candidate', location: 'profile_view' };
  const rows = salon
    ? [['Owner', p.salon_name], ['Since', p.year_of_start], ['Contact', p.contact_number], ['WhatsApp', p.whatsapp_number], ['Address', p.location], ['City', [a.city, a.state].filter(Boolean).join(', ')], ['Shop area (sq ft)', p.shop_area], ['Staff', ['female_employees_count', 'male_employees_count', 'managers_count'].reduce((n, k) => n + (Number(p[k]) || 0), 0)], ['Instagram', p.instagram_link]]
    : [['Contact', p.contact_no], ['Gender', p.gender], ['Date of birth', String(p.date_of_birth || '').slice(0, 10)], ['City', [a.city, a.state].filter(Boolean).join(', ')], ['Skills', p.skills?.length && `${p.skills.length} selected`], ['Preferred states', p.preferred_locations?.join(', ')], ['Education', p.education?.map((e) => e.degree).join(', ')]];
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-brand to-deep p-5 text-center text-white">
        {pic ? <img src={pic} alt="" className="mx-auto h-20 w-20 rounded-full object-cover ring-4 ring-white/50" /> : <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-white text-3xl font-bold text-deep">{(name || 'S')[0].toUpperCase()}</div>}
        <h2 className="mt-2 text-2xl font-bold">{name}</h2>
        <p className="flex justify-center gap-1 text-sm"><BadgeCheck size={18} />{salon ? 'Salon profile saved' : 'Profile complete'}</p>
      </div>
      <dl className="space-y-2 text-sm">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-card pb-2"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}</dl>
      <button className="btn2 flex w-full items-center justify-center gap-2" onClick={() => { trackCustom('EditProfileClick', info); onEdit(); }}><Pencil size={16} />Edit profile</button>
      <a className="btn w-full" href={SITE} target="_blank" rel="noopener noreferrer" onClick={() => trackCustom('WebsiteClick', info)}>Continue on website</a>
      <a className="btn w-full" href={APP} target="_blank" rel="noopener noreferrer" onClick={() => trackCustom('AppDownloadClick', info)}>Get the Android app</a>
    </div>
  );
}

export default function Panel() {
  const [stage, setStage] = useState(start);
  const [pending, setPending] = useState(() => read(sessionStorage, 'pending') || {});
  const logged = !!localStorage.getItem('token');
  const salon = localStorage.getItem('userType') === 'salon';
  const reset = () => { localStorage.clear(); sessionStorage.clear(); setPending({}); setStage('role'); };
  return (
    <aside id="join" className="box order-first max-h-none scroll-mt-4 self-start overflow-y-auto border-2 !shadow-2xl md:sticky md:top-4 md:order-last md:max-h-[calc(100vh-2rem)]">
      {logged && <button className="mb-3 ml-auto flex items-center gap-1 text-sm font-semibold text-deep" onClick={() => { trackCustom('LogoutClick', { user_type: salon ? 'salon' : 'candidate' }); reset(); }}><LogOut size={16} />Logout</button>}
      {stage === 'role' && <div className="space-y-4"><h2 className="text-3xl font-bold">Get Started</h2><p className="text-muted">Choose how you want to continue</p>
        {[['salon', 'Salon', Store, 'Register your salon and find skilled professionals'], ['worker', 'Job Seeker', Briefcase, 'Find salon jobs and build your career']].map(([role, t, I, d]) => (
          <button key={role} onClick={() => { trackCustom(role === 'salon' ? 'SalonButtonClick' : 'CandidateButtonClick'); setPending({ role }); setStage('register'); }} className="flex w-full items-center gap-4 rounded-[20px] border-2 border-brand/50 p-5 text-left transition hover:scale-[1.02] hover:bg-gradient-to-r hover:from-brand hover:to-deep hover:text-white">
            <I size={34} className="shrink-0" /><span><b className="block font-head text-lg">{t}</b><span className="text-sm">{d}</span></span></button>))}</div>}
      {stage === 'register' && <Register role={pending.role} onBack={() => setStage('role')} onDone={(phone) => { const n = { ...pending, phone }; sessionStorage.setItem('pending', JSON.stringify(n)); setPending(n); setStage('otp'); }} />}
      {stage === 'otp' && <Verify phone={pending.phone} onBack={reset} onDone={() => { sessionStorage.clear(); setStage('form'); }} />}
      {stage === 'form' && (salon ? <Salon onDone={() => setStage('view')} /> : <Candidate onDone={() => setStage('view')} />)}
      {stage === 'view' && <View salon={salon} onEdit={() => setStage('form')} />}
    </aside>
  );
}