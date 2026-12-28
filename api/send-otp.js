// POST /api/send-otp { email } -> gửi mã 6 số qua SMTP Gmail, trả về { token }
import { randomInt } from "node:crypto";
import nodemailer from "nodemailer";
import { accept, makeToken, readEmail, tooMany } from "./_otp.js";

const MINUTES = 10;

export default async function handler(req, res) {
  if (!accept(req, res)) return;
  const email = readEmail(req);
  if (!email) return res.status(400).json({ error: "Email không đúng định dạng." });

  const { GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
    return res.status(500).json({ error: "Máy chủ chưa cấu hình Gmail để gửi mã." });
  }
  if (tooMany(`ip ${req.headers["x-real-ip"]}`, 5, MINUTES * 60000) || tooMany(`to ${email}`, 1, 60000)) {
    return res.status(429).json({ error: "Bạn vừa yêu cầu mã. Đợi một phút rồi thử lại." });
  }

  const code = String(randomInt(1000000)).padStart(6, "0");
  try {
    await nodemailer
      .createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } })
      .sendMail({
        from: { name: "CINEVERSE", address: GMAIL_USER },
        to: { name: "", address: email },
        subject: `${code} là mã xác minh CINEVERSE`,
        text: `Mã xác minh của bạn là ${code}.\nMã có hiệu lực trong ${MINUTES} phút.\n\nNếu bạn không đăng ký CINEVERSE, hãy bỏ qua thư này.`,
      });
  } catch (err) {
    console.error("send-otp", err.code, err.responseCode); // không ghi email hay mã vào log
    const badLogin = err.code === "EAUTH";
    return res.status(502).json({ error: badLogin ? "Gmail từ chối mật khẩu ứng dụng của trang." : "Không gửi được email. Thử lại sau." });
  }
  res.status(200).json({ token: makeToken(email, Date.now() + MINUTES * 60000, code) });
}
