import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  return {
    // Expose only public AWS backend configuration, never other AWS variables.
    define: {
      "import.meta.env.VITE_AMPLIFY_BACKEND_URL": JSON.stringify(env.VITE_AMPLIFY_BACKEND_URL || env.AMPLIFY_BACKEND_URL || ""),
      "import.meta.env.VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY": JSON.stringify(env.VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY || env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || ""),
    },
    plugins: [react()],
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  };
});
