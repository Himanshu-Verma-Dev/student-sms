import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { Calendar, Save, AlertTriangle } from 'lucide-react';

const SUBJECTS = ['Compiler Design', 'JAVA', 'Web Technology', 'DBMS'];

/**
 * AttendanceEntry Component
 * @param {function} onSuccessfulEntry - NEW PROP: A function passed from the parent 
 * to trigger a data refresh across the application (e.g., in the Attendance Report).
 */
const AttendanceEntry = ({ db, students, userRole, onSuccessfulEntry }) => {
    // Determine the collection path based on the global appId variable
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
    const COLLECTION_PATH = `/artifacts/${appId}/public/data/students`;
    
    // --- State Management ---
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedSubject, setSelectedSubject] = useState(SUBJECTS[0]);
    const [attendanceStatuses, setAttendanceStatuses] = useState({}); // { studentId: 'P' or 'A' }
    const [message, setMessage] = useState('');

    // Check for necessary data before rendering (safety)
    if (!students || students.length === 0 || !db) {
        return <p style={{ textAlign: 'center', color: '#4b5563', padding: '20px' }}>No student records found. Please add students via the Roster tab first.</p>;
    }

    // Filter and sort students for the roster table
    const roster = useMemo(() => 
        students.filter(s => s.studentID && s.name).sort((a, b) => a.studentID.localeCompare(b.studentID))
    , [students]);

    // Initialize attendance statuses (handles pre-filling if record exists)
    const initializeAttendance = useCallback(() => {
        const initialStatuses = {};
        roster.forEach(student => {
            // Check if attendance is already recorded for this date/subject
            const existingRecord = student.attendance?.find(a => a.date === selectedDate && a.subject === selectedSubject);
            initialStatuses[student.id] = existingRecord ? existingRecord.status : 'A'; // Default to Absent
        });
        setAttendanceStatuses(initialStatuses);
    }, [roster, selectedDate, selectedSubject]);

    // Run initialization on mount or state changes
    useEffect(() => {
        initializeAttendance();
    }, [initializeAttendance]);

    const handleStatusChange = (studentId, status) => {
        setAttendanceStatuses(prev => ({ ...prev, [studentId]: status }));
    };

    const handleSaveAttendance = useCallback(async (e) => {
        e.preventDefault();
        setMessage('');

        const updates = roster.map(student => {
            const newRecord = {
                date: selectedDate,
                subject: selectedSubject,
                status: attendanceStatuses[student.id] || 'A',
                timestamp: new Date().toISOString(),
                teacherId: userRole,
            };

            const currentAttendance = student.attendance || [];
            const existingIndex = currentAttendance.findIndex(a => a.date === selectedDate && a.subject === selectedSubject);

            let updatedAttendance;
            if (existingIndex !== -1) {
                // Update existing record
                updatedAttendance = currentAttendance.map((a, index) =>
                    index === existingIndex ? newRecord : a
                );
            } else {
                // Add new record
                updatedAttendance = [...currentAttendance, newRecord];
            }

            return { id: student.id, attendance: updatedAttendance };
        });

        try {
            // Batch process updates (setting each student's document)
            const updatePromises = updates.map(update => {
                const docRef = doc(db, COLLECTION_PATH, update.id);
                return setDoc(docRef, { attendance: update.attendance }, { merge: true });
            });

            await Promise.all(updatePromises);
            
            // --- CRITICAL ADDITION FOR REFRESHING DATA ---
            if (onSuccessfulEntry) {
                onSuccessfulEntry(); // Call the parent function to refetch data!
                console.log("Database update successful. Triggering parent refresh for Report view.");
            }
            // ---------------------------------------------
            
            setMessage(`Successfully saved attendance for ${selectedSubject} on ${selectedDate}.`);
        } catch (error) {
            console.error("Error updating attendance:", error);
            setMessage('Failed to save attendance due to a database error.');
        }

    }, [db, roster, selectedDate, selectedSubject, attendanceStatuses, userRole, COLLECTION_PATH, onSuccessfulEntry]); // Added onSuccessfulEntry dependency


    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* ... (Your existing header and warning styles) ... */}
            <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#312e81', borderBottom: '2px solid #e0e0e0', paddingBottom: '10px', display: 'flex', alignItems: 'center' }}>
                <Calendar style={{ width: '24px', height: '24px', marginRight: '10px', color: '#4f46e5' }} /> 
                Attendance Entry
            </h2>

            {/* Warning Message */}
            <p style={{ fontSize: '14px', color: '#6b7280', borderLeft: '4px solid #facc15', paddingLeft: '10px', backgroundColor: '#fffbe5', padding: '10px', borderRadius: '4px', display: 'flex', alignItems: 'center' }}>
                <AlertTriangle style={{ width: '16px', height: '16px', marginRight: '8px', color: '#fbbf24' }} />
                This module is for **Teachers** only. Select the date and subject, then mark P (Present) or A (Absent) for each student.
            </p>
            
            {/* Selection Panel */}
            <div style={{ backgroundColor: '#f9fafb', padding: '24px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                
                {/* Date Picker */}
                <div>
                    <label htmlFor="date" style={{ display: 'block', fontSize: '14px', fontWeight: 'bold', color: '#333' }}>Date</label>
                    <input
                        id="date"
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        required
                        style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '8px', marginTop: '4px' }}
                    />
                </div>

                {/* Subject Select (2/3 width) */}
                <div style={{ gridColumn: 'span 2' }}>
                    <label htmlFor="subject" style={{ display: 'block', fontSize: '14px', fontWeight: 'bold', color: '#333' }}>Subject</label>
                    <select
                        id="subject"
                        value={selectedSubject}
                        onChange={(e) => setSelectedSubject(e.target.value)}
                        required
                        style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '8px', marginTop: '4px' }}
                    >
                        {SUBJECTS.map(subject => (
                            <option key={subject} value={subject}>{subject}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Attendance Roster Table */}
            <form onSubmit={handleSaveAttendance}>
                <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 8px rgba(0,0,0,0.05)', border: '1px solid #eee' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead style={{ backgroundColor: '#eef2ff' }}>
                            <tr>
                                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Student ID</th>
                                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Name</th>
                                <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Status</th>
                            </tr>
                        </thead>
                        <tbody style={{ backgroundColor: 'white' }}>
                            {roster.map(student => (
                                <tr key={student.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '12px 16px', fontSize: '14px', fontWeight: '500', color: '#333' }}>{student.studentID}</td>
                                    <td style={{ padding: '12px 16px', fontSize: '14px', color: '#333' }}>{student.name}</td>
                                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
                                            <button
                                                type="button"
                                                onClick={() => handleStatusChange(student.id, 'P')}
                                                style={{ 
                                                    padding: '6px 12px', 
                                                    borderRadius: '16px', 
                                                    fontSize: '12px', 
                                                    fontWeight: 'bold', 
                                                    border: 'none', 
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s',
                                                    backgroundColor: attendanceStatuses[student.id] === 'P' ? '#10b981' : '#d1fae5',
                                                    color: attendanceStatuses[student.id] === 'P' ? 'white' : '#047857'
                                                }}
                                            >
                                                P (Present)
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleStatusChange(student.id, 'A')}
                                                style={{ 
                                                    padding: '6px 12px', 
                                                    borderRadius: '16px', 
                                                    fontSize: '12px', 
                                                    fontWeight: 'bold', 
                                                    border: 'none', 
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s',
                                                    backgroundColor: attendanceStatuses[student.id] === 'A' ? '#ef4444' : '#fee2e2',
                                                    color: attendanceStatuses[student.id] === 'A' ? 'white' : '#b91c1c'
                                                }}
                                            >
                                                A (Absent)
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Submit Button and Message */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '20px' }}>
                    <button
                        type="submit"
                        style={{ padding: '12px 24px', backgroundColor: '#4f46e5', color: 'white', fontWeight: 'bold', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '16px' }}
                    >
                        <Save style={{ width: '18px', height: '18px', marginRight: '8px', display: 'inline-block', verticalAlign: 'middle' }} /> 
                        Save Attendance
                    </button>
                    {message && (
                        <p style={{ fontSize: '14px', fontWeight: 'bold', color: message.startsWith('Successfully') ? '#047857' : '#dc2626' }}>
                            {message}
                        </p>
                    )}
                </div>
            </form>
        </div>
    );
};

export default AttendanceEntry;