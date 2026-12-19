import React, { useState } from 'react';
import { Wand2 } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { aiClient, NLExtractResult } from '../../services/aiClient';
import {
  Modal,
  formatCurrency,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/Primitives';

export function NLEntryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { currentUser, companies, stages, addLead, addDeal, addTask } = useCRM();
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<NLExtractResult | null>(null);

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await aiClient.extractNaturalLanguage(prompt);
      setExtracted(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse description.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    if (!extracted) return;
    const priority =
      extracted.lead.priority === 'High' || extracted.lead.priority === 'Low' ? extracted.lead.priority : 'Medium';
    const createdLead = extracted.lead.name
      ? addLead({
          name: extracted.lead.name,
          email: extracted.lead.email || '',
          phone: extracted.lead.phone || '',
          title: extracted.lead.title || '',
          companyName: extracted.lead.companyName || 'Independent',
          source: 'Inbound Web',
          status: 'Qualified',
          priority,
          score: priority === 'High' ? 84 : 68,
          estimatedValue: extracted.lead.estimatedValue || extracted.deal.value || 15000,
          ownerId: currentUser?.id || '',
          followUpDate: new Date(Date.now() + (extracted.task.dueInDays || 2) * 86400000)
            .toISOString()
            .slice(0, 10),
          notes: extracted.lead.notes || prompt,
        })
      : null;

    if (extracted.deal.title && extracted.deal.value > 0 && stages[0] && companies[0]) {
      addDeal({
        title: extracted.deal.title,
        companyId: companies[0].id,
        stageId: stages[0].id,
        value: extracted.deal.value,
        expectedCloseDate: new Date(Date.now() + (extracted.deal.closeInDays || 30) * 86400000)
          .toISOString()
          .slice(0, 10),
        ownerId: currentUser?.id || '',
        probability: stages[0].probability,
        status: 'Open',
        notes: extracted.confidenceNote,
      });
    }

    if (extracted.task.title) {
      addTask({
        title: extracted.task.title,
        type: 'Follow-up',
        dueDate: new Date(Date.now() + (extracted.task.dueInDays || 2) * 86400000)
          .toISOString()
          .slice(0, 10),
        dueTime: '10:00',
        priority: extracted.task.priority === 'High' ? 'High' : 'Medium',
        completed: false,
        assigneeId: currentUser?.id || '',
        relatedType: createdLead ? 'Lead' : undefined,
        relatedId: createdLead?.id,
        notes: 'Added via AI Quick Entry.',
      });
    }

    setPrompt('');
    setExtracted(null);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="AI Natural Language Quick Entry"
      subtitle="Describe a new lead, deal, or follow-up in plain English and confirm before saving."
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <form onSubmit={handleExtract} className="space-y-3">
          <div>
            <label className={labelClass}>Plain-Language Note</label>
            <textarea
              rows={3}
              required
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder='e.g. "Met Sophia Laurent, CFO at Horizon Labs. Wants a $38k advisory deal closing in 20 days. Schedule intro call in 2 days."'
              className={inputClass}
            />
          </div>
          {error && (
            <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-lg p-2.5">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={loading || !prompt.trim()} className={primaryBtnClass}>
              <Wand2 className="w-3.5 h-3.5" />
              <span>{loading ? 'Parsing...' : 'Parse Record'}</span>
            </button>
          </div>
        </form>

        {extracted && (
          <div className="p-4 rounded-xl bg-[#16140E] border border-[#D4AF37]/35 space-y-3 text-xs">
            <p className="font-semibold text-[#E7C873]">Review Extracted Records</p>
            {extracted.lead.name && (
              <p className="text-zinc-200">
                Lead: <span className="font-semibold">{extracted.lead.name}</span> ({extracted.lead.companyName}) ·{' '}
                <span className="font-mono-tabular text-[#E7C873]">
                  {formatCurrency(extracted.lead.estimatedValue)}
                </span>
              </p>
            )}
            {extracted.deal.title && (
              <p className="text-zinc-200">
                Deal: <span className="font-semibold">{extracted.deal.title}</span> ·{' '}
                <span className="font-mono-tabular text-[#E7C873]">{formatCurrency(extracted.deal.value)}</span>
              </p>
            )}
            {extracted.task.title && (
              <p className="text-zinc-200">
                Task: <span className="font-semibold">{extracted.task.title}</span> (in {extracted.task.dueInDays}d)
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setExtracted(null)} className={secondaryBtnClass}>
                Discard
              </button>
              <button type="button" onClick={handleConfirm} className={primaryBtnClass}>
                Confirm & Save
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
