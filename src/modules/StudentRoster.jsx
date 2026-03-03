import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, PlusCircle, Save, Trash, Edit, AlertTriangle } from 'lucide-react';
import { doc, deleteDoc } from 'firebase/firestore';

const StudentRoster = ({ 
    db, students, userRole, 
    saveStudent, deleteStudent, 
    searchTerm, setSearchTerm, 
    filteredStudents, loading 
}) => {
    // Determine the collection path based on the global appId variable
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
    const COLLECTION_PATH = `/artifacts/${appId}/public/data/students`;

    // --- Form State for Create/Update ---
    const [studentName, setStudentName] = useState('');
    const [studentID, setStudentID] = useState('');
    const [studentGrade, setStudentGrade] = useState('');
    const [editingStudent, setEditingStudent] = useState(null); // Holds student being edited

    const [formMessage, setFormMessage] = useState('');

    // --- HANDLERS ---
    
    // Function to set up the form for editing an existing student
    const startEdit = useCallback((student) => {
        setEditingStudent(student);
        setStudentName(student.name);
        setStudentID(student.studentID);
        setStudentGrade(student.grade);
        setFormMessage('');
    }, []);

    const clearForm = useCallback(() => {
        setEditingStudent(null);
        setStudentName('');
        setStudentID('');
        setStudentGrade('');
        setFormMessage('');
    }, []);

    const handleSave = useCallback(async (e) => {
        e.preventDefault();
        setFormMessage('');

        // Simple validation
        if (!studentName || !studentID || !studentGrade) {
            setFormMessage('Error: All fields are required.');
            return;
        }

        const studentData = {
            name: studentName,
            studentID: studentID,
            grade: studentGrade,
            // Preserve existing marks, attendance, etc., during update
            marks: editingStudent ? editingStudent.marks : [],
            attendance: editingStudent ? editingStudent.attendance : [],
            fees: editingStudent ? editingStudent.fees : null,
        };

        const id = editingStudent ? editingStudent.id : studentID;

        try {
            await saveStudent(studentData, id);
            setFormMessage(editingStudent ? `Updated record for ${studentName}.` : `New student ${studentName} added successfully.`);
            clearForm();
        } catch (error) {
            setFormMessage(`Error: Could not save student record.`);
            console.error("Save Error:", error);
        }
    }, [studentName, studentID, studentGrade, editingStudent, saveStudent, clearForm]);

    const handleDelete = useCallback(async (student) => {
        if (window.confirm(`Are you sure you want to delete ${student.name} (${student.studentID})? This action cannot be undone.`)) {
            try {
                await deleteDoc(doc(db, COLLECTION_PATH, student.id));
                setFormMessage(`Deleted record for ${student.name}.`);
            } catch (error) {
                setFormMessage(`Error: Could not delete student record.`);
                console.error("Delete Error:", error);
            }
        }
    }, [db, COLLECTION_PATH]);

    // --- RENDER LOGIC ---

    // Safety check for students array being undefined on initial render
    if (!students) {
        return <p style={{ textAlign: 'center', color: '#4b5563', padding: '20px' }}>Loading student data...</p>;
    }
    
    // Roster is visible only if the user is a Teacher
    const isTeacher = userRole === 'Teacher';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* --- 1. ADD/EDIT STUDENT FORM (TEACHER ONLY) --- */}
            {isTeacher && (
                <div style={{ padding: '20px', backgroundColor: '#f9fafb', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#312e81', borderBottom: '1px solid #e5e7eb', paddingBottom: '10px', marginBottom: '16px', display: 'flex', alignItems: 'center' }}>
                        <PlusCircle style={{ width: '20px', height: '20px', marginRight: '8px', color: '#4f46e5' }} /> 
                        {editingStudent ? 'Edit Student Record' : 'Add New Student Record'}
                    </h3>
                    
                    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                            <input
                                type="text"
                                value={studentName}
                                onChange={(e) => setStudentName(e.target.value)}
                                placeholder="Student Name"
                                required
                                style={{ padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px' }}
                            />
                            <input
                                type="text"
                                value={studentID}
                                onChange={(e) => setStudentID(e.target.value)}
                                placeholder="Student ID (e.g., S200)"
                                required
                                disabled={!!editingStudent}
                                style={{ padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', backgroundColor: editingStudent ? '#eee' : 'white' }}
                            />
                            <input
                                type="text"
                                value={studentGrade}
                                onChange={(e) => setStudentGrade(e.target.value)}
                                placeholder="Grade/Year (e.g., 3)"
                                required
                                style={{ padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px' }}
                            />
                        </div>
                        
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <button
                                type="submit"
                                style={{ padding: '10px 20px', backgroundColor: editingStudent ? '#2563eb' : '#4f46e5', color: 'white', fontWeight: 'bold', borderRadius: '8px', border: 'none', cursor: 'pointer' }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center' }}>
                                    <Save style={{ width: '18px', height: '18px', marginRight: '5px' }} />
                                    {editingStudent ? 'Update Record' : 'Add Student'}
                                </div>
                            </button>
                            {editingStudent && (
                                <button
                                    type="button"
                                    onClick={clearForm}
                                    style={{ padding: '10px 20px', backgroundColor: '#ef4444', color: 'white', fontWeight: 'bold', borderRadius: '8px', border: 'none', cursor: 'pointer' }}
                                >
                                    Cancel Edit
                                </button>
                            )}
                            {formMessage && (
                                <span style={{ color: formMessage.startsWith('Error') ? 'red' : 'green', fontSize: '14px', marginLeft: '10px' }}>
                                    {formMessage}
                                </span>
                            )}
                        </div>
                    </form>
                </div>
            )}

            {/* --- 2. STUDENT ROSTER LIST --- */}
            <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#333', marginTop: '16px' }}>Student Roster</h3>
            
            <div style={{ display: 'flex', marginBottom: '16px', gap: '10px', alignItems: 'center' }}>
                <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by Name, ID, or Grade..."
                    style={{ padding: '10px', border: '1px solid #ccc', borderRadius: '8px', flexGrow: 1 }}
                />
                <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    style={{ padding: '10px', backgroundColor: '#6b7280', color: 'white', borderRadius: '8px', border: 'none', cursor: 'pointer' }}
                >
                    <Search style={{ width: '18px', height: '18px' }} />
                </button>
            </div>

            {loading && <p style={{ textAlign: 'center', color: '#4b5563' }}>Loading student data from Firebase...</p>}
            
            <div style={{ overflowX: 'auto', border: '1px solid #ccc', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead style={{ backgroundColor: '#eef2ff' }}>
                        <tr>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Name</th>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Student ID</th>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Grade/Year</th>
                            <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredStudents.length === 0 && !loading ? (
                            <tr>
                                <td colSpan="4" style={{ textAlign: 'center', padding: '20px', color: '#6b7280' }}>
                                    No students match your search criteria.
                                </td>
                            </tr>
                        ) : (
                            filteredStudents.map(student => (
                                <tr key={student.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '12px 16px', fontSize: '14px', color: '#333' }}>{student.name}</td>
                                    <td style={{ padding: '12px 16px', fontSize: '14px', color: '#4f46e5', fontWeight: 'bold' }}>{student.studentID}</td>
                                    <td style={{ padding: '12px 16px', fontSize: '14px', color: '#4f46e5' }}>{student.grade}</td>
                                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                        {isTeacher && (
                                            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
                                                <button
                                                    onClick={() => startEdit(student)}
                                                    style={{ padding: '6px 12px', backgroundColor: '#e0f2f1', color: '#047857', border: '1px solid #047857', borderRadius: '4px', cursor: 'pointer' }}
                                                >
                                                    <Edit style={{ width: '16px', height: '16px' }} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(student)}
                                                    style={{ padding: '6px 12px', backgroundColor: '#fee2e2', color: '#b91c1c', border: '1px solid #b91c1c', borderRadius: '4px', cursor: 'pointer' }}
                                                >
                                                    <Trash style={{ width: '16px', height: '16px' }} />
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
            
            {!isTeacher && (
                <p style={{ fontSize: '14px', color: '#6b7280', textAlign: 'center', marginTop: '20px' }}>
                    <AlertTriangle style={{ width: '16px', height: '16px', display: 'inline-block', marginRight: '5px' }} />
                    Viewing access only. Login as a Teacher to modify records.
                </p>
            )}
        </div>
    );
};

export default StudentRoster;