import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Terms of Service | MultiTrimVideo",
    description: "Terms of Service for using MultiTrimVideo.",
};

export default function TermsOfService() {
    return (
        <div className="min-h-screen p-8 md:p-12 lg:p-20 max-w-4xl mx-auto">
            <Link href="/" className="inline-flex items-center text-slate-400 hover:text-white mb-8 transition-colors">
                <span className="material-symbols-outlined mr-1 text-sm">arrow_back</span>
                Back to Editor
            </Link>

            <h1 className="text-3xl md:text-4xl font-bold mb-8 text-white">Terms of Service</h1>

            <div className="prose prose-invert prose-slate max-w-none">
                <p className="text-lg text-slate-300 mb-6">
                    Last updated: {new Date().toLocaleDateString()}
                </p>

                <h3>1. Acceptance of Terms</h3>
                <p>
                    By accessing and using MultiTrimVideo, you accept and agree to be bound by the terms and provision of this agreement.
                </p>

                <h3>2. Description of Service</h3>
                <p>
                    MultiTrimVideo provides a free online tool for trimming and editing video files locally in the browser.
                    The service is provided "as is" and "as available".
                </p>

                <h3>3. User Conduct</h3>
                <p>
                    You agree to use this service only for lawful purposes. You represent that you have the necessary rights and permissions
                    to edit and modify the video files you process using our tool.
                </p>

                <h3>4. Disclaimer of Warranties</h3>
                <p>
                    MultiTrimVideo creates processed video files on your local device. We do not guarantee that the tool will be
                    error-free or uninterrupted. We are not responsible for any data loss or corruption of files processed through our tool.
                    Please always keep a backup of your original files.
                </p>

                <h3>5. Limitation of Liability</h3>
                <p>
                    In no event shall MultiTrimVideo be liable for any direct, indirect, incidental, special, or consequential damages
                    arising out of or in any way connected with the use of this website.
                </p>

                <h3>6. Changes to Terms</h3>
                <p>
                    We reserve the right to modify these terms from time to time at our sole discretion. Your continued use of the
                    site will signify your acceptance of any adjustment to these terms.
                </p>
            </div>
        </div>
    );
}
