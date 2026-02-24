'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';

export default function RegisterPage() {
    const { register } = useAuth();
    const router = useRouter();
    const [step, setStep] = useState(1);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState({
        fullName: '',
        email: '',
        password: '',
        confirmPassword: '',
        phone: '',
        collegeName: '',
        branch: '',
        yearOfStudy: '',
    });

    const updateField = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
    };

    const nextStep = () => {
        if (step === 1) {
            if (!form.fullName || !form.email) {
                setError('Please fill in all required fields.');
                return;
            }
            setError('');
        }
        if (step === 2) {
            if (!form.password || form.password.length < 8) {
                setError('Password must be at least 8 characters.');
                return;
            }
            if (form.password !== form.confirmPassword) {
                setError('Passwords do not match.');
                return;
            }
            setError('');
        }
        setStep((s) => s + 1);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await register({
                fullName: form.fullName,
                email: form.email,
                password: form.password,
                phone: form.phone || undefined,
                collegeName: form.collegeName || undefined,
                branch: form.branch || undefined,
                yearOfStudy: form.yearOfStudy ? parseInt(form.yearOfStudy) : undefined,
            });
            router.push('/dashboard');
        } catch (err) {
            setError(err.response?.data?.error || 'Registration failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-12">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-surface-900">Create Your Account</h1>
                    <p className="text-surface-700/60 mt-2">Join CampusArena and start competing</p>
                </div>

                {/* Progress Steps */}
                <div className="flex items-center justify-center gap-2 mb-8">
                    {[1, 2, 3].map((s) => (
                        <div key={s} className="flex items-center gap-2">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${step >= s ? 'bg-brand-600 text-white' : 'bg-surface-200 text-surface-700/50'
                                }`}>
                                {step > s ? '✓' : s}
                            </div>
                            {s < 3 && <div className={`w-12 h-0.5 ${step > s ? 'bg-brand-600' : 'bg-surface-200'}`} />}
                        </div>
                    ))}
                </div>

                <div className="card p-8">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        {error && (
                            <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">
                                {error}
                            </div>
                        )}

                        {/* Step 1: Basic Info */}
                        {step === 1 && (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-surface-700 mb-1.5">Full Name *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.fullName}
                                        onChange={(e) => updateField('fullName', e.target.value)}
                                        className="input-field"
                                        placeholder="John Doe"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-surface-700 mb-1.5">Email Address *</label>
                                    <input
                                        type="email"
                                        required
                                        value={form.email}
                                        onChange={(e) => updateField('email', e.target.value)}
                                        className="input-field"
                                        placeholder="you@college.edu"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-surface-700 mb-1.5">Phone Number</label>
                                    <input
                                        type="tel"
                                        value={form.phone}
                                        onChange={(e) => updateField('phone', e.target.value)}
                                        className="input-field"
                                        placeholder="+91 9876543210"
                                    />
                                </div>
                                <button type="button" onClick={nextStep} className="btn-primary w-full py-3">
                                    Continue
                                </button>
                            </>
                        )}

                        {/* Step 2: Password */}
                        {step === 2 && (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-surface-700 mb-1.5">Password *</label>
                                    <input
                                        type="password"
                                        required
                                        value={form.password}
                                        onChange={(e) => updateField('password', e.target.value)}
                                        className="input-field"
                                        placeholder="At least 8 characters"
                                    />
                                    <p className="text-xs text-surface-700/50 mt-1">
                                        Must include uppercase, number, and special character
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-surface-700 mb-1.5">Confirm Password *</label>
                                    <input
                                        type="password"
                                        required
                                        value={form.confirmPassword}
                                        onChange={(e) => updateField('confirmPassword', e.target.value)}
                                        className="input-field"
                                        placeholder="Re-enter your password"
                                    />
                                </div>
                                <div className="flex gap-3">
                                    <button type="button" onClick={() => setStep(1)} className="btn-secondary flex-1 py-3">
                                        Back
                                    </button>
                                    <button type="button" onClick={nextStep} className="btn-primary flex-1 py-3">
                                        Continue
                                    </button>
                                </div>
                            </>
                        )}

                        {/* Step 3: College Info */}
                        {step === 3 && (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-surface-700 mb-1.5">College Name</label>
                                    <input
                                        type="text"
                                        value={form.collegeName}
                                        onChange={(e) => updateField('collegeName', e.target.value)}
                                        className="input-field"
                                        placeholder="Your college or university"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-surface-700 mb-1.5">Branch</label>
                                        <input
                                            type="text"
                                            value={form.branch}
                                            onChange={(e) => updateField('branch', e.target.value)}
                                            className="input-field"
                                            placeholder="CSE, ECE, etc."
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-surface-700 mb-1.5">Year of Study</label>
                                        <select
                                            value={form.yearOfStudy}
                                            onChange={(e) => updateField('yearOfStudy', e.target.value)}
                                            className="input-field"
                                        >
                                            <option value="">Select</option>
                                            <option value="1">1st Year</option>
                                            <option value="2">2nd Year</option>
                                            <option value="3">3rd Year</option>
                                            <option value="4">4th Year</option>
                                            <option value="5">5th Year</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <button type="button" onClick={() => setStep(2)} className="btn-secondary flex-1 py-3">
                                        Back
                                    </button>
                                    <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
                                        {loading ? 'Creating Account...' : 'Create Account'}
                                    </button>
                                </div>
                            </>
                        )}
                    </form>

                    <div className="mt-6 text-center">
                        <p className="text-sm text-surface-700/60">
                            Already have an account?{' '}
                            <Link href="/login" className="text-brand-600 font-semibold hover:text-brand-700">
                                Log in
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
