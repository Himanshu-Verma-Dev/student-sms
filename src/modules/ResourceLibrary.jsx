import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { doc, collection, onSnapshot, setDoc, deleteDoc } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage'; // NEW STORAGE IMPORTS
import { FolderOpen, Upload, Download, FileSearch, Trash2, Book } from 'lucide-react';

const SUBJECTS = ['Compiler Design', 'JAVA', 'Web Technology', 'DBMS'];

// Helper function to get an appropriate icon based on file extension
const getFileIcon = (fileName) => {
    const ext = fileName.split('.').pop().toLowerCase();
    switch (ext) {
        case 'pdf': return '📄';
        case 'ppt':
        case 'pptx': return '📊';
        case 'doc':
        case 'docx': return '📝';
        case 'xls':
        case 'xlsx': return '🔢';
        default: return '❓';
    }
};

const ResourceLibrary = ({ db, userRole, userId }) => {
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
    const COLLECTION_PATH = `/artifacts/${appId}/public/data/resources`;

    // --- State Management ---
    const [resources, setResources] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploadMessage, setUploadMessage] = useState('');
    
    // Upload Form State
    const [selectedFile, setSelectedFile] = useState(null); // Holds the File object
    const [fileSubject, setFileSubject] = useState(SUBJECTS[0]);

    // --- 1. Data Fetching (Real-time Listener) ---
    useEffect(() => {
        if (!db) return;

        const q = collection(db, COLLECTION_PATH);
        
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const resourceList = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
            }));
            setResources(resourceList);
            setLoading(false);
        }, (error) => {
            console.error("Firestore Listener Error (Resources):", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [db]);


    // --- 2. Teacher Upload Logic (Updated for Storage) ---
    const handleUpload = useCallback(async (e) => {
        e.preventDefault();
        setUploadMessage('');

        if (!selectedFile) {
            setUploadMessage('Error: Please select a file to upload.');
            return;
        }

        setLoading(true);
        // Get storage instance using the initialized app object from the db object
        const storage = getStorage(db.app); 
        const resourceId = doc(collection(db, COLLECTION_PATH)).id;
        const filePath = `${appId}/resources/${resourceId}_${selectedFile.name}`;
        const storageRef = ref(storage, filePath);
        
        try {
            // 1. Upload file to Firebase Storage
            setUploadMessage(`Uploading file: ${selectedFile.name}...`);
            const uploadResult = await uploadBytes(storageRef, selectedFile);

            // 2. Get the permanent public download URL
            const downloadURL = await getDownloadURL(uploadResult.ref);
            
            // 3. Save metadata (including the real URL) to Firestore
            setUploadMessage(`Saving metadata to database...`);
            const newResource = {
                id: resourceId,
                fileName: selectedFile.name,
                subject: fileSubject,
                url: downloadURL, // The actual download URL
                uploadedBy: userRole || 'Teacher',
                uploadedAt: new Date().toISOString(),
            };

            const docRef = doc(db, COLLECTION_PATH, resourceId);
            await setDoc(docRef, newResource);
            
            setUploadMessage(`Success! Resource '${selectedFile.name}' is now live.`);
            
            // Clear form
            setSelectedFile(null);

        } catch (error) {
            console.error("Error during upload or save:", error);
            setUploadMessage(`Error: Failed to upload file or save metadata. ${error.message}`);
        } finally {
            setLoading(false);
        }
    }, [db, selectedFile, fileSubject, userRole, COLLECTION_PATH, appId]);


    // --- 3. Teacher Delete Logic (Placeholder for Storage Deletion) ---
    const handleDelete = useCallback(async (resourceId, resourceName) => {
        // NOTE: For a complete solution, you would also delete the file from Storage here.
        if (!window.confirm(`Are you sure you want to delete the resource: ${resourceName}?`)) {
            return;
        }
        
        setUploadMessage('');
        try {
            // Delete the metadata record from Firestore
            await deleteDoc(doc(db, COLLECTION_PATH, resourceId));
            setUploadMessage(`Resource '${resourceName}' metadata deleted successfully.`);
        } catch (error) {
            console.error("Error deleting resource:", error);
            setUploadMessage('Error: Failed to delete resource.');
        }
    }, [db, COLLECTION_PATH]);


    // --- 4. Render Logic ---

    const tableHeaderBg = '#eef2ff';
    const tableHeaderColor = '#312e81';
    const primaryColor = '#4f46e5';
    const primaryDarkColor = '#3730a3';
    const errorColor = '#dc2626';
    const successColor = '#059669';
    const buttonStyle = { 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        width: '100%', 
        padding: '0.75rem 1rem', 
        fontWeight: '600', 
        borderRadius: '0.5rem', 
        border: 'none',
        transition: 'background-color 0.2s',
        cursor: 'pointer'
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', padding: '1rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: primaryDarkColor, borderBottom: '1px solid #e5e7eb', paddingBottom: '0.75rem', display: 'flex', alignItems: 'center' }}>
                <FolderOpen style={{ width: '1.5rem', height: '1.5rem', marginRight: '0.75rem', color: primaryColor }} /> Resource Library
            </h2>

            {/* --- Teacher Upload Interface (Conditional) --- */}
            {userRole === 'Teacher' && (
                <div style={{ padding: '1.5rem', backgroundColor: '#f9fafb', borderRadius: '0.75rem', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: primaryColor, marginBottom: '1rem', borderBottom: '1px solid #e0e7ff', paddingBottom: '0.5rem', display: 'flex', alignItems: 'center' }}>
                        <Upload style={{ width: '1rem', height: '1rem', marginRight: '0.5rem' }} /> Upload New Resource (File)
                    </h3>

                    <form onSubmit={handleUpload} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', alignItems: 'flex-end' }}>
                        
                        {/* File Input */}
                        <div style={{ gridColumn: 'span 2' }}>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#4b5563', marginBottom: '0.25rem' }}>Select File (PDF, PPT, DOCX, etc.)</label>
                            <input
                                type="file"
                                onChange={(e) => setSelectedFile(e.target.files[0])} // Capture the file object
                                required
                                style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '0.5rem' }}
                            />
                             {selectedFile && <p style={{fontSize: '0.75rem', color: successColor, marginTop: '0.25rem'}}>File ready: {selectedFile.name}</p>}
                        </div>

                        {/* Subject */}
                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#4b5563', marginBottom: '0.25rem' }}>Subject</label>
                            <select
                                value={fileSubject}
                                onChange={(e) => setFileSubject(e.target.value)}
                                style={{ width: '100%', padding: '0.75rem', border: '1px solid #d1d5db', borderRadius: '0.5rem' }}
                            >
                                {SUBJECTS.map(subject => (
                                    <option key={subject} value={subject}>{subject}</option>
                                ))}
                            </select>
                        </div>
                        
                        {/* Upload Button */}
                        <div>
                            <button
                                type="submit"
                                disabled={loading || !selectedFile}
                                style={{ 
                                    ...buttonStyle,
                                    backgroundColor: (loading || !selectedFile) ? '#9ca3af' : primaryColor,
                                    color: 'white',
                                    cursor: (loading || !selectedFile) ? 'not-allowed' : 'pointer'
                                }}
                            >
                                {loading ? 'Uploading...' : 'Upload File'}
                            </button>
                        </div>
                    </form>
                    
                    {/* Upload Message Feedback */}
                    <div style={{ paddingTop: '0.5rem', minHeight: '1.5rem', marginTop: '0.5rem' }}>
                        {uploadMessage && (
                            <p style={{ fontSize: '0.875rem', color: uploadMessage.startsWith('Error') ? errorColor : successColor, fontWeight: '500' }}>
                                {uploadMessage}
                            </p>
                        )}
                    </div>
                </div>
            )}
            
            {/* --- Resource List Table --- */}
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: primaryDarkColor, marginBottom: '1rem', display: 'flex', alignItems: 'center' }}>
                <Book style={{ width: '1rem', height: '1rem', marginRight: '0.5rem' }} /> Available Resources ({resources.length})
            </h3>
            
            <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '0.75rem', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #e5e7eb' }}>
                {loading && resources.length === 0 ? (
                    <p style={{textAlign: 'center', color: '#6b7280', padding: '2rem'}}>Loading resources...</p>
                ) : resources.length === 0 ? (
                    <p style={{textAlign: 'center', color: '#6b7280', padding: '2rem'}}>No resources found in the library.</p>
                ) : (
                    <table style={{ minWidth: '100%', borderCollapse: 'collapse' }}>
                        <thead style={{ backgroundColor: tableHeaderBg }}>
                            <tr>
                                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: tableHeaderColor, textTransform: 'uppercase' }}>File</th>
                                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: tableHeaderColor, textTransform: 'uppercase' }}>Subject</th>
                                <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: tableHeaderColor, textTransform: 'uppercase' }}>Uploaded By</th>
                                <th style={{ padding: '0.75rem 1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '600', color: tableHeaderColor, textTransform: 'uppercase' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {resources.map((resource) => (
                                <tr key={resource.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                                    <td style={{ padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '500', color: '#374151' }}>
                                        {getFileIcon(resource.fileName)} {resource.fileName}
                                    </td>
                                    <td style={{ padding: '0.75rem 1rem', color: primaryDarkColor, fontWeight: '500' }}>{resource.subject}</td>
                                    <td style={{ padding: '0.75rem 1rem', fontSize: '0.875rem', color: '#6b7280' }}>{resource.uploadedBy}</td>
                                    <td style={{ padding: '0.75rem 1rem', textAlign: 'center', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                                        {/* Download Link */}
                                        <a 
                                            href={resource.url} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            style={{ padding: '0.5rem 1rem', backgroundColor: '#e0e7ff', color: primaryDarkColor, borderRadius: '0.5rem', fontSize: '0.75rem', fontWeight: '600', textDecoration: 'none', display: 'flex', alignItems: 'center' }}
                                        >
                                            <Download style={{ width: '1rem', height: '1rem', marginRight: '0.25rem' }} /> Download
                                        </a>
                                        
                                        {/* Delete Button (Teacher Only) */}
                                        {userRole === 'Teacher' && (
                                            <button
                                                onClick={() => handleDelete(resource.id, resource.fileName)}
                                                style={{ padding: '0.5rem', backgroundColor: '#fee2e2', color: '#b91c1c', borderRadius: '0.5rem', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                            >
                                                <Trash2 style={{ width: '1rem', height: '1rem' }} />
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default ResourceLibrary;