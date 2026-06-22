import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import "./lib/pwaInstall"; // registra o listener de beforeinstallprompt cedo
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
