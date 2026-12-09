import nodemailer from "nodemailer";
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT || 2525),
  secure: Number(process.env.EMAIL_PORT) === 465,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});
export async function sendCodeEmail(to, code, purpose = "verify your email") {
  if (!process.env.EMAIL_FROM) throw new Error("EMAIL_FROM is not configured");
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject: `NoteFlow ${purpose} code`,
    text: `Your NoteFlow code is ${code}. It expires in 10 minutes. If you did not request this, ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px"><h2 style="color:#6d28d9">NoteFlow</h2><p>Use this code to ${purpose}:</p><div style="font-size:32px;letter-spacing:10px;font-weight:bold;color:#6d28d9">${code}</div><p>This code expires in 10 minutes. Never share it with anyone.</p></div>`
  });
}
