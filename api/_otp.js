// Phần dùng chung của send-otp và verify-otp (tên bắt đầu bằng _ nên Vercel không tạo đường dẫn cho file này).
import { createHmac, timingSafeEqual } from "node:crypto";

const ALLOWED_ORIGIN = /^(https:\/\/spck-chuong-67\.vercel\.app|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;

// Chỉ nhận POST từ trang này hoặc Live Server. Trả về false nếu đã trả lời xong.
export function accept(req, res) {
  const origin = req.headers.origin || "";
  if (!ALLOWED_ORIGIN.test(origin)) {
    res.status(403).json({ error: "Không được phép gọi từ trang này." });
    return false;
  }
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Vary", "Origin");
  if (req.method === "POST") return true;
  res.status(req.method === "OPTIONS" ? 204 : 405).end();
  return false;
}

export function readEmail(req) {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  return email.length <= 254 && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email) ? email : null;
}

// Mã không lưu ở đâu cả: trình duyệt giữ token đã ký, máy chủ ký lại để so sánh.
const sign = (email, expires, code) =>
  createHmac("sha256", process.env.GMAIL_APP_PASSWORD).update(`${email}|${expires}|${code}`).digest("hex");

export const makeToken = (email, expires, code) => `${expires}.${sign(email, expires, code)}`;

export function checkToken(token, email, code) {
  const [expires, mac] = String(token).split(".");
  if (!(Number(expires) > Date.now())) return false;
  const given = Buffer.from(mac ?? "");
  const wanted = Buffer.from(sign(email, expires, code));
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

// shortcut: đếm trong bộ nhớ của từng máy chủ Vercel, chuyển sang Redis/KV nếu trang có nhiều người dùng.
const hits = new Map();
export function tooMany(key, max, ms) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, h] of hits) if (h.until < now) hits.delete(k);
  const hit = hits.get(key);
  if (!hit || hit.until < now) {
    hits.set(key, { count: 1, until: now + ms });
    return false;
  }
  return ++hit.count > max;
}
