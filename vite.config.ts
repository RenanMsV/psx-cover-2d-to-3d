import { defineConfig, type Plugin } from 'vite';
import path from 'path';
import { execSync } from 'child_process';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getRepoUrl(): string | null {
  const fromEnv = process.env.GITHUB_REPOSITORY?.trim();
  if (fromEnv && /^[^/\s]+\/[^/\s]+$/.test(fromEnv)) {
    return `https://github.com/${fromEnv}`;
  }

  try {
    const remote = execSync('git remote get-url origin', {
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim().replace(/\.git\/?$/, '').replace(/\/$/, '');
    const match = remote.match(/[:/]([^/:]+)\/([^/]+)$/);
    if (match && match[1] !== 'github.com') {
      return `https://github.com/${match[1]}/${match[2]}`;
    }
  } catch {
    // No git/remote available (e.g. build from a downloaded ZIP)
  }
  return null;
}

function getVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(path.join(__dirname, 'package.json'), 'utf-8'));
    return typeof pkg.version === 'string' ? pkg.version : '';
  } catch {
    return '';
  }
}

function repoFooterPlugin(): Plugin {
  return {
    name: 'repo-footer',
    transformIndexHtml(html: string): string {
      const repoUrl = getRepoUrl();
      const version = getVersion();

      if (repoUrl) {
        html = html.replaceAll('__REPO_URL__', repoUrl);
      } else {
        html = html.replace(/<a href="__REPO_URL__"[^>]*>GitHub<\/a>/, 'GitHub');
      }

      if (version) {
        html = html.replaceAll('__APP_VERSION__', version);
      } else {
        html = html.replaceAll('v__APP_VERSION__', '');
      }

      return html;
    }
  };
}

export default defineConfig({
  plugins: [repoFooterPlugin()],
  root: 'src',
  publicDir: '../public',
  base: process.env.NODE_ENV === 'production' ? '/psx-cover-2d-to-3d/' : '/',
  build: {
    outDir: '../dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    minify: 'esbuild',
    cssCodeSplit: true,
    rollupOptions: {
      input: path.resolve(__dirname, 'src/index.html')
    }
  },
  server: {
    port: 8080,
    open: false
  }
});