// POST /api/verify-otp { email, code, token } -> 200 nếu mã đúng
import { accept, checkToken, readEmail, tooMany } from "./_otp.js";

export default function handler(req, res) {
  if (!accept(req, res)) return;
  const email = readEmail(req);
  const { code, token } = req.body ?? {};
  if (!email || !/^\d{6}$/.test(code) || !token) return res.status(400).json({ error: "Mã OTP gồm 6 số." });
  if (tooMany(`try ${email}`, 5, 10 * 60000)) {
    return res.status(429).json({ error: "Nhập sai quá nhiều lần. Đợi 10 phút rồi thử lại." });
  }
  if (!checkToken(token, email, code)) return res.status(400).json({ error: "Mã OTP không đúng hoặc đã hết hạn." });
  res.status(200).json({ ok: true });
}
