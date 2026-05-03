import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "timepicker-ui/main.css";
import "./index.css";
import { BrowserRouter } from "react-router";
import ContextProvider from "./utils/Context";
import Router from "./utils/Router.jsx";

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <ContextProvider>
            <BrowserRouter>
                <Router />
            </BrowserRouter>
        </ContextProvider>
    </StrictMode>
);
