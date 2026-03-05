import { FFmpeg } from '@ffmpeg/ffmpeg';


export class FFmpegService {
    private static instance: FFmpeg | null = null;
    private static loadingPromise: Promise<FFmpeg> | null = null;

    static async getInstance(): Promise<FFmpeg> {
        if (this.instance) {
            return this.instance;
        }

        if (this.loadingPromise) {
            return this.loadingPromise;
        }

        this.loadingPromise = (async () => {

            const ffmpeg = new FFmpeg();

            // Force loading of Single-Threaded FFmpeg core from CDN (UMD build for max compatibility)
            // UMD avoids "Cannot find module" ESM errors in some Next.js configs.
            const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.10/dist/umd';

            const toBlobURL = async (url: string, mimeType: string) => {
                const resp = await fetch(url);
                const body = await resp.blob();
                return URL.createObjectURL(new Blob([body], { type: mimeType }));
            };

            try {
                await ffmpeg.load({
                    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
                    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
                });

                this.instance = ffmpeg;
                return ffmpeg;
            } catch (e) {
                console.error("Failed to load FFmpeg", e);
                this.loadingPromise = null;
                throw e;
            }
        })();

        return this.loadingPromise;
    }
}
