// Chạy: npm test (không gửi email thật)
import test from "node:test";
import assert from "node:assert/strict";
import nodemailer from "nodemailer";

process.env.GMAIL_USER = "sender@example.com";
process.env.GMAIL_APP_PASSWORD = "test-only";
let mail;
let failure;
nodemailer.createTransport = () => ({
  sendMail: async (m) => {
    if (failure) throw failure;
    mail = m;
  },
});
const { default: send } = await import("../api/send-otp.js");
const { default: verify } = await import("../api/verify-otp.js");
const { makeToken } = await import("../api/_otp.js");

let ip = 0;
async function call(handler, body, { origin = "http://localhost:5500", method = "POST" } = {}) {
  const out = { headers: {} };
  const res = {
    status: (s) => ((out.status = s), res),
    json: (b) => ((out.body = b), res),
    end: () => res,
    setHeader: (k, v) => (out.headers[k] = v),
  };
  await handler({ method, body, headers: { origin, "x-real-ip": String(++ip) } }, res);
  return out;
}

test("đúng mã thì qua, sai mã / sai email / hết hạn thì không", async () => {
  const sent = await call(send, { email: "An@Example.com" });
  assert.equal(sent.status, 200);
  assert.equal(mail.to.address, "an@example.com");
  const code = mail.text.match(/\d{6}/)[0];
  const { token } = sent.body;
  assert.ok(!token.includes(code));
  const wrong = code === "000000" ? "111111" : "000000";
  assert.equal((await call(verify, { email: "an@example.com", code: wrong, token })).status, 400);
  assert.equal((await call(verify, { email: "khac@example.com", code, token })).status, 400);
  assert.equal((await call(verify, { email: "an@example.com", code, token })).status, 200);
  const old = makeToken("cu@example.com", Date.now() - 1, code);
  assert.equal((await call(verify, { email: "cu@example.com", code, token: old })).status, 400);
});

test("giới hạn số lần gửi và số lần nhập", async () => {
  assert.equal((await call(send, { email: "b@example.com" })).status, 200);
  assert.equal((await call(send, { email: "b@example.com" })).status, 429);
  const token = makeToken("c@example.com", Date.now() + 60000, "123456");
  for (let i = 0; i < 5; i++) await call(verify, { email: "c@example.com", code: "000000", token });
  assert.equal((await call(verify, { email: "c@example.com", code: "123456", token })).status, 429);
});

test("chặn trang lạ, email lạ và báo đúng lỗi Gmail", async () => {
  assert.equal((await call(send, { email: "d@example.com" }, { origin: "https://evil.example" })).status, 403);
  assert.equal((await call(send, {}, { method: "OPTIONS" })).status, 204);
  for (const email of ["", "abc", "a@b.com,c@d.com", "x <a@b.com>"]) assert.equal((await call(send, { email })).status, 400);
  failure = Object.assign(new Error("bad"), { code: "EAUTH" });
  const res = await call(send, { email: "e@example.com" });
  assert.equal(res.status, 502);
  assert.match(res.body.error, /mật khẩu ứng dụng/);
});
