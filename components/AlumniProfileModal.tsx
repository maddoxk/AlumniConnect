import React, { useEffect, useState } from 'react';
import { X, UserPlus, Pencil, CheckCircle2 } from 'lucide-react';
import { AlumniProfile, EngagementAvailability } from '../types';
import { ENGAGEMENT_OPTIONS, getEngagementAvailability } from '../services/db';

interface AlumniProfileModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialProfile?: AlumniProfile;
  existingIndustries?: string[];
  onClose: () => void;
  onSave: (profile: AlumniProfile) => void;
}

interface FormState {
  name: string;
  email: string;
  gradYear: string;
  major: string;
  currentRole: string;
  headline: string;
  company: string;
  industry: string;
  location: string;
  skillsText: string;
  linkedinUrl: string;
  bio: string;
  engagementAvailability: EngagementAvailability;
}

const buildInitialFormState = (profile?: AlumniProfile): FormState => ({
  name: profile?.name || '',
  email: profile?.email || '',
  gradYear: profile?.gradYear ? String(profile.gradYear) : '2025',
  major: profile?.major || '',
  currentRole: profile?.currentRole || '',
  headline: profile?.headline || '',
  company: profile?.company || '',
  industry: profile?.industry && profile.industry !== '-' ? profile.industry : '',
  location: profile?.location || 'Denver, CO',
  skillsText: (profile?.skills || []).join(', '),
  linkedinUrl: profile?.linkedinUrl || '',
  bio: profile?.bio || '',
  engagementAvailability: getEngagementAvailability(profile),
});

const INPUT_CLASS =
  'w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400 focus:bg-white text-slate-900 transition-colors placeholder:text-slate-400';
const LABEL_CLASS = 'block text-[11px] font-semibold text-slate-700 mb-1';

/**
 * Shared modal dialog for manually creating a new alumnus profile or editing an existing one.
 */
const AlumniProfileModal: React.FC<AlumniProfileModalProps> = ({
  isOpen,
  mode,
  initialProfile,
  existingIndustries = [],
  onClose,
  onSave,
}) => {
  const [form, setForm] = useState<FormState>(() => buildInitialFormState(initialProfile));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialFormState(mode === 'edit' ? initialProfile : undefined));
      setError(null);
    }
  }, [isOpen, mode, initialProfile]);

  if (!isOpen) return null;

  const updateField = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const toggleEngagement = (key: keyof EngagementAvailability) => {
    setForm(prev => ({
      ...prev,
      engagementAvailability: {
        ...prev.engagementAvailability,
        [key]: !prev.engagementAvailability[key],
      },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const name = form.name.trim();
    const email = form.email.trim();
    const major = form.major.trim();
    const currentRole = form.currentRole.trim();
    const company = form.company.trim();
    const gradYearNum = parseInt(form.gradYear, 10);

    if (!name || !email || !major || !currentRole || !company) {
      setError('Please complete all required fields (Name, Email, Major, Role, and Company).');
      return;
    }
    if (Number.isNaN(gradYearNum) || gradYearNum < 1950 || gradYearNum > 2035) {
      setError('Please enter a valid graduation year between 1950 and 2035.');
      return;
    }

    const linkedinUrl = form.linkedinUrl.trim();
    if (linkedinUrl && !/^https?:\/\//i.test(linkedinUrl)) {
      setError('LinkedIn URL must start with http:// or https://.');
      return;
    }

    const skills = form.skillsText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    const location = form.location.trim() || 'Denver, CO';
    const industry = form.industry.trim() || 'General Industry';
    const headline = form.headline.trim() || `${currentRole} at ${company}`;
    const today = new Date().toLocaleDateString('en-US');

    const profile: AlumniProfile = {
      ...(mode === 'edit' && initialProfile ? initialProfile : {}),
      id:
        mode === 'edit' && initialProfile
          ? initialProfile.id
          : `alum-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'record'}-${Date.now()}`,
      name,
      email,
      gradYear: gradYearNum,
      major,
      currentRole,
      headline,
      company,
      industry,
      location,
      skills,
      linkedinUrl: linkedinUrl || undefined,
      bio:
        form.bio.trim() ||
        `${name} is a University of Denver alumnus (Class of ${gradYearNum}, ${major}). Currently based in ${location}, working as ${headline}.`,
      lastUpdated: today,
      engagementAvailability: form.engagementAvailability,
    };

    onSave(profile);
    onClose();
  };

  const isEdit = mode === 'edit';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-elevated w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
              {isEdit ? <Pencil size={16} /> : <UserPlus size={16} />}
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {isEdit ? 'Edit Alumnus Profile' : 'Add Alumnus Record'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {isEdit
                  ? 'Update career credentials, contact info, and engagement preferences'
                  : 'Manually enroll an alumnus into the Pioneer directory'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-colors"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Jordan Rivera"
                className={INPUT_CLASS}
                value={form.name}
                onChange={e => updateField('name', e.target.value)}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Email Address *</label>
              <input
                type="email"
                required
                placeholder="e.g. jordan.rivera@alumni.du.edu"
                className={INPUT_CLASS}
                value={form.email}
                onChange={e => updateField('email', e.target.value)}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Graduation Year *</label>
              <input
                type="number"
                required
                min={1950}
                max={2035}
                className={INPUT_CLASS}
                value={form.gradYear}
                onChange={e => updateField('gradYear', e.target.value)}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Degree / Major *</label>
              <input
                type="text"
                required
                placeholder="e.g. Finance"
                className={INPUT_CLASS}
                value={form.major}
                onChange={e => updateField('major', e.target.value)}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Current Role / Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Senior Product Manager"
                className={INPUT_CLASS}
                value={form.currentRole}
                onChange={e => updateField('currentRole', e.target.value)}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Company / Organization *</label>
              <input
                type="text"
                required
                placeholder="e.g. Charles Schwab"
                className={INPUT_CLASS}
                value={form.company}
                onChange={e => updateField('company', e.target.value)}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>Industry Vertical</label>
              <input
                type="text"
                list="alumni-industry-options"
                placeholder="e.g. Financial Services"
                className={INPUT_CLASS}
                value={form.industry}
                onChange={e => updateField('industry', e.target.value)}
              />
              {existingIndustries.length > 0 && (
                <datalist id="alumni-industry-options">
                  {existingIndustries.map(ind => (
                    <option key={ind} value={ind} />
                  ))}
                </datalist>
              )}
            </div>

            <div>
              <label className={LABEL_CLASS}>Metro Location</label>
              <input
                type="text"
                placeholder="e.g. Denver, CO"
                className={INPUT_CLASS}
                value={form.location}
                onChange={e => updateField('location', e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Profile Headline</label>
              <input
                type="text"
                placeholder="Defaults to Role at Company if blank"
                className={INPUT_CLASS}
                value={form.headline}
                onChange={e => updateField('headline', e.target.value)}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>LinkedIn URL</label>
              <input
                type="url"
                placeholder="https://www.linkedin.com/in/..."
                className={INPUT_CLASS}
                value={form.linkedinUrl}
                onChange={e => updateField('linkedinUrl', e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Core Competencies & Skills (comma-separated)</label>
            <input
              type="text"
              placeholder="e.g. Financial Modeling, Data Analytics, Leadership"
              className={INPUT_CLASS}
              value={form.skillsText}
              onChange={e => updateField('skillsText', e.target.value)}
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>Background Summary</label>
            <textarea
              rows={3}
              placeholder="Brief career summary, notable honors, or university involvement..."
              className={INPUT_CLASS}
              value={form.bio}
              onChange={e => updateField('bio', e.target.value)}
            />
          </div>

          {/* Campus Engagement Availability */}
          <div>
            <label className={LABEL_CLASS}>Campus Engagement Availability</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              {ENGAGEMENT_OPTIONS.map(opt => {
                const active = form.engagementAvailability[opt.key];
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => toggleEngagement(opt.key)}
                    className={`flex items-center space-x-2 p-2.5 rounded-lg border text-left text-xs transition-colors ${
                      active
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 font-medium'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100/70'
                    }`}
                  >
                    <CheckCircle2
                      size={15}
                      className={active ? 'text-emerald-600 shrink-0' : 'text-slate-300 shrink-0'}
                    />
                    <span className="leading-snug">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex justify-end space-x-2.5 pt-3 border-t border-slate-100">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {isEdit ? 'Save Profile Changes' : 'Add to Directory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AlumniProfileModal;
