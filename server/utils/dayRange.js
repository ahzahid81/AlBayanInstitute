// Filter dates arrive as "YYYY-MM-DD", which `new Date` reads as 6 AM Dhaka.
// These widen them to the whole day (server time is Asia/Dhaka).
const dayStart = (v) => { const d = new Date(v); d.setHours(0, 0, 0, 0); return d; };
const dayEnd = (v) => { const d = new Date(v); d.setHours(23, 59, 59, 999); return d; };
const ymd = (v) => { const d = new Date(v); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

module.exports = { dayStart, dayEnd, ymd };
