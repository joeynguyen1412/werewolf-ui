import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Screen from "./App";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("Consumer root is missing.");
createRoot(root).render(<StrictMode><Screen /></StrictMode>);
