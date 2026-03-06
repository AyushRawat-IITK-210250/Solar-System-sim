'use client';

import { useEffect, useRef, useState } from 'react';

interface Clip {
    id: string;
    name: string;
    start: number;
    end: number;
    color: string;
}

interface TimelineProps {
    duration: number;
    currentTime: number;
    clips: Clip[];
    activeClipId: string | null;
    onSeek: (time: number) => void;
    // Temporary selection (the "active trim" region)
    tempStart: number | null;
    tempEnd: number | null;
    onTempSelectionChange: (start: number, end: number) => void;
    onClipUpdate?: (id: string, start: number, end: number) => void;
}

export default function Timeline({
    duration,
    currentTime,
    clips,
    activeClipId, // eslint-disable-line @typescript-eslint/no-unused-vars
    onSeek,
    tempStart,
    tempEnd,
    onTempSelectionChange,
    onClipUpdate
}: TimelineProps) {
    const [zoom, setZoom] = useState(20); // pixels per second
    const containerRef = useRef<HTMLDivElement>(null);

    const width = Math.max(duration * zoom, 0);

    const handleMinus = () => setZoom(z => Math.max(1, z / 1.5));
    const handlePlus = () => setZoom(z => Math.min(2000, z * 1.5));

    const handleTimelineClick = (e: React.MouseEvent) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const offsetX = e.clientX - rect.left + containerRef.current.scrollLeft;
        const time = Math.max(0, Math.min(offsetX / zoom, duration));
        onSeek(time);
    };

    // --- Interaction State ---
    const [interaction, setInteraction] = useState<{
        type: 'create_temp' | 'move_clip' | 'resize_clip_start' | 'resize_clip_end' | 'seek_playhead';
        clipId?: string;
        startX: number;
        initialTime?: number;
        initialTrim?: { start: number; end: number };
        tempTime?: number;
    } | null>(null);

    // 1. Background Mouse Down -> Create/Update Temp Region
    const handleBackgroundMouseDown = (e: React.MouseEvent) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const offsetX = e.clientX - rect.left + containerRef.current.scrollLeft;
        const time = offsetX / zoom;

        setInteraction({
            type: 'create_temp',
            startX: offsetX,
            initialTime: time
        });

        // Start a new temp region
        onTempSelectionChange(time, time);
    };

    // 2. Clip Mouse Down -> Move Clip
    const handleClipMouseDown = (e: React.MouseEvent, clip: Clip) => {
        e.stopPropagation(); // Prevent background logic
        setInteraction({
            type: 'move_clip',
            clipId: clip.id,
            startX: e.clientX, // Screen coordinates for relative movement
            initialTrim: { start: clip.start, end: clip.end }
        });
    };

    // 3. Handle Mouse Down -> Resize Clip
    const handleResizeMouseDown = (e: React.MouseEvent, clip: Clip, side: 'start' | 'end') => {
        e.stopPropagation();
        setInteraction({
            type: side === 'start' ? 'resize_clip_start' : 'resize_clip_end',
            clipId: clip.id,
            startX: e.clientX,
            initialTrim: { start: clip.start, end: clip.end }
        });
    };

    // 4. Playhead Mouse Down
    const handlePlayheadMouseDown = (e: React.MouseEvent) => {
        e.stopPropagation();
        setInteraction({
            type: 'seek_playhead',
            startX: e.clientX,
            initialTime: currentTime,
            tempTime: currentTime
        });
    };

    useEffect(() => {
        if (!interaction) return;

        const onMouseMove = (e: MouseEvent) => {
            if (!containerRef.current) return;

            if (interaction.type === 'create_temp') {
                const rect = containerRef.current.getBoundingClientRect();
                const offsetX = e.clientX - rect.left + containerRef.current.scrollLeft;
                const time = Math.max(0, Math.min(offsetX / zoom, duration));
                const start = Math.min(interaction.initialTime!, time);
                const end = Math.max(interaction.initialTime!, time);
                onTempSelectionChange(start, end);
            }
            else if (interaction.type === 'seek_playhead') {
                const rect = containerRef.current.getBoundingClientRect();
                const offsetX = e.clientX - rect.left + containerRef.current.scrollLeft;
                const time = Math.max(0, Math.min(offsetX / zoom, duration));

                // Optimistic update
                setInteraction(prev => prev ? ({ ...prev, tempTime: time }) : null);

                onSeek(time);
            }
            else if (onClipUpdate && interaction.clipId) {
                const deltaPixels = e.clientX - interaction.startX;
                const deltaTime = deltaPixels / zoom;

                if (interaction.type === 'move_clip') {
                    const clipDuration = interaction.initialTrim!.end - interaction.initialTrim!.start;
                    let newStart = interaction.initialTrim!.start + deltaTime;
                    let newEnd = interaction.initialTrim!.end + deltaTime;

                    // Clamp
                    if (newStart < 0) {
                        newStart = 0;
                        newEnd = newStart + clipDuration;
                    }
                    if (newEnd > duration) {
                        newEnd = duration;
                        newStart = newEnd - clipDuration;
                    }

                    onClipUpdate(interaction.clipId, newStart, newEnd);
                }
                else if (interaction.type === 'resize_clip_start') {
                    let newStart = interaction.initialTrim!.start + deltaTime;
                    // Clamp: start < end - 0.1
                    if (newStart > interaction.initialTrim!.end - 0.1) {
                        newStart = interaction.initialTrim!.end - 0.1;
                    }
                    if (newStart < 0) newStart = 0;
                    onClipUpdate(interaction.clipId, newStart, interaction.initialTrim!.end);
                }
                else if (interaction.type === 'resize_clip_end') {
                    let newEnd = interaction.initialTrim!.end + deltaTime;
                    // Clamp: end > start + 0.1
                    if (newEnd < interaction.initialTrim!.start + 0.1) {
                        newEnd = interaction.initialTrim!.start + 0.1;
                    }
                    if (newEnd > duration) newEnd = duration;
                    onClipUpdate(interaction.clipId, interaction.initialTrim!.start, newEnd);
                }
            }
        };

        const onMouseUp = () => {
            setInteraction(null);
        };

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        };
    }, [interaction, zoom, duration, onTempSelectionChange, onClipUpdate, currentTime, onSeek]);

    // Calculate dynamic step for ruler to avoid overlap
    // Minimum 60px per label
    const minPxPerLabel = 60;
    const stepSeconds = Math.max(1, Math.ceil(minPxPerLabel / zoom));
    // Round to nice intervals: 1, 2, 5, 10, 15, 30, 60, etc.
    const niceSteps = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
    const step = niceSteps.find(s => s >= stepSeconds) || stepSeconds;

    // Determine playhead position: use tempTime if dragging, otherwise prop
    const playheadTime = (interaction?.type === 'seek_playhead' && interaction.tempTime !== undefined)
        ? interaction.tempTime
        : currentTime;

    return (
        <div className="select-none h-full flex flex-col">
            <div className="flex justify-between items-center mb-2 px-2 absolute top-9 right-2 z-20 pointer-events-none">
                <div className="flex gap-1 pointer-events-auto">
                    <button onClick={handleMinus} className="p-1 hover:bg-white/10 text-white transition-colors rounded">
                        <span className="material-symbols-outlined text-sm">zoom_out</span>
                    </button>
                    <button onClick={handlePlus} className="p-1 hover:bg-white/10 text-white transition-colors rounded">
                        <span className="material-symbols-outlined text-sm">zoom_in</span>
                    </button>
                </div>
            </div>

            <div
                ref={containerRef}
                className="flex-1 bg-slate-100 dark:bg-slate-900 overflow-x-auto overflow-y-hidden relative custom-scrollbar cursor-default group"
                onMouseDown={handleBackgroundMouseDown}
                onTouchStart={(e) => {
                    const touch = e.touches[0];
                    handleBackgroundMouseDown({ ...e, clientX: touch.clientX } as any);
                }}
                onClick={handleTimelineClick} // Fallback click
            >
                {/* Tracks Container */}
                <div style={{ width: `${width}px`, minWidth: '100%', height: '100%' }} className="relative">

                    {/* Time Ruler (Seconds) */}
                    <div className="absolute top-0 left-0 right-0 h-8 border-b border-slate-300 dark:border-slate-700 flex pointer-events-none bg-slate-50 dark:bg-slate-800/50">
                        {Array.from({ length: Math.ceil(duration / step) + 1 }).map((_, idx) => {
                            const i = idx * step;
                            if (i > duration) return null;
                            return (
                                <div key={i} className="absolute top-0 bottom-0 border-l border-slate-300 dark:border-slate-700 text-[10px] text-slate-400 pl-1 pt-1 font-mono select-none" style={{ left: `${i * zoom}px` }}>
                                    {formatTime(i)}
                                    {/* Sub-ticks if wide enough */}
                                    {step >= 5 && <div className="absolute left-[20%] top-6 h-1 w-px bg-slate-300 dark:bg-slate-700/50" />}
                                    {step >= 5 && <div className="absolute left-[40%] top-6 h-1 w-px bg-slate-300 dark:bg-slate-700/50" />}
                                    {step >= 5 && <div className="absolute left-[60%] top-6 h-1 w-px bg-slate-300 dark:bg-slate-700/50" />}
                                    {step >= 5 && <div className="absolute left-[80%] top-6 h-1 w-px bg-slate-300 dark:bg-slate-700/50" />}
                                </div>
                            );
                        })}
                    </div>

                    {/* Active Clips Layer */}
                    {clips.map(clip => (
                        <div
                            key={clip.id}
                            onMouseDown={(e) => handleClipMouseDown(e, clip)}
                            className={`absolute top-10 bottom-2 rounded-md border-2 shadow-sm cursor-move group/clip ${interaction?.clipId === clip.id ? 'z-30' : 'z-20'}`}
                            style={{
                                left: `${clip.start * zoom}px`,
                                width: `${Math.max((clip.end - clip.start) * zoom, 2)}px`,
                                backgroundColor: clip.color + '40', // 25% opacity
                                borderColor: clip.color
                            }}
                        >
                            <span className="text-[9px] font-bold text-slate-600 dark:text-slate-300 px-1 truncate block pointer-events-none">{clip.name}</span>

                            {/* Resize Handles */}
                            <div
                                className="absolute left-0 top-0 bottom-0 w-3 cursor-w-resize hover:bg-white/50 z-40 flex items-center justify-center opacity-0 group-hover/clip:opacity-100 transition-opacity"
                                onMouseDown={(e) => handleResizeMouseDown(e, clip, 'start')}
                            >
                                <div className="w-1 h-4 bg-white/50 rounded-full"></div>
                            </div>
                            <div
                                className="absolute right-0 top-0 bottom-0 w-3 cursor-e-resize hover:bg-white/50 z-40 flex items-center justify-center opacity-0 group-hover/clip:opacity-100 transition-opacity"
                                onMouseDown={(e) => handleResizeMouseDown(e, clip, 'end')}
                            >
                                <div className="w-1 h-4 bg-white/50 rounded-full"></div>
                            </div>
                        </div>
                    ))}

                    {/* Temp Selection Layer (User dragging) */}
                    {tempStart !== null && tempEnd !== null && tempEnd > tempStart && (
                        <div
                            className="absolute top-10 bottom-2 rounded-md border-2 border-dashed border-primary bg-primary/20 z-10 pointer-events-none"
                            style={{
                                left: `${tempStart * zoom}px`,
                                width: `${Math.max((tempEnd - tempStart) * zoom, 2)}px`
                            }}
                        >
                            <div className="absolute -top-7 left-0 bg-primary text-white text-[10px] px-1.5 py-0.5 rounded-sm font-bold shadow-sm">{formatTime(tempStart)}</div>
                            <div className="absolute -top-7 right-0 bg-primary text-white text-[10px] px-1.5 py-0.5 rounded-sm font-bold shadow-sm">{formatTime(tempEnd)}</div>
                        </div>
                    )}

                    {/* Playhead */}
                    <div
                        className="absolute top-0 bottom-0 z-30 flex flex-col items-center group/playhead"
                        style={{ left: `${playheadTime * zoom}px`, transform: 'translateX(-50%)' }}
                        onMouseDown={handlePlayheadMouseDown}
                    >
                        {/* Touch target area for easier grabbing */}
                        <div className="absolute top-0 w-6 h-full cursor-grab active:cursor-grabbing hover:bg-yellow-400/10"></div>

                        {/* Time tooltip: always visible while dragging */}
                        {interaction?.type === 'seek_playhead' && (
                            <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-yellow-400 text-black text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shadow-md whitespace-nowrap z-50 pointer-events-none">
                                {formatTime(playheadTime)}
                            </div>
                        )}

                        {/* Visuals */}
                        <div className="w-4 h-4 bg-yellow-400 rotate-45 rounded-sm -mt-2 shadow-sm border border-white/20 cursor-grab active:cursor-grabbing"></div>
                        <div className="w-px bg-yellow-400 h-full shadow-[0_0_10px_rgba(250,204,21,0.5)]"></div>
                    </div>

                </div>
            </div>
        </div>
    );
}

function formatTime(s: number) {
    const min = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    const cs = Math.floor((s % 1) * 100);
    return `${min}:${sec.toString().padStart(2, '0')}.${cs.toString().padStart(2, '0')}`;
}
