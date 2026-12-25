import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { getJson, postJson, postMultipart, listOf } from '../lib/api';
import { track, trackCustom } from '../lib/pixel';
import { Field, Btn, Chips, Photo, Location, Steps, Retry, digits } from '../ui';

const states = 'Andhra Pradesh,Arunachal Pradesh,Assam,Bihar,Chhattisgarh,Goa,Gujarat,Haryana,Himachal Pradesh,Jharkhand,Karnataka,Kerala,Madhya Pradesh,Maharashtra,Manipur,Meghalaya,Mizoram,Nagaland,Odisha,Punjab,Rajasthan,Sikkim,Tamil Nadu,Telangana,Tripura,Uttar Pradesh,Uttarakhand,West Bengal,Andaman and Nicobar Islands,Chandigarh,Dadra and Nagar Haveli and Daman and Diu,Delhi,Jammu and Kashmir,Ladakh,Lakshadweep,Puducherry'.split(',');
const years = Array.from({ length: 60 }, (_, i) => new Date().getFullYear() + 1 - i);
const day = (d) => (d ? String(d).slice(0, 10) : '');
const blank = { name: localStorage.getItem('userName') || '', date_of_birth: '', gender: '', contact_no: localStorage.getItem('phone') || '', pincode: '', looking: '', looking_job_location: '', available: '', immediate: false, joining_date: '', id_type: '', id_number: '', min: '', max: '', preferred_locations: [], skills: [], education: [], certificates: [], portfolio_links: [] };
const stepNames = ['Basic', 'Skills', 'ID & Edu', 'Docs', 'Portfolio'];


function Skills({ value, onChange }) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [s, set] = useState({
    items: [],
    loading: true,
    error: '',
    more: false
  });
  const [n, retry] = useState(0);

  // Skill ID -> Skill Name mapping
  const [skillMap, setSkillMap] = useState({});

  useEffect(() => {
    let live = true;

    set((x) => ({ ...x, loading: true, error: '' }));

    const t = setTimeout(() => {
      getJson(
        `/skill?search=${encodeURIComponent(q)}&page=${page}&limit=20`
      )
        .then((r) => {
          if (!live) return;

          const got = listOf(r)
            .map((k) => {
              const id = String(k.id ?? k._id ?? '');
              const name = k.skillName || k.skill_name || k.name || '';

              return id && name ? [id, name] : null;
            })
            .filter(Boolean);

          // Save ID -> Name mapping
          setSkillMap((old) => ({
            ...old,
            ...Object.fromEntries(got)
          }));

          set((x) => ({
            items: page === 1
              ? got
              : [
                  ...x.items.filter(
                    ([id]) => !got.some(([newId]) => newId === id)
                  ),
                  ...got
                ],
            loading: false,
            error: '',
            more: got.length === 20
          }));
        })
        .catch((e) => {
          if (live) {
            set((x) => ({
              ...x,
              loading: false,
              error: e.message
            }));
          }
        });
    }, 300);

    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, page, n]);

  // Selected IDs ko names mein convert karo
  const selectedItems = value.map((id) => {
    const key = String(
      typeof id === 'object' ? id._id ?? id.id : id
    );

    return [
      key,
      skillMap[key] || 'Loading skill...'
    ];
  });

  // Available + previously selected skills
  const items = [
    ...selectedItems.filter(
      ([id]) => !s.items.some(([itemId]) => itemId === id)
    ),
    ...s.items
  ];

  return (
    <div className="space-y-2">

      <Field
        label="Skills"
        placeholder="Search skills"
        value={q}
        onKeyDown={(e) =>
          e.key === 'Enter' && e.preventDefault()
        }
        onChange={(e) => {
          setQ(e.target.value);
          setPage(1);
        }}
      />

      <Chips
        items={items}
        value={value.map(String)}
        onChange={onChange}
      />

      {s.loading && (
        <Loader2 className="animate-spin text-brand" />
      )}

      <Retry
        error={s.error}
        retry={() => retry((x) => x + 1)}
      />

      {s.more && !s.loading && (
        <button
          type="button"
          className="text-sm underline"
          onClick={() => setPage((p) => p + 1)}
        >
          Load more
        </button>
      )}

    </div>
  );
}


function Rows({ title, rows, max, fields, onChange }) {
  return <div className="space-y-3"><h3 className="font-bold">{title} (max {max})</h3>
    {rows.map((row, i) => <div key={i} className="grid gap-2 rounded-2xl bg-soft p-3 ">
      {fields.map(([k, label, extra]) => <Field key={k} label={label} {...extra} value={row[k] || ''} onChange={(e) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: e.target.value } : r)))} />)}
      <button type="button" className="flex items-center gap-1 text-sm text-red-600" onClick={() => onChange(rows.filter((_, j) => j !== i))}><Trash2 size={14} />Remove</button></div>)}
    {rows.length < max && <button type="button" className="btn2 flex items-center gap-1" onClick={() => onChange([...rows, {}])}><Plus size={16} />Add</button>}</div>;
}

const Radio = ({ legend, options, value, onChange, error }) => <fieldset><legend className="text-sm font-medium">{legend}</legend><div className="flex flex-wrap gap-4">{options.map(([v, t]) => <label key={v} className="flex gap-1"><input type="radio" className="accent-brand" checked={value === v} onChange={() => onChange(v)} />{t}</label>)}</div>{error && <p className="text-xs text-red-600">{error}</p>}</fieldset>;

export default function Candidate({ onDone }) {
  const [f, set] = useState(() => ({ ...blank, name: localStorage.getItem('userName') || '', contact_no: localStorage.getItem('phone') || '' }));
  const [address, setAddress] = useState({});
  const [files, setFiles] = useState({});
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [load, setLoad] = useState({ loading: true, error: '', editing: false });
  const put = (k, v) => set((s) => ({ ...s, [k]: v }));
  const bind = (k, n) => ({ value: f[k], error: errors[k], onChange: (e) => put(k, n ? digits(e.target.value, n) : e.target.value) });

  function preload() {
    setLoad({ loading: true, error: '', editing: false });
    getJson('/candidate').then((r) => {
      const c = Array.isArray(r.data) ? r.data[0] : r.data?.candidate || r.data;
      if (c?.name) {
        const loc = { india: 'india', outside_india: 'outside_india', both: 'both' }[c.looking_job_location] || '';
        const { pincode = '', ...a } = c.address || {};
        setAddress(a);
        set({ ...blank, name: c.name, date_of_birth: day(c.date_of_birth), gender: c.gender || '', contact_no: c.contact_no || blank.contact_no, pincode: String(pincode), looking: loc ? 'yes' : 'no', looking_job_location: loc,
          available: c.available_for_join ? 'yes' : 'no', immediate: !!c.available_for_join && !c.joining_date, joining_date: day(c.joining_date), id_type: c.id_type || '', id_number: c.id_detail?.number || '',
          min: c.expected_salary?.min ?? '', max: c.expected_salary?.max ?? '', preferred_locations: c.preferred_locations || [], skills: (c.skills || []).map((s) => s?._id || s?.id || s),
          education: c.education || [], certificates: (c.certificates || []).map((x) => ({ ...x, date: x.year ? `${x.year}-01-01` : '' })), portfolio_links: c.portfolio_links || [] });
      }
      setLoad({ loading: false, error: '', editing: !!c?.name });
    }).catch((e) => setLoad({ loading: false, error: e.status === 404 ? '' : e.message, editing: false }));
  }
  useEffect(preload, []);

  const india = f.looking === 'yes' && ['india', 'both'].includes(f.looking_job_location);
  const last = india ? 4 : 1;

  function validate() {
    const x = {};
    const need = (k, v) => { if (!v) x[k] = 'Required'; };
    if (step === 0) {
      need('name', f.name.trim()); need('date_of_birth', f.date_of_birth); need('gender', f.gender);
      if (f.contact_no.length !== 10) x.contact_no = 'Please enter exactly 10 digits';
      if (f.pincode && f.pincode.length !== 6) x.pincode = '6 digits required';
    }
    if (step === 1) { need('looking', f.looking); if (f.looking === 'yes') need('looking_job_location', f.looking_job_location); }
    if (step === 3 && f.min && f.max && Number(f.min) > Number(f.max)) x.max = 'Max, min se bada hona chahiye';
    setErrors(x);
    return !Object.keys(x).length;
  }

  async function next(e) {
    e.preventDefault();
    const info = { user_type: 'candidate', step: step + 1, step_name: stepNames[step], mode: load.editing ? 'edit' : 'new' };
    trackCustom(step < last ? 'CandidateNextClick' : 'CandidateSubmitClick', info);
    if (!validate()) return;
    trackCustom('CandidateStepComplete', info);
    if (step < last) return setStep(step + 1);
    setBusy(true);
    const available = f.available === 'yes';
    const payload = {
      user_id: localStorage.getItem('userId'), name: f.name.trim(), date_of_birth: f.date_of_birth, gender: f.gender,
      pan_no: f.id_type === 'PAN' && f.id_number ? f.id_number : 'NOT_PROVIDED', contact_no: f.contact_no, id_type: f.id_type, id_detail: { number: f.id_number },
      location: address.city || '', looking_job_location: f.looking === 'yes' ? f.looking_job_location : '',
      joining_date: available && !f.immediate ? f.joining_date : '', available_for_join: available,
      address: { countryId: '', stateId: '', cityId: '', country: '', state: '', city: '', ...address, pincode: f.pincode },
      expected_salary: { min: parseInt(f.min) || 0, max: parseInt(f.max) || 0 }, preferred_locations: f.preferred_locations,
      education: f.education.filter((x) => x.degree).map(({ degree, institution = '', year, grade = '' }) => ({ degree, institution, year: parseInt(year) || 0, grade })),
      certificates: f.certificates.filter((x) => x.name).map(({ name, issuer = '', date }) => ({ name, issuer, year: parseInt(date) || 0 })),
      skills: f.skills, portfolio_links: f.portfolio_links.filter((x) => x.url).map(({ platform = 'Other', url }) => ({ platform, url })),
    };
    const list = Object.entries(files).filter(([, v]) => v);
    try {
      await (list.length ? postMultipart('/candidate/', payload, list) : postJson('/candidate/', payload));
      if (load.editing) trackCustom('CandidateProfileUpdated', { user_type: 'candidate' });
      else {
        trackCustom('CandidateProfileComplete', { user_type: 'candidate' });
        track('SubmitApplication', { user_type: 'candidate' });
      }
      toast.success('Profile saved'); localStorage.setItem('profile', JSON.stringify(payload)); onDone();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  }

  if (load.loading) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="animate-spin text-brand" size={40} /></div>;
  if (load.error) return <div className="mx-auto max-w-md p-8"><Retry error={load.error} retry={preload} /></div>;
  const photo = (k, label) => <Photo label={label} file={files[k]} onChange={(v) => setFiles((s) => ({ ...s, [k]: v }))} />;
  return (
    <div className="">
      <h1 className="mb-4 text-2xl font-bold">Your professional profile</h1>
      <Steps labels={stepNames} step={step} off={f.looking && !india ? [2, 3, 4] : []} />
      <form onSubmit={next} className="space-y-4" noValidate>
        {step === 0 && <>{photo('image', 'Profile photo (max 5MB)')}<Field label="Full Name" {...bind('name')} /><Field label="Date of Birth" type="date" max={new Date().toISOString().slice(0, 10)} {...bind('date_of_birth')} />
          <Field label="Gender" options={['male', 'female', 'other']} {...bind('gender')} /><Field label="Contact Number" inputMode="numeric" {...bind('contact_no', 10)} />
          <h3 className="font-bold">Current address</h3><Location value={address} onChange={setAddress} /><Field label="Pincode" inputMode="numeric" {...bind('pincode', 6)} /></>}
        {step === 1 && <><Skills value={f.skills} onChange={(v) => put('skills', v)} />
          <Radio legend="Looking for Job?" options={[['yes', 'Yes'], ['no', 'No']]} value={f.looking} error={errors.looking} onChange={(v) => put('looking', v)} />
          {f.looking === 'yes' && <Radio legend="Job Preference" options={[['india', 'Inside India'], ['outside_india', 'Outside India'], ['both', 'Both']]} value={f.looking_job_location} error={errors.looking_job_location} onChange={(v) => put('looking_job_location', v)} />}</>}
        {step === 2 && <><Radio legend="Available for joining?" options={[['yes', 'Yes'], ['no', 'No']]} value={f.available} onChange={(v) => put('available', v)} />
          {f.available === 'yes' && <><label className="flex gap-2"><input type="checkbox" checked={f.immediate} onChange={(e) => put('immediate', e.target.checked)} />Immediate joining</label>{!f.immediate && <Field label="Expected joining date" type="date" {...bind('joining_date')} />}</>}
          <Field label="ID Type" options={['Aadhaar', 'Voter ID', 'PAN']} {...bind('id_type')} /><Field label="ID Number" {...bind('id_number')} />{photo('id_front', 'ID Front image')}{photo('id_back', 'ID Back image')}
          <Rows title="Education" max={3} rows={f.education} onChange={(v) => put('education', v)} fields={[['degree', 'Type', { options: ['graduation', 'Matric', 'inter', 'above'] }], ['year', 'Passing Year', { options: years }], ['institution', 'Institution'], ['grade', 'Grade']]} /></>}
        {step === 3 && <><Rows title="Certificates" max={5} rows={f.certificates} onChange={(v) => put('certificates', v)} fields={[['name', 'Name'], ['issuer', 'Issuer'], ['date', 'Date', { type: 'date' }]]} />
          <Field label="Expected salary from" inputMode="numeric" {...bind('min', 8)} /><Field label="Expected salary to" inputMode="numeric" {...bind('max', 8)} />
          <p className="text-sm font-medium">Preferred states (max 3)</p><div className="max-h-48 overflow-auto"><Chips max={3} items={states.map((s) => [s, s])} value={f.preferred_locations} onChange={(v) => put('preferred_locations', v)} /></div></>}
        {step === 4 && <><Rows title="Portfolio / Social links" max={5} rows={f.portfolio_links} onChange={(v) => put('portfolio_links', v)} fields={[['platform', 'Platform', { options: ['Instagram', 'LinkedIn', 'Behance', 'Other'] }], ['url', 'URL', { type: 'url' }]]} />
          <div className="rounded-2xl bg-card p-4"><b>Ready to register?</b><p className="text-sm">{f.name} · {f.contact_no} · {f.skills.length} skills</p></div></>}
        <div className="flex justify-between">{step ? <button type="button" className="btn2" onClick={() => { trackCustom('CandidateBackClick', { step: step + 1, step_name: stepNames[step] }); setErrors({}); setStep(step - 1); }}>Back</button> : <span />}<Btn busy={busy}>{step < last ? 'Next' : load.editing ? 'Update Profile' : 'Register'}</Btn></div>
      </form>
    </div>
  );
}