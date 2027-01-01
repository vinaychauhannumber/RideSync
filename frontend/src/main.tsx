import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App } from "./App";
import { backendConfigured } from "./lib/backend";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      {backendConfigured ? <App /> : (
        <div className="min-h-screen flex items-center justify-center p-8">
          <div className="max-w-lg space-y-3">
            <h1 className="text-2xl font-bold">RideSync setup is incomplete</h1>
            <p>The AWS backend connection is missing. Please contact the site owner.</p>
          </div>
        </div>
      )}
    </QueryClientProvider>
  </React.StrictMode>
);
