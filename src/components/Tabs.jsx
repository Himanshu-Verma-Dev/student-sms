import React from 'react';

/**
 * Reusable Tab Navigation Component.
 * @param {Array} tabs - Array of tab objects: [{ name: 'Name', component: Module }]
 * @param {string} activeTab - The currently active tab name.
 * @param {function} setActiveTab - Function to change the active tab.
 */
const Tabs = ({ tabs, activeTab, setActiveTab }) => {
    return (
        <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                {/* FIX: Safely check if tabs array exists before mapping */}
                {tabs && tabs.map((tab) => (
                    <button
                        key={tab.name}
                        onClick={() => setActiveTab(tab.name)}
                        className={`
                            whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors duration-150
                            ${activeTab === tab.name
                                ? 'border-indigo-600 text-indigo-600 font-bold'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }
                        `}
                    >
                        {tab.name}
                    </button>
                ))}
            </nav>
        </div>
    );
};

export default Tabs;
