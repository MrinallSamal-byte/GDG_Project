'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { eventApi, registrationApi, formFieldApi } from '../../../../lib/api';
import { useAuth } from '../../../../context/AuthContext';

const roleOptions = [
    'Frontend Developer', 'Backend Developer', 'Full Stack Developer',
    'Mobile Developer', 'UI/UX Designer', 'ML/AI Engineer',
    'Data Scientist', 'DevOps Engineer', 'Project Manager', 'Other',
];

const techOptions = [
    'React', 'Angular', 'Vue.js', 'Next.js', 'Node.js', 'Express.js',
    'Python', 'Django', 'Flask', 'Java', 'Spring Boot', 'C++',
    'Flutter', 'React Native', 'Swift', 'Kotlin',
    'TensorFlow', 'PyTorch', 'Scikit-learn',
    'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure',
    'MongoDB', 'PostgreSQL', 'MySQL', 'Redis',
    'Figma', 'Adobe XD', 'Sketch',
    'Git', 'Linux', 'GraphQL', 'REST API',
];

export default function RegisterForEventPage() {
    const { id } = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user } = useAuth();
    const [event, setEvent] = useState(null);
    const [customFields, setCustomFields] = useState([]);
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const preselectedTeamId = searchParams.get('teamId');

    const [form, setForm] = useState({
        registrationType: preselectedTeamId ? 'team' : 'individual',
        teamName: '',
        maxMembers: 4,
        isOpen: true,
        lookingForTeam: false,
        preferredRole: '',
        selectedTechStacks: [],
        customResponses: {},
        teamId: preselectedTeamId ? parseInt(preselectedTeamId) : null,
    });

    useEffect(() => {
        const loadData = async () => {
            try {
                const [eventRes, fieldsRes] = await Promise.all([
                    eventApi.getById(id),
                    formFieldApi.getFields(id),
                ]);
                setEvent(eventRes.data.event);
                setCustomFields(fieldsRes.data.fields);
            } catch (err) {
                console.error('Failed to load event data:', err);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [id]);

    const updateForm = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
    };

    const toggleTechStack = (tech) => {
        setForm((prev) => {
            const exists = prev.selectedTechStacks.includes(tech);
            return {
                ...prev,
                selectedTechStacks: exists
                    ? prev.selectedTechStacks.filter((t) => t !== tech)
                    : [...prev.selectedTechStacks, tech],
            };
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);

        try {
            const payload = {
                registrationType: form.registrationType,
                lookingForTeam: form.lookingForTeam,
                preferredRole: form.preferredRole || undefined,
                techStacks: form.selectedTechStacks.map((ts, i) => ({
                    techName: ts,
                    isPrimary: i < 3, // First 3 are primary
                })),
                customResponses: Object.entries(form.customResponses).map(([fieldId, value]) => ({
                    fieldId: parseInt(fieldId),
                    responseValue: value,
                })),
            };

            if (form.registrationType === 'team') {
                if (form.teamId) {
                    payload.teamId = form.teamId;
                } else {
                    payload.teamName = form.teamName;
                    payload.maxMembers = form.maxMembers;
                    payload.isOpen = form.isOpen;
                }
            }

            await registrationApi.register(id, payload);
            router.push(`/dashboard?registered=${id}`);
        } catch (err) {
            setError(err.response?.data?.error || 'Registration failed. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <div className="max-w-2xl mx-auto px-4 py-8"><div className="skeleton h-96" /></div>;
    }

    if (!event) {
        return <div className="max-w-2xl mx-auto px-4 py-16 text-center"><h2>Event not found</h2></div>;
    }

    const isTeamEvent = event.participationType === 'team' || event.participationType === 'both';
    const totalSteps = isTeamEvent ? 5 : 4;

    return (
        <div className="max-w-2xl mx-auto px-4 py-8 page-enter">
            {/* Event summary header */}
            <div className="card p-5 mb-6 flex items-center gap-4">
                <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-brand-400 to-accent-400 flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
                    {event.title?.charAt(0)}
                </div>
                <div>
                    <h2 className="font-bold text-surface-900 text-lg">{event.title}</h2>
                    <p className="text-sm text-surface-700/60">Registration Form</p>
                </div>
            </div>

            {/* Step Progress */}
            <div className="flex items-center gap-1 mb-8">
                {Array.from({ length: totalSteps }).map((_, i) => (
                    <div
                        key={i}
                        className={`flex-1 h-1.5 rounded-full transition-colors ${step > i ? 'bg-brand-500' : step === i + 1 ? 'bg-brand-300' : 'bg-surface-200'
                            }`}
                    />
                ))}
            </div>

            <form onSubmit={handleSubmit}>
                {error && (
                    <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200 mb-4">
                        {error}
                    </div>
                )}

                {/* Step 1: Participation Type */}
                {step === 1 && (
                    <div className="card p-6 space-y-4 animate-fade-in">
                        <h3 className="text-lg font-semibold text-surface-900">Choose Participation Type</h3>

                        {(event.participationType === 'individual' || event.participationType === 'both') && (
                            <label className={`card p-4 flex items-center gap-3 cursor-pointer ${form.registrationType === 'individual' ? 'border-2 border-brand-500 bg-brand-50/50' : ''
                                }`}>
                                <input
                                    type="radio"
                                    name="regType"
                                    checked={form.registrationType === 'individual'}
                                    onChange={() => updateForm('registrationType', 'individual')}
                                    className="w-4 h-4 text-brand-600"
                                />
                                <div>
                                    <p className="font-medium text-surface-900">Register as Individual</p>
                                    <p className="text-xs text-surface-700/50">Participate on your own</p>
                                </div>
                            </label>
                        )}

                        {isTeamEvent && (
                            <>
                                <label className={`card p-4 flex items-center gap-3 cursor-pointer ${form.registrationType === 'team' && !form.teamId ? 'border-2 border-brand-500 bg-brand-50/50' : ''
                                    }`}>
                                    <input
                                        type="radio"
                                        name="regType"
                                        checked={form.registrationType === 'team' && !form.teamId}
                                        onChange={() => { updateForm('registrationType', 'team'); updateForm('teamId', null); }}
                                        className="w-4 h-4 text-brand-600"
                                    />
                                    <div>
                                        <p className="font-medium text-surface-900">Create a New Team</p>
                                        <p className="text-xs text-surface-700/50">Start a team and invite others</p>
                                    </div>
                                </label>

                                <label className={`card p-4 flex items-start gap-3 cursor-pointer ${form.lookingForTeam ? 'border-2 border-brand-500 bg-brand-50/50' : ''
                                    }`}>
                                    <input
                                        type="checkbox"
                                        checked={form.lookingForTeam}
                                        onChange={(e) => updateForm('lookingForTeam', e.target.checked)}
                                        className="w-4 h-4 text-brand-600 mt-0.5"
                                    />
                                    <div>
                                        <p className="font-medium text-surface-900">Looking for a Team</p>
                                        <p className="text-xs text-surface-700/50">Register now, find a team later</p>
                                    </div>
                                </label>
                            </>
                        )}

                        <button type="button" onClick={() => setStep(2)} className="btn-primary w-full py-3 mt-4">
                            Continue
                        </button>
                    </div>
                )}

                {/* Step 2: Personal Info */}
                {step === 2 && (
                    <div className="card p-6 space-y-4 animate-fade-in">
                        <h3 className="text-lg font-semibold text-surface-900">Personal Information</h3>
                        <p className="text-sm text-surface-700/50">Auto-filled from your profile — you can edit if needed.</p>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-surface-700 mb-1">Full Name</label>
                                <input type="text" value={user?.fullName || ''} readOnly className="input-field bg-surface-50" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Email</label>
                                <input type="email" value={user?.email || ''} readOnly className="input-field bg-surface-50" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-surface-700 mb-1">Phone</label>
                                <input type="tel" value={user?.phone || ''} readOnly className="input-field bg-surface-50" />
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button type="button" onClick={() => setStep(1)} className="btn-secondary flex-1 py-3">Back</button>
                            <button type="button" onClick={() => setStep(3)} className="btn-primary flex-1 py-3">Continue</button>
                        </div>
                    </div>
                )}

                {/* Step 3: Tech Stack */}
                {step === 3 && (
                    <div className="card p-6 space-y-4 animate-fade-in">
                        <h3 className="text-lg font-semibold text-surface-900">Tech Stack & Role</h3>

                        <div>
                            <label className="block text-sm font-medium text-surface-700 mb-2">Preferred Role</label>
                            <select
                                value={form.preferredRole}
                                onChange={(e) => updateForm('preferredRole', e.target.value)}
                                className="input-field"
                            >
                                <option value="">Select your role</option>
                                {roleOptions.map((role) => (
                                    <option key={role} value={role}>{role}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-surface-700 mb-2">
                                Select Your Skills ({form.selectedTechStacks.length} selected)
                            </label>
                            <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-3 border border-surface-200 rounded-lg">
                                {techOptions.map((tech) => (
                                    <button
                                        key={tech}
                                        type="button"
                                        onClick={() => toggleTechStack(tech)}
                                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${form.selectedTechStacks.includes(tech)
                                                ? 'bg-brand-600 text-white'
                                                : 'bg-surface-100 text-surface-700 hover:bg-surface-200'
                                            }`}
                                    >
                                        {tech}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button type="button" onClick={() => setStep(2)} className="btn-secondary flex-1 py-3">Back</button>
                            <button type="button" onClick={() => setStep(4)} className="btn-primary flex-1 py-3">Continue</button>
                        </div>
                    </div>
                )}

                {/* Step 4: Custom Fields */}
                {step === 4 && (
                    <div className="card p-6 space-y-4 animate-fade-in">
                        <h3 className="text-lg font-semibold text-surface-900">Additional Information</h3>

                        {customFields.length > 0 ? (
                            customFields.map((field) => (
                                <div key={field.id}>
                                    <label className="block text-sm font-medium text-surface-700 mb-1">
                                        {field.fieldLabel} {field.isRequired && <span className="text-red-500">*</span>}
                                    </label>

                                    {(field.fieldType === 'text' || field.fieldType === 'url' || field.fieldType === 'number') && (
                                        <input
                                            type={field.fieldType === 'url' ? 'url' : field.fieldType === 'number' ? 'number' : 'text'}
                                            required={field.isRequired}
                                            placeholder={field.placeholder || ''}
                                            value={form.customResponses[field.id] || ''}
                                            onChange={(e) => setForm((prev) => ({
                                                ...prev,
                                                customResponses: { ...prev.customResponses, [field.id]: e.target.value },
                                            }))}
                                            className="input-field"
                                        />
                                    )}

                                    {field.fieldType === 'textarea' && (
                                        <textarea
                                            required={field.isRequired}
                                            placeholder={field.placeholder || ''}
                                            value={form.customResponses[field.id] || ''}
                                            onChange={(e) => setForm((prev) => ({
                                                ...prev,
                                                customResponses: { ...prev.customResponses, [field.id]: e.target.value },
                                            }))}
                                            className="input-field min-h-[100px]"
                                        />
                                    )}

                                    {field.fieldType === 'dropdown' && (
                                        <select
                                            required={field.isRequired}
                                            value={form.customResponses[field.id] || ''}
                                            onChange={(e) => setForm((prev) => ({
                                                ...prev,
                                                customResponses: { ...prev.customResponses, [field.id]: e.target.value },
                                            }))}
                                            className="input-field"
                                        >
                                            <option value="">Select an option</option>
                                            {(field.fieldOptions || []).map((opt, i) => (
                                                <option key={i} value={opt}>{opt}</option>
                                            ))}
                                        </select>
                                    )}

                                    {field.fieldType === 'date' && (
                                        <input
                                            type="date"
                                            required={field.isRequired}
                                            value={form.customResponses[field.id] || ''}
                                            onChange={(e) => setForm((prev) => ({
                                                ...prev,
                                                customResponses: { ...prev.customResponses, [field.id]: e.target.value },
                                            }))}
                                            className="input-field"
                                        />
                                    )}
                                </div>
                            ))
                        ) : (
                            <p className="text-surface-700/50 text-sm">No additional fields required for this event.</p>
                        )}

                        <div className="flex gap-3">
                            <button type="button" onClick={() => setStep(3)} className="btn-secondary flex-1 py-3">Back</button>
                            {isTeamEvent && form.registrationType === 'team' && !form.teamId ? (
                                <button type="button" onClick={() => setStep(5)} className="btn-primary flex-1 py-3">Continue</button>
                            ) : (
                                <button type="submit" disabled={submitting} className="btn-primary flex-1 py-3">
                                    {submitting ? 'Registering...' : 'Submit Registration'}
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Step 5: Team Details (only for "Create Team") */}
                {step === 5 && (
                    <div className="card p-6 space-y-4 animate-fade-in">
                        <h3 className="text-lg font-semibold text-surface-900">Team Details</h3>

                        <div>
                            <label className="block text-sm font-medium text-surface-700 mb-1">Team Name *</label>
                            <input
                                type="text"
                                required
                                value={form.teamName}
                                onChange={(e) => updateForm('teamName', e.target.value)}
                                className="input-field"
                                placeholder="Give your team a name"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-surface-700 mb-1">
                                Max Members (limit: {event.maxTeamSize || 10})
                            </label>
                            <input
                                type="number"
                                min={event.minTeamSize || 2}
                                max={event.maxTeamSize || 10}
                                value={form.maxMembers}
                                onChange={(e) => updateForm('maxMembers', parseInt(e.target.value))}
                                className="input-field"
                            />
                        </div>

                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.isOpen}
                                onChange={(e) => updateForm('isOpen', e.target.checked)}
                                className="w-4 h-4 text-brand-600"
                            />
                            <span className="text-sm text-surface-700">Open for join requests from other participants</span>
                        </label>

                        <div className="flex gap-3">
                            <button type="button" onClick={() => setStep(4)} className="btn-secondary flex-1 py-3">Back</button>
                            <button type="submit" disabled={submitting} className="btn-primary flex-1 py-3">
                                {submitting ? 'Creating Team & Registering...' : 'Create Team & Register'}
                            </button>
                        </div>
                    </div>
                )}
            </form>
        </div>
    );
}
