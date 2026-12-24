import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Trên AWS, CloudFront chuyển /api sang EC2. Trên máy, Vite làm việc đó.
const django = process.env.DJANGO_URL ?? "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true, proxy: { "/api": django, "/admin": django, "/static": django } },
});
