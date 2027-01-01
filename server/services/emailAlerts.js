// Emails the office when a request arrives from the website: a student sign-up,
// an enrollment request or a book order. Sent from a Gmail account whose address and
// app password are set on the server (ALERT_EMAIL_USER, ALERT_EMAIL_PASSWORD).
// An alert never delays or breaks the visitor's own request.
const nodemailer = require("nodemailer");
const { waitUntil } = require("@vercel/functions");
const AlertSettings = require("../models/AlertSettings");
const Course = require("../models/Course");
const Batch = require("../models/Batch");

const SITE = "https://www.albayaninstitute.com";
const ID = "office";

const sender = () => String(process.env.ALERT_EMAIL_USER || "").trim();
// Google shows the app password in groups of four; the spaces are not part of it.
const password = () => String(process.env.ALERT_EMAIL_PASSWORD || "").replace(/\s/g, "");
const isReady = () => Boolean(sender() && password());

const getAlertSettings = async () => (await AlertSettings.findById(ID).lean()) || { enabled: true, recipients: [], lastSentAt: null, lastError: "", lastErrorAt: null };
const saveAlertSettings = (values) => AlertSettings.findByIdAndUpdate(ID, { $set: values }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }).lean();

const oneLine = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
const escapeHtml = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// { subject, title, rows: [[label, value]], path, button } -> the email's text and HTML.
const render = ({ title, rows, path, button }) => {
  const shown = rows.map(([label, value]) => [label, oneLine(value)]).filter(([, value]) => value);
  const link = `${SITE}${path}`;
  const text = [title, "", ...shown.map(([label, value]) => `${label}: ${value}`), "", `${button}: ${link}`].join("\n");
  const cells = shown.map(([label, value]) => `<tr><td style="padding:6px 16px 6px 0;color:#6b7280;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td><td style="padding:6px 0;color:#111827;font-weight:600">${escapeHtml(value)}</td></tr>`).join("");
  const html = `<div style="font-family:Arial,'Noto Sans Bengali',sans-serif;font-size:15px;max-width:560px;margin:0 auto;padding:24px">
<p style="margin:0 0 4px;color:#9f1239;font-size:13px;font-weight:700">Al Bayan Institute</p>
<h1 style="margin:0 0 16px;font-size:20px;color:#111827">${escapeHtml(title)}</h1>
<table style="border-collapse:collapse;font-size:15px">${cells}</table>
<p style="margin:24px 0 0"><a href="${link}" style="display:inline-block;background:#9f1239;color:#ffffff;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:8px">${escapeHtml(button)}</a></p>
</div>`;
  return { text, html };
};

// What the admin sees when Gmail refuses a message.
const explain = (error) => {
  if (error.code === "EAUTH") return "Gmail did not accept the address or app password.";
  if (["ETIMEDOUT", "ECONNECTION", "ESOCKET", "EDNS"].includes(error.code)) return "Could not connect to Gmail.";
  if (error.code === "EENVELOPE") return "Gmail did not accept an email address in the list.";
  return "Gmail did not send the email.";
};

const send = async (message, settings) => {
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: sender(), pass: password() },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
  try {
    await transport.sendMail({
      from: { name: "Al Bayan website", address: sender() },
      to: settings.recipients.length ? settings.recipients : [sender()],
      subject: oneLine(message.subject).slice(0, 150),
      ...render(message),
    });
  } catch (error) {
    console.error("Email alert failed:", error.code || "", error.message);
    const reason = explain(error);
    await saveAlertSettings({ lastError: reason, lastErrorAt: new Date() });
    throw Object.assign(new Error(reason), { expected: true });
  } finally {
    transport.close();
  }
  return saveAlertSettings({ lastSentAt: new Date(), lastError: "", lastErrorAt: null });
};

// Runs after the visitor has their answer; waitUntil keeps the Vercel function alive for it.
const alertOffice = (build) => {
  if (!isReady()) return;
  const job = (async () => {
    const settings = await getAlertSettings();
    if (settings.enabled) await send(await build(), settings);
  })().catch((error) => {
    if (!error.expected) console.error("Email alert failed:", error.message);
  });
  waitUntil(job);
};

const alertSignup = (student, course, courseStatus) => alertOffice(() => ({
  subject: `New student sign-up: ${student.name}`,
  title: "New student sign-up",
  rows: [["Name", student.name], ["Mobile", student.mobile], ["Course", course.name], ["Says", courseStatus === "Studying" ? "I study it now" : "I want to study it"], ["Student ID", student.studentId]],
  path: "/students/signups",
  button: "Open Student Sign-ups",
}));

const alertEnrollment = (application) => alertOffice(async () => {
  const [course, batch] = await Promise.all([
    application.course ? Course.findById(application.course).select("name").lean() : null,
    application.batch ? Batch.findById(application.batch).select("name").lean() : null,
  ]);
  return {
    subject: `New enrollment request: ${application.name}`,
    title: "New enrollment request",
    rows: [["Name", application.name], ["Mobile", application.mobile], ["Course", course?.name], ["Batch", batch?.name], ["Message", application.message]],
    path: "/academics/admissions",
    button: "Open Enrollment Requests",
  };
});

const alertOrder = (order) => alertOffice(() => ({
  subject: `New book order ${order.orderNo}: ${order.name}`,
  title: "New book order",
  rows: [["Order", order.orderNo], ["Name", order.name], ["Mobile", order.phone], ["Books", order.items.map((i) => `${i.title} x${i.qty}`).join(", ")], ["Delivery", order.deliveryMethod], ["Total", `৳${order.total}`], ["Payment", order.paymentMethod], ["TrxID", order.transactionId]],
  path: "/orders",
  button: "Open Book Orders",
}));

const sendTest = async () => send({
  subject: "Test: Al Bayan email alerts are working",
  title: "Email alerts are working",
  rows: [["You will get an email for", "student sign-ups, enrollment requests and book orders"]],
  path: "/admin/settings",
  button: "Open System Settings",
}, await getAlertSettings());

module.exports = { isReady, sender, getAlertSettings, saveAlertSettings, sendTest, alertSignup, alertEnrollment, alertOrder };
