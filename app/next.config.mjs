import {fileURLToPath} from 'node:url';
const nextConfig = { devIndicators: false, allowedDevOrigins: ['127.0.0.1'], outputFileTracingRoot: fileURLToPath(new URL('.', import.meta.url)) };
export default nextConfig;
