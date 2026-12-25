import { Sparkles, CheckCircle2 } from 'lucide-react';
import Panel, { APP, SITE } from './Panel';
import { trackCustom } from './lib/pixel';

const Sec = ({ title, children }) => <section className="space-y-4"><h2 className="text-3xl font-bold text-deep">{title}</h2>{children}</section>;
const link = { target: '_blank', rel: 'noopener noreferrer' };
export default function Home() {
  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-6 md:grid-cols-[55fr_45fr]">
      <div className="min-w-0 space-y-14">
        <header className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand via-deep to-[#5c002d] p-7 text-white md:p-12">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full border-[24px] border-white/15" />
          <Sparkles className="mb-4" size={36} />
          <h1 className="text-5xl font-extrabold lg:text-7xl">SalonMaster</h1>
          <p className="mt-3 font-head text-xl font-bold">India's #1 Salon & Beauty Professional Platform</p>
          <p className="mt-3">SalonMaster connects salons with skilled beauty professionals and job seekers. Post jobs, find talent, grow your salon business, all in one place.</p>
          <a href="#join" className="mt-6 inline-block rounded-2xl bg-white px-6 py-3 font-bold text-deep shadow-lg" onClick={() => trackCustom('JoinNowClick', { location: 'home_header' })}>Join now</a>
        </header>
        <div className="grid grid-cols-3 gap-3">{[['10,000+', 'Professionals'], ['5,000+', 'Salons'], ['50+', 'Cities']].map(([n, l]) => <div key={l} className="rounded-2xl border-2 border-brand/30 bg-card p-4 text-center"><b className="block font-head text-2xl text-deep">{n}</b><span className="text-sm">{l}</span></div>)}</div>
        <Sec title="Beauty services, skilled hands"><div className="grid grid-cols-2 gap-4">{[['hair', 'Hair styling'], ['makeup', 'Bridal makeup'], ['nails', 'Nail art'], ['spa', 'Spa and skin care']].map(([i, t]) => <figure key={i} className="overflow-hidden rounded-[20px] bg-white shadow-lg shadow-brand/20 transition hover:scale-[1.03]"><img src={`/images/${i}.svg`} alt={t} className="w-full" /><figcaption className="p-3 text-center font-head font-bold">{t}</figcaption></figure>)}</div></Sec>
        <Sec title="How it works"><ol className="space-y-3">{['Choose Salon or Job Seeker', 'Register with your WhatsApp number and verify the OTP', 'Complete your profile', 'Continue on the SalonMaster app or website'].map((t, i) => <li key={t} className="box flex items-center gap-4 !p-4"><b className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-deep text-white">{i + 1}</b>{t}</li>)}</ol></Sec>
        <Sec title="Why SalonMaster"><ul className="box space-y-3">{['Find verified salon jobs near you', 'Hire skilled beauticians, hairstylists & therapists', 'Build your professional profile & portfolio', 'Connect with top salons across India', 'Manage your salon team effortlessly'].map((t) => <li key={t} className="flex gap-2"><CheckCircle2 className="shrink-0 text-brand" />{t}</li>)}</ul></Sec>
        <Sec title="Take SalonMaster with you"><div className="flex flex-wrap gap-3"><a className="btn" href={APP} {...link} onClick={() => trackCustom('AppDownloadClick', { location: 'home_section' })}>Get the Android app</a><a className="btn2 bg-white" href={SITE} {...link} onClick={() => trackCustom('WebsiteClick', { location: 'home_section' })}>Visit website</a></div></Sec>
      </div>
      <Panel />
    </div>
  );
}