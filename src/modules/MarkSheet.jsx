import React, { useMemo } from 'react';
import { Award, TrendingUp, Zap } from 'lucide-react';
import { calculateOverallGrade } from '../utils/dataCalculations'; // Utility function

// --- NEW: Define Maximum Scores based on Exam Type ---
const EXAM_MAX_SCORES = {
    'CT1': 20,
    'CT2': 20,
    'PUT': 70,
};

// Helper function to get the maximum score for a given exam type
const getMarkMax = (examType) => {
    return EXAM_MAX_SCORES[examType] || 100; // Default to 100 if type is unknown
};

/**
 * MarkSheet Component
 * Displays the student's personal mark sheet, summarizing scores by subject and overall percentage.
 * @param {Array} students - Full list of students.
 * @param {string} userId - The student's ID (e.g., 'S200').
 */
const MarkSheet = ({ students, userId }) => {
    
    // 1. Identify the current logged-in student's record
    const currentStudent = students?.find(s => s.studentID === userId);

    // 2. Safety check for data availability
    if (!currentStudent) {
        return (
            <p style={{textAlign: 'center', color: '#6b7280', padding: '2.5rem'}}>
                Loading student record or student ID not found.
            </p>
        );
    }

    // 3. Perform complex grading calculation (memoized for performance)
    const overallGrade = useMemo(() => {
        // Pass the max scores map to the utility function for correct weighting
        return calculateOverallGrade(currentStudent.marks, EXAM_MAX_SCORES);
    }, [currentStudent.marks]);

    // Group marks by subject for easier table display
    const marksBySubject = useMemo(() => {
        if (!currentStudent.marks || currentStudent.marks.length === 0) return {};

        return currentStudent.marks.reduce((acc, mark) => {
            if (!acc[mark.subject]) {
                acc[mark.subject] = [];
            }
            acc[mark.subject].push(mark);
            return acc;
        }, {});
    }, [currentStudent.marks]);

    // Calculate total recorded exams for the status card
    const totalExamsRecorded = currentStudent.marks ? currentStudent.marks.length : 0;
    
    // Determine status color and message
    const gradeValue = parseFloat(overallGrade.replace('%', ''));
    
    let statusColor, statusMessage, colorClass;
    
    if (gradeValue >= 75) {
        statusColor = '#10b981'; // Green
        colorClass = 'green';
        statusMessage = 'Outstanding performance! Keep up the excellent work.';
    } else if (gradeValue >= 60) {
        statusColor = '#f59e0b'; // Amber/Yellow
        colorClass = 'yellow';
        statusMessage = 'Good standing. Focus on improving specific areas.';
    } else {
        statusColor = '#ef4444'; // Red
        colorClass = 'red';
        statusMessage = 'Immediate action required. Please consult your faculty advisor.';
    }

    // --- Dynamic Styles for Status Card ---
    const cardBg = {
        'green': '#f0fdf4', 
        'yellow': '#fffbeb', 
        'red': '#fef2f2'
    }[colorClass];

    const cardBorder = {
        'green': '#10b981', 
        'yellow': '#f59e0b', 
        'red': '#ef4444'
    }[colorClass];

    const cardText = {
        'green': '#059669', 
        'yellow': '#b45309', 
        'red': '#b91c1c'
    }[colorClass];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#3730a3', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.75rem', marginBottom: '1rem', display: 'flex', alignItems: 'center' }}>
                <Award style={{ width: '1.5rem', height: '1.5rem', marginRight: '0.75rem', color: '#4f46e5' }} /> My Mark Sheet
            </h2>

            {/* Overall Grade Summary Card */}
            <div style={{ 
                padding: '1.5rem', 
                borderRadius: '1rem', 
                boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)', 
                transition: 'all 0.3s', 
                borderLeft: `4px solid ${cardBorder}`,
                backgroundColor: cardBg,
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <p style={{ fontSize: '0.875rem', fontWeight: '500', color: '#4b5563', display: 'flex', alignItems: 'center' }}>
                            <TrendingUp style={{ width: '1.25rem', height: '1.25rem', marginRight: '0.5rem', color: '#9ca3af' }} /> Overall Average Grade
                        </p>
                        <p style={{ fontSize: '2.5rem', fontWeight: '800', color: cardText }}>
                            {overallGrade}
                        </p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <p style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151' }}>{totalExamsRecorded}</p>
                        <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>Exams Recorded</p>
                    </div>
                </div>
                <p style={{ marginTop: '0.75rem', fontSize: '0.875rem', fontWeight: '500', color: cardText, display: 'flex', alignItems: 'center' }}>
                    <Zap style={{ width: '1rem', height: '1rem', marginRight: '0.5rem' }} /> {statusMessage}
                </p>
            </div>

            {/* Subject Breakdown Table */}
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#3730a3', marginTop: '2rem', marginBottom: '1rem' }}>Detailed Score Breakdown</h3>
            <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '0.75rem', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #e5e7eb' }}>
                
                {totalExamsRecorded === 0 ? (
                    <p style={{textAlign: 'center', color: '#6b7280', padding: '2rem'}}>No marks have been recorded for you yet.</p>
                ) : (
                    <table style={{ minWidth: '100%', borderCollapse: 'collapse', borderSpacing: 0 }}>
                        <thead style={{ backgroundColor: '#eef2ff' }}>
                            <tr>
                                <th style={{ padding: '0.75rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#312e81', textTransform: 'uppercase' }}>Subject</th>
                                <th style={{ padding: '0.75rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#312e81', textTransform: 'uppercase' }}>Exam Type</th>
                                <th style={{ padding: '0.75rem 1.5rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '600', color: '#312e81', textTransform: 'uppercase' }}>Score / Max</th> 
                            </tr>
                        </thead>
                        <tbody style={{ backgroundColor: 'white', borderTop: '1px solid #e5e7eb' }}>
                            {Object.entries(marksBySubject).map(([subject, marks]) => (
                                <React.Fragment key={subject}>
                                    <tr style={{ backgroundColor: '#f9fafb' }}>
                                        <td colSpan="3" style={{ padding: '0.75rem 1.5rem', fontSize: '0.875rem', fontWeight: '700', color: '#4f46e5', borderBottom: '1px solid #e0e7ff' }}>{subject}</td>
                                    </tr>
                                    {marks.sort((a, b) => a.exam.localeCompare(b.exam)).map((mark, index) => {
                                        const markMax = getMarkMax(mark.exam);
                                        const markPercent = (mark.score / markMax) * 100;
                                        
                                        const scoreBg = markPercent >= 75 ? '#dcfce7' : (markPercent >= 50 ? '#fffedc' : '#fee2e2');
                                        const scoreText = markPercent >= 75 ? '#065f46' : (markPercent >= 50 ? '#b45309' : '#991b1b');
                                        
                                        return (
                                            <tr key={index} style={{ borderBottom: '1px solid #f3f4f6' }}>
                                                <td style={{ padding: '0.75rem 1.5rem', whiteSpace: 'nowrap', fontSize: '0.875rem', color: '#4b5563' }}></td>
                                                <td style={{ padding: '0.75rem 1.5rem', whiteSpace: 'nowrap', fontSize: '0.875rem', color: '#4b5563' }}>{mark.exam}</td>
                                                <td style={{ padding: '0.75rem 1.5rem', whiteSpace: 'nowrap', fontSize: '0.875rem', fontWeight: '600', textAlign: 'center' }}>
                                                    <span style={{ 
                                                        padding: '0.25rem 0.5rem', 
                                                        display: 'inline-flex', 
                                                        fontSize: '0.75rem', 
                                                        borderRadius: '9999px', 
                                                        backgroundColor: scoreBg,
                                                        color: scoreText
                                                    }}>
                                                        {mark.score} / {markMax}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </React.Fragment>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default MarkSheet;