import React, { useState } from 'react';

// Replace these with your actual props or backend logic
const TEACHER_ID = 'HCST@AJAY';
const TEACHER_PASS = '1234';
const STUDENT_ID = 'HCST23IT@HIMANSHU';
const STUDENT_PASS = '4321';

const LoginPage = ({ setUserRole, setUserId, authError }) => {
  const [role, setRole] = useState('Student');
  const [userId, setUserIdInput] = useState('');
  const [password, setPasswordInput] = useState('');
  const [loginMessage, setLoginMessage] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    setLoginMessage('');

    const trimmedId = userId.trim();
    const trimmedPass = password.trim();

    if (role === 'Teacher' && trimmedId === TEACHER_ID && trimmedPass === TEACHER_PASS) {
      setUserRole('Teacher');
      setUserId(trimmedId);
    } else if (role === 'Student' && trimmedId === STUDENT_ID && trimmedPass === STUDENT_PASS) {
      setUserRole('Student');
      setUserId(trimmedId);
    } else {
      setLoginMessage('Invalid credentials. Please check your Role, ID, and 4-digit password.');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#f0f4f8',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{
        display: 'flex',
        flexDirection: 'row',
        width: '800px',
        borderRadius: '12px',
        overflow: 'hidden',
        boxShadow: '0 0 20px rgba(0,0,0,0.1)',
        backgroundColor: '#fff'
      }}>
        {/* Left Panel */}
        <div style={{
          flex: 1,
          backgroundColor: '#0d1334',
          color: 'white',
          padding: '40px'
        }}>
          <h1 style={{ fontSize: '36px', marginBottom: '20px' }}>HCST Student Portal!</h1>
          <p style={{ fontSize: '16px', lineHeight: '1.5' }}>
            The secure gateway to the Student Management System. Access all academic, attendance, and fee information.
          </p>
          <p style={{ marginTop: '60px', fontSize: '12px', color: '#ccc' }}>
            Project Developed By Himanshu Verma
          </p>
        </div>

        {/* Right Panel */}
        <div style={{
          flex: 1,
          padding: '40px',
          backgroundColor: '#ffffff'
        }}>
          <h2 style={{ fontSize: '28px', marginBottom: '30px', color: '#333' }}>Sign In</h2>
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label>Access Role</label><br />
              <select value={role} onChange={(e) => setRole(e.target.value)} style={{
                width: '100%',
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #ccc'
              }}>
                <option value="Student">Student</option>
                <option value="Teacher">Teacher</option>
              </select>
            </div>

            <div>
              <label>{role} ID</label><br />
              <input type="text" value={userId} onChange={(e) => setUserIdInput(e.target.value)} placeholder="e.g., S200 or T100" style={{
                width: '100%',
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #ccc'
              }} />
            </div>

            <div>
              <label>4-Digit Password</label><br />
              <input type="password" value={password} onChange={(e) => setPasswordInput(e.target.value)} maxLength={4} placeholder="e.g., 1234" style={{
                width: '100%',
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #ccc'
              }} />
            </div>

            {loginMessage && (
              <p style={{ color: 'red', fontWeight: 'bold' }}>{loginMessage}</p>
            )}
            {authError && (
              <p style={{ color: 'red', backgroundColor: '#ffe5e5', padding: '8px', borderLeft: '4px solid red' }}>
                System Error: {authError}
              </p>
            )}

            <button type="submit" style={{
              padding: '12px',
              backgroundColor: '#4f46e5',
              color: 'white',
              fontWeight: 'bold',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer'
            }}>
              Sign In
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;