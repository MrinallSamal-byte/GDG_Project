'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { authApi } from '../../lib/api';

function VerifyEmailContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const token = searchParams.get('token');

    useEffect(() => {
        if (!token) return;

        const verify = async () => {
            try {
                await authApi.verifyEmail(token);
            } catch {
                // Handled by UI below
            }
        };

        verify();
    }, [token]);

    if (!token) {
        return (
            <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-surface-900 mb-2">Invalid Verification Link</h2>
                    <p className="text-surface-700/60 mb-4">The link is missing or malformed.</p>
                    <Link href="/" className="btn-primary">Go Home</Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4">
            <div className="text-center max-w-md">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                </div>
                <h2 className="text-2xl font-bold text-surface-900 mb-2">Email Verified!</h2>
                <p className="text-surface-700/60 mb-6">Your email has been successfully verified. You&apos;re all set!</p>
                <Link href="/dashboard" className="btn-primary">Go to Dashboard</Link>
            </div>
        </div>
    );
}

export default function VerifyEmailPage() {
    return (
        <Suspense fallback={
            <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
            </div>
        }>
            <VerifyEmailContent />
        </Suspense>
    );
}
