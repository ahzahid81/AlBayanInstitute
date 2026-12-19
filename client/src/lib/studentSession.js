// Is a student signed in on this device (student portal session)?
export const studentSignedIn = () => Boolean(localStorage.getItem("studentToken") && localStorage.getItem("student"));
export const currentStudent = () => { try { return JSON.parse(localStorage.getItem("student")) || null; } catch { return null; } };
