import { setLogLevel } from "firebase/firestore";

// --- GLOBAL UTILITY FUNCTIONS FOR MARKS AND ATTENDANCE ---

// Set Firebase log level to Debug (useful for checking connection status)
setLogLevel('Debug');

/**
 * Calculates the overall percentage grade from an array of mark objects, 
 * using dynamic maximum scores (CTs=20, PUT=70).
 * * @param {Array<Object>} marks - Array of { subject, exam, score } objects.
 * @param {Object} EXAM_MAX_SCORES - Map of exam type to its maximum score (e.g., { 'CT1': 20, 'PUT': 70 }).
 * @returns {string} Overall average percentage formatted as "XX.XX%".
 */
export const calculateOverallGrade = (marks, EXAM_MAX_SCORES) => {
    // 1. Safety check: If the array is empty or undefined, return 'N/A'.
    if (!marks || marks.length === 0 || !EXAM_MAX_SCORES) {
        return 'N/A';
    }

    // Initialize tracking variables
    let totalScoreObtained = 0;
    let totalMaxScore = 0;
    
    // 2. Main loop: Iterate through marks and use dynamic max score.
    marks.forEach(mark => {
        // Get the specific maximum score for this exam type, defaulting to 100 if the type isn't found.
        const max = EXAM_MAX_SCORES[mark.exam] || 100; 

        totalScoreObtained += (mark.score || 0);
        totalMaxScore += max;
    });

    // 3. Final Calculation
    if (totalMaxScore === 0) return '0.00%';

    const average = (totalScoreObtained / totalMaxScore) * 100;
    
    // 4. Return the average, formatted to two decimal places with the '%' sign.
    return average.toFixed(2) + '%';
};

/**
 * Calculates attendance summary by subject and overall percentage.
 * Used by the Student's Attendance Report module.
 * @param {Array<Object>} attendance - Array of { date, subject, status } objects.
 * @returns {Object} { totalClasses, overallPercentage, subjects: { subjectName: { present, total, percentage } } }
 */
export const calculateAttendance = (attendance) => {
    // 1. Safety check: If the array is empty or undefined, return zero totals.
    if (!attendance || attendance.length === 0) {
        return { totalClasses: 0, overallPercentage: 0, subjects: {} };
    }

    // Initialize tracking variables
    const subjectData = {};
    let totalPresent = 0;
    let totalClasses = 0;

    // 2. Main loop: Iterate through every single attendance record.
    attendance.forEach(record => {
        const subject = record.subject;
        
        // Ensure an entry exists for this subject in the subjectData object
        if (!subjectData[subject]) {
            subjectData[subject] = { present: 0, total: 0 };
        }

        // Increment total class count for this subject and the global total
        subjectData[subject].total += 1;
        totalClasses += 1;

        // Check status and increment 'present' count if the student was 'P'
        if (record.status === 'P') {
            subjectData[subject].present += 1;
            totalPresent += 1;
        }
    });

    // 3. Calculate percentages for each subject.
    const subjectsWithPercentage = {};
    for (const subject in subjectData) {
        const data = subjectData[subject];
        // Calculate subject percentage
        data.percentage = (data.present / data.total) * 100;
        subjectsWithPercentage[subject] = data;
    }

    // 4. Calculate the grand overall percentage.
    const overallPercentage = totalClasses === 0 ? 0 : (totalPresent / totalClasses) * 100;

    // 5. Return the comprehensive report object.
    return {
        totalClasses,
        overallPercentage,
        subjects: subjectsWithPercentage,
    };
};