import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Contact Us | MultiTrimVideo",
    description: "Get in touch with the MultiTrimVideo team.",
};

export default function Contact() {
    return (
        <div className="min-h-screen p-8 md:p-12 lg:p-20 max-w-4xl mx-auto">
            <Link href="/" className="inline-flex items-center text-slate-400 hover:text-white mb-8 transition-colors">
                <span className="material-symbols-outlined mr-1 text-sm">arrow_back</span>
                Back to Editor
            </Link>

            <h1 className="text-3xl md:text-4xl font-bold mb-8 text-white">Contact Us</h1>

            <div className="bg-slate-800/50 rounded-2xl p-8 border border-slate-700/50">
                <p className="text-lg text-slate-300 mb-6 leading-relaxed">
                    Have questions, suggestions, or feedback about MultiTrimVideo? We'd love to hear from you.
                </p>

                <div className="space-y-6">
                    <div>
                        <h3 className="text-xl font-semibold text-white mb-2">Email Support</h3>
                        <p className="text-slate-400">
                            For general inquiries and support, please email us at:
                        </p>
                        <a href="mailto:ayushrwt@multitrimvideo.com" className="text-primary hover:text-primary-light transition-colors text-lg font-medium mt-1 inline-block">
                            ayushrwt@multitrimvideo.com
                        </a>
                    </div>

                    <div className="pt-6 border-t border-slate-700/50">
                        <h3 className="text-xl font-semibold text-white mb-2">Bug Reports</h3>
                        <p className="text-slate-400">
                            If you found a bug or an issue with video processing, please let us know.
                            Since the processing happens on your device, including details about your
                            browser (e.g., Chrome, Safari) and input video format helps us a lot.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
