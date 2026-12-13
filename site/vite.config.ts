import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ command }) => ({
  // در پیش‌نمایش محلی سایت از ریشه باز می‌شود؛ در GitHub Pages زیر مسیر مخزن.
  base: command === 'serve' ? '/' : '/Webxplusx/',
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5174,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4174,
    allowedHosts: true,
  },
}));
