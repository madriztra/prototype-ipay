import path from 'path';
import { fileURLToPath } from 'url';

const nextConfig = {
  // folder frontend sebagai root project (ada package.json lain di folder induk)
  outputFileTracingRoot: path.dirname(fileURLToPath(import.meta.url)),
};

export default nextConfig;
