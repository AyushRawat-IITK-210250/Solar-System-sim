import React from 'react';

interface AdUnitProps {
    slotId: string;
    format?: 'banner' | 'rectangle' | 'sidebar';
    className?: string;
    label?: string;
}

export const AdUnit: React.FC<AdUnitProps> = ({ slotId, format = 'banner', className = '', label = 'Advertisement' }) => {
    // In production, this would inject a Google AdSense / Carbon script
    return (
        <div className={`relative overflow-hidden bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center py-6 ${className}`}>
            <span className="absolute top-1 right-1 text-[9px] text-slate-400 dark:text-slate-600 uppercase tracking-widest border border-slate-200 dark:border-slate-700 px-1 rounded">Ad</span>

            {/* Fallback / Placeholder for "Cash Providing" look */}
            <div className="p-4">
                <p className="text-slate-400 dark:text-slate-500 text-sm font-medium mb-1">{label}</p>
                <p className="text-xs text-slate-400/70 dark:text-slate-600">Support this free tool</p>
            </div>

            {/* Mock Script Injection */}
            <div className="hidden" data-ad-slot={slotId}></div>
        </div>
    );
};
