'use client';

import { useState, useEffect } from 'react';

export default function CountdownTimer({ deadline }) {
    const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: false });

    useEffect(() => {
        const calculate = () => {
            const total = new Date(deadline) - new Date();
            if (total <= 0) {
                setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: true });
                return;
            }

            setTimeLeft({
                days: Math.floor(total / (1000 * 60 * 60 * 24)),
                hours: Math.floor((total / (1000 * 60 * 60)) % 24),
                minutes: Math.floor((total / (1000 * 60)) % 60),
                seconds: Math.floor((total / 1000) % 60),
                expired: false,
            });
        };

        calculate();
        const interval = setInterval(calculate, 1000);
        return () => clearInterval(interval);
    }, [deadline]);

    if (timeLeft.expired) {
        return <span className="text-red-600 font-semibold text-sm">Registration Closed</span>;
    }

    const blocks = [
        { value: timeLeft.days, label: 'Days' },
        { value: timeLeft.hours, label: 'Hrs' },
        { value: timeLeft.minutes, label: 'Min' },
        { value: timeLeft.seconds, label: 'Sec' },
    ];

    return (
        <div className="flex items-center gap-2">
            {blocks.map((block, i) => (
                <div key={block.label} className="flex items-center gap-2">
                    <div className="flex flex-col items-center">
                        <span className="text-xl font-bold text-surface-900 bg-surface-100 rounded-lg w-12 h-12 flex items-center justify-center">
                            {String(block.value).padStart(2, '0')}
                        </span>
                        <span className="text-[10px] text-surface-700/60 mt-1 uppercase font-medium">{block.label}</span>
                    </div>
                    {i < blocks.length - 1 && (
                        <span className="text-surface-700/30 text-lg font-bold mb-4">:</span>
                    )}
                </div>
            ))}
        </div>
    );
}
