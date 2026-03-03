import React, { useState } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

// Mock data for a standard weekly college timetable
const TIMETABLE_DATA = {
    MONDAY: [
        { time: '10:10 - 11:00', subject: 'Web Technology', room: 'IT Lab 6' },
        { time: '11:00 - 11:50', subject: 'Compiler Design', room: 'IT Lab 5' },
        { time: '11:50 - 12:40', subject: 'Machine Learning', room: 'IT Lab 4' },
        { time: '12:40 - 01:30', subject: 'JAVA', room: 'IT Lab 3' },
    ],
    TUESDAY: [
        { time: '10:10 - 11:00', subject: 'Web Technology', room: 'IT Lab 6' },
        { time: '11:00 - 11:50', subject: 'Machine Learning', room: 'IT Lab 5' },
        { time: '11:50 - 12:40', subject: 'DBMS', room: 'IT Lab 4' },
        { time: '12:40-  01:30', subject: 'JAVA', room: 'IT Lab 3' },
    ],
    WEDNESDAY: [
        { time: '10:10 - 11:00', subject: 'Compiler Design', room: 'IT Lab 6' },
        { time: '11:00 - 11:50', subject: 'Python', room: 'IT Lab 5' },
        { time: '11:50 - 12:40', subject: 'DBMS', room: 'IT Lab 4' },
        { time: '12:40-  01:30', subject: 'Machine Learning', room: 'IT Lab 3' },
    ],
    THURSDAY: [
        { time: '10:10 - 11:00', subject: 'JAVA', room: 'IT Lab 6' },
        { time: '11:00 - 11:50', subject: 'PYTHON', room: 'IT Lab 5' },
        { time: '11:50 - 12:40', subject: 'Web Technology', room: 'IT Lab 4' },
        { time: '12:40-  01:30', subject: 'Compiler Design', room: 'IT Lab 3' },
    ],
    FRIDAY: [
        { time: '10:10 - 11:00', subject: 'DBMS', room: 'IT Lab 6' },
        { time: '11:00 - 11:50', subject: 'Compiler Design', room: 'IT Lab 5' },
        { time: '11:50 - 12:40', subject: 'JAVA', room: 'IT Lab 4' },
        { time: '12:40-  01:30', subject: 'Web Technology', room: 'IT Lab 3' },
    ],
};

const DAYS = Object.keys(TIMETABLE_DATA);

const TimetableViewer = () => {
    const [selectedDay, setSelectedDay] = useState(DAYS[0]);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#312e81', borderBottom: '2px solid #e0e0e0', paddingBottom: '10px', display: 'flex', alignItems: 'center' }}>
                <Clock style={{ width: '24px', height: '24px', marginRight: '10px', color: '#4f46e5' }} /> 
                Weekly Class Timetable
            </h2>

            {/* Warning Message */}
            <p style={{ fontSize: '14px', color: '#6b7280', borderLeft: '4px solid #facc15', paddingLeft: '10px', backgroundColor: '#fffbe5', padding: '10px', borderRadius: '4px', display: 'flex', alignItems: 'center' }}>
                <AlertTriangle style={{ width: '16px', height: '16px', marginRight: '8px', color: '#fbbf24' }} />
                This is a sample schedule. Consult the notice board for official changes.
            </p>

            {/* Day Selector Tabs */}
            <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '8px' }}>
                {DAYS.map(day => (
                    <button
                        key={day}
                        onClick={() => setSelectedDay(day)}
                        style={{
                            padding: '8px 16px',
                            borderRadius: '8px',
                            fontWeight: 'bold',
                            fontSize: '14px',
                            whiteSpace: 'nowrap',
                            border: '1px solid',
                            cursor: 'pointer',
                            transition: 'background-color 0.2s',
                            backgroundColor: selectedDay === day ? '#4f46e5' : 'white',
                            color: selectedDay === day ? 'white' : '#4f46e5',
                            borderColor: selectedDay === day ? '#4f46e5' : '#ccc',
                            boxShadow: selectedDay === day ? '0 2px 5px rgba(0,0,0,0.1)' : 'none'
                        }}
                    >
                        {day}
                    </button>
                ))}
            </div>

            {/* Timetable Display */}
            <div style={{ border: '1px solid #ccc', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 8px rgba(0,0,0,0.05)' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead style={{ backgroundColor: '#eef2ff' }}>
                        <tr>
                            <th style={{ padding: '15px', textAlign: 'left', color: '#312e81', fontSize: '14px', borderBottom: '2px solid #ddd' }}>Time</th>
                            <th style={{ padding: '15px', textAlign: 'left', color: '#312e81', fontSize: '14px', borderBottom: '2px solid #ddd' }}>Subject / Activity</th>
                            <th style={{ padding: '15px', textAlign: 'left', color: '#312e81', fontSize: '14px', borderBottom: '2px solid #ddd' }}>Room / Venue</th>
                        </tr>
                    </thead>
                    <tbody>
                        {TIMETABLE_DATA[selectedDay].map((period, index) => (
                            <tr 
                                key={index} 
                                style={{ 
                                    backgroundColor: period.subject === 'LUNCH' ? '#f0f4f8' : 'white',
                                    fontWeight: period.subject === 'LUNCH' ? 'bold' : 'normal',
                                    color: period.subject === 'LUNCH' ? '#71717a' : '#333',
                                    borderBottom: '1px solid #eee' 
                                }}
                            >
                                <td style={{ padding: '15px', fontSize: '14px', borderRight: '1px solid #eee' }}>{period.time}</td>
                                <td style={{ padding: '15px', fontSize: '14px', fontWeight: '500' }}>{period.subject}</td>
                                <td style={{ padding: '15px', fontSize: '14px', color: '#4f46e5' }}>{period.room}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default TimetableViewer;