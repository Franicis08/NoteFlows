import crypto from "crypto";
export const makeOtp = () => crypto.randomInt(100000, 1000000).toString();
export const hashOtp = (otp) => crypto.createHash("sha256").update(String(otp)).digest("hex");
export const safeUser = (user) => ({ id: user._id, name: user.name, email: user.email, isEmailVerified: user.isEmailVerified });
