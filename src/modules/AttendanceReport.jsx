import React, { useMemo, useState, useEffect } from 'react';
import DatePicker from 'react-datepicker'; // Import the date picker component
import 'react-datepicker/dist/react-datepicker.css'; // Make sure to import the CSS

// Helper function to find the latest date
const getLatestDate = (data) => {
    if (!data || data.length === 0) return null;
    const dates = data.map(record => new Date(record.date));
    return new Date(Math.max(...dates));
};

// Helper function to find the earliest date
const getEarliestDate = (data) => {
    if (!data || data.length === 0) return null;
    const dates = data.map(record => new Date(record.date));
    return new Date(Math.min(...dates));
};


const AttendanceReport = ({ rawAttendanceData = [], allSubjects = [] }) => {
    
    // Calculate initial dates once
    const initialLatestDate = useMemo(() => getLatestDate(rawAttendanceData), [rawAttendanceData]);
    const initialEarliestDate = useMemo(() => getEarliestDate(rawAttendanceData), [rawAttendanceData]);
    
    // --- New States for Date Range Filtering ---
    const [fromDate, setFromDate] = useState(initialEarliestDate);
    const [toDate, setToDate] = useState(initialLatestDate);

    // Sync state if raw data changes (e.g., on initial load)
    useEffect(() => {
        setFromDate(initialEarliestDate);
        setToDate(initialLatestDate);
    }, [initialEarliestDate, initialLatestDate]);
    

    // --- Core Data Transformation and Calculation Logic ---
    const { filteredData, subjectAttendanceSummary, sortedDates, subjectNames } = useMemo(() => {
        
        // Convert dates to time stamps for easy comparison
        const fromTime = fromDate ? fromDate.getTime() : 0;
        const toTime = toDate ? toDate.getTime() : Infinity;
        
        // 1. Filter Records based on the selected Date Range
        const filteredRecords = rawAttendanceData.filter(record => {
            const recordDate = new Date(record.date).getTime();
            // Check if record date is >= fromDate AND <= toDate
            return recordDate >= fromTime && recordDate <= toTime;
        });

        // Initialize objects for summary and detailed data
        const summary = {};
        const groupedData = {};
        const extractedSubjectNames = allSubjects.map(sub => sub.name || sub); 

        filteredRecords.forEach(record => {
            const { date, subject, status } = record;
            
            // --- A. Prepare Summary (Percentage Calculation) ---
            if (!summary[subject]) {
                summary[subject] = { totalClasses: 0, presentCount: 0, percentage: 0 };
            }
            summary[subject].totalClasses += 1;
            if (status === 'P') {
                summary[subject].presentCount += 1;
            }

            // --- B. Prepare Detailed Data (Date-wise table structure) ---
            if (!groupedData[date]) {
                groupedData[date] = extractedSubjectNames.reduce((acc, subName) => {
                    acc[subName] = '—'; 
                    return acc;
                }, {});
            }
            groupedData[date][subject] = status;
        });

        // Finalize Percentage Calculation
        Object.keys(summary).forEach(subject => {
            const { totalClasses, presentCount } = summary[subject];
            if (totalClasses > 0) {
                summary[subject].percentage = ((presentCount / totalClasses) * 100).toFixed(1);
            }
        });

        // Sort the dates for correct table order
        const sortedDates = Object.keys(groupedData).sort((a, b) => new Date(a) - new Date(b));

        return { 
            filteredData: groupedData, 
            subjectAttendanceSummary: summary,
            sortedDates: sortedDates,
            subjectNames: extractedSubjectNames
        };
    }, [rawAttendanceData, allSubjects, fromDate, toDate]); // Recalculate when dates change
    
    // Helper function for styling the status
    const getStatusStyle = (status) => {
        switch (status) {
            case 'P': return { color: '#10b981', fontWeight: 'bold' }; // Green for Present
            case 'A': return { color: '#ef4444', fontWeight: 'bold' }; // Red for Absent
            default: return { color: '#9ca3af' }; // Gray for N/A
        }
    };

    return (
        <div className="attendance-report-container" style={{padding: '20px', backgroundColor: '#fff', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)'}}>
            <h2>Attendance Report Analysis</h2>

            {/* --- Date Range Filter Control --- */}
            <div className="date-range-filter-control" style={{marginBottom: '30px', display: 'flex', gap: '20px', alignItems: 'center'}}>
                
                {/* From Date Picker */}
                <div style={{display: 'flex', flexDirection: 'column'}}>
                    <label style={{fontWeight: 'bold', color: '#333', marginBottom: '5px'}}>From Date:</label>
                    <DatePicker
                        selected={fromDate}
                        onChange={(date) => setFromDate(date)}
                        selectsStart
                        startDate={fromDate}
                        endDate={toDate}
                        maxDate={toDate || initialLatestDate} // Cannot be after the To Date
                        dateFormat="yyyy/MM/dd"
                        className="date-input"
                        popperPlacement="bottom-start"
                    />
                </div>

                {/* To Date Picker */}
                <div style={{display: 'flex', flexDirection: 'column'}}>
                    <label style={{fontWeight: 'bold', color: '#333', marginBottom: '5px'}}>To Date:</label>
                    <DatePicker
                        selected={toDate}
                        onChange={(date) => setToDate(date)}
                        selectsEnd
                        startDate={fromDate}
                        endDate={toDate}
                        minDate={fromDate || initialEarliestDate} // Cannot be before the From Date
                        maxDate={initialLatestDate} // Cannot exceed the last recorded date
                        dateFormat="yyyy/MM/dd"
                        className="date-input"
                        popperPlacement="bottom-start"
                    />
                </div>
            </div>
            
            <hr style={{marginBottom: '20px', borderTop: '1px solid #eee'}} />

            {/* --- Subject Summary Table (Percentage) --- */}
            <h3>Attendance Percentage Summary (From {fromDate?.toLocaleDateString()} to {toDate?.toLocaleDateString()})</h3>
            <div className="subject-summary-wrapper" style={{overflowX: 'auto'}}>
                {Object.keys(subjectAttendanceSummary).length > 0 ? (
                    <table className="summary-table" style={{width: '100%', borderCollapse: 'collapse', textAlign: 'left'}}>
                        <thead>
                            <tr style={{backgroundColor: '#f8f8f8'}}>
                                <th style={{padding: '12px'}}>Subject</th>
                                <th style={{padding: '12px'}}>Total Classes (In Range)</th>
                                <th style={{padding: '12px'}}>Classes Attended</th>
                                <th style={{padding: '12px'}}>Attendance %</th>
                            </tr>
                        </thead>
                        <tbody>
                            {Object.entries(subjectAttendanceSummary).map(([subject, data]) => (
                                <tr key={subject} style={{borderBottom: '1px solid #eee'}}>
                                    <td className="subject-name" style={{padding: '12px', fontWeight: '500'}}>{subject}</td>
                                    <td style={{padding: '12px'}}>{data.totalClasses}</td>
                                    <td style={{padding: '12px'}}>{data.presentCount}</td>
                                    <td 
                                        style={{ 
                                            padding: '12px',
                                            color: data.percentage >= 75 ? '#10b981' : '#ef4444', 
                                            fontWeight: 'bold' 
                                        }}
                                    >
                                        {data.percentage}%
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <p>No attendance data available for the selected date range.</p>
                )}
            </div>

            <hr style={{margin: '30px 0', borderTop: '1px solid #eee'}} />
            
            {/* --- Detailed Date-wise Attendance Table --- */}
            <h3>Detailed Date-wise Attendance (In Range)</h3>
            <div className="table-responsive" style={{overflowX: 'auto'}}>
                <table className="attendance-table" style={{width: '100%', borderCollapse: 'collapse', textAlign: 'center'}}>
                    <thead>
                        <tr style={{backgroundColor: '#f3f4f6'}}>
                            <th style={{width: '120px', padding: '10px'}}>Date</th>
                            {subjectNames.map((subject, index) => (
                                <th key={index} style={{padding: '10px'}}>{subject}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {sortedDates.map((date) => (
                            <tr key={date} style={{borderBottom: '1px solid #eee'}}>
                                <td className="date-cell" style={{padding: '10px', textAlign: 'left', fontWeight: '500'}}>{date}</td>
                                {subjectNames.map((subject) => {
                                    const status = filteredData[date][subject];
                                    return (
                                        <td key={subject} style={{padding: '10px', ...getStatusStyle(status)}}>
                                            {status}
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default AttendanceReport;