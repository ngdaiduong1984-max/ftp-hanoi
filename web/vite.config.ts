import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

const DEV_API_URL = "http://localhost:8787";

/** Chèn Content-Security-Policy vào index.html khi build (máy phát triển cần HMR nên bỏ qua). */
function csp(apiUrl: string): Plugin {
  const apiOrigin = new URL(apiUrl).origin;
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    `connect-src 'self' ${apiOrigin} https://www.googleapis.com`,
    `frame-src ${apiOrigin}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  return {
    name: "inject-csp",
    apply: "build",
    transformIndexHtml: (html) =>
      html.replace("<!--CSP-->", `<meta http-equiv="Content-Security-Policy" content="${policy}" />`),
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  if (mode === "production" && !env.VITE_API_URL) {
    throw new Error("Thiếu VITE_API_URL: bản build production phải trỏ tới API Worker thật.");
  }
  const apiUrl = env.VITE_API_URL || DEV_API_URL;
  return {
    // GitHub Pages phục vụ tại /ftp-hanoi/
    base: mode === "production" ? "/ftp-hanoi/" : "/",
    plugins: [react(), tailwindcss(), csp(apiUrl)],
    define: { "import.meta.env.VITE_API_URL": JSON.stringify(apiUrl) },
    server: { port: 5173 },
  };
});
