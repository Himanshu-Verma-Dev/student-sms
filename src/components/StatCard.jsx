import React from 'react';

/**
 * Reusable StatCard component for dashboard metrics.
 */
const StatCard = ({ title, value, color }) => {
    // Determine the base color classes
    const baseColor = color || 'indigo'; 

    return (
        <div className={`p-5 rounded-xl shadow-lg border-l-4 border-${baseColor}-500 bg-white`}>
            <p className="text-sm font-medium text-gray-500">{title || 'Metric'}</p>
            <p className={`text-3xl font-bold text-${baseColor}-700 mt-1`}>
                {value}
            </p>
        </div>
    );
};

export default StatCard;
