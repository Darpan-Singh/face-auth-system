import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

// Global CSS animation for spinner
const style = document.createElement("style");
style.textContent = `@keyframes spin { to { transform: rotate(360deg); } }
* { box-sizing: border-box; }
input, select, button { font-family: inherit; }
`;
document.head.appendChild(style);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
