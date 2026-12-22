import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';

const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];
const EMPTY = { company: '', role: '', status: 'Applied', interviewDate: '', notes: '' };

export default function Board({ name, onLogout }) {
  const [jobs, setJobs] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const dialog = useRef(null);
  const open = job => { setError(''); setForm({ ...EMPTY, ...job }); dialog.current.showModal(); };

  const run = async task => {
    try { setError(''); await task(); } catch (e) { setError(e.message); }
  };
  useEffect(() => { run(async () => setJobs(await api('/jobs'))); }, []);

  const replace = job => setJobs(list => list.map(j => j._id === job._id ? job : j));
  const set = e => setForm({ ...form, [e.target.name]: e.target.value });

  const save = e => {
    e.preventDefault();
    run(async () => {
      if (form._id) replace(await api(`/jobs/${form._id}`, 'PUT', form));
      else {
        const job = await api('/jobs', 'POST', form);
        setJobs(list => [job, ...list]);
      }
      dialog.current.close();
    });
  };
  const move = (id, status) => run(async () => replace(await api(`/jobs/${id}`, 'PUT', { status })));
  const remove = job => confirm(`Delete ${job.company}?`) && run(async () => {
    await api(`/jobs/${job._id}`, 'DELETE');
    setJobs(list => list.filter(j => j._id !== job._id));
  });

  const shown = jobs.filter(j => `${j.company} ${j.role}`.toLowerCase().includes(query.toLowerCase()));
  const replied = jobs.filter(j => j.status !== 'Applied').length;

  return (
    <main className="app">
      <aside>
        <div className="brand"><b>JT</b> Job Tracker</div>
        <div className="user">
          <span className="avatar">{name[0].toUpperCase()}</span>
          <span>{name}</span>
          <button className="link" onClick={onLogout}>Log out</button>
        </div>
      </aside>

      <div className="content">
      <header>
        <div>
          <h1>Your applications</h1>
          <p>Drag a card to update where it stands.</p>
        </div>
        <input type="search" placeholder="Search company or role" aria-label="Search" value={query} onChange={e => setQuery(e.target.value)} />
        <button onClick={() => open()}>Add application</button>
      </header>

      <div className="stats">
        {[['Total', jobs.length], ['Response rate', `${jobs.length ? Math.round(replied / jobs.length * 100) : 0}%`],
          ['Interviews', jobs.filter(j => j.status === 'Interview').length], ['Offers', jobs.filter(j => j.status === 'Offer').length]
        ].map(([label, value]) => <p key={label}>{label}<strong>{value}</strong></p>)}
      </div>

      <dialog ref={dialog} onClose={() => setForm(EMPTY)}>
      <form className="editor" onSubmit={save}>
        <h2>{form._id ? 'Edit application' : 'Add application'}</h2>
        <label>Company<input name="company" value={form.company} onChange={set} required /></label>
        <label>Role<input name="role" value={form.role} onChange={set} required /></label>
        <label>Status<select name="status" value={form.status} onChange={set}>
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </select></label>
        <label>Interview date<input name="interviewDate" type="date" value={form.interviewDate || ''} onChange={set} /></label>
        <label className="wide">Notes<textarea name="notes" rows="3" value={form.notes || ''} onChange={set} /></label>
        {error && <p role="alert" className="wide">{error}</p>}
        <div className="actions wide">
          <button type="button" className="link" onClick={() => dialog.current.close()}>Cancel</button>
          <button>{form._id ? 'Save changes' : 'Add application'}</button>
        </div>
      </form>
      </dialog>

      {error && <p role="alert">{error}</p>}

      <div className="board">
        {STATUSES.map(status => {
          const list = shown.filter(j => j.status === status);
          return (
            <section key={status} className={status} onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); const id = e.dataTransfer.getData('id'); if (id) move(id, status); }}>
              <h2>{status} <span>{list.length}</span></h2>
              {!list.length && <p className="empty">{query ? 'No matches' : 'Drag a card here'}</p>}
              {list.map(job => (
                <article key={job._id} draggable onDragStart={e => e.dataTransfer.setData('id', job._id)}>
                  <div className="title">
                    <span className="avatar">{job.company[0].toUpperCase()}</span>
                    <div><h3>{job.company}</h3><p>{job.role}</p></div>
                  </div>
                  {job.interviewDate && <p className="date">Interview on {new Date(`${job.interviewDate}T00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
                  {job.notes && <p className="notes">{job.notes}</p>}
                  <footer>
                  <select value={job.status} aria-label="Move to" onChange={e => move(job._id, e.target.value)}>
                    {STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                  <button className="link" onClick={() => open(job)}>Edit</button>
                  <button className="link" onClick={() => remove(job)}>Delete</button>
                  </footer>
                </article>
              ))}
            </section>
          );
        })}
      </div>
      </div>
    </main>
  );
}
