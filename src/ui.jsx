import { useEffect, useRef, useState } from 'react';
import { Loader2, Instagram, Facebook, Linkedin, Scissors, Check } from 'lucide-react';
import { getJson, listOf } from './lib/api';

export const Field = ({ label, error, options, area, ...p }) => (
  <label className="block text-sm font-medium">{label}
    {options ? <select className="inp" {...p}><option value="">Select</option>{options.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{t}</option>; })}</select>
      : area ? <textarea className="inp" rows="3" {...p} /> : <input className="inp" {...p} />}
    {error && <span role="alert" className="text-xs text-red-600">{error}</span>}
  </label>
);
export const digits = (v, n) => v.replace(/\D/g, '').slice(0, n);
export const Btn = ({ busy, children, busyText = 'Saving...', ...p }) => (
  <button className="btn" disabled={busy} {...p}>{busy ? <><Loader2 className="animate-spin" size={18} />{busyText}</> : children}</button>
);
export const Chips = ({ items, value, onChange, max = 99 }) => (
  <div className="flex flex-wrap gap-2">{items.map(([id, name]) => {
    const on = value.includes(id);
    return <button type="button" key={id} aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== id) : value.length < max ? [...value, id] : value)}
      className={`rounded-full border px-3 py-1.5 text-sm ${on ? 'border-brand bg-brand font-semibold text-white' : 'border-brand/30 bg-white'}`}>{name}</button>;
  })}</div>
);
export function Photo({ label, file, onChange }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { if (!file) return setUrl(''); const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u); }, [file]);
  return <div><Field label={label} type="file" accept="image/*" error={error} onChange={(e) => {
    const f = e.target.files[0];
    if (f && (f.size > 5 * 1024 * 1024 || !f.type.startsWith('image/'))) { setError('Sirf image, max 5MB'); e.target.value = ''; return; }
    setError(''); onChange(f || null);
  }} />{url && <img src={url} alt={label} className="mt-2 h-24 w-24 rounded-2xl object-cover" />}</div>;
}
function useList(path) {
  const [s, set] = useState({ items: [], loading: false, error: '' });
  const [n, retry] = useState(0);
  useEffect(() => {
    let live = true;
    set({ items: [], loading: !!path, error: '' });
    if (path) getJson(path).then((r) => live && set({ items: listOf(r), loading: false, error: '' })).catch((e) => live && set({ items: [], loading: false, error: e.message }));
    return () => { live = false; };
  }, [path, n]);
  return { ...s, retry: () => retry(n + 1) };
}
export const Retry = ({ error, retry }) => error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error} <button type="button" className="font-bold underline" onClick={retry}>Retry</button></p> : null;

export function Location({ value, onChange, errors = {} }) {
  const countries = useList('/locationdata');
  const states = useList(value.countryId && `/locationdata?countryId=${value.countryId}`);
  const cities = useList(value.stateId && `/locationdata?stateId=${value.stateId}`);
  return [['country', countries, {}], ['state', states, { city: '', cityId: '' }], ['city', cities, {}]].map(([key, list, reset]) => (
    <div key={key}>
      <Field label={key[0].toUpperCase() + key.slice(1) + (list.loading ? ' (loading...)' : '')} error={errors[key]} value={value[key + 'Id'] || ''} disabled={!list.items.length}
        options={list.items.map((i) => [String(i.id ?? i._id), i.name])}
        onChange={(e) => onChange({ ...value, ...(key === 'country' && { state: '', stateId: '', city: '', cityId: '' }), ...reset, [key + 'Id']: e.target.value, [key]: e.target.value ? e.target.selectedOptions[0].text : '' })} />
      <Retry {...list} />
    </div>
  ));
}
export const Steps = ({ labels, step, off = [] }) => {
  const ref = useRef(null);
  useEffect(() => { if (step) ref.current.scrollIntoView({ block: 'nearest' }); }, [step]);
  return <ol ref={ref} className="mb-6 flex gap-2">{labels.map((l, i) => (
    <li key={l} className={`flex-1 text-center text-xs ${off.includes(i) ? 'opacity-40' : ''}`}>
      <div className={`mb-1 h-2 rounded-full ${i <= step ? 'bg-gradient-to-r from-brand to-deep' : 'bg-card'}`} />{i < step && !off.includes(i) && <Check size={12} className="mr-1 inline" />}{l}
    </li>))}</ol>;
};
const ext = { target: '_blank', rel: 'noopener noreferrer' };
export const Footer = () => (
  <footer className="mt-12 bg-gradient-to-r from-brand to-deep px-6 py-8 text-white">
    <div className="mx-auto flex max-w-6xl flex-col gap-4 md:flex-row md:justify-between">
      <div><p className="flex items-center gap-2 font-head text-xl font-bold"><Scissors />SalonMaster</p><p className="text-sm">Beauty talent aur salons, ek jagah.</p></div>
      <div className="flex flex-col gap-1 underline"><a {...ext} href="https://thesalonmaster.com/">Website</a><a {...ext} href="https://play.google.com/store/apps/details?id=com.aashindia.salonmasterx">Android App</a></div>
      <div className="flex gap-4">{[['Instagram', Instagram, 'https://instagram.com'], ['Facebook', Facebook, 'https://facebook.com'], ['LinkedIn', Linkedin, 'https://linkedin.com']].map(([n, I, h]) => <a key={n} aria-label={n} href={h} {...ext}><I /></a>)}</div>
    </div>
    <p className="mt-6 text-center text-sm">© 2026 SalonMaster. All rights reserved.</p>
  </footer>
);
