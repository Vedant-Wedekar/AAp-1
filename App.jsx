import { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, CircleHelp, Clock3, Download, Flame, GraduationCap, Plus, Save, Sparkles, Target, Trash2, TrendingUp } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const SUBJECTS = [
  { id: 'english', name: 'English', short: 'ENG', color: '#7c8cf8', soft: '#eef0ff' },
  { id: 'maths', name: 'Mathematics', short: 'MATH', color: '#36b89a', soft: '#e9faf4' },
  { id: 'reasoning', name: 'Logical reasoning', short: 'LR', color: '#b18be8', soft: '#f5efff' },
  { id: 'abstract', name: 'Abstract reasoning', short: 'AR', color: '#f3a66d', soft: '#fff3e9' },
];
const emptySections = () => SUBJECTS.map(s => ({ subject: s.id, lectures: 0, minutes: 0, questions: 0 }));
const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const formatDate = (value, options = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(`${value}T12:00:00`).toLocaleDateString('en-IN', options);
const total = (records, key) => records.reduce((sum, r) => sum + r.sections.reduce((n, s) => n + Number(s[key] || 0), 0), 0);
const fmtHours = mins => `${Math.floor(mins / 60)}h ${mins % 60}m`;

function App() {
  const [records, setRecords] = useState([]);
  const [selectedDate, setSelectedDate] = useState(localDate());
  const [draft, setDraft] = useState(emptySections());
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [tab, setTab] = useState('overview');
  const [apiReady, setApiReady] = useState(true);

  useEffect(() => {
    fetch('/api/records').then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(data => { setRecords(Array.isArray(data) ? data : []); setApiReady(true); })
      .catch(() => { setApiReady(false); setMessage('Connect MongoDB to save records online. You can still explore the tracker.'); })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const existing = records.find(r => r.date === selectedDate);
    setDraft(existing?.sections ? SUBJECTS.map(s => existing.sections.find(x => x.subject === s.id) || { subject: s.id, lectures: 0, minutes: 0, questions: 0 }) : emptySections());
    setNote(existing?.note || '');
  }, [selectedDate, records]);

  const sorted = useMemo(() => [...records].sort((a,b) => a.date.localeCompare(b.date)), [records]);
  const firstDate = sorted[0]?.date || selectedDate;
  const dayNumber = Math.max(1, Math.floor((new Date(`${selectedDate}T12:00:00`) - new Date(`${firstDate}T12:00:00`)) / 86400000) + 1);
  const minutes = total(records, 'minutes');
  const lectures = total(records, 'lectures');
  const questions = total(records, 'questions');
  const activeDays = records.filter(r => r.sections.some(s => Number(s.minutes) + Number(s.lectures) + Number(s.questions) > 0)).length;
  const subjectTotals = SUBJECTS.map(s => ({ ...s, minutes: records.reduce((n,r) => n + Number(r.sections.find(x => x.subject === s.id)?.minutes || 0), 0), lectures: records.reduce((n,r) => n + Number(r.sections.find(x => x.subject === s.id)?.lectures || 0), 0), questions: records.reduce((n,r) => n + Number(r.sections.find(x => x.subject === s.id)?.questions || 0), 0) }));
  const chartData = sorted.map(r => ({ date: formatDate(r.date, { day: 'numeric', month: 'short' }), hours: Number((r.sections.reduce((n,s) => n + Number(s.minutes || 0), 0) / 60).toFixed(1)), questions: r.sections.reduce((n,s) => n + Number(s.questions || 0), 0) }));
  const update = (id, field, value) => setDraft(old => old.map(s => s.subject === id ? { ...s, [field]: Math.max(0, Number(value) || 0) } : s));
  const save = async () => {
    const record = { date: selectedDate, sections: draft, note: note.trim() };
    setSaving(true); setMessage('');
    try {
      const response = await fetch('/api/records', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record) });
      if (!response.ok) throw new Error((await response.json()).error || 'Could not save.');
      setRecords(old => [...old.filter(r => r.date !== selectedDate), record].sort((a,b) => a.date.localeCompare(b.date)));
      setApiReady(true); setMessage('Your daily effort is saved.');
    } catch (e) { setMessage(apiReady ? e.message : 'MongoDB is not connected yet. Add MONGODB_URI in Vercel project settings.'); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!window.confirm('Delete this day’s record?')) return;
    try { const response = await fetch(`/api/records?date=${selectedDate}`, { method: 'DELETE' }); if (!response.ok) throw new Error(); setRecords(old => old.filter(r => r.date !== selectedDate)); setMessage('Record deleted.'); }
    catch { setMessage('Could not delete. Check your MongoDB connection.'); }
  };
  const changeDate = amount => { const d = new Date(`${selectedDate}T12:00:00`); d.setDate(d.getDate() + amount); setSelectedDate(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`); };

  return <div className="app-shell">
    <div className="ambient ambient-one"/><div className="ambient ambient-two"/><div className="ambient ambient-three"/>
    <header className="topbar wrap">
      <a className="brand" href="#top"><span className="brand-mark"><GraduationCap size={21}/></span><span>prep<span className="brand-accent">folio</span><small>YOUR MBA CET JOURNEY</small></span></a>
      <nav className="nav-pills"><button className={tab==='overview'?'active':''} onClick={()=>setTab('overview')}>Overview</button><button className={tab==='analytics'?'active':''} onClick={()=>setTab('analytics')}>Analytics</button></nav>
      <div className="top-status"><span className={`status-dot ${apiReady?'':'offline'}`}/>{apiReady?'Cloud sync':'Setup needed'}</div>
    </header>

    <main className="wrap main-content" id="top">
      <section className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> SMALL STEPS, BIG MOMENTUM</div><h1>Your effort,<br/><em>beautifully</em> measured.</h1><p className="subhead">A little proof of the work you put in, every single day.</p></div><div className="welcome-sticker"><div className="sticker-icon"><Target size={25}/></div><span>One day at a time</span><strong>Keep showing up.</strong></div></section>

      {tab==='overview' ? <>
        <section className="stats-grid">
          <Stat icon={<Clock3/>} label="Total study time" value={fmtHours(minutes)} tone="blue" hint="Across all four sections"/>
          <Stat icon={<BookOpen/>} label="Lectures watched" value={lectures.toLocaleString('en-IN')} tone="mint" hint="Your learning hours add up"/>
          <Stat icon={<Target/>} label="Questions solved" value={questions.toLocaleString('en-IN')} tone="peach" hint="Every question counts"/>
          <Stat icon={<Flame/>} label="Active study days" value={activeDays} tone="lilac" hint="Days you put in the work"/>
        </section>
        <section className="content-grid">
          <div className="panel tracker-panel"><div className="panel-heading"><div><div className="eyebrow">DAILY CHECK-IN</div><h2>Log your effort<span className="heading-spark">✳</span></h2><p>Capture what you did today. No pressure, just progress.</p></div><div className="day-chip">DAY <b>{dayNumber}</b></div></div>
            <div className="date-control"><button aria-label="Previous day" onClick={()=>changeDate(-1)}><ChevronLeft size={17}/></button><CalendarDays size={17}/><input aria-label="Select date" type="date" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)}/><button aria-label="Next day" onClick={()=>changeDate(1)}><ChevronRight size={17}/></button><button className="today-btn" onClick={()=>setSelectedDate(localDate())}>Today</button></div>
            <div className="subject-grid">{SUBJECTS.map((s,i)=><div className="subject-card" key={s.id} style={{'--subject':s.color,'--subject-soft':s.soft}}><div className="subject-title"><span className="subject-symbol">{['A','∑','⌘','◇'][i]}</span><div><strong>{s.name}</strong><small>SECTION 0{i+1}</small></div></div><div className="field-row"><label>Lectures watched<input type="number" min="0" value={draft[i].lectures} onChange={e=>update(s.id,'lectures',e.target.value)} placeholder="0"/></label><label>Questions solved<input type="number" min="0" value={draft[i].questions} onChange={e=>update(s.id,'questions',e.target.value)} placeholder="0"/></label></div><label className="duration-label">Lecture time <span>in minutes</span><input type="number" min="0" value={draft[i].minutes} onChange={e=>update(s.id,'minutes',e.target.value)} placeholder="e.g. 90"/></label></div>)}</div>
            <label className="notes-label">A quick note <span>optional</span><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="What went well today? Anything to remember…" rows="2"/></label>
            <div className="save-row"><span className="save-hint"><Check size={14}/> Your daily progress, in one place</span><button className="save-btn" onClick={save} disabled={saving}><Save size={16}/>{saving?'Saving…':'Save this day'}</button></div>{message&&<p className="feedback" role="status">{message}</p>}
          </div>
          <aside className="side-stack"><div className="panel section-panel"><div className="eyebrow">THE BIG PICTURE</div><h2>By section</h2><p className="panel-copy">See where your effort is going.</p>{subjectTotals.map(s=><div className="section-stat" key={s.id}><div className="section-stat-head"><span className="mini-dot" style={{background:s.color}}/><b>{s.name}</b><small>{fmtHours(s.minutes)}</small></div><div className="section-track"><span style={{width:`${minutes?Math.round(s.minutes/minutes*100):0}%`,background:s.color}}/></div><div className="section-meta"><span>{s.lectures} lectures</span><span>{s.questions} questions</span></div></div>)}</div>
            <div className="quote-card"><div className="quote-mark">“</div><p>Consistency is built on the days you show up, not just the days you feel motivated.</p><span>YOUR DAILY REMINDER</span><Sparkles className="quote-spark" size={22}/></div>
          </aside>
        </section>
        <section className="panel history-panel"><div className="panel-heading compact"><div><div className="eyebrow">YOUR RECENT DAYS</div><h2>Effort, day by day.</h2></div><span className="record-count">{records.length} {records.length===1?'record':'records'}</span></div>{loading?<div className="empty-state">Loading your journey…</div>:records.length===0?<div className="empty-state"><div className="empty-icon"><CalendarDays/></div><b>Your story starts here.</b><span>Save your first day above and watch your effort grow.</span></div>:<div className="history-list">{[...sorted].reverse().slice(0,7).map(r=>{const mins=r.sections.reduce((n,s)=>n+Number(s.minutes||0),0);const qs=r.sections.reduce((n,s)=>n+Number(s.questions||0),0);const ls=r.sections.reduce((n,s)=>n+Number(s.lectures||0),0);return <button className="history-item" key={r.date} onClick={()=>setSelectedDate(r.date)}><span className="history-date"><b>{formatDate(r.date,{day:'numeric'})}</b><small>{formatDate(r.date,{month:'short',year:'numeric'})}</small></span><span className="history-bar"><i style={{width:`${Math.min(100,mins/360*100)}%`}}/></span><span className="history-value"><Clock3 size={14}/>{fmtHours(mins)}</span><span className="history-value"><BookOpen size={14}/>{ls} lectures</span><span className="history-value"><Target size={14}/>{qs} questions</span><ChevronRight size={16} className="history-arrow"/></button>})}</div>}</section>
      </> : <Analytics records={sorted} chartData={chartData} subjectTotals={subjectTotals} minutes={minutes} questions={questions} lectures={lectures}/>}
      <footer><span>Made for the journey, not just the result.</span><span>PREPFOLIO <span className="footer-star">✳</span> MBA CET</span></footer>
    </main>
  </div>;
}

function Stat({icon,label,value,tone,hint}) { return <div className={`stat-card ${tone}`}><div className="stat-top"><span className="stat-icon">{icon}</span><span className="stat-arrow"><ArrowUpRight size={16}/></span></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-hint">{hint}</div></div>; }
function Analytics({records,chartData,subjectTotals,minutes,questions,lectures}) { return <><section className="stats-grid analytics-stats"><Stat icon={<Clock3/>} label="Total study time" value={fmtHours(minutes)} tone="blue" hint="All recorded days"/><Stat icon={<BookOpen/>} label="Lectures watched" value={lectures} tone="mint" hint="Across all sections"/><Stat icon={<Target/>} label="Questions solved" value={questions} tone="peach" hint="Your practice total"/><Stat icon={<CalendarDays/>} label="Days recorded" value={records.length} tone="lilac" hint="Your logged days"/></section><section className="analytics-grid"><div className="panel chart-panel"><div className="eyebrow">YOUR CONSISTENCY</div><h2>Study time over time</h2><p className="panel-copy">Daily hours logged in your tracker.</p>{chartData.length?<div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{top:12,right:8,left:-24,bottom:0}}><defs><linearGradient id="hoursFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b8df5" stopOpacity={0.28}/><stop offset="95%" stopColor="#8b8df5" stopOpacity={0.02}/></linearGradient></defs><CartesianGrid stroke="#eeeef4" strokeDasharray="3 4" vertical={false}/><XAxis dataKey="date" tick={{fontSize:11,fill:'#9695a5'}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize:11,fill:'#9695a5'}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{border:'1px solid #eeeef4',borderRadius:14,boxShadow:'0 8px 24px #3331'}}/><Area type="monotone" dataKey="hours" name="Study hours" stroke="#8989ed" strokeWidth={2.5} fill="url(#hoursFill)"/></AreaChart></ResponsiveContainer></div>:<div className="empty-state">Your chart will appear once you save a daily record.</div>}</div><div className="panel breakdown-panel"><div className="eyebrow">EFFORT DISTRIBUTION</div><h2>Section breakdown</h2><p className="panel-copy">Your cumulative work, side by side.</p>{subjectTotals.map(s=><div className="breakdown-row" key={s.id}><div className="breakdown-title"><span className="mini-dot" style={{background:s.color}}/><b>{s.name}</b></div><div className="breakdown-numbers"><span>{fmtHours(s.minutes)}</span><span>{s.questions} questions</span></div><div className="section-track"><span style={{width:`${minutes?Math.round(s.minutes/minutes*100):0}%`,background:s.color}}/></div><small>{s.lectures} lectures watched</small></div>)}</div></section></>; }

export default App;
