import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, doc, deleteDoc, setDoc } from 'firebase/firestore';

// --- Import Modular Components ---
import LoginPage from './components/LoginPage';
import StatCard from './components/StatCard';
import Tabs from './components/Tabs';

// --- Import Modules ---
import StudentRoster from './modules/StudentRoster';
import MarksEntry from './modules/MarksEntry';
import MarkSheet from './modules/MarkSheet';
import AttendanceEntry from './modules/AttendanceEntry';
import AttendanceReport from './modules/AttendanceReport';
import TimetableViewer from './modules/TimetableViewer'; 
import FeeStatus from './modules/FeeStatus'; 
import ResourceLibrary from './modules/ResourceLibrary'; // NEW IMPORT

// --- Import Utility ---
import { calculateOverallGrade } from './utils/dataCalculations';

// --- ENVIRONMENT VARIABLES ---
const REAL_FIREBASE_CONFIG = {
    apiKey: "AIzaSyBZE8HOgRAokwN3Zf4zA2ftw9rlyD2hJa8",
    authDomain: "student-management-system-hcst.firebaseapp.com",
    projectId: "student-management-system-hcst",
    storageBucket: "student-management-system-hcst.firebasestorage.app",
    messagingSenderId: "560725443031",
    appId: "1:560725443031:web:4c748d4916fc6ba50e8b92"
};

const firebaseConfig = typeof __firebase_config !== 'undefined' && Object.keys(__firebase_config).length > 0
    ? JSON.parse(__firebase_config)
    : REAL_FIREBASE_CONFIG;
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initialAuthToken : null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

// --- CONSTANTS ---
const COLLEGE_IMAGE_URL = '/uploaded:unnamed.webp-859887a3-513f-485c-b9a9-771287c22ea0';
const COLLECTION_PATH = `/artifacts/${appId}/public/data/students`;
const SUBJECTS = ['Compiler Design', 'JAVA', 'Web Technology', 'DBMS']; 


const App = () => {
    // --- AUTHENTICATION & INITIALIZATION STATE ---
    const [db, setDb] = useState(null);
    const [auth, setAuth] = useState(null);
    const [userRole, setUserRole] = useState(null); // 'Student', 'Teacher', or null
    const [userId, setUserId] = useState(null); // The current authenticated user's ID (e.g., 'S200', 'T100')
    const [isAuthReady, setIsAuthReady] = useState(false);
    const [authError, setAuthError] = useState(null);
    const [activeTab, setActiveTab] = useState('Roster');

    // --- DATA STATE ---
    const [students, setStudents] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);

    // 1. INITIALIZE FIREBASE & AUTHENTICATION
    useEffect(() => {
        try {
            const app = initializeApp(firebaseConfig);
            const firestoreDb = getFirestore(app);
            const firebaseAuth = getAuth(app);

            setDb(firestoreDb);
            setAuth(firebaseAuth);

            const handleAuth = async () => {
                try {
                    if (initialAuthToken) {
                        await signInWithCustomToken(firebaseAuth, initialAuthToken);
                    } else {
                        await signInAnonymously(firebaseAuth);
                    }
                } catch (e) {
                    console.error("Firebase Auth Error:", e);
                    setAuthError("Failed to sign in. Check console for details.");
                } finally {
                    setIsAuthReady(true);
                }
            };

            handleAuth();
        } catch (error) {
            console.error("Error initializing Firebase:", error);
            setAuthError("Failed to initialize Firebase services.");
        }
    }, []);

    // 2. DATA FETCHING (Snapshot Listener)
    const [dataRefreshCounter, setDataRefreshCounter] = useState(0); 

    useEffect(() => {
        if (db && isAuthReady) {
            const q = collection(db, COLLECTION_PATH);
            
            const unsubscribe = onSnapshot(q, (snapshot) => {
                const studentList = snapshot.docs.map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        ...data,
                        marks: data.marks || [], 
                        attendance: data.attendance || [],
                        fees: data.fees || { status: 'Due', amountDue: 50000, history: [] },
                    };
                });
                setStudents(studentList);
                setLoading(false);
                setDataRefreshCounter(prev => prev + 1); 
            }, (error) => {
                console.error("Firestore Listener Error:", error);
                setLoading(false);
            });

            return () => unsubscribe();
        }
    }, [db, isAuthReady]);

    // 3. GET CURRENT USER DETAILS & HANDLE LOGOUT
    const currentUser = useMemo(() => students.find(s => s.studentID === userId), [students, userId]);

    const handleLogout = useCallback(() => {
        setUserId(null);
        setUserRole(null);
        setActiveTab('Roster');
    }, []);
    
    // 4. FUNCTION TO TRIGGER MANUAL REFRESH (Passed to Entry modules)
    const triggerDataRefresh = useCallback(() => {
        setDataRefreshCounter(prev => prev + 1); 
        console.log("Forcing data refresh sequence...");
    }, []);
    

    // --- CRUD OPERATIONS (Unchanged) ---
    const saveStudent = useCallback(async (studentData, id) => {
        if (!db) return;
        setLoading(true);
        const docRef = doc(db, COLLECTION_PATH, id || studentData.studentID);
        try {
            await setDoc(docRef, { ...studentData, id: docRef.id }, { merge: true });
        } catch (e) {
            console.error("Error saving document: ", e);
        } finally {
            setLoading(false);
        }
    }, [db]);

    const deleteStudent = useCallback(async (studentId) => {
        if (!db) return;
        setLoading(true);
        try {
            await deleteDoc(doc(db, COLLECTION_PATH, studentId));
        } catch (e) {
            console.error("Error deleting document: ", e);
        } finally {
            setLoading(false);
        }
    }, [db]);


    // --- FILTERING AND CALCULATIONS (Unchanged) ---
    const filteredStudents = useMemo(() => {
        if (!students) return [];
        const lowerCaseSearchTerm = searchTerm.toLowerCase();
        return students.filter(student =>
            student.name?.toLowerCase().includes(lowerCaseSearchTerm) ||
            student.studentID?.toLowerCase().includes(lowerCaseSearchTerm) ||
            student.grade?.toLowerCase().includes(lowerCaseSearchTerm)
        );
    }, [students, searchTerm]);

    const { totalStudents, averageGrade } = useMemo(() => {
        const validStudents = students?.filter(s => s.marks && s.marks.length > 0) || [];
        const total = students?.length || 0;

        if (total === 0) return { totalStudents: 0, averageGrade: 'N/A' };

        // Define Max Scores locally for calculating the Teacher dashboard average
        const EXAM_MAX_SCORES = { 'CT1': 20, 'CT2': 20, 'PUT': 70 };
        
        const totalOverallScore = validStudents.reduce((sum, student) => {
            // NOTE: Must pass EXAM_MAX_SCORES to ensure accurate average calculation
            const grade = calculateOverallGrade(student.marks || [], EXAM_MAX_SCORES); 
            const score = parseFloat(grade.replace('%', ''));
            return sum + (isNaN(score) ? 0 : score);
        }, 0);

        const avg = validStudents.length > 0 ? (totalOverallScore / validStudents.length).toFixed(2) + '%' : 'N/A';
        
        return { totalStudents: students.length, averageGrade: avg };
    }, [students]);

    // 5. PREPARE RAW ATTENDANCE DATA
    const rawAttendanceData = useMemo(() => 
        students.flatMap(student => student.attendance || [])
    , [students, dataRefreshCounter]);

    // --- RENDER LOGIC ---
    if (userRole === null) {
        return (
            <LoginPage 
                setUserRole={setUserRole} 
                setUserId={setUserId}
                authError={authError}
            />
        );
    }

    // --- TAB DEFINITIONS ---
    const teacherTabs = [
        { name: 'Roster (CRUD)', component: StudentRoster },
        { name: 'Marks Entry', component: MarksEntry },
        { name: 'Attendance Entry', component: AttendanceEntry },
        { name: 'Resource Library', component: ResourceLibrary }, // NEW TAB
        { name: 'Fee Management', component: FeeStatus },
        { name: 'Timetable', component: TimetableViewer },
    ];
    
    const studentTabs = [
        { name: 'My Mark Sheet', component: MarkSheet },
        { name: 'My Attendance', component: AttendanceReport },
        { name: 'Resource Library', component: ResourceLibrary }, // NEW TAB
        { name: 'My Fee Status', component: FeeStatus },
        { name: 'Timetable', component: TimetableViewer },
    ];

    const currentTabs = userRole === 'Teacher' ? teacherTabs : studentTabs;
    const defaultComponent = userRole === 'Teacher' ? StudentRoster : MarkSheet;
    const CurrentModule = currentTabs.find(tab => tab.name === activeTab)?.component || defaultComponent;

    const currentUserName = currentUser?.name || (userRole === 'Teacher' ? `Teacher ${userId}` : `Student ${userId}`);

    // --- Function to Render Module with necessary props ---
    const renderModule = () => {
        const commonProps = { 
            db, 
            students, 
            userId, 
            userRole, 
            saveStudent, 
            deleteStudent,
            searchTerm, 
            setSearchTerm, 
            filteredStudents, 
            loading 
        };

        switch (CurrentModule) {
            case AttendanceEntry:
            case MarksEntry: 
                return (
                    <CurrentModule 
                        {...commonProps} 
                        onSuccessfulEntry={triggerDataRefresh} 
                    />
                );
            case AttendanceReport:
                const reportData = userRole === 'Student' 
                    ? currentUser?.attendance || []
                    : rawAttendanceData;
                
                return (
                    <AttendanceReport 
                        rawAttendanceData={reportData} 
                        allSubjects={SUBJECTS} 
                    />
                );
            case MarkSheet:
                return (
                    <MarkSheet 
                        {...commonProps} 
                        studentData={currentUser} 
                        allStudents={students} 
                    />
                );
            case ResourceLibrary: 
                return (
                    <ResourceLibrary 
                        db={db}
                        userRole={userRole}
                        userId={userId}
                    />
                );
            default:
                return <CurrentModule {...commonProps} />;
        }
    };


    return (
        <div 
            style={{ 
                minHeight: '100vh',
                padding: '16px',
                backgroundColor: '#f8f9fa', 
                backgroundImage: `url(${COLLEGE_IMAGE_URL})`, 
                backgroundSize: 'cover', 
                backgroundPosition: 'center', 
                backgroundAttachment: 'fixed',
                fontFamily: 'Arial, sans-serif'
            }}
        >
            {/* Header / Navigation (Unchanged) */}
            <header 
                style={{ 
                    padding: '16px 0', 
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)', 
                    backgroundColor: 'white', 
                    marginBottom: '20px',
                    position: 'sticky',
                    top: 0,
                    zIndex: 10
                }}
            >
                <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#312e81' }}>
                        HCST Student Portal - {userRole} Dashboard
                    </h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <span style={{ color: '#4b5563', fontSize: '14px' }}>
                            Welcome, <strong style={{ fontWeight: 'bold', color: '#4f46e5' }}>{currentUserName}</strong>
                        </span>
                        <button
                            onClick={handleLogout}
                            style={{ padding: '8px 16px', backgroundColor: '#dc2626', color: 'white', fontSize: '14px', fontWeight: 'bold', borderRadius: '8px', border: 'none', cursor: 'pointer' }}
                        >
                            Logout
                        </button>
                    </div>
                </div>
            </header>

            <main style={{ flexGrow: 1, maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
                
                {/* Statistics (Teacher View Only) */}
                {userRole === 'Teacher' && (
                    <div style={{ marginBottom: '32px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
                        <StatCard 
                            title="Total Students" 
                            value={totalStudents} 
                            color="indigo" 
                        />
                        <StatCard 
                            title="Average Grade" 
                            value={averageGrade} 
                            color="green" 
                        />
                        <StatCard 
                            title="Active User ID" 
                            value={userId} 
                            color="blue" 
                        />
                    </div>
                )}

                {/* Main Content Area */}
                <div style={{ 
                    backgroundColor: 'white', 
                    padding: '24px', 
                    borderRadius: '12px', 
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)', 
                    minHeight: '60vh'
                }}>
                    <Tabs tabs={currentTabs} activeTab={activeTab} setActiveTab={setActiveTab} />
                    
                    <div style={{ marginTop: '24px' }}>
                        {renderModule()}
                    </div>
                </div>

                <p style={{ textAlign: 'center', fontSize: '12px', color: '#4b5563', marginTop: '24px', paddingBottom: '16px' }}>
                    Project Developed By Himanshu Verma
                </p>
            </main>
        </div>
    );
};

export default App;