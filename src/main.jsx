import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx'; // Import your custom App component
import './index.css'; // Import global CSS styles (likely Tailwind base)

// Ensure the root element exists before trying to create a root render container
const rootElement = document.getElementById('root');
if (rootElement) {
    ReactDOM.createRoot(rootElement).render(
        <React.StrictMode>
            <App />
        </React.StrictMode>,
    );
}
