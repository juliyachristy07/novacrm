import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Eye, FileCheck, FileText, Package, Plus, Receipt, Upload } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { CRMDocument, Invoice, Proposal } from '../../types/crm';
import {
  Modal,
  StatusText,
  formatCurrency,
  formatShortDate,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/Primitives';

export function BusinessView({
  initialTab = 'proposals',
}: {
  initialTab?: 'proposals' | 'invoices' | 'products' | 'documents';
}) {
  const {
    proposals,
    invoices,
    products,
    documents,
    companies,
    team,
    currentWorkspace,
    addProposal,
    updateProposalStatus,
    convertProposalToInvoice,
    addInvoice,
    markInvoicePaid,
    addProduct,
    addDocument,
  } = useCRM();

  const [tab, setTab] = useState<'proposals' | 'invoices' | 'products' | 'documents'>(initialTab);
  const [modalOpen, setModalOpen] = useState(false);

  const [previewProposal, setPreviewProposal] = useState<Proposal | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [previewDocument, setPreviewDocument] = useState<CRMDocument | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const [proposalForm, setProposalForm] = useState({
    title: '',
    companyId: companies[0]?.id || '',
    amount: 35000,
    validUntil: '2027-01-31',
    summary: '',
  });
  const [invoiceForm, setInvoiceForm] = useState({
    invoiceNumber: `INV-2026-${1045 + invoices.length}`,
    companyId: companies[0]?.id || '',
    amount: 15000,
    dueDate: '2027-01-15',
  });
  const [productForm, setProductForm] = useState({
    name: '',
    sku: 'SRV-NEW-01',
    category: 'Consulting' as 'Retainer' | 'Consulting' | 'Software' | 'Implementation',
    unitPrice: 12000,
    billingCycle: 'One-Time' as 'One-Time' | 'Monthly' | 'Annual',
  });
  const [docForm, setDocForm] = useState({
    title: '',
    category: 'SOW' as 'Contract' | 'MSA' | 'Deck' | 'SOW' | 'Brief',
    companyId: companies[0]?.id || '',
    sizeLabel: '1.2 MB',
  });

  const handleSubmitModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'proposals' && proposalForm.title.trim()) {
      addProposal({ ...proposalForm, status: 'Sent' });
    } else if (tab === 'invoices' && invoiceForm.invoiceNumber.trim()) {
      addInvoice({ ...invoiceForm, status: 'Sent' });
    } else if (tab === 'products' && productForm.name.trim()) {
      addProduct({ ...productForm, active: true });
    } else if (tab === 'documents' && docForm.title.trim()) {
      addDocument(docForm);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#111115] border border-white/[0.08] rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#09090B] border border-white/[0.08] rounded-lg">
          {[
            { id: 'proposals', label: 'Proposals', icon: FileCheck },
            { id: 'invoices', label: 'Invoices & Payments', icon: Receipt },
            { id: 'products', label: 'Products & Services', icon: Package },
            { id: 'documents', label: 'Documents', icon: FileText },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer ${
                  active ? 'text-[#E7C873] font-medium' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="business-active-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-[#17171D] rounded-md"
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        <button type="button" onClick={() => setModalOpen(true)} className={primaryBtnClass}>
          {tab === 'documents' ? <Upload className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>
            {tab === 'proposals'
              ? 'New Proposal'
              : tab === 'invoices'
                ? 'New Invoice'
                : tab === 'products'
                  ? 'Add Service'
                  : 'Upload Document'}
          </span>
        </button>
      </div>

      {tab === 'proposals' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-400">
                  <th className="py-3 px-4">Proposal</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Valid Until</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {proposals.map((prp) => {
                  const comp = companies.find((c) => c.id === prp.companyId);
                  return (
                    <tr key={prp.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-[#F5F2EB]">{prp.title}</p>
                        <p className="text-[11px] text-zinc-500 mt-0.5">{prp.summary}</p>
                      </td>
                      <td className="py-3.5 px-4 text-zinc-300">{comp?.name || '—'}</td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular text-[#E7C873] font-semibold">
                        {formatCurrency(prp.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText
                          label={prp.status}
                          tone={
                            prp.status === 'Accepted'
                              ? 'emerald'
                              : prp.status === 'Declined'
                                ? 'crimson'
                                : prp.status === 'Viewed'
                                  ? 'gold'
                                  : 'amber'
                          }
                        />
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular text-zinc-400">
                        {formatShortDate(prp.validUntil)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setPreviewProposal(prp)}
                            className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Preview</span>
                          </button>
                          {prp.status !== 'Accepted' && (
                            <button
                              type="button"
                              onClick={() => convertProposalToInvoice(prp.id)}
                              className="text-xs text-[#E7C873] hover:underline cursor-pointer"
                            >
                              Accept & Invoice
                            </button>
                          )}
                          {prp.status === 'Draft' && (
                            <button
                              type="button"
                              onClick={() => updateProposalStatus(prp.id, 'Sent')}
                              className="text-xs text-zinc-400 hover:text-white cursor-pointer"
                            >
                              Mark Sent
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'invoices' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-400">
                  <th className="py-3 px-4">Invoice Number</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Payment Status</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {invoices.map((inv) => {
                  const comp = companies.find((c) => c.id === inv.companyId);
                  return (
                    <tr key={inv.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4 font-mono-tabular font-medium text-[#F5F2EB]">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3.5 px-4 text-zinc-300">{comp?.name || '—'}</td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold text-[#E7C873]">
                        {formatCurrency(inv.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText
                          label={inv.status}
                          tone={
                            inv.status === 'Paid'
                              ? 'emerald'
                              : inv.status === 'Overdue'
                                ? 'crimson'
                                : inv.status === 'Sent'
                                  ? 'amber'
                                  : 'neutral'
                          }
                        />
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular text-zinc-400">{formatShortDate(inv.dueDate)}</td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setPreviewInvoice(inv)}
                            className="text-xs text-zinc-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Preview</span>
                          </button>
                          {inv.status !== 'Paid' ? (
                            <button
                              type="button"
                              onClick={() => markInvoicePaid(inv.id)}
                              className="text-xs text-emerald-400 hover:underline font-medium cursor-pointer"
                            >
                              Record Payment
                            </button>
                          ) : (
                            <span className="text-[11px] text-zinc-500 font-mono-tabular">
                              Settled {formatShortDate(inv.paidAt)}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map((prod) => (
            <div key={prod.id} className="bg-[#111115] border border-white/[0.08] rounded-xl p-5 flex justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#F5F2EB]">{prod.name}</p>
                <p className="text-xs text-zinc-400 mt-1">
                  {prod.category} · SKU <span className="font-mono-tabular">{prod.sku}</span>
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-base font-bold text-[#E7C873] font-mono-tabular">
                  {formatCurrency(prod.unitPrice)}
                </p>
                <p className="text-[11px] text-zinc-500">{prod.billingCycle}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'documents' && (
        <div className="bg-[#111115] border border-white/[0.08] rounded-xl divide-y divide-white/[0.06]">
          {documents.map((doc) => {
            const comp = companies.find((c) => c.id === doc.companyId);
            const owner = team.find((m) => m.id === doc.ownerId);
            return (
              <div key={doc.id} className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-medium text-[#F5F2EB]">{doc.title}</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {doc.category} {comp ? `· ${comp.name}` : ''} · {owner?.name || 'Team'}
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right font-mono-tabular text-zinc-400">
                    <p>{doc.sizeLabel}</p>
                    <p className="text-[11px] text-zinc-500">{formatShortDate(doc.updatedAt)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewDocument(doc)}
                    className={secondaryBtnClass}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          tab === 'proposals'
            ? 'Create Client Proposal'
            : tab === 'invoices'
              ? 'Issue New Invoice'
              : tab === 'products'
                ? 'Add Product / Service'
                : 'Upload Workspace Document'
        }
      >
        <form onSubmit={handleSubmitModal} className="space-y-4">
          {tab === 'proposals' && (
            <>
              <div>
                <label className={labelClass}>Proposal Title *</label>
                <input
                  type="text"
                  required
                  value={proposalForm.title}
                  onChange={(e) => setProposalForm({ ...proposalForm, title: e.target.value })}
                  className={inputClass}
                  placeholder="PROP-2026-095 · Advisory Scope"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Client Company</label>
                  <select
                    value={proposalForm.companyId}
                    onChange={(e) => setProposalForm({ ...proposalForm, companyId: e.target.value })}
                    className={inputClass}
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Amount ($)</label>
                  <input
                    type="number"
                    value={proposalForm.amount}
                    onChange={(e) => setProposalForm({ ...proposalForm, amount: Number(e.target.value) })}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Scope Summary</label>
                <textarea
                  rows={2}
                  value={proposalForm.summary}
                  onChange={(e) => setProposalForm({ ...proposalForm, summary: e.target.value })}
                  className={inputClass}
                />
              </div>
            </>
          )}

          {tab === 'invoices' && (
            <>
              <div>
                <label className={labelClass}>Invoice Number *</label>
                <input
                  type="text"
                  required
                  value={invoiceForm.invoiceNumber}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, invoiceNumber: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Company</label>
                  <select
                    value={invoiceForm.companyId}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, companyId: e.target.value })}
                    className={inputClass}
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Amount ($)</label>
                  <input
                    type="number"
                    value={invoiceForm.amount}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: Number(e.target.value) })}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Due Date</label>
                <input
                  type="date"
                  value={invoiceForm.dueDate}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })}
                  className={inputClass}
                />
              </div>
            </>
          )}

          {tab === 'products' && (
            <>
              <div>
                <label className={labelClass}>Service / Product Name *</label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Unit Price ($)</label>
                  <input
                    type="number"
                    value={productForm.unitPrice}
                    onChange={(e) => setProductForm({ ...productForm, unitPrice: Number(e.target.value) })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Billing Cycle</label>
                  <select
                    value={productForm.billingCycle}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        billingCycle: e.target.value as 'One-Time' | 'Monthly' | 'Annual',
                      })
                    }
                    className={inputClass}
                  >
                    <option value="One-Time">One-Time</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Annual">Annual</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {tab === 'documents' && (
            <>
              <div>
                <label className={labelClass}>Select File to Upload (Optional)</label>
                <input
                  type="file"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const kb = Math.max(1, Math.round(file.size / 1024));
                    const sizeLabel = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
                    setDocForm((prev) => ({ ...prev, title: file.name, sizeLabel }));
                  }}
                  className="block w-full text-xs text-zinc-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-white/[0.08] file:bg-[#17171D] file:text-xs file:text-[#E7C873]"
                />
              </div>
              <div>
                <label className={labelClass}>Document Filename / Title *</label>
                <input
                  type="text"
                  required
                  value={docForm.title}
                  onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                  className={inputClass}
                  placeholder="Solstice_Health_SOW_2027.pdf"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Category</label>
                  <select
                    value={docForm.category}
                    onChange={(e) =>
                      setDocForm({ ...docForm, category: e.target.value as 'Contract' | 'MSA' | 'Deck' | 'SOW' | 'Brief' })
                    }
                    className={inputClass}
                  >
                    <option value="SOW">SOW</option>
                    <option value="MSA">MSA</option>
                    <option value="Contract">Contract</option>
                    <option value="Deck">Deck</option>
                    <option value="Brief">Brief</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Account</label>
                  <select
                    value={docForm.companyId}
                    onChange={(e) => setDocForm({ ...docForm, companyId: e.target.value })}
                    className={inputClass}
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Save Record
            </button>
          </div>
        </form>
      </Modal>

      {/* Proposal Preview Modal */}
      <Modal
        open={Boolean(previewProposal)}
        onClose={() => setPreviewProposal(null)}
        title={previewProposal?.title || 'Proposal Preview'}
        subtitle={
          previewProposal
            ? `${companies.find((c) => c.id === previewProposal.companyId)?.name || 'Client'} · Valid until ${formatShortDate(previewProposal.validUntil)}`
            : undefined
        }
      >
        {previewProposal && (
          <div className="space-y-4 text-xs">
            <div className="p-5 rounded-xl bg-[#09090B] border border-[#D4AF37]/30 space-y-3">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <span className="font-semibold text-[#E7C873]">{currentWorkspace.name}</span>
                <StatusText label={previewProposal.status} tone="gold" />
              </div>
              <p className="text-zinc-200 leading-relaxed">
                {previewProposal.summary || 'Executive engagement deliverables, advisory milestones, and implementation roadmap.'}
              </p>
              <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between">
                <span className="text-zinc-400">Commercial Total</span>
                <span className="text-lg font-bold text-[#E7C873] font-mono-tabular">
                  {formatCurrency(previewProposal.amount)}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              {previewProposal.status !== 'Accepted' && (
                <button
                  type="button"
                  onClick={() => {
                    convertProposalToInvoice(previewProposal.id);
                    setPreviewProposal(null);
                  }}
                  className={primaryBtnClass}
                >
                  Accept & Convert to Invoice
                </button>
              )}
              <button type="button" onClick={() => setPreviewProposal(null)} className={secondaryBtnClass}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Invoice Preview Modal */}
      <Modal
        open={Boolean(previewInvoice)}
        onClose={() => setPreviewInvoice(null)}
        title={previewInvoice?.invoiceNumber || 'Invoice Preview'}
        subtitle={
          previewInvoice
            ? `${companies.find((c) => c.id === previewInvoice.companyId)?.name || 'Client'} · Due ${formatShortDate(previewInvoice.dueDate)}`
            : undefined
        }
      >
        {previewInvoice && (
          <div className="space-y-4 text-xs">
            <div className="p-5 rounded-xl bg-[#09090B] border border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">Issued By: {currentWorkspace.name}</span>
                <StatusText
                  label={previewInvoice.status}
                  tone={previewInvoice.status === 'Paid' ? 'emerald' : previewInvoice.status === 'Overdue' ? 'crimson' : 'amber'}
                />
              </div>
              <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between">
                <span className="text-zinc-400">Amount Due</span>
                <span className="text-xl font-bold text-[#E7C873] font-mono-tabular">
                  {formatCurrency(previewInvoice.amount)}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              {previewInvoice.status !== 'Paid' && (
                <button
                  type="button"
                  onClick={() => {
                    markInvoicePaid(previewInvoice.id);
                    setPreviewInvoice(null);
                  }}
                  className={primaryBtnClass}
                >
                  Record Payment
                </button>
              )}
              <button type="button" onClick={() => setPreviewInvoice(null)} className={secondaryBtnClass}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Document Preview Modal */}
      <Modal
        open={Boolean(previewDocument)}
        onClose={() => setPreviewDocument(null)}
        title={previewDocument?.title || 'Document Preview'}
        subtitle={previewDocument ? `${previewDocument.category} · ${previewDocument.sizeLabel}` : undefined}
      >
        {previewDocument && (
          <div className="space-y-4 text-xs">
            <div className="p-5 rounded-xl bg-[#09090B] border border-white/[0.08] space-y-2 text-zinc-300">
              <p className="font-semibold text-[#F5F2EB]">Workspace Document Record</p>
              <p>
                Account:{' '}
                <span className="text-white">
                  {companies.find((c) => c.id === previewDocument.companyId)?.name || 'General Workspace'}
                </span>
              </p>
              <p>Last Updated: {formatShortDate(previewDocument.updatedAt)}</p>
              <p className="text-zinc-400 pt-2">
                Stored securely in {currentWorkspace.name} Document Vault and linked to account executive activity logs.
              </p>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setPreviewDocument(null)} className={primaryBtnClass}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
