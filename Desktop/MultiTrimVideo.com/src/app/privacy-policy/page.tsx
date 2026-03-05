import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Privacy Policy | MultiTrimVideo",
    description: "Privacy Policy for MultiTrimVideo. We prioritize your privacy with client-side video processing.",
};

export default function PrivacyPolicy() {
    return (
        <div className="min-h-screen p-8 md:p-12 lg:p-20 max-w-4xl mx-auto">
            <Link href="/" className="inline-flex items-center text-slate-400 hover:text-white mb-8 transition-colors">
                <span className="material-symbols-outlined mr-1 text-sm">arrow_back</span>
                Back to Editor
            </Link>

            <h1 className="text-3xl md:text-4xl font-bold mb-8 text-white">Privacy Policy</h1>

            <div className="prose prose-invert prose-slate max-w-none">
                <p className="text-lg text-slate-300 mb-6">
                    Last updated: {new Date().toLocaleDateString()}
                </p>

                <h3>1. Introduction</h3>
                <p>
                    Welcome to MultiTrimVideo. We value your privacy and are committed to protecting your personal data.
                    This Privacy Policy explains how we handle your information when you use our website.
                </p>

                <h3>2. Local Processing (Client-Side Only)</h3>
                <p>
                    <strong>Crucially, MultiTrimVideo operates entirely in your browser.</strong> When you upload a video
                    for trimming, the file is processed locally on your device using WebAssembly technology (FFmpeg WASM).
                </p>
                <p>
                    Your video files are <strong>never uploaded to our servers</strong>. We do not view, store, or have access
                    to your video content at any time. It stays strictly on your machine.
                </p>

                <h3>3. Data Collection</h3>
                <p>
                    Since we do not host user accounts or process files on a backend server, we collect minimal data:
                </p>
                <ul>
                    <li><strong>Usage Data:</strong> We may collect anonymous analytics data (e.g., page views, visit duration) to improve the website's performance and user experience.</li>
                    <li><strong>Cookies:</strong> We use essential local storage to save your preferences (like dark mode) and standard cookies for analytics.</li>
                </ul>

                <h3>4. Third-Party Services</h3>
                <p>
                    We may use third-party advertising networks (like Google AdSense) to display ads. These services may use cookies
                    to serve ads based on your prior visits to our website or other websites.
                </p>

                <h3>5. Contact Us</h3>
                <p>
                    If you have any questions about this Privacy Policy, please contact us at ayushrwt@multitrimvideo.com.
                </p>
            </div>
        </div>
    );
}
