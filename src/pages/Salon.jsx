import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import { getJson, postMultipart, fileUrl } from '../lib/api';
import { track, trackCustom } from '../lib/pixel';
import { Field, Btn, Photo, Location, Steps, Retry, digits } from '../ui';

// Field names match Flutter SalonEditPage. Note: "salon_name" holds the OWNER name.
const keys = ['identification_number', 'brand_name', 'salon_name', 'year_of_start', 'contact_number', 'whatsapp_number', 'company_name', 'registered_address', 'gst_number', 'pan_number', 'instagram_link', 'facebook_link', 'youtube_link', 'shop_area', 'female_employees_count', 'male_employees_count', 'managers_count', 'payment_credit', 'location'];
const flags = [['requires_employee_recruitment', 'Employee Recruitment'], ['requires_product_training', 'Product Training'], ['requires_product_order', 'Product Order']];
const numeric = { contact_number: 10, whatsapp_number: 10, shop_area: 8, female_employees_count: 4, male_employees_count: 4, managers_count: 4, payment_credit: 9 };
const stepNames = ['Basic', 'Address', 'Company', 'Staff', 'Needs'];
const steps = [
  [['identification_number', 'Identification Number'], ['brand_name', 'Brand Name'], ['salon_name', 'Owner Name'], ['year_of_start', 'Year of Start'], ['contact_number', 'Contact Number'], ['whatsapp_number', 'WhatsApp Number']],
  [['location', 'Complete Address']],
  [['company_name', 'Company Name (optional)'], ['registered_address', 'Registered Address (optional)'], ['gst_number', 'GST Number (optional)'], ['pan_number', 'PAN Number (optional)'], ['instagram_link', 'Instagram Link (optional)'], ['facebook_link', 'Facebook Link (optional)'], ['youtube_link', 'YouTube Link (optional)']],
  [['shop_area', 'Shop Area (sq ft)'], ['female_employees_count', 'Female Employees Count'], ['male_employees_count', 'Male Employees Count'], ['managers_count', 'Managers Count'], ['payment_credit', 'Payment Credit (optional)']],
  [],
];
const years = Array.from({ length: new Date().getFullYear() - 1899 }, (_, i) => String(new Date().getFullYear() - i));
export const parseAddress = (a) => { try { return (typeof a === 'string' ? JSON.parse(a) : a) || {}; } catch { return {}; } };

export default function Salon({ onDone }) {
  const [f, set] = useState(() => ({ ...Object.fromEntries(keys.map((k) => [k, ''])), salon_name: localStorage.getItem('userName') || '', contact_number: localStorage.getItem('phone') || '', whatsapp_number: localStorage.getItem('phone') || '' }));
  const [yes, setYes] = useState({});
  const [address, setAddress] = useState({});
  const [image, setImage] = useState(null);
  const [current, setCurrent] = useState('');
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [load, setLoad] = useState({ loading: true, error: '', editing: false });

  function preload() {
    setLoad({ loading: true, error: '', editing: false });
    getJson('/salon').then(async (r) => {
      const d = r.data || r;
      const found = !!(d.brand_name || d.salon_name);
      if (found) {
        set((s) => Object.fromEntries(keys.map((k) => [k, String(d[k] ?? s[k])])));
        setYes(Object.fromEntries(flags.map(([k]) => [k, String(d[k]) === 'true'])));
        const { pincode = '', ...a } = parseAddress(d.address);
        // Older records may have only names, so look up the missing ids.
        let parent = '';
        for (const key of ['country', 'state', 'city']) {
          if (!a[key + 'Id'] && a[key]) {
            const clean = (s) => String(s).replace(/[^\w\s]/g, '').trim();
            const list = await getJson('/locationdata' + parent).then((x) => x.data || []).catch(() => []);
            const hit = list.find((i) => clean(i.name) === clean(a[key]));
            if (hit) a[key + 'Id'] = String(hit.id);
          }
          parent = key === 'country' ? `?countryId=${a.countryId}` : `?stateId=${a.stateId}`;
        }
        setAddress({ ...a, pincode: String(pincode) });
        setCurrent(fileUrl(d.image_path || d.profile_image_url || d.profile_image));
      }
      setLoad({ loading: false, error: '', editing: found });
    }).catch((e) => setLoad({ loading: false, error: e.status === 404 ? '' : e.message, editing: false }));
  }
  useEffect(preload, []);

  const put = (k, v) => set((s) => ({ ...s, [k]: v }));
  async function next(e) {
    e.preventDefault();
    const info = { user_type: 'salon', step: step + 1, step_name: stepNames[step], mode: load.editing ? 'edit' : 'new' };
    trackCustom(step < 4 ? 'SalonNextClick' : 'SalonSubmitClick', info);
    const x = {};
    steps[step].forEach(([k, label]) => { if (!label.includes('optional') && !String(f[k]).trim()) x[k] = 'Required'; });
    if (step === 0) ['contact_number', 'whatsapp_number'].forEach((k) => { if (f[k].length !== 10) x[k] = 'Please enter exactly 10 digits'; });
    if (step === 1) {
      ['country', 'state', 'city'].forEach((k) => { if (!address[k + 'Id']) x[k] = 'Required'; });
      if ((address.pincode || '').length !== 6) x.pincode = '6 digits required';
    }
    setErrors(x);
    if (Object.keys(x).length) return;
    trackCustom('SalonStepComplete', info);
    if (step < 4) return setStep(step + 1);
    setBusy(true);
    const payload = { ...f, address, ...Object.fromEntries(flags.map(([k]) => [k, !!yes[k]])) };
    try {
      const r = await postMultipart('/salon', payload, [['profile', image]]);
      localStorage.setItem('profile', JSON.stringify(payload));
      if (load.editing) trackCustom('SalonProfileUpdated', { user_type: 'salon' });
      else {
        trackCustom('SalonProfileComplete', { user_type: 'salon' });
        track('SubmitApplication', { user_type: 'salon' });
      }
      toast.success(r.message || 'Salon details saved');
      onDone();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  }

  if (load.loading) return <div className="grid place-items-center py-16"><Loader2 className="animate-spin text-brand" size={40} /></div>;
  if (load.error) return <Retry error={load.error} retry={preload} />;
  const total = ['female_employees_count', 'male_employees_count', 'managers_count'].reduce((n, k) => n + (Number(f[k]) || 0), 0);
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">{load.editing ? 'Edit Salon' : 'Register as Salon'}</h1>
      <Steps labels={stepNames} step={step} />
      <form onSubmit={next} className="space-y-4" noValidate>
        {step === 0 && <>{current && !image && <img src={current} alt="Salon" className="h-24 w-24 rounded-2xl object-cover" />}<Photo label="Salon photo" file={image} onChange={setImage} /></>}
        {step === 1 && <><Location value={address} onChange={setAddress} errors={errors} /><Field label="Pincode" inputMode="numeric" error={errors.pincode} value={address.pincode || ''} onChange={(e) => { const v = digits(e.target.value, 6); setAddress((a) => ({ ...a, pincode: v })); }} /></>}
        {steps[step].map(([k, label]) => <Field key={k} label={label} error={errors[k]} value={f[k]} {...(k === 'year_of_start' && { options: years })} {...(numeric[k] && { inputMode: 'numeric' })}
          onChange={(e) => put(k, numeric[k] ? digits(e.target.value, numeric[k]) : e.target.value)} />)}
        {step === 3 && <p className="rounded-xl bg-card p-3 font-semibold">Total Employees: {total}</p>}
        {step === 4 && flags.map(([k, label]) => <fieldset key={k} className="flex items-center justify-between rounded-xl bg-soft p-3"><legend className="sr-only">{label}</legend><span className="font-semibold">{label}</span>
          <span className="flex gap-3">{[true, false].map((v) => <label key={String(v)} className="flex gap-1"><input type="radio" name={k} className="accent-brand" checked={!!yes[k] === v} onChange={() => setYes((s) => ({ ...s, [k]: v }))} />{v ? 'Yes' : 'No'}</label>)}</span></fieldset>)}
        <div className="flex justify-between">{step ? <button type="button" className="btn2" onClick={() => { trackCustom('SalonBackClick', { step: step + 1, step_name: stepNames[step] }); setErrors({}); setStep(step - 1); }}>Back</button> : <span />}<Btn busy={busy}>{step < 4 ? 'Next' : load.editing ? 'Update Salon' : 'Register Salon'}</Btn></div>
      </form>
    </div>
  );
}