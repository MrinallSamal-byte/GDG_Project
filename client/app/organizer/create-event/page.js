'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext';
import { eventApi } from '../../../lib/api';

const categoryOptions = [
    { value: 'hackathon', label: 'Hackathon' },
    { value: 'coding_contest', label: 'Coding Contest' },
    { value: 'workshop', label: 'Workshop' },
    { value: 'quiz', label: 'Quiz / Competition' },
    { value: 'design', label: 'Design Challenge' },
    { value: 'ideathon', label: 'Ideathon' },
    { value: 'paper_presentation', label: 'Paper Presentation' },
    { value: 'case_study', label: 'Case Study' },
    { value: 'cultural', label: 'Cultural' },
    { value: 'sports', label: 'Sports' },
    { value: 'other', label: 'Other' },
];

export default function CreateEventPage() {
    const { user, isOrganizer } = useAuth();
    const router = useRouter();
    const [currentStep, setCurrentStep] = useState(1);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const [form, setForm] = useState({
        title: '',
        description: '',
        category: 'hackathon',
        mode: 'offline',
        venue: '',
        platformLink: '',
        registrationStart: '',
        registrationEnd: '',
        eventStart: '',
        eventEnd: '',
        participationType: 'both',
        minTeamSize: 2,
        maxTeamSize: 4,
        allowTeamCreation: true,
        allowJoinRequests: true,
        eligibility: '',
        prizePoolTotal: 0,
        hasParticipationCert: true,
        hasMeritCert: false,
        maxParticipants: '',
        registrationFee: 0,
        contactEmail: user?.email || '',
        contactPhone: '',
        rules: '',
    });

    const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);

        try {
            const payload = {
                ...form,
                prizePoolTotal: parseFloat(form.prizePoolTotal) || 0,
                registrationFee: parseFloat(form.registrationFee) || 0,
                maxParticipants: form.maxParticipants ? parseInt(form.maxParticipants) : null,
                minTeamSize: parseInt(form.minTeamSize),
                maxTeamSize: parseInt(form.maxTeamSize),
                registrationStart: form.registrationStart ? new Date(form.registrationStart).toISOString() : undefined,
                registrationEnd: form.registrationEnd ? new Date(form.registrationEnd).toISOString() : undefined,
                eventStart: form.eventStart ? new Date(form.eventStart).toISOString() : undefined,
                eventEnd: form.eventEnd ? new Date(form.eventEnd).toISOString() : undefined,
            };

            const res = await eventApi.create(payload);
            router.push(`/events/${res.data.event.id}`);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to create event.');
        } finally {
            setSubmitting(false);
        }
    };

    const steps = ['Basic Info', 'Dates & Venue', 'Participation', 'Details'];

    return (
        <div className="max-w-3xl mx-auto px-4 py-8 page-enter">
            <h1 className="text-2xl font-bold text-surface-900 mb-2">Create New Event</h1>
            <p className="text-surface-700/60 mb-8">Fill in the details to publish your event on CampusArena.</p>

            {/* Step Indicators */}
            <div className="flex items-center gap-2 mb-8">
                {steps.map((label, i) => (
                    <button
                        key={label}
                        type="button"
                        onClick={() => setCurrentStep(i + 1)}
                        className="flex items-center gap-2 flex-1"
                    >
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${currentStep > i ? 'bg-brand-600 text-white' : currentStep === i + 1 ? 'bg-brand-100 text-brand-700 ring-2 ring-brand-300' : 'bg-surface-200 text-surface-700/40'
                            }`}>
                            {currentStep > i ? '✓' : i + 1}
                        </div>
                        <span className={`text-xs font-medium hidden sm:block ${currentStep === i + 1 ? 'text-brand-700' : 'text-surface-700/40'}`}>
                            {label}
                        </span>
                    </button>
                ))}
            </div>

            <form onSubmit={handleSubmit}>
                {error && (
                    <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200 mb-4">{error}</div>
                )}

                {/* Step 1: Basic Info */}
                {currentStep === 1 && (
                    <div className="card p-6 space-y-4 animate-fade-in">
                        <div>
                            <label className="block text-sm font-medium text-surface-700 mb-1">Event Title *</label>
                            <input type="text" required value={form.title} onChange={(e) => update('title', e.target.value)} className="input-field" placeholder="Give your event a name" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-surface-700 mb-1">Description</label>
                            <textarea value={form.description} onChange={(e) => update('description', e.target.value)} className="input-field min-h-[150px]" placeholder="Describe your event in detail..." />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Category *</label>
                                <select value={form.category} onChange={(e) => update('category', e.target.value)} className="input-field">
                                    {categoryOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Mode *</label>
                                <select value={form.mode} onChange={(e) => update('mode', e.target.value)} className="input-field">
                                    <option value="online">Online</option>
                                    <option value="offline">Offline</option>
                                    <option value="hybrid">Hybrid</option>
                                </select>
                            </div>
                        </div>
                        <button type="button" onClick={() => setCurrentStep(2)} className="btn-primary w-full py-3">Next: Dates & Venue</button>
                    </div>
                )}

                {/* Step 2: Dates & Venue */}
                {currentStep === 2 && (
                    <div className="card p-6 space-y-4 animate-fade-in">
                        <div>
                            <label className="block text-sm font-medium text-surface-700 mb-1">Venue / Location</label>
                            <input type="text" value={form.venue} onChange={(e) => update('venue', e.target.value)} className="input-field" placeholder="College auditorium, Hall 2, etc." />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-surface-700 mb-1">Platform Link (if online)</label>
                            <input type="url" value={form.platformLink} onChange={(e) => update('platformLink', e.target.value)} className="input-field" placeholder="https://meet.google.com/..." />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Registration Opens</label>
                                <input type="datetime-local" value={form.registrationStart} onChange={(e) => update('registrationStart', e.target.value)} className="input-field" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Registration Closes</label>
                                <input type="datetime-local" value={form.registrationEnd} onChange={(e) => update('registrationEnd', e.target.value)} className="input-field" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Event Start</label>
                                <input type="datetime-local" value={form.eventStart} onChange={(e) => update('eventStart', e.target.value)} className="input-field" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Event End</label>
                                <input type="datetime-local" value={form.eventEnd} onChange={(e) => update('eventEnd', e.target.value)} className="input-field" />
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <button type="button" onClick={() => setCurrentStep(1)} className="btn-secondary flex-1 py-3">Back</button>
                            <button type="button" onClick={() => setCurrentStep(3)} className="btn-primary flex-1 py-3">Next: Participation</button>
                        </div>
                    </div>
                )}

                {/* Step 3: Participation Settings */}
                {currentStep === 3 && (
                    <div className="card p-6 space-y-4 animate-fade-in">
                        <div>
                            <label className="block text-sm font-medium text-surface-700 mb-1">Participation Type</label>
                            <select value={form.participationType} onChange={(e) => update('participationType', e.target.value)} className="input-field">
                                <option value="individual">Individual Only</option>
                                <option value="team">Team Only</option>
                                <option value="both">Both (Individual & Team)</option>
                            </select>
                        </div>

                        {(form.participationType === 'team' || form.participationType === 'both') && (
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-surface-700 mb-1">Min Team Size</label>
                                    <input type="number" min="2" value={form.minTeamSize} onChange={(e) => update('minTeamSize', e.target.value)} className="input-field" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-surface-700 mb-1">Max Team Size</label>
                                    <input type="number" min="2" value={form.maxTeamSize} onChange={(e) => update('maxTeamSize', e.target.value)} className="input-field" />
                                </div>
                                <label className="flex items-center gap-2 col-span-2">
                                    <input type="checkbox" checked={form.allowTeamCreation} onChange={(e) => update('allowTeamCreation', e.target.checked)} className="w-4 h-4 text-brand-600" />
                                    <span className="text-sm text-surface-700">Allow participants to create their own teams</span>
                                </label>
                                <label className="flex items-center gap-2 col-span-2">
                                    <input type="checkbox" checked={form.allowJoinRequests} onChange={(e) => update('allowJoinRequests', e.target.checked)} className="w-4 h-4 text-brand-600" />
                                    <span className="text-sm text-surface-700">Allow join requests to teams</span>
                                </label>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Max Participants</label>
                                <input type="number" value={form.maxParticipants} onChange={(e) => update('maxParticipants', e.target.value)} className="input-field" placeholder="Leave empty for unlimited" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Registration Fee (₹)</label>
                                <input type="number" min="0" value={form.registrationFee} onChange={(e) => update('registrationFee', e.target.value)} className="input-field" placeholder="0 for free" />
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button type="button" onClick={() => setCurrentStep(2)} className="btn-secondary flex-1 py-3">Back</button>
                            <button type="button" onClick={() => setCurrentStep(4)} className="btn-primary flex-1 py-3">Next: Details</button>
                        </div>
                    </div>
                )}

                {/* Step 4: Prize & Contact */}
                {currentStep === 4 && (
                    <div className="card p-6 space-y-4 animate-fade-in">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Total Prize Pool (₹)</label>
                                <input type="number" min="0" value={form.prizePoolTotal} onChange={(e) => update('prizePoolTotal', e.target.value)} className="input-field" />
                            </div>
                            <div className="flex items-end gap-4">
                                <label className="flex items-center gap-2">
                                    <input type="checkbox" checked={form.hasParticipationCert} onChange={(e) => update('hasParticipationCert', e.target.checked)} className="w-4 h-4 text-brand-600" />
                                    <span className="text-sm text-surface-700">Participation Cert</span>
                                </label>
                                <label className="flex items-center gap-2">
                                    <input type="checkbox" checked={form.hasMeritCert} onChange={(e) => update('hasMeritCert', e.target.checked)} className="w-4 h-4 text-brand-600" />
                                    <span className="text-sm text-surface-700">Merit Cert</span>
                                </label>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-surface-700 mb-1">Eligibility</label>
                            <input type="text" value={form.eligibility} onChange={(e) => update('eligibility', e.target.value)} className="input-field" placeholder="Open to all / CSE only / etc." />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-surface-700 mb-1">Rules & Guidelines</label>
                            <textarea value={form.rules} onChange={(e) => update('rules', e.target.value)} className="input-field min-h-[120px]" placeholder="Write the rules for your event..." />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Contact Email</label>
                                <input type="email" value={form.contactEmail} onChange={(e) => update('contactEmail', e.target.value)} className="input-field" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Contact Phone</label>
                                <input type="tel" value={form.contactPhone} onChange={(e) => update('contactPhone', e.target.value)} className="input-field" />
                            </div>
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button type="button" onClick={() => setCurrentStep(3)} className="btn-secondary flex-1 py-3">Back</button>
                            <button type="submit" disabled={submitting} className="btn-primary flex-1 py-3">
                                {submitting ? 'Publishing...' : 'Publish Event'}
                            </button>
                        </div>
                    </div>
                )}
            </form>
        </div>
    );
}
