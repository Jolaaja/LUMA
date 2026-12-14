import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import './App.css'

type Task = { id: number; title: string; description: string | null; due_date: string | null; priority: 'low' | 'medium' | 'high'; completed: boolean; created_at?: string }
type Draft = { title: string; description: string; due_date: string; priority: Task['priority'] }
const blank: Draft = { title: '', description: '', due_date: '', priority: 'medium' }
const today = () => new Date().toLocaleDateString('en-CA')
const fmt = (date: string | null) => date ? new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'No date'

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [view, setView] = useState<'today' | 'all'>('today')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [draft, setDraft] = useState<Draft>(blank)
  const [saving, setSaving] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  async function loadTasks() {
    setLoading(true); setError('')
    try {
      const response = await fetch('/api/tasks')
      if (!response.ok) throw new Error('Could not connect to LUMA API.')
      setTasks(await response.json())
    } catch { setError('The API is not connected yet. Start the Laravel server and check your MySQL connection.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void loadTasks() }, [])
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); searchRef.current?.focus() }
      if (event.key === 'Escape') setShowForm(false)
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  const visible = useMemo(() => tasks.filter(task => {
    const matchesView = view === 'all' || !task.due_date || task.due_date <= today()
    return matchesView && task.title.toLowerCase().includes(query.toLowerCase())
  }), [tasks, view, query])
  const openTasks = visible.filter(task => !task.completed)
  const doneTasks = visible.filter(task => task.completed)
  const completeCount = tasks.filter(task => task.completed && task.due_date === today()).length

  function startCreate() { setEditing(null); setDraft({ ...blank, due_date: today() }); setShowForm(true) }
  function startEdit(task: Task) { setEditing(task); setDraft({ title: task.title, description: task.description || '', due_date: task.due_date || '', priority: task.priority }); setShowForm(true) }
  async function saveTask(event: FormEvent) {
    event.preventDefault(); if (!draft.title.trim()) return
    setSaving(true); setError('')
    try {
      const response = await fetch(editing ? `/api/tasks/${editing.id}` : '/api/tasks', { method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...draft, title: draft.title.trim(), due_date: draft.due_date || null }) })
      if (!response.ok) throw new Error('Unable to save task.')
      const saved: Task = await response.json()
      setTasks(current => editing ? current.map(task => task.id === saved.id ? saved : task) : [saved, ...current])
      setShowForm(false)
    } catch { setError('Could not save your task. Please check the API and try again.') }
    finally { setSaving(false) }
  }
  async function toggleTask(task: Task) {
    try {
      const response = await fetch(`/api/tasks/${task.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...task, completed: !task.completed }) })
      if (!response.ok) throw new Error()
      const updated: Task = await response.json(); setTasks(current => current.map(item => item.id === task.id ? updated : item))
    } catch { setError('Could not update that task.') }
  }
  async function deleteTask(task: Task) {
    try { const response = await fetch(`/api/tasks/${task.id}`, { method: 'DELETE' }); if (!response.ok) throw new Error(); setTasks(current => current.filter(item => item.id !== task.id)) }
    catch { setError('Could not delete that task.') }
  }

  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'
  const dateLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  return <div className="shell">
    <aside className="sidebar">
      <a className="brand" href="#today"><span className="brand-mark">l</span><span>LUMA<span className="brand-dot">.</span></span></a>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="nav">
        <button className={`nav-item ${view === 'today' ? 'active' : ''}`} onClick={() => setView('today')}><span className="nav-icon">◷</span>Today<span className="nav-count">{tasks.filter(t => !t.completed && (!t.due_date || t.due_date <= today())).length}</span></button>
        <button className={`nav-item ${view === 'all' ? 'active' : ''}`} onClick={() => setView('all')}><span className="nav-icon">☷</span>All tasks</button>
      </nav>
      <div className="sidebar-bottom"><div className="avatar">L</div><div className="profile-copy"><strong>Your workspace</strong><span>Personal</span></div><span className="profile-more">···</span></div>
    </aside>

    <main className="main">
      <header className="topbar"><div className="crumb">Workspace <span>/</span> {view === 'today' ? 'Today' : 'Tasks'}</div><div className="top-actions"><label className="search"><span>⌕</span><input ref={searchRef} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tasks"/><kbd>⌘ K</kbd></label><div className="avatar small" aria-label="Personal workspace">L</div></div></header>
      <div className="content">
        <section className="welcome"><div><div className="eyebrow">{dateLabel}</div><h1>{greeting}, <span>let’s make today count.</span></h1><p>A little clarity goes a long way.</p></div><button className="primary-button" onClick={startCreate}><span>＋</span> New task</button></section>
        <section className="day-summary"><div className="summary-copy"><span className="summary-icon">✳</span><div><strong>{completeCount === 0 ? 'A fresh start.' : `${completeCount} ${completeCount === 1 ? 'task' : 'tasks'} complete today.`}</strong><span>{tasks.filter(t => !t.completed && (!t.due_date || t.due_date <= today())).length} things on your plate today</span></div></div><div className="progress-wrap"><div className="progress-track"><span style={{ width: `${tasks.filter(t => t.due_date === today()).length ? Math.round(completeCount / tasks.filter(t => t.due_date === today()).length * 100) : 0}%` }} /></div><span>{tasks.filter(t => t.due_date === today()).length ? Math.round(completeCount / tasks.filter(t => t.due_date === today()).length * 100) : 0}%</span></div></section>
        {error && <div className="error-banner"><span>{error}</span><button onClick={() => void loadTasks()}>Retry</button></div>}
        <section className="task-section"><div className="section-heading"><div><h2>{view === 'today' ? 'Today’s focus' : 'All tasks'} <span className="count-pill">{openTasks.length}</span></h2><p>{view === 'today' ? 'The important things, in one place.' : 'Everything you’re keeping track of.'}</p></div><button className="text-button" onClick={startCreate}>＋ Add task</button></div>
          {loading ? <div className="empty-state"><div className="loader"/><span>Getting things ready…</span></div> : <>
            <div className="task-list">{openTasks.map(task => <TaskRow key={task.id} task={task} onToggle={toggleTask} onEdit={startEdit} onDelete={deleteTask}/>)}</div>
            {!openTasks.length && <div className="empty-state"><span className="empty-spark">✳</span><strong>{query ? 'No matching tasks' : 'Nothing urgent on your list'}</strong><span>{query ? 'Try another search.' : 'Enjoy the space, or add a task for later.'}</span>{!query && <button className="text-button" onClick={startCreate}>＋ Create a task</button>}</div>}
            {doneTasks.length > 0 && <div className="completed-section"><div className="completed-heading">COMPLETED <span>{doneTasks.length}</span></div>{doneTasks.map(task => <TaskRow key={task.id} task={task} onToggle={toggleTask} onEdit={startEdit} onDelete={deleteTask}/>)}</div>}
          </>}
        </section>
        <div className="bottom-note"><span>✦</span> Make room for what matters.</div>
      </div>
    </main>
    {showForm && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowForm(false) }}><form className="task-modal" onSubmit={saveTask}><div className="modal-top"><div><span className="eyebrow">{editing ? 'UPDATE TASK' : 'QUICK CAPTURE'}</span><h2>{editing ? 'Edit task' : 'What’s on your mind?'}</h2></div><button type="button" className="close-button" onClick={() => setShowForm(false)} aria-label="Close">×</button></div><label className="field-label">Task title<input autoFocus required maxLength={180} placeholder="e.g. Prepare the project brief" value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })}/></label><label className="field-label">A little context <textarea rows={3} placeholder="Add a note (optional)" value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })}/></label><div className="field-row"><label className="field-label">Due date<input type="date" value={draft.due_date} onChange={e => setDraft({ ...draft, due_date: e.target.value })}/></label><label className="field-label">Priority<select value={draft.priority} onChange={e => setDraft({ ...draft, priority: e.target.value as Task['priority'] })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label></div><div className="modal-footer"><span>Saved to your workspace</span><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add task'}</button></div></form></div>}
  </div>
}

function TaskRow({ task, onToggle, onEdit, onDelete }: { task: Task; onToggle: (task: Task) => void; onEdit: (task: Task) => void; onDelete: (task: Task) => void }) {
  return <article className={`task-row ${task.completed ? 'is-complete' : ''}`}><button className="check-button" onClick={() => onToggle(task)} aria-label={task.completed ? 'Mark incomplete' : 'Complete task'}>{task.completed && '✓'}</button><button className="task-title-button" onClick={() => onEdit(task)}><span className="task-title">{task.title}</span>{task.description && <span className="task-description">{task.description}</span>}</button><span className={`priority-dot ${task.priority}`} title={`${task.priority} priority`}/><span className="task-date">{fmt(task.due_date)}</span><div className="row-actions"><button onClick={() => onEdit(task)} aria-label="Edit task">✎</button><button onClick={() => onDelete(task)} aria-label="Delete task">×</button></div></article>
}

export default App
