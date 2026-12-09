import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { sendCodeEmail } from "../config/mailer.js";
import { makeOtp, hashOtp, safeUser } from "../utils/security.js";

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 24 * 60 * 60 * 1000,
  path: "/",
});
const issueToken = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });
const issueCode = async (user, purpose) => {
  const code = makeOtp();
  user.otpHash = hashOtp(code);
  user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  user.otpPurpose = purpose;
  user.otpSentAt = new Date();
  user.otpAttempts = 0;
  await user.save();
  await sendCodeEmail(user.email, code, purpose === "verify" ? "verify your email" : "reset your password");
};

export async function register(req, res) {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ message: "Name, email and password are required." });
    if (password.length < 8) return res.status(400).json({ message: "Password must contain at least 8 characters." });
    const normalizedEmail = email.trim().toLowerCase();
    let user = await User.findOne({ email: normalizedEmail }).select("+otpHash +otpExpiresAt +otpPurpose +otpSentAt +otpAttempts");
    if (user?.isEmailVerified) return res.status(409).json({ message: "An account with this email already exists. Please sign in." });
    if (!user) user = new User({ name: name.trim(), email: normalizedEmail, password: await bcrypt.hash(password, 12) });
    else { user.name = name.trim(); user.password = await bcrypt.hash(password, 12); }
    try { await issueCode(user, "verify"); }
    catch (emailError) { if (user.isNew) await user.deleteOne(); throw emailError; }
    return res.status(201).json({ message: "Account created. Check your email for the 6-digit verification code." });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "An account with this email already exists." });
    console.error("Register error:", error.message);
    return res.status(500).json({ message: "Could not create the account or send the verification email. Check your email provider configuration." });
  }
}

export async function verifyEmail(req, res) {
  try {
    const user = await User.findOne({ email: req.body.email?.trim().toLowerCase() }).select("+otpHash +otpExpiresAt +otpPurpose +otpSentAt +otpAttempts");
    if (!user || user.otpPurpose !== "verify" || !user.otpHash) return res.status(400).json({ message: "No pending email verification was found." });
    if (!user.otpExpiresAt || user.otpExpiresAt < new Date()) return res.status(400).json({ message: "The code has expired. Request a new code." });
    if (user.otpAttempts >= 5) return res.status(429).json({ message: "Too many incorrect attempts. Request a new code." });
    if (hashOtp(req.body.otp || "") !== user.otpHash) { user.otpAttempts += 1; await user.save(); return res.status(400).json({ message: "The verification code is incorrect." }); }
    user.isEmailVerified = true; user.otpHash = undefined; user.otpExpiresAt = undefined; user.otpPurpose = undefined; await user.save();
    return res.json({ message: "Email verified successfully. You can now sign in." });
  } catch (error) { console.error(error.message); return res.status(500).json({ message: "Email verification failed." }); }
}

export async function resendOtp(req, res) {
  try {
    const user = await User.findOne({ email: req.body.email?.trim().toLowerCase() }).select("+otpHash +otpExpiresAt +otpPurpose +otpSentAt +otpAttempts");
    if (!user || user.isEmailVerified) return res.status(404).json({ message: "No account requiring verification was found." });
    if (user.otpSentAt && user.otpSentAt > new Date(Date.now() - 60 * 1000)) return res.status(429).json({ message: "Please wait before requesting another code." });
    await issueCode(user, "verify"); return res.json({ message: "A new verification code has been sent." });
  } catch (error) { console.error(error.message); return res.status(500).json({ message: "Could not send a new code." }); }
}

export async function login(req, res) {
  try {
    const user = await User.findOne({ email: req.body.email?.trim().toLowerCase() }).select("+password");
    if (!user || !(await bcrypt.compare(req.body.password || "", user.password))) return res.status(401).json({ message: "Invalid email or password." });
    if (!user.isEmailVerified) return res.status(403).json({ message: "Please verify your email before signing in." });
    res.cookie("noteflow_token", issueToken(user), cookieOptions());
    return res.json({ message: "Signed in successfully.", user: safeUser(user) });
  } catch (error) { console.error(error.message); return res.status(500).json({ message: "Login failed." }); }
}

export async function logout(_req, res) {
  res.clearCookie("noteflow_token", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" });
  return res.json({ message: "Signed out successfully." });
}

export async function me(req, res) { return res.json({ user: safeUser(req.user) }); }
export async function updateProfile(req, res) {
  const name = req.body.name?.trim();
  if (!name || name.length < 2) return res.status(400).json({ message: "Please provide a name with at least 2 characters." });
  req.user.name = name; await req.user.save(); return res.json({ message: "Profile updated.", user: safeUser(req.user) });
}
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 8) return res.status(400).json({ message: "Enter your current password and a new password of at least 8 characters." });
  const user = await User.findById(req.user._id).select("+password");
  if (!(await bcrypt.compare(currentPassword, user.password))) return res.status(400).json({ message: "Your current password is incorrect." });
  user.password = await bcrypt.hash(newPassword, 12); await user.save();
  return res.json({ message: "Password changed successfully." });
}
export async function forgotPassword(req, res) {
  try {
    const user = await User.findOne({ email: req.body.email?.trim().toLowerCase() }).select("+otpHash +otpExpiresAt +otpPurpose +otpSentAt +otpAttempts");
    if (user?.isEmailVerified) await issueCode(user, "reset");
    return res.json({ message: "If that verified email exists, a password reset code has been sent." });
  } catch (error) { console.error(error.message); return res.status(500).json({ message: "Could not send a reset code. Please try again later." }); }
}
export async function resetPassword(req, res) {
  try {
    const { email, otp, password } = req.body;
    if (!password || password.length < 8) return res.status(400).json({ message: "New password must contain at least 8 characters." });
    const user = await User.findOne({ email: email?.trim().toLowerCase() }).select("+otpHash +otpExpiresAt +otpPurpose +otpSentAt +otpAttempts");
    if (!user || user.otpPurpose !== "reset" || !user.otpHash || !user.otpExpiresAt || user.otpExpiresAt < new Date() || user.otpAttempts >= 5) return res.status(400).json({ message: "Invalid or expired reset code." });
    if (hashOtp(otp || "") !== user.otpHash) { user.otpAttempts += 1; await user.save(); return res.status(400).json({ message: "Invalid or expired reset code." }); }
    user.password = await bcrypt.hash(password, 12); user.otpHash = undefined; user.otpExpiresAt = undefined; user.otpPurpose = undefined; await user.save();
    return res.json({ message: "Password reset successfully. You can now sign in." });
  } catch (error) { console.error(error.message); return res.status(500).json({ message: "Password reset failed." }); }
}
