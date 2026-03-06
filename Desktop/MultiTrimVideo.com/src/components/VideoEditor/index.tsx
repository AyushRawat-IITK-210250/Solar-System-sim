import React, { useEffect, useRef, useState } from 'react';
import { FFmpegService } from '@/utils/ffmpeg';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import JSZip from 'jszip';

import Timeline from '../Timeline/Timeline';
import { AdUnit } from '../Monetization/AdUnit';

interface Clip {
    id: string;
    name: string;
    start: number;
    end: number;
    color: string;
}

const COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#6366f1'];

export interface VideoEditorProps {
    file: File;
    onReset: () => void;
    mode: 'extract' | 'remove';
}

// Helper component for synced inputs
const TimeInput = ({
    value,
    onChange,
    disabled,
    className
}: {
    value: number,
    onChange: (val: number) => void,
    disabled?: boolean,
    className?: string
}) => {
    const [localStr, setLocalStr] = useState(formatTime(value));
    const [isFocused, setIsFocused] = useState(false);

    // Sync from parent only when NOT focused to allow typing
    useEffect(() => {
        if (!isFocused) {
            setLocalStr(formatTime(value));
        }
    }, [value, isFocused]);

    const handleBlur = () => {
        setIsFocused(false);
        const parsed = parseTime(localStr);
        if (!isNaN(parsed)) {
            onChange(parsed);
            // Re-format only if valid
            setLocalStr(formatTime(parsed));
        } else {
            setLocalStr(formatTime(value)); // revert on error
        }
    };

    return (
        <input
            className={className}
            value={localStr}
            onChange={(e) => setLocalStr(e.target.value)}
            onBlur={handleBlur}
            onFocus={() => setIsFocused(true)}
            onKeyDown={(e) => {
                if (e.key === 'Enter') {
                    e.currentTarget.blur();
                }
            }}
            onClick={(e) => e.stopPropagation()}
            disabled={disabled}
        />
    );
};

// Basic Error Boundary to catch render crashes
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: Error | null }> {
    constructor(props: { children: React.ReactNode }) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error) {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        console.error("VideoEditor Error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="p-8 text-center bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-200 dark:border-red-800">
                    <h2 className="text-xl font-bold text-red-600 dark:text-red-400 mb-2">Something went wrong</h2>
                    <p className="text-slate-600 dark:text-slate-300 mb-4">{this.state.error?.message}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                    >
                        Reload Editor
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}

export default function VideoEditorWrapper(props: VideoEditorProps) {
    return (
        <ErrorBoundary>
            <VideoEditor {...props} />
        </ErrorBoundary>
    );
}

function VideoEditor({ file, onReset, mode }: VideoEditorProps) {
    const [ffmpeg, setFfmpeg] = useState<FFmpeg | null>(null);
    const [isLoaded, setIsLoaded] = useState(false);
    const [videoUrl, setVideoUrl] = useState<string>('');
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);

    const [clips, setClips] = useState<Clip[]>([]);
    const [activeClipId, setActiveClipId] = useState<string | null>(null);

    // Trimming State
    const [trimStart, setTrimStart] = useState<number | null>(null);
    const [trimEnd, setTrimEnd] = useState<number | null>(null);

    const [isProcessing, setIsProcessing] = useState(false);

    const videoRef = useRef<HTMLVideoElement>(null);

    // RequestAnimationFrame loop for smooth playhead
    useEffect(() => {
        let animationFrameId: number;
        const loop = () => {
            if (videoRef.current && !videoRef.current.paused) {
                setCurrentTime(videoRef.current.currentTime);
                animationFrameId = requestAnimationFrame(loop);
            }
        };

        if (isPlaying) {
            loop();
        }

        return () => {
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
        };
    }, [isPlaying]);

    useEffect(() => {
        // Load FFmpeg
        FFmpegService.getInstance().then((f) => {
            setFfmpeg(f);
            setIsLoaded(true);
        }).catch(err => {
            console.error(err);
            alert("Failed to load video processing engine. Please use a cutting-edge browser like Chrome.");
        });
    }, []);

    useEffect(() => {
        // Create Video URL
        if (file) {
            const url = URL.createObjectURL(file);
            setVideoUrl(url);

            // PUSH HISTORY STATE for Back Button handling
            window.history.pushState({ editorOpen: true }, '', '#editor');

            const handlePopState = (event: PopStateEvent) => {
                // If user hits back, we reset the file to go back to "Home" view without reloading
                onReset();
            };

            window.addEventListener('popstate', handlePopState);

            return () => {
                URL.revokeObjectURL(url);
                window.removeEventListener('popstate', handlePopState);
            };
        }
    }, [file, onReset]);

    const handleTimeUpdate = () => {
        // Fallback for when not playing (e.g. seeking or buffering)
        if (videoRef.current && !isPlaying) {
            setCurrentTime(videoRef.current.currentTime);
        }
    };

    const handleLoadedMetadata = () => {
        if (videoRef.current) {
            const vidDuration = videoRef.current.duration;
            setDuration(vidDuration);

            // Add default clip if none exist
            if (clips.length === 0) {
                const newClip: Clip = {
                    id: Math.random().toString(36).substr(2, 9),
                    name: `Clip #1`,
                    start: 0,
                    end: Math.min(5, vidDuration),
                    color: COLORS[0]
                };
                setClips([newClip]);
                setActiveClipId(newClip.id);
            }
        }
    };

    const togglePlay = () => {
        if (videoRef.current) {
            if (isPlaying) {
                videoRef.current.pause();
            } else {
                videoRef.current.play();
            }
            setIsPlaying(!isPlaying);
        }
    };

    const seek = (offset: number) => {
        if (videoRef.current) {
            videoRef.current.currentTime = Math.min(Math.max(videoRef.current.currentTime + offset, 0), duration);
            setCurrentTime(videoRef.current.currentTime); // Immediate update
        }
    };

    const addClip = () => {
        let start = trimStart;
        let end = trimEnd;

        // Smart Default: If nothing selected, use current time + 5s
        if (start === null || end === null) {
            start = currentTime;
            end = Math.min(currentTime + 5, duration);
        }

        if (end <= start) {
            alert("End time must be after start time");
            return;
        }
        if (end - start < 0.1) {
            alert("Clip is too short (min 0.1s)");
            return;
        }

        const newClip: Clip = {
            id: Math.random().toString(36).substr(2, 9),
            name: `Clip #${clips.length + 1}`,
            start: start,
            end: end,
            color: COLORS[clips.length % COLORS.length]
        };

        setClips([...clips, newClip]);
        setActiveClipId(newClip.id);

        // Reset temp selection to clear timeline clutter
        setTrimStart(null);
        setTrimEnd(null);
    };

    const [lastDownloadName, setLastDownloadName] = useState<string | null>(null);

    // Helper to format time (e.g. 12.345 -> 00:00:12.345)
    // STRICTLY required by FFmpeg -ss / -to
    const toFFmpegTime = (seconds: number) => {
        const date = new Date(0);
        date.setMilliseconds(seconds * 1000);
        const iso = date.toISOString().substr(11, 8);
        const ms = (seconds % 1).toFixed(3).substring(1); // .345
        return `${iso}${ms}`;
    };

    // Immediately trigger a browser download from a Uint8Array
    const triggerDownload = (u8: Uint8Array, filename: string, mimeType = 'video/mp4') => {
        // IMPORTANT: Explicitly copy bytes to a regular ArrayBuffer before creating the Blob.
        // FFmpeg WASM backs its memory with a SharedArrayBuffer (SAB). In Chrome 92+,
        // new Blob([SharedArrayBuffer]) is forbidden and produces a TypeError, silently
        // resulting in the browser navigating to the raw blob: URL instead of downloading
        // a valid MP4 file. u8.buffer.slice() always returns a regular ArrayBuffer copy.
        const safeBuf = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer;
        const blob = new Blob([safeBuf], { type: mimeType });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.setAttribute('download', filename); // setAttribute is more reliable than .download in some browsers
        document.body.appendChild(a);
        a.click();

        // Small delay before cleanup so the download stream can start
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 15000);

        // Store for "download again" convenience
        setLastDownloadName(filename);
    };

    const triggerZipDownload = (blob: Blob, filename: string) => {
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.setAttribute('download', filename);
        document.body.appendChild(a);
        a.click();

        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 30000);

        setLastDownloadName(filename);
    };




    const downloadSingleClip = async (clipId: string) => {
        if (!ffmpeg) return;
        const clip = clips.find(c => c.id === clipId);
        if (!clip) return;

        setIsProcessing(true);

        try {
            // Use actual file extension so FFmpeg can demux correctly
            const ext = file.name.split('.').pop()?.toLowerCase() || 'mp4';
            const inputName = `input.${ext}`;
            await ffmpeg.writeFile(inputName, new Uint8Array(await new Response(file).arrayBuffer()));

            const safeName = clip.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
            const outputName = `clip_${safeName}.mp4`;

            const startTime = toFFmpegTime(clip.start);
            const endTime = toFFmpegTime(clip.end);

            console.log(`⚙️  FFmpeg: ${clip.id} from ${startTime} to ${endTime}`);

            const ret = await ffmpeg.exec([
                '-y',
                '-i', inputName,
                '-ss', startTime,
                '-to', endTime,
                '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
                '-c:v', 'libx264',
                '-profile:v', 'baseline',
                '-preset', 'ultrafast',
                '-pix_fmt', 'yuv420p',
                '-c:a', 'aac',
                '-b:a', '128k',
                '-movflags', '+faststart',
                outputName
            ]);

            if (ret !== 0) {
                throw new Error(`FFmpeg failed (exit ${ret}). Try a different video format.`);
            }

            const data = await ffmpeg.readFile(outputName);
            const u8 = new Uint8Array(data as any);

            console.log(`✅ Output: ${u8.length} bytes`);

            if (u8.length === 0) {
                throw new Error('Generated file is empty — FFmpeg may not support this input format.');
            }

            // Auto-trigger download immediately
            triggerDownload(u8, outputName);

            // Cleanup ffmpeg virtual FS
            await ffmpeg.deleteFile(outputName);
            await ffmpeg.deleteFile(inputName);

        } catch (error) {
            console.error('❌ Clip download error:', error);
            alert(`Failed to download clip: ${(error as Error).message}`);
        } finally {
            setIsProcessing(false);
        }
    };

    const processAndDownload = async () => {
        if (!ffmpeg || clips.length === 0) return;
        setIsProcessing(true);
        setLastDownloadName(null);

        try {
            // Use actual file extension so FFmpeg can correctly demux the container
            const ext = file.name.split('.').pop()?.toLowerCase() || 'mp4';
            const inputName = `input.${ext}`;
            await ffmpeg.writeFile(inputName, new Uint8Array(await new Response(file).arrayBuffer()));

            if (mode === 'extract') {
                // ── EXTRACT MODE ──────────────────────────────────────────────────
                // Single clip → direct MP4 download (no ZIP needed)
                // Multiple clips → ZIP containing all MP4s
                console.log(`Extract: ${clips.length} clip(s)`);

                const processClip = async (clip: Clip, index: number): Promise<{ name: string, u8: Uint8Array } | null> => {
                    const safeName = clip.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
                    const outputName = `clip_${index + 1}_${safeName}.mp4`;
                    const startTime = toFFmpegTime(clip.start);
                    const endTime = toFFmpegTime(clip.end);

                    console.log(`  Clip ${index + 1}: ${startTime} → ${endTime}`);

                    const ret = await ffmpeg.exec([
                        '-y',
                        '-i', inputName,
                        '-ss', startTime,
                        '-to', endTime,
                        '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
                        '-c:v', 'libx264',
                        '-profile:v', 'baseline',
                        '-preset', 'ultrafast',
                        '-pix_fmt', 'yuv420p',
                        '-c:a', 'aac',
                        '-b:a', '128k',
                        '-movflags', '+faststart',
                        outputName
                    ]);

                    if (ret !== 0) {
                        console.error(`  Clip ${index + 1} failed (exit ${ret})`);
                        return null;
                    }

                    const data = await ffmpeg.readFile(outputName);
                    const u8 = new Uint8Array(data as any);
                    await ffmpeg.deleteFile(outputName);

                    if (u8.length === 0) {
                        console.error(`  Clip ${index + 1} empty output`);
                        return null;
                    }

                    return { name: outputName, u8 };
                };

                if (clips.length === 1) {
                    // Single clip — download .mp4 directly
                    const result = await processClip(clips[0], 0);
                    if (!result) throw new Error('Clip processing failed. The video may be in an unsupported format.');
                    triggerDownload(result.u8, result.name);
                } else {
                    // Multiple clips — bundle into ZIP
                    const zip = new JSZip();
                    let successCount = 0;

                    for (let i = 0; i < clips.length; i++) {
                        const result = await processClip(clips[i], i);
                        if (result) {
                            zip.file(result.name, result.u8);
                            successCount++;
                        }
                    }

                    if (successCount === 0) throw new Error('All clips failed to process.');

                    const dateStr = new Date().toISOString().slice(0, 10);
                    const zipName = `clips_${dateStr}.zip`;
                    const zipBlob = await zip.generateAsync({ type: 'blob' });
                    triggerZipDownload(zipBlob, zipName);
                }

                await ffmpeg.deleteFile(inputName);

            } else {
                // ── REMOVE & MERGE MODE ───────────────────────────────────────────
                console.log('Remove & Merge: computing keep ranges...');

                const sortedClips = [...clips].sort((a, b) => a.start - b.start);
                const keepRanges: { start: number; end: number }[] = [];
                let lastEnd = 0;

                for (const clip of sortedClips) {
                    if (lastEnd < clip.start) {
                        keepRanges.push({ start: lastEnd, end: clip.start });
                    }
                    lastEnd = Math.max(lastEnd, clip.end);
                }
                if (lastEnd < duration) {
                    keepRanges.push({ start: lastEnd, end: duration });
                }

                console.log('Keep ranges:', keepRanges);

                if (keepRanges.length === 0) {
                    alert("Nothing to keep — you've marked the entire video for removal.");
                    setIsProcessing(false);
                    return;
                }

                // Detect audio stream via log — but default to true for robustness
                // (FFmpeg will simply skip audio encoding if no audio track exists)
                let hasAudio = true;
                const checkAudio = ({ message }: { message: string }) => {
                    if (message.toLowerCase().includes('no audio') ||
                        message.includes('Stream #0') && !message.includes('Audio:')) {
                        // heuristic only; we default hasAudio=true and let FFmpeg decide
                    }
                    if (message.includes('Audio:')) hasAudio = true;
                };
                ffmpeg.on('log', checkAudio);
                // Probe: intentional fail to read stream info from logs
                await ffmpeg.exec(['-y', '-i', inputName, '-t', '0', '-f', 'null', '-']);
                ffmpeg.off('log', checkAudio);

                // Build filter_complex for trimming + concat
                let filterComplex = '';
                const vTags: string[] = [];
                const aTags: string[] = [];

                for (let i = 0; i < keepRanges.length; i++) {
                    const { start, end } = keepRanges[i];
                    const s = start.toFixed(3);
                    const e = end.toFixed(3);
                    filterComplex += `[0:v]trim=start=${s}:end=${e},setpts=PTS-STARTPTS[v${i}];`;
                    vTags.push(`[v${i}]`);
                    if (hasAudio) {
                        filterComplex += `[0:a]atrim=start=${s}:end=${e},asetpts=PTS-STARTPTS[a${i}];`;
                        aTags.push(`[a${i}]`);
                    }
                }

                const n = keepRanges.length;
                const audioOut = hasAudio ? ':a=1' : ':a=0';
                const audioLabel = hasAudio ? '[outa]' : '';
                filterComplex += `${vTags.join('')}${aTags.join('')}concat=n=${n}:v=1${audioOut}[outv]${audioLabel}`;

                const dateStr = new Date().toISOString().slice(0, 10);
                const mergedName = `merged_${dateStr}.mp4`;
                console.log('FFmpeg filter_complex:', filterComplex);

                const execArgs = [
                    '-y',
                    '-i', inputName,
                    '-filter_complex', filterComplex,
                    '-map', '[outv]',
                    ...(hasAudio ? ['-map', '[outa]'] : []),
                    '-c:v', 'libx264',
                    '-profile:v', 'baseline',
                    '-preset', 'ultrafast',
                    '-pix_fmt', 'yuv420p',
                    ...(hasAudio ? ['-c:a', 'aac', '-b:a', '128k'] : []),
                    '-movflags', '+faststart',
                    mergedName
                ];

                const ret = await ffmpeg.exec(execArgs);

                if (ret !== 0) {
                    // Retry without audio if it failed (may be a video-only file)
                    console.warn('Merge failed with audio — retrying video-only...');
                    filterComplex = '';
                    const vOnlyTags: string[] = [];
                    for (let i = 0; i < keepRanges.length; i++) {
                        const { start, end } = keepRanges[i];
                        filterComplex += `[0:v]trim=start=${start.toFixed(3)}:end=${end.toFixed(3)},setpts=PTS-STARTPTS[v${i}];`;
                        vOnlyTags.push(`[v${i}]`);
                    }
                    filterComplex += `${vOnlyTags.join('')}concat=n=${n}:v=1:a=0[outv]`;

                    const retryRet = await ffmpeg.exec([
                        '-y', '-i', inputName,
                        '-filter_complex', filterComplex,
                        '-map', '[outv]',
                        '-c:v', 'libx264', '-profile:v', 'baseline',
                        '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
                        '-movflags', '+faststart',
                        mergedName
                    ]);

                    if (retryRet !== 0) {
                        throw new Error(`Merge failed (exit ${retryRet}). Try a shorter clip or different format.`);
                    }
                }

                const data = await ffmpeg.readFile(mergedName);
                const u8 = new Uint8Array(data as any);

                if (u8.length === 0) {
                    throw new Error('Merged file is empty — FFmpeg may not support this input format.');
                }

                // Auto-trigger download immediately
                triggerDownload(u8, mergedName);

                await ffmpeg.deleteFile(mergedName);
                await ffmpeg.deleteFile(inputName);
            }

        } catch (error) {
            console.error('Processing error:', error);
            alert(`Failed to process: ${(error as Error).message}`);
        } finally {
            setIsProcessing(false);
        }
    };


    const handleClipUpdate = (id: string, start: number, end: number) => {
        setClips(clips.map(c => c.id === id ? { ...c, start, end } : c));
    };

    // Double tap logic
    const lastTapRef = useRef<number>(0);
    const handleVideoTap = (e: React.MouseEvent | React.TouchEvent) => {
        const now = Date.now();
        const DOUBLE_TAP_DELAY = 300;

        if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
            let clientX = 0;
            if ('touches' in e) {
                clientX = e.touches[0].clientX;
            } else {
                clientX = (e as React.MouseEvent).clientX;
            }

            const width = videoRef.current?.getBoundingClientRect().width || window.innerWidth;
            if (clientX < width / 2) {
                seek(-10);
            } else {
                seek(10);
            }
            lastTapRef.current = 0; // Reset
        } else {
            lastTapRef.current = now;
            togglePlay();
        }
    };

    const handleProgressBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!videoRef.current || duration === 0) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const percentage = Math.max(0, Math.min(1, x / rect.width));
        const newTime = percentage * duration;
        videoRef.current.currentTime = newTime;
        setCurrentTime(newTime);
    };

    if (!isLoaded) {
        return (
            <div className="w-full h-96 flex flex-col items-center justify-center bg-white dark:bg-[#1a2130] rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="material-symbols-outlined text-4xl text-primary animate-spin mb-4">progress_activity</span>
                <p className="text-slate-500 font-medium">Initializing Video Engine...</p>
            </div>
        );
    }

    return (
        <div className="animate-in fade-in duration-500">

            {/* Main Editor Container */}
            <div className="bg-white dark:bg-[#1a2130] rounded-xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
                {/* Mode Indicator Banner */}
                <div className={`px-6 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between ${mode === 'extract'
                    ? 'bg-slate-50 dark:bg-slate-900/80'
                    : 'bg-red-50 dark:bg-red-900/20'
                    }`}>
                    <div className={`flex items-center gap-2 ${mode === 'extract' ? 'text-primary' : 'text-red-500'}`}>
                        <span className="material-symbols-outlined">
                            {mode === 'extract' ? 'content_cut' : 'auto_fix_high'}
                        </span>
                        <span className="text-xs font-bold uppercase tracking-widest">
                            Mode: {mode === 'extract' ? 'Extract Multiple Clips' : 'Remove & Merge'}
                        </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        {mode === 'extract'
                            ? 'Selected areas will be exported as individual files.'
                            : 'Selected areas will be REMOVED. Everything else will be merged.'
                        }
                    </p>
                </div>
                <div className="p-6 flex flex-col lg:flex-row gap-8">

                    {/* Left Side: Video Player */}
                    <div className="flex-1">
                        <div className="relative group aspect-video bg-black rounded-lg overflow-hidden shadow-inner flex items-center justify-center border border-slate-800">
                            <video
                                ref={videoRef}
                                src={videoUrl}
                                className="w-full h-full object-contain"
                                onTimeUpdate={handleTimeUpdate}
                                onLoadedMetadata={handleLoadedMetadata}
                                onClick={handleVideoTap}
                                onTouchEnd={handleVideoTap}
                            />

                            {/* Center Play Button (Only when paused) */}
                            {!isPlaying && (
                                <button className="absolute inset-0 z-10 flex items-center justify-center cursor-pointer pointer-events-none">
                                    <div className="size-16 bg-primary/90 text-white rounded-full flex items-center justify-center hover:scale-110 transition-transform">
                                        <span className="material-symbols-outlined text-4xl">play_arrow</span>
                                    </div>
                                </button>
                            )}

                            {/* Bottom Gradient Overlay */}
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="flex items-center gap-4 text-white">
                                    <span className="text-xs font-mono">{formatTime(currentTime)} / {formatTime(duration)}</span>
                                    <div
                                        className="flex-1 h-2 bg-white/30 rounded-full overflow-hidden cursor-pointer flex items-center relative"
                                        onClick={handleProgressBarClick}
                                    >
                                        <div className="h-full bg-primary absolute top-0 left-0" style={{ width: `${(currentTime / duration) * 100}%` }}></div>
                                    </div>
                                    <span className="material-symbols-outlined text-sm">fullscreen</span>
                                </div>
                            </div>
                        </div>

                        {/* Player Controls */}
                        <div className="flex items-center justify-center gap-6 mt-6">
                            <button onClick={() => seek(-10)} className="text-slate-500 hover:text-primary transition-colors flex flex-col items-center gap-1 group">
                                <span className="material-symbols-outlined text-3xl group-active:scale-95 transition-transform">replay_10</span>
                                <span className="text-[10px] font-bold">-10s</span>
                            </button>
                            <button onClick={togglePlay} className="size-12 bg-primary text-white rounded-full flex items-center justify-center shadow-lg shadow-primary/30 hover:bg-primary/90 transition-all active:scale-95">
                                <span className="material-symbols-outlined text-2xl">{isPlaying ? 'pause' : 'play_arrow'}</span>
                            </button>
                            <button onClick={() => seek(10)} className="text-slate-500 hover:text-primary transition-colors flex flex-col items-center gap-1 group">
                                <span className="material-symbols-outlined text-3xl group-active:scale-95 transition-transform">forward_10</span>
                                <span className="text-[10px] font-bold">+10s</span>
                            </button>
                        </div>
                    </div>

                    {/* Right Side: Sidebar */}
                    <div className="w-full lg:w-80 flex flex-col gap-4">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <h3 className="font-bold text-lg">Trimmed Clips</h3>
                                <button onClick={onReset} className="text-xs text-slate-400 hover:text-red-500 underline">Change Video</button>
                            </div>
                            <span className="bg-primary/10 text-primary text-xs font-bold px-2 py-1 rounded">{clips.length} Clips</span>
                        </div>

                        {/* Clip List */}
                        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                            {clips.length === 0 ? (
                                <div className="text-center py-10 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                                    <p className="text-sm text-slate-400">No clips added yet</p>
                                    <p className="text-xs text-slate-500 mt-1">Select range on timeline</p>
                                </div>
                            ) : (
                                clips.map((clip, idx) => (
                                    <div
                                        key={clip.id}
                                        className={`p-3 rounded-lg border flex items-center justify-between group cursor-pointer transition-all ${activeClipId === clip.id
                                            ? 'bg-slate-50 dark:bg-slate-800 border-primary ring-1 ring-primary/30'
                                            : 'bg-white dark:bg-transparent border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                                            }`}
                                        onClick={() => {
                                            setActiveClipId(clip.id);
                                            videoRef.current!.currentTime = clip.start;
                                        }}
                                        style={{ borderLeftColor: clip.color, borderLeftWidth: '4px' }}
                                    >
                                        <div className="flex flex-col gap-1 w-full mr-4">
                                            <input
                                                className="editable-input text-xs font-bold cursor-text text-slate-700 dark:text-slate-200"
                                                style={{ color: clip.color }}
                                                type="text"
                                                value={clip.name}
                                                onChange={(e) => {
                                                    const newClips = clips.map(c => c.id === clip.id ? { ...c, name: e.target.value } : c);
                                                    setClips(newClips);
                                                }}
                                                onClick={(e) => e.stopPropagation()}
                                            />
                                            <div className="flex items-center gap-1 text-slate-500">
                                                <TimeInput
                                                    className="timestamp-input bg-slate-100 dark:bg-black/20 hover:bg-slate-200 dark:hover:bg-black/40 transition-colors cursor-text"
                                                    value={clip.start}
                                                    onChange={(val) => {
                                                        const newStart = Math.min(Math.max(0, val), clip.end - 0.1);
                                                        handleClipUpdate(clip.id, newStart, clip.end);
                                                    }}
                                                />
                                                <span className="text-[10px] text-white">-</span>
                                                <TimeInput
                                                    className="timestamp-input bg-slate-100 dark:bg-black/20 hover:bg-slate-200 dark:hover:bg-black/40 transition-colors cursor-text"
                                                    value={clip.end}
                                                    onChange={(val) => {
                                                        const newEnd = Math.max(Math.min(duration, val), clip.start + 0.1);
                                                        handleClipUpdate(clip.id, clip.start, newEnd);
                                                    }}
                                                />
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    downloadSingleClip(clip.id);
                                                }}
                                                title="Download MP4"
                                                className="text-slate-400 hover:text-primary p-1"
                                                disabled={isProcessing}
                                            >
                                                <span className="material-symbols-outlined text-lg">download</span>
                                            </button>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setClips(clips.filter(c => c.id !== clip.id));
                                                }}
                                                title="Delete"
                                                className="text-slate-400 hover:text-red-500 p-1"
                                            >
                                                <span className="material-symbols-outlined text-lg">delete</span>
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Sidebar Actions */}
                        <div className="mt-auto space-y-3">
                            <button
                                onClick={addClip}
                                className="w-full h-12 border-2 border-dashed border-white rounded-lg flex items-center justify-center gap-2 hover:border-primary hover:text-primary transition-all text-white font-bold"
                            >
                                <span className="material-symbols-outlined">add</span>
                                {trimStart === null ? "Add Clip (Current Time)" : "Add Selected Clip"}
                            </button>
                            <button
                                onClick={processAndDownload}
                                disabled={clips.length === 0 || isProcessing}
                                className="w-full h-12 bg-primary hover:bg-primary/90 shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg flex items-center justify-center gap-2 font-bold shadow-lg transition-all"
                            >
                                {isProcessing ? (
                                    <span className="material-symbols-outlined animate-spin">progress_activity</span>
                                ) : (
                                    <span className="material-symbols-outlined">download</span>
                                )}
                                {isProcessing ? 'Processing...' : (mode === 'extract' ? 'Extract & Download' : 'Remove & Download')}
                            </button>
                            {lastDownloadName && (
                                <p className="text-xs text-center text-green-500 font-bold">
                                    ✅ Saved: {lastDownloadName}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Timeline Bottom Section */}
                <div className="bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <p className="text-sm font-medium text-slate-500 flex items-center">
                            <span className="material-symbols-outlined text-xs align-middle mr-1 text-primary">verified</span>
                            Frame-accurate multi video trimming with live preview
                        </p>
                        <div className="flex gap-4">
                            <div className="flex items-center gap-2">
                                <span className="size-2 rounded-full bg-primary"></span>
                                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Trim Ranges</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="size-2 rounded-full bg-yellow-400"></span>
                                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Playhead</span>
                            </div>
                        </div>
                    </div>

                    {/* Actual Logic Timeline Component */}
                    <div className="relative w-full h-32 bg-slate-200 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden">
                        <Timeline
                            duration={duration}
                            currentTime={currentTime}
                            clips={clips}
                            activeClipId={activeClipId}
                            onSeek={(t) => {
                                if (videoRef.current) videoRef.current.currentTime = t;
                            }}
                            tempStart={trimStart}
                            tempEnd={trimEnd}
                            onTempSelectionChange={(s, e) => {
                                setTrimStart(s);
                                setTrimEnd(e);
                            }}
                            onClipUpdate={handleClipUpdate}
                        />
                    </div>
                </div>
            </div>

        </div>
    );
}

function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}

function parseTime(timeStr: string): number {
    // Expected format: MM:SS.ms or just SS or MM:SS
    try {
        const parts = timeStr.split(':');
        let minutes = 0;
        let seconds = 0;

        if (parts.length === 2) {
            minutes = parseInt(parts[0], 10);
            seconds = parseFloat(parts[1]);
        } else if (parts.length === 1) {
            seconds = parseFloat(parts[0]);
        }

        return minutes * 60 + seconds;
    } catch (e) {
        return NaN;
    }
}
