import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Circle, Clock, ListChecks, Plus, Trash2 } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { TaskType } from '../../types/crm';
import {
  Modal,
  StatusText,
  formatDateTime,
  formatShortDate,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/Primitives';

export function TasksCalendarView({
  initialTab = 'tasks',
}: {
  initialTab?: 'tasks' | 'calendar' | 'activities' | 'follow-ups';
}) {
  const { tasks, leads, activities, team, currentUser, addTask, toggleTask, deleteTask } = useCRM();

  const [tab, setTab] = useState<'tasks' | 'calendar' | 'activities' | 'follow-ups'>(initialTab);
  const [filter, setFilter] = useState<'all' | 'pending' | 'overdue' | 'completed'>('all');
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const [form, setForm] = useState({
    title: '',
    type: 'Follow-up' as TaskType,
    dueDate: '2026-12-19',
    dueTime: '10:00',
    priority: 'High' as 'High' | 'Medium' | 'Low',
    assigneeId: currentUser?.id || '',
    notes: '',
  });

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        if (filter === 'pending') return !t.completed;
        if (filter === 'completed') return t.completed;
        if (filter === 'overdue') return !t.completed && t.dueDate < '2026-12-18';
        return true;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [tasks, filter]);

  // December 2026 calendar days (Dec 1, 2026 is Tuesday -> offset 2 in Sun-Sat grid)
  const decemberDays = useMemo(() => {
    const days: Array<{ day: number | null; iso?: string }> = [];
    for (let i = 0; i < 2; i++) days.push({ day: null });
    for (let d = 1; d <= 31; d++) {
      const iso = `2026-12-${String(d).padStart(2, '0')}`;
      days.push({ day: d, iso });
    }
    return days;
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    addTask({ ...form, completed: false });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#111115] border border-white/[0.08] rounded-xl p-4">
        <div className="flex items-center gap-1 p-1 bg-[#09090B] border border-white/[0.08] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('tasks')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md transition-colors ${
              tab === 'tasks' ? 'bg-[#17171D] text-[#E7C873] font-medium' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            <span>Tasks</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('calendar')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md transition-colors ${
              tab === 'calendar' ? 'bg-[#17171D] text-[#E7C873] font-medium' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Calendar (Dec 2026)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('follow-ups')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md transition-colors ${
              tab === 'follow-ups' ? 'bg-[#17171D] text-[#E7C873] font-medium' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Follow-ups</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('activities')}
            className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
              tab === 'activities' ? 'bg-[#17171D] text-[#E7C873] font-medium' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Activity Log
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setForm({
              title: '',
              type: 'Follow-up',
              dueDate: '2026-12-19',
              dueTime: '10:00',
              priority: 'High',
              assigneeId: currentUser?.id || team[0]?.id || '',
              notes: '',
            });
            setModalOpen(true);
          }}
          className={primaryBtnClass}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Schedule Task / Meeting</span>
        </button>
      </div>

      {tab === 'tasks' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-white/[0.08] flex flex-wrap items-center gap-2">
            {(['all', 'pending', 'overdue', 'completed'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-md text-xs capitalize transition-colors ${
                  filter === f ? 'bg-[#D4AF37]/15 text-[#E7C873] font-medium' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="divide-y divide-white/[0.06]">
            {filteredTasks.map((task) => {
              const assignee = team.find((m) => m.id === task.assigneeId);
              const overdue = !task.completed && task.dueDate < '2026-12-18';
              return (
                <div key={task.id} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.02]">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className="mt-0.5 text-zinc-400 hover:text-[#D4AF37]"
                      aria-label="Toggle task completion"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-medium ${
                          task.completed ? 'line-through text-zinc-500' : 'text-[#F5F2EB]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        {task.type} ·{' '}
                        <span className={overdue ? 'text-rose-400 font-medium' : ''}>
                          {formatShortDate(task.dueDate)} at {task.dueTime}
                        </span>{' '}
                        · {assignee?.name || 'Unassigned'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusText
                      label={overdue ? 'Overdue' : task.priority}
                      tone={overdue || task.priority === 'High' ? 'crimson' : task.priority === 'Medium' ? 'amber' : 'neutral'}
                    />
                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      className="text-zinc-500 hover:text-rose-400 p-1"
                      aria-label="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'calendar' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-5">
          <div className="grid grid-cols-7 gap-2 mb-2 text-[11px] font-medium text-zinc-500 text-center">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {decemberDays.map((slot, idx) => {
              if (!slot.day || !slot.iso) {
                return <div key={`empty_${idx}`} className="h-24 rounded-lg bg-[#09090B]/50" />;
              }
              const dayTasks = tasks.filter((t) => t.dueDate === slot.iso);
              const isToday = slot.iso === '2026-12-18';
              return (
                <div
                  key={slot.iso}
                  className={`min-h-24 p-2 rounded-lg border ${
                    isToday ? 'border-[#D4AF37]/60 bg-[#16140E]' : 'border-white/[0.06] bg-[#09090B]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-xs font-mono-tabular ${
                        isToday ? 'text-[#E7C873] font-bold' : 'text-zinc-400'
                      }`}
                    >
                      {slot.day}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {dayTasks.map((dt) => (
                      <button
                        key={dt.id}
                        type="button"
                        onClick={() => toggleTask(dt.id)}
                        className={`w-full text-left px-1.5 py-1 rounded text-[10px] truncate border ${
                          dt.completed
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300 line-through'
                            : 'bg-[#16140E] border-[#D4AF37]/25 text-[#F5E1A4]'
                        }`}
                        title={dt.title}
                      >
                        {dt.dueTime} {dt.title}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'follow-ups' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#111115] border border-white/[0.08] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.08]">
              <h3 className="text-sm font-semibold text-[#F5F2EB]">Scheduled Follow-up Tasks</h3>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {tasks
                .filter((t) => t.type === 'Follow-up' || t.type === 'Call')
                .map((task) => {
                  const overdue = !task.completed && task.dueDate < '2026-12-18';
                  return (
                    <div key={task.id} className="px-5 py-3.5 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleTask(task.id)}
                          className="mt-0.5 text-zinc-400 hover:text-[#D4AF37]"
                        >
                          {task.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <p className={task.completed ? 'line-through text-zinc-500' : 'text-[#F5F2EB] font-medium'}>
                            {task.title}
                          </p>
                          <p className="text-[11px] text-zinc-500 mt-0.5">
                            {formatShortDate(task.dueDate)} {task.dueTime}
                          </p>
                        </div>
                      </div>
                      <StatusText label={overdue ? 'Overdue' : task.priority} tone={overdue ? 'crimson' : 'gold'} />
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="bg-[#111115] border border-white/[0.08] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.08]">
              <h3 className="text-sm font-semibold text-[#F5F2EB]">Lead Follow-up Dates</h3>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {leads
                .filter((l) => l.status !== 'Converted' && l.status !== 'Unqualified')
                .map((l) => (
                  <div key={l.id} className="px-5 py-3.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-medium text-[#F5F2EB]">
                        {l.name} <span className="text-zinc-500">· {l.companyName}</span>
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        Score {l.score} · {l.status}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-[#E7C873] shrink-0">
                      {formatShortDate(l.followUpDate)}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'activities' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl divide-y divide-white/[0.06]">
          {activities.map((act) => {
            const author = team.find((m) => m.id === act.authorId);
            return (
              <div key={act.id} className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="text-[#F5F2EB]">{act.summary}</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {author?.name || 'System'} · {act.entityType} · {act.kind}
                  </p>
                </div>
                <span className="text-[11px] text-zinc-500 font-mono-tabular shrink-0">
                  {formatDateTime(act.timestamp)}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Task or Meeting">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className={labelClass}>Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={inputClass}
              placeholder="e.g. Executive Demo with Meridian Robotics"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as TaskType })}
                className={inputClass}
              >
                <option value="Follow-up">Follow-up</option>
                <option value="Call">Call</option>
                <option value="Meeting">Meeting</option>
                <option value="Proposal">Proposal</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as 'High' | 'Medium' | 'Low' })}
                className={inputClass}
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Time</label>
              <input
                type="time"
                value={form.dueTime}
                onChange={(e) => setForm({ ...form, dueTime: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Assignee</label>
            <select
              value={form.assigneeId}
              onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
              className={inputClass}
            >
              {team.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Save Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
