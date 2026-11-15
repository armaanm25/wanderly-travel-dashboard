import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ThemeProvider from './context/ThemeProvider.jsx'
import { ShortlistProvider } from "./context/ShortlistProvider";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      <ShortlistProvider>
        <App />
      </ShortlistProvider>
    </ThemeProvider>
  </StrictMode>,
);
