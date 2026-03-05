'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { AdUnit } from '@/components/Monetization/AdUnit';

import { type VideoEditorProps } from '@/components/VideoEditor';

const VideoEditor = dynamic<VideoEditorProps>(() => import('@/components/VideoEditor'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-96 flex items-center justify-center bg-white dark:bg-[#1a2130] rounded-xl border border-slate-200 dark:border-slate-800">
      <div className="text-primary animate-pulse font-bold">Loading Editor...</div>
    </div>
  ),
});

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<'extract' | 'remove'>('extract');
  const router = useRouter();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.size > 500 * 1024 * 1024) {
        alert("File size exceeds 500MB limit");
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleReset = () => {
    setFile(null);
    router.push('/');
  };

  return (
    <div className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen font-display selection:bg-primary/30">
      <header className="border-b border-solid border-slate-200 dark:border-slate-800 px-6 py-4 bg-white dark:bg-transparent">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo.svg" alt="MultiTrimVideo Logo" className="size-8 rounded-lg" />
            <h2 className="text-lg font-bold leading-tight tracking-tight">MultiTrimVideo.com</h2>
          </div>
          <div className="flex items-center gap-8">
            <a className="text-sm font-medium hover:text-primary transition-colors hidden md:block" href="#how-it-works">How it works</a>
          </div>
        </div>
      </header>

      {/* Ad Banner Top */}
      <div className="w-full max-w-4xl mx-auto my-6 px-4">
        <AdUnit slotId="top-banner" label="Sponsored" className="rounded-lg overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800" />
      </div>

      <main className="max-w-7xl mx-auto px-6 py-4 pb-20">
        {!file ? (
          <div className="flex flex-col items-center justify-center text-center py-12 px-4 mb-10 animate-in slide-in-from-bottom-5 fade-in duration-700">
            <div className="mb-6 animate-in slide-in-from-top-3 fade-in duration-500">
              <span className="inline-block text-2xl md:text-3xl font-bold bg-gradient-to-r from-primary via-purple-500 to-pink-500 bg-clip-text text-transparent animate-pulse">
                👋 Hi User!
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black mb-4 tracking-tight">
              Free Online Multi Video Trimmer & Merger
            </h1>
            <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mb-8">
              Extract multiple clips or remove unwanted parts and merge the rest instantly.
              No watermark, no signup. Powered by FFmpeg WASM.
            </p>

            {/* Mode Toggle */}
            <div className="flex bg-slate-200 dark:bg-slate-800 p-1 rounded-xl mb-8 w-full max-w-md border border-slate-300 dark:border-slate-700">
              <button
                onClick={() => setMode('extract')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all border-2 ${mode === 'extract'
                  ? 'border-primary text-primary bg-primary/5'
                  : 'border-transparent text-slate-500 hover:text-primary'
                  }`}
              >
                <span className="material-symbols-outlined text-lg">content_cut</span>
                Extract Clips
              </button>
              <button
                onClick={() => setMode('remove')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all border-2 ${mode === 'remove'
                  ? 'border-red-500 text-red-500 bg-red-500/5'
                  : 'border-transparent text-slate-500 hover:text-red-500'
                  }`}
              >
                <span className="material-symbols-outlined text-lg">auto_fix_high</span>
                Remove & Merge
              </button>
            </div>
            <div className="w-full max-w-xl p-8 border-2 border-dashed border-primary/30 rounded-xl bg-primary/5 flex flex-col items-center gap-4 hover:border-primary/60 transition-colors cursor-pointer relative">
              <input
                type="file"
                accept="video/mp4,video/webm,video/mov"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                onChange={handleFileChange}
              />
              <div className="size-16 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-2">
                <span className="material-symbols-outlined text-4xl">upload_file</span>
              </div>
              <button className="bg-primary hover:bg-primary/90 text-white text-base font-bold h-12 px-8 rounded-lg shadow-lg shadow-primary/20 transition-all pointer-events-none">
                Select Video File
              </button>
              <p className="text-xs font-medium text-slate-500">Max 500 MB | Files never leave your browser</p>
            </div>

            {/* Features below upload */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 w-full max-w-4xl">
              <div className="p-6 bg-white dark:bg-[#1a2130] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <span className="material-symbols-outlined text-4xl text-blue-500 mb-2">bolt</span>
                <h3 className="font-bold text-lg mb-1">Instant Cuts</h3>
                <p className="text-sm text-slate-500">Client-side processing</p>
              </div>
              <div className="p-6 bg-white dark:bg-[#1a2130] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <span className="material-symbols-outlined text-4xl text-purple-500 mb-2">lock</span>
                <h3 className="font-bold text-lg mb-1">100% Private</h3>
                <p className="text-sm text-slate-500">Files never leave device</p>
              </div>
              <div className="p-6 bg-white dark:bg-[#1a2130] rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <span className="material-symbols-outlined text-4xl text-green-500 mb-2">water_drop</span>
                <h3 className="font-bold text-lg mb-1">No Watermark</h3>
                <p className="text-sm text-slate-500">Clean export always</p>
              </div>
            </div>
          </div>
        ) : (
          <VideoEditor file={file} onReset={handleReset} mode={mode} />
        )}

        <div className="w-full max-w-4xl mx-auto my-12">
          <AdUnit slotId="middle-banner" label="Advertisement" className="rounded-lg overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800" />
        </div>

        {/* Mode Explanation Section */}
        <div className="mt-12 p-6 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <div className="flex gap-4">
            <div className="size-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary flex-shrink-0">
              <span className="material-symbols-outlined">content_cut</span>
            </div>
            <div>
              <h4 className="font-bold mb-1">Extract Multiple Clips</h4>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Select ranges to extract them as individual files. Best for saving multiple highlights from a long stream or recording.
              </p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="size-10 bg-red-500/10 rounded-lg flex items-center justify-center text-red-500 flex-shrink-0">
              <span className="material-symbols-outlined">auto_fix_high</span>
            </div>
            <div>
              <h4 className="font-bold mb-1">Remove & Merge</h4>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Select ranges to discard. Everything else will be automatically stitched together into a single, seamless video file.
              </p>
            </div>
          </div>
        </div>

        <section className="mt-24 max-w-3xl mx-auto" id="faq">
          <h2 className="text-3xl font-black mb-10 text-center tracking-tight">Frequently Asked Questions</h2>
          <div className="space-y-4">
            <details className="group bg-white dark:bg-[#1a2130] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden" open>
              <summary className="flex items-center justify-between p-5 cursor-pointer list-none select-none">
                <span className="font-bold text-slate-700 dark:text-slate-200">Can I trim multiple clips at once?</span>
                <span className="material-symbols-outlined text-primary transition-transform group-open:rotate-180">expand_more</span>
              </summary>
              <div className="px-5 pb-5 text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800/50 pt-4">
                Yes, multitrimvideo.com allows you to select and trim as many clips as you need from a single video in one go.
              </div>
            </details>
            <details className="group bg-white dark:bg-[#1a2130] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <summary className="flex items-center justify-between p-5 cursor-pointer list-none select-none">
                <span className="font-bold text-slate-700 dark:text-slate-200">Does it add a watermark?</span>
                <span className="material-symbols-outlined text-primary transition-transform group-open:rotate-180">expand_more</span>
              </summary>
              <div className="px-5 pb-5 text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800/50 pt-4">
                No, all exported clips are watermark-free.
              </div>
            </details>
            <details className="group bg-white dark:bg-[#1a2130] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <summary className="flex items-center justify-between p-5 cursor-pointer list-none select-none">
                <span className="font-bold text-slate-700 dark:text-slate-200">Is it free forever?</span>
                <span className="material-symbols-outlined text-primary transition-transform group-open:rotate-180">expand_more</span>
              </summary>
              <div className="px-5 pb-5 text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800/50 pt-4">
                Yes, our multi-trimmer is completely free to use.
              </div>
            </details>
            <details className="group bg-white dark:bg-[#1a2130] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <summary className="flex items-center justify-between p-5 cursor-pointer list-none select-none">
                <span className="font-bold text-slate-700 dark:text-slate-200">Is my video uploaded?</span>
                <span className="material-symbols-outlined text-primary transition-transform group-open:rotate-180">expand_more</span>
              </summary>
              <div className="px-5 pb-5 text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800/50 pt-4">
                No. We use FFmpeg WASM technology, which means all video processing happens locally in your browser. Your files never leave your computer.
              </div>
            </details>
          </div>
        </section>

        <footer className="mt-24 text-center space-y-4 pb-12 border-t border-slate-200 dark:border-slate-800 pt-10">
          <div className="flex items-center justify-center gap-6">
            <div className="flex items-center gap-2 grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-all cursor-default text-slate-600 dark:text-slate-400">
              <span className="material-symbols-outlined">memory</span>
              <span className="text-xs font-bold uppercase tracking-widest">FFmpeg WASM</span>
            </div>
            <div className="flex items-center gap-2 grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-all cursor-default text-slate-600 dark:text-slate-400">
              <span className="material-symbols-outlined">shield</span>
              <span className="text-xs font-bold uppercase tracking-widest">100% Private</span>
            </div>
          </div>
          <div className="flex justify-center gap-6 mt-6 mb-4 text-sm text-slate-500">
            <a href="/privacy-policy" className="hover:text-primary transition-colors">Privacy Policy</a>
            <a href="/terms" className="hover:text-primary transition-colors">Terms of Service</a>
            <a href="/contact" className="hover:text-primary transition-colors">Contact</a>
          </div>
          <p className="text-sm text-slate-500">© {new Date().getFullYear()} MultiTrimVideo. All processing happens on your machine.</p>
        </footer>
      </main>
    </div>
  );
}
