import React, { useState, useCallback, useMemo } from 'react';
import { CreditCard, DollarSign, Edit, Save, AlertTriangle } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';

const FeeStatus = ({ db, students, userId, userRole }) => {
    // Determine the collection path based on the global appId variable
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
    const COLLECTION_PATH = `/artifacts/${appId}/public/data/students`;

    // --- State for Teacher Edit Form ---
    const [editAmount, setEditAmount] = useState('');
    const [editStatus, setEditStatus] = useState('Due');
    const [editStudentId, setEditStudentId] = useState('');
    const [message, setMessage] = useState('');

    // --- Data Retrieval ---
    const currentStudent = students?.find(s => s.studentID === userId);
    const feeData = currentStudent?.fees || { status: 'Due', amountDue: 50000, history: [] };

    // --- Teacher Actions ---
    const handleEditSave = useCallback(async (e) => {
        e.preventDefault();
        setMessage('');

        const studentToUpdate = students.find(s => s.id === editStudentId);
        if (!studentToUpdate) {
            setMessage('Error: Student not found for update.');
            return;
        }

        const newAmount = parseInt(editAmount);
        if (isNaN(newAmount) || newAmount < 0) {
            setMessage('Error: Amount must be a non-negative number.');
            return;
        }

        const updatedFees = {
            ...studentToUpdate.fees,
            status: editStatus,
            amountDue: newAmount,
        };

        try {
            const docRef = doc(db, COLLECTION_PATH, studentToUpdate.id);
            await setDoc(docRef, { fees: updatedFees }, { merge: true });
            setMessage(`Fee status updated successfully for ${studentToUpdate.name}.`);
        } catch (error) {
            console.error("Error updating fees:", error);
            setMessage('Failed to save fee status due to a database error.');
        }
    }, [db, editAmount, editStatus, editStudentId, students, COLLECTION_PATH]);

    const startEdit = (student) => {
        setEditStudentId(student.id);
        setEditAmount(student.fees?.amountDue || 0);
        setEditStatus(student.fees?.status || 'Due');
        setMessage('');
    };

    // --- RENDER LOGIC ---

    // Style helper function
    const getStatusStyles = (status) => {
        switch (status) {
            case 'Paid':
                return { backgroundColor: '#d1fae5', color: '#047857', borderLeft: '4px solid #10b981' };
            case 'Due':
                return { backgroundColor: '#fef3c7', color: '#92400e', borderLeft: '4px solid #f59e0b' };
            case 'Partial':
                return { backgroundColor: '#e0f2f1', color: '#0f766e', borderLeft: '4px solid #0d9488' };
            default:
                return { backgroundColor: '#f0f4f8', color: '#4b5563', borderLeft: '4px solid #9ca3af' };
        }
    };

    // --- TEACHER VIEW: Management Dashboard ---
    if (userRole === 'Teacher') {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#312e81', borderBottom: '2px solid #e0e0e0', paddingBottom: '10px', display: 'flex', alignItems: 'center' }}>
                    <DollarSign style={{ width: '24px', height: '24px', marginRight: '10px', color: '#4f46e5' }} />
                    Fee Management Dashboard
                </h2>

                {/* Edit Form */}
                <div style={{ backgroundColor: '#f9fafb', padding: '24px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#312e81', marginBottom: '16px' }}>
                        {editStudentId ? `Editing Fee Status for ${students.find(s => s.id === editStudentId)?.name}` : 'Select Student to Edit'}
                    </h3>
                    
                    <form onSubmit={handleEditSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                            {/* Student Selector */}
                            <div style={{ gridColumn: 'span 1' }}>
                                <label style={{ display: 'block', fontSize: '14px', fontWeight: 'bold', color: '#333', marginBottom: '4px' }}>Student</label>
                                <select
                                    value={editStudentId}
                                    onChange={(e) => setEditStudentId(e.target.value)}
                                    required
                                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }}
                                >
                                    <option value="">-- Select Student --</option>
                                    {students.map(student => (
                                        <option key={student.id} value={student.id}>
                                            {student.name} ({student.studentID})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Status Selector */}
                            <div style={{ gridColumn: 'span 1' }}>
                                <label style={{ display: 'block', fontSize: '14px', fontWeight: 'bold', color: '#333', marginBottom: '4px' }}>Status</label>
                                <select
                                    value={editStatus}
                                    onChange={(e) => setEditStatus(e.target.value)}
                                    required
                                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }}
                                >
                                    <option value="Paid">Paid</option>
                                    <option value="Due">Due</option>
                                    <option value="Partial">Partial</option>
                                </select>
                            </div>

                            {/* Amount Due Input */}
                            <div style={{ gridColumn: 'span 1' }}>
                                <label style={{ display: 'block', fontSize: '14px', fontWeight: 'bold', color: '#333', marginBottom: '4px' }}>Amount Due (₹)</label>
                                <input
                                    type="number"
                                    value={editAmount}
                                    onChange={(e) => setEditAmount(e.target.value)}
                                    placeholder="e.g., 50000"
                                    required
                                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }}
                                />
                            </div>
                        </div>

                        {/* Save Button */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <button
                                type="submit"
                                style={{ padding: '10px 20px', backgroundColor: '#4f46e5', color: 'white', fontWeight: 'bold', borderRadius: '8px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                            >
                                <Save style={{ width: '18px', height: '18px', marginRight: '8px' }} /> Update Fee Record
                            </button>
                            {message && (
                                <p style={{ fontSize: '14px', fontWeight: 'bold', color: message.startsWith('Failed') ? '#dc2626' : '#047857' }}>
                                    {message}
                                </p>
                            )}
                        </div>
                    </form>
                </div>

                {/* Full Student Roster with Fee Status */}
                <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#333', marginTop: '24px' }}>Roster Fee Status</h3>
                <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 8px rgba(0,0,0,0.05)', border: '1px solid #eee' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead style={{ backgroundColor: '#eef2ff' }}>
                            <tr>
                                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Student ID</th>
                                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Name</th>
                                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Status</th>
                                <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Amount Due (₹)</th>
                                <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {students.map(student => {
                                const statusStyles = getStatusStyles(student.fees?.status);
                                return (
                                    <tr key={student.id} style={{ borderBottom: '1px solid #eee' }}>
                                        <td style={{ padding: '12px 16px', fontSize: '14px', fontWeight: '500', color: '#333' }}>{student.studentID}</td>
                                        <td style={{ padding: '12px 16px', fontSize: '14px', color: '#333' }}>{student.name}</td>
                                        <td style={{ padding: '12px 16px' }}>
                                            <span style={{ padding: '4px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold', ...statusStyles }}>
                                                {student.fees?.status || 'N/A'}
                                            </span>
                                        </td>
                                        <td style={{ padding: '12px 16px', fontSize: '14px', color: '#333', fontWeight: 'bold' }}>
                                            ₹{student.fees?.amountDue?.toLocaleString() || '0'}
                                        </td>
                                        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                            <button
                                                onClick={() => startEdit(student)}
                                                style={{ padding: '6px 12px', backgroundColor: '#e0f2f1', color: '#047857', border: '1px solid #047857', borderRadius: '4px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                                            >
                                                <Edit style={{ width: '16px', height: '16px' }} /> Edit
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    // --- STUDENT VIEW: Personal Fee Status ---
    if (!currentStudent) {
        return <p style={{ textAlign: 'center', color: '#4b5563', padding: '20px' }}>Fee record loading or student ID not recognized.</p>;
    }

    const statusStyles = getStatusStyles(feeData.status);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#312e81', borderBottom: '2px solid #e0e0e0', paddingBottom: '10px', display: 'flex', alignItems: 'center' }}>
                <CreditCard style={{ width: '24px', height: '24px', marginRight: '10px', color: '#4f46e5' }} /> 
                My Fee Status
            </h2>

            {/* Status Card */}
            <div style={{ padding: '24px', borderRadius: '12px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)', ...statusStyles }}>
                <p style={{ fontSize: '14px', fontWeight: 'bold', color: statusStyles.color }}>CURRENT STATUS</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                    <p style={{ fontSize: '40px', fontWeight: 'extrabold', color: statusStyles.color }}>
                        {feeData.status.toUpperCase()}
                    </p>
                    <div style={{ textAlign: 'right' }}>
                        <p style={{ fontSize: '16px', color: '#4b5563', fontWeight: 'bold' }}>Amount Due</p>
                        <p style={{ fontSize: '32px', fontWeight: 'extrabold', color: '#1f2937' }}>
                            ₹{feeData.amountDue?.toLocaleString() || '0'}
                        </p>
                    </div>
                </div>
            </div>

            {/* Payment History */}
            <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#333', marginTop: '24px' }}>Recent Payment History</h3>
            <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 4px 8px rgba(0,0,0,0.05)', border: '1px solid #eee' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead style={{ backgroundColor: '#eef2ff' }}>
                        <tr>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Date</th>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Amount Paid (₹)</th>
                            <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', color: '#312e81', textTransform: 'uppercase' }}>Description</th>
                        </tr>
                    </thead>
                    <tbody>
                        {feeData.history && feeData.history.length > 0 ? (
                            feeData.history.slice(0, 5).map((payment, index) => (
                                <tr key={index} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '12px 16px', fontSize: '14px', color: '#333' }}>
                                        {new Date(payment.date).toLocaleDateString()}
                                    </td>
                                    <td style={{ padding: '12px 16px', fontSize: '14px', color: '#047857', fontWeight: 'bold' }}>
                                        ₹{payment.amount.toLocaleString()}
                                    </td>
                                    <td style={{ padding: '12px 16px', fontSize: '14px', color: '#333' }}>
                                        {payment.description}
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="3" style={{ textAlign: 'center', padding: '20px', color: '#6b7280' }}>
                                    No payment history found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default FeeStatus;
