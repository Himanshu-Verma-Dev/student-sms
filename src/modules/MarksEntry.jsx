import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { Zap, Save, AlertTriangle, Edit, User, BookOpen } from 'lucide-react'; 

// Updated subjects from user request
const SUBJECTS = ['Compiler Design', 'JAVA', 'Web Technology', 'DBMS'];
const EXAM_TYPES = ['CT1', 'CT2', 'PUT']; // Class Test 1, Class Test 2, Pre-University Test

// Helper function definition for the preview table
const getMarkMax = (examType) => {
    switch (examType) {
        case 'CT1':
        case 'CT2':
            return 20;
        case 'PUT':
            return 70;
        default:
            return 100;
    }
};

const MarksEntry = ({ db, students, userRole, onSuccessfulEntry }) => {
    // Determine the collection path based on the global appId variable
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
    const COLLECTION_PATH = `/artifacts/${appId}/public/data/students`;

    // --- State Management ---
    const [selectedStudentId, setSelectedStudentId] = useState('');
    const [selectedSubject, setSelectedSubject] = useState(SUBJECTS[0]);
    const [selectedExam, setSelectedExam] = useState(EXAM_TYPES[0]);
    const [score, setScore] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false); // NEW: Loading state for feedback

    // Check for necessary data before rendering (safety)
    if (!students || students.length === 0 || !db) {
        return <p style={{textAlign: 'center', color: '#6b7280', padding: '2.5rem'}}>No student records found. Please add students via the Roster tab first.</p>;
    }

    // Identify the student currently selected
    const currentStudent = students.find(s => s.id === selectedStudentId);

    // --- Dynamic Score Limits ---
    const maxScore = useMemo(() => {
        switch (selectedExam) {
            case 'CT1':
            case 'CT2':
                return 20; 
            case 'PUT':
                return 70; 
            default:
                return 100;
        }
    }, [selectedExam]);

    // --- Find Existing Mark for Pre-population (Edit Mode) ---
    const currentMarkRecord = useMemo(() => {
        if (!currentStudent) return null;
        // Search the student's marks array for the selected subject AND exam type
        return currentStudent.marks?.find(m => 
            m.subject === selectedSubject && m.exam === selectedExam
        ) || null;
    }, [currentStudent, selectedSubject, selectedExam]);


    // --- Effect to Pre-populate Score Field ---
    useEffect(() => {
        setMessage('');
        if (currentMarkRecord) {
            setScore(currentMarkRecord.score.toString()); 
            setMessage(`Editing existing score (${currentMarkRecord.score}/${maxScore}) for ${selectedExam}.`);
        } else {
            setScore('');
        }
    }, [currentMarkRecord, selectedExam, maxScore]);

    
    const handleSaveMark = useCallback(async (e) => {
        e.preventDefault();
        setMessage('');
        setLoading(true);

        if (!currentStudent) {
            setMessage('Error: Please select a student.');
            setLoading(false);
            return;
        }

        const scoreValue = parseInt(score);
        
        if (isNaN(scoreValue) || scoreValue < 0 || scoreValue > maxScore) {
            setMessage(`Error: Score must be a number between 0 and ${maxScore} for ${selectedExam}.`);
            setLoading(false);
            return;
        }

        const newMark = {
            subject: selectedSubject,
            exam: selectedExam,
            score: scoreValue,
            timestamp: new Date().toISOString(),
            teacherId: userRole,
        };

        const currentMarks = currentStudent.marks || [];

        const existingIndex = currentMarks.findIndex(m => 
            m.subject === selectedSubject && m.exam === selectedExam
        );

        let updatedMarks;
        let actionMessage;

        if (existingIndex !== -1) {
            updatedMarks = currentMarks.map((m, index) => 
                index === existingIndex ? newMark : m
            );
            actionMessage = `Updated ${currentStudent.name}'s ${selectedExam} score to ${scoreValue}.`;
        } else {
            updatedMarks = [...currentMarks, newMark];
            actionMessage = `Added new mark of ${scoreValue} for ${currentStudent.name}.`;
        }

        try {
            const studentDocRef = doc(db, COLLECTION_PATH, currentStudent.id);
            await setDoc(studentDocRef, { marks: updatedMarks }, { merge: true });

            setMessage(`Successfully: ${actionMessage}`);

            if (onSuccessfulEntry) {
                onSuccessfulEntry();
            }
        } catch (error) {
            console.error("Error updating marks:", error);
            setMessage('Error: Failed to save mark due to a database error.');
        } finally {
            setLoading(false);
        }

    }, [db, currentStudent, selectedSubject, selectedExam, score, userRole, COLLECTION_PATH, maxScore, onSuccessfulEntry]);

    
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', padding: '1rem' }}>
            {/* --- HEADER --- */}
            <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#3730a3', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.75rem', marginBottom: '1rem', display: 'flex', alignItems: 'center' }}>
                <BookOpen style={{ width: '1.5rem', height: '1.5rem', marginRight: '0.75rem', color: '#4f46e5' }} /> Mark Entry & Edit System
            </h2>
            
            {/* --- VALIDATION WARNING / INFO BOX --- */}
            <div style={{ 
                fontSize: '0.875rem', 
                borderLeft: '4px solid #f59e0b', 
                paddingLeft: '1rem', 
                backgroundColor: '#fffbeb', 
                padding: '0.75rem', 
                borderRadius: '0.5rem', 
                display: 'flex', 
                alignItems: 'flex-start',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
            }}>
                <AlertTriangle style={{ width: '1rem', height: '1rem', marginRight: '0.5rem', marginTop: '2px', color: '#fbbf24', flexShrink: 0 }} />
                <p style={{color: '#4b5563'}}>
                    This module is for Teachers only. **CT-1/CT-2** scores max out at **20**, and **PUT** maxes out at **70**.
                </p>
            </div>

            <form onSubmit={handleSaveMark} style={{ 
                backgroundColor: 'white', 
                padding: '1.5rem', 
                borderRadius: '0.75rem', 
                boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)',
                border: '1px solid #f3f4f6',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem'
            }}>
                
                {/* --- SELECTION ROW --- */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '1rem' }}>
                    
                    {/* Student Select */}
                    <div>
                        <label htmlFor="studentSelect" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#4b5563', marginBottom: '0.25rem' }}>Select Student</label>
                        <select
                            id="studentSelect"
                            value={selectedStudentId}
                            onChange={(e) => setSelectedStudentId(e.target.value)}
                            required
                            style={{ 
                                marginTop: '0.25rem', display: 'block', width: '100%', padding: '0.75rem', border: '1px solid #d1d5db', borderRadius: '0.5rem', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)', transition: 'border-color 0.15s'
                            }}
                        >
                            <option value="">-- Select Student --</option>
                            {students.map(student => (
                                <option key={student.id} value={student.id}>
                                    {student.name} ({student.studentID})
                                </option>
                            ))}
                        </select>
                        {currentStudent && (
                            <p style={{ fontSize: '0.75rem', color: '#4f46e5', marginTop: '0.25rem', display: 'flex', alignItems: 'center' }}>
                                <User style={{ width: '0.75rem', height: '0.75rem', marginRight: '0.25rem'}}/> Selected: {currentStudent.studentID}
                            </p>
                        )}
                    </div>

                    {/* Subject Select */}
                    <div>
                        <label htmlFor="subject" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#4b5563', marginBottom: '0.25rem' }}>Subject</label>
                        <select
                            id="subject"
                            value={selectedSubject}
                            onChange={(e) => setSelectedSubject(e.target.value)}
                            required
                            style={{ 
                                marginTop: '0.25rem', display: 'block', width: '100%', padding: '0.75rem', border: '1px solid #d1d5db', borderRadius: '0.5rem', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)', transition: 'border-color 0.15s'
                            }}
                        >
                            {SUBJECTS.map(subject => (
                                <option key={subject} value={subject}>{subject}</option>
                            ))}
                        </select>
                    </div>
                    
                    {/* Exam Type Select */}
                    <div>
                        <label htmlFor="exam" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#4b5563', marginBottom: '0.25rem' }}>Exam Type</label>
                        <select
                            id="exam"
                            value={selectedExam}
                            onChange={(e) => setSelectedExam(e.target.value)}
                            required
                            style={{ 
                                marginTop: '0.25rem', display: 'block', width: '100%', padding: '0.75rem', border: '1px solid #d1d5db', borderRadius: '0.5rem', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)', transition: 'border-color 0.15s'
                            }}
                        >
                            {EXAM_TYPES.map(exam => (
                                <option key={exam} value={exam}>{exam}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* --- SCORE INPUT AND SAVE ACTION --- */}
                {currentStudent && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', alignItems: 'flex-end' }}>
                        
                        {/* Score Input */}
                        <div style={{ gridColumn: 'span 2' }}>
                            <label htmlFor="score" style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#4b5563', marginBottom: '0.25rem', alignItems: 'center' }}>
                                Score (Max {maxScore})
                                {currentMarkRecord && <span style={{ fontSize: '0.75rem', color: '#059669', marginLeft: '0.5rem', display: 'inline-flex', alignItems: 'center'}}><Edit style={{width: '0.75rem', height: '0.75rem', marginRight: '0.25rem'}}/> Editing</span>}
                            </label>
                            <input
                                id="score"
                                type="number"
                                min="0"
                                max={maxScore} 
                                value={score}
                                onChange={(e) => setScore(e.target.value)}
                                placeholder={`Enter score (Max ${maxScore})`}
                                required
                                style={{ 
                                    marginTop: '0.25rem', display: 'block', width: '100%', padding: '0.75rem', border: '1px solid #d1d5db', borderRadius: '0.5rem', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)', transition: 'border-color 0.15s'
                                }}
                            />
                        </div>

                        {/* Save Button */}
                        <div style={{ gridColumn: 'span 1' }}>
                            <button
                                type="submit"
                                disabled={!currentStudent || loading}
                                style={{ 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    width: '100%', 
                                    justifyContent: 'center', 
                                    padding: '0.75rem 1.5rem', 
                                    fontWeight: '600', 
                                    borderRadius: '0.5rem', 
                                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', 
                                    transition: 'background-color 0.15s',
                                    backgroundColor: (!currentStudent || loading) ? '#9ca3af' : '#4f46e5',
                                    color: 'white',
                                    cursor: (!currentStudent || loading) ? 'not-allowed' : 'pointer'
                                }}
                            >
                                <Save style={{ width: '1.25rem', height: '1.25rem', marginRight: '0.5rem' }} /> 
                                {loading ? 'Saving...' : (currentMarkRecord ? 'Update Mark' : 'Save New Mark')}
                            </button>
                        </div>
                    </div>
                )}
                
                {/* --- Submission Message Feedback --- */}
                <div style={{ paddingTop: '0.5rem', minHeight: '2rem' }}>
                    {message && (
                        <p style={{ 
                            fontSize: '0.875rem', 
                            fontWeight: '500',
                            padding: '0.5rem',
                            borderRadius: '0.25rem',
                            color: message.startsWith('Error') ? '#dc2626' : (message.startsWith('Successfully') ? '#059669' : '#4f46e5'),
                            backgroundColor: message.startsWith('Error') ? '#fef2f2' : (message.startsWith('Successfully') ? '#f0fff4' : '#f5f3ff'),
                        }}>
                            {message}
                        </p>
                    )}
                </div>
            </form>
            
            {/* --- Display Current Marks for Selected Student (Preview) --- */}
            {currentStudent && (
                <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: 'white', borderRadius: '0.75rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', border: '1px solid #e0e7ff' }}>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#4f46e5', marginBottom: '0.75rem', display: 'flex', alignItems: 'center' }}>
                        <Zap style={{ width: '1rem', height: '1rem', marginRight: '0.5rem'}}/> {currentStudent.name}'s Recorded Marks
                    </h3>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ minWidth: '100%', borderCollapse: 'collapse', borderSpacing: 0 }}>
                            <thead style={{ backgroundColor: '#eef2ff' }}>
                                <tr>
                                    <th style={{ padding: '0.75rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '500', color: '#312e81', textTransform: 'uppercase' }}>Subject</th>
                                    <th style={{ padding: '0.75rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '500', color: '#312e81', textTransform: 'uppercase' }}>Exam</th>
                                    <th style={{ padding: '0.75rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '500', color: '#312e81', textTransform: 'uppercase' }}>Score / Max</th>
                                </tr>
                            </thead>
                            <tbody style={{ backgroundColor: 'white' }}>
                                {currentStudent.marks?.map((m, index) => (
                                    <tr key={index} style={{ borderBottom: '1px solid #e5e7eb' }}>
                                        <td style={{ padding: '0.5rem 1.5rem', whiteSpace: 'nowrap', fontSize: '0.875rem', color: '#4b5563' }}>{m.subject}</td>
                                        <td style={{ padding: '0.5rem 1.5rem', whiteSpace: 'nowrap', fontSize: '0.875rem', color: '#4b5563' }}>{m.exam}</td>
                                        <td style={{ padding: '0.5rem 1.5rem', whiteSpace: 'nowrap', fontSize: '0.875rem', fontWeight: '600', color: '#3730a3' }}>
                                            {m.score} / {getMarkMax(m.exam)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {(!currentStudent.marks || currentStudent.marks.length === 0) && (
                        <p style={{ fontSize: '0.875rem', color: '#6b7280', padding: '1rem', textAlign: 'center' }}>No marks recorded yet.</p>
                    )}
                </div>
            )}
        </div>
    );
};

export default MarksEntry;