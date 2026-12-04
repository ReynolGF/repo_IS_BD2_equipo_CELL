import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { TasksPage } from "./tasks/presentation/pages/TasksPage.tsx";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./styles/App.css";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={new QueryClient()}>
      <TasksPage />
    </QueryClientProvider>
  </StrictMode>,
);
