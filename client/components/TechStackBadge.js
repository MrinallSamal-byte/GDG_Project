export default function TechStackBadge({ name, proficiency, isPrimary }) {
    const proficiencyColors = {
        beginner: 'bg-green-50 text-green-700 border-green-200',
        intermediate: 'bg-blue-50 text-blue-700 border-blue-200',
        advanced: 'bg-purple-50 text-purple-700 border-purple-200',
        expert: 'bg-orange-50 text-orange-700 border-orange-200',
    };

    const colorClass = proficiencyColors[proficiency] || proficiencyColors.beginner;

    return (
        <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${colorClass} ${isPrimary ? 'ring-1 ring-offset-1 ring-brand-300' : ''
                }`}
        >
            {isPrimary && (
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401z" clipRule="evenodd" />
                </svg>
            )}
            {name}
        </span>
    );
}
