// File: auth.js - xử lý Đăng nhập / Đăng ký bằng Email, Google và số điện thoại
import { auth } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  GoogleAuthProvider,
  signInWithPopup,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

const $ = (id) => document.getElementById(id);
const box = $("auth-box");
const msg = $("msg");
msg.textContent = ""; // xóa lời nhắc "mở bằng Live Server" vì file này đã chạy được

const ERRORS = {
  "auth/invalid-credential": "Sai email hoặc mật khẩu.",
  "auth/wrong-password": "Sai email hoặc mật khẩu.",
  "auth/user-not-found": "Sai email hoặc mật khẩu.",
  "auth/email-already-in-use": "Email này đã có tài khoản. Hãy chuyển sang Đăng nhập.",
  "auth/invalid-email": "Email không đúng định dạng.",
  "auth/weak-password": "Mật khẩu cần ít nhất 6 ký tự.",
  "auth/too-many-requests": "Bạn thử quá nhiều lần. Đợi vài phút rồi thử lại.",
  "auth/network-request-failed": "Không kết nối được tới Firebase. Kiểm tra mạng rồi thử lại.",
  "auth/popup-closed-by-user": "Bạn đã đóng cửa sổ Google. Bấm lại để thử tiếp.",
  "auth/cancelled-popup-request": "Bạn đã đóng cửa sổ Google. Bấm lại để thử tiếp.",
  "auth/popup-blocked": "Trình duyệt đã chặn cửa sổ Google. Hãy cho phép pop-up rồi thử lại.",
  "auth/unauthorized-domain": "Tên miền này chưa được phép. Thêm nó ở Authentication > Settings > Authorized domains.",
  "auth/operation-not-allowed": "Cách đăng nhập này chưa bật ở Authentication > Sign-in method.",
  "auth/invalid-phone-number": "Số điện thoại không đúng. Ví dụ: 0912345678 hoặc +84912345678.",
  "auth/invalid-verification-code": "Mã OTP không đúng.",
  "auth/code-expired": "Mã OTP đã hết hạn. Hãy bấm Gửi mã OTP lại.",
  "auth/billing-not-enabled": "Gửi SMS thật cần gói Blaze. Hãy dùng số test đã khai báo trong Firebase."
};

// Chạy một thao tác Firebase: khóa nút khi đang chờ, báo lỗi dễ hiểu khi hỏng.
async function run(action) {
  if (!auth) {
    msg.textContent = "Chưa có key Firebase. Dán firebaseConfig vào file firebase-config.js rồi tải lại trang.";
    return;
  }
  const buttons = document.querySelectorAll("#auth-box button, #guest-btns button");
  buttons.forEach((b) => (b.disabled = true));
  msg.textContent = "Đang xử lý…";
  try {
    msg.textContent = (await action()) || "";
  } catch (err) {
    msg.textContent = ERRORS[err.code] || "Lỗi: " + (err.code || err.message);
  } finally {
    buttons.forEach((b) => (b.disabled = false));
  }
}

// Tài khoản Email/Mật khẩu chưa bấm link xác minh thì chưa được coi là đã đăng nhập.
const needsVerify = (user) => !user.emailVerified && user.providerData.every((p) => p.providerId === "password");

// 1 + 2. ĐĂNG KÝ / ĐĂNG NHẬP BẰNG EMAIL & MẬT KHẨU
$("email-form").onsubmit = async (e) => {
  e.preventDefault();
  const registering = box.dataset.mode === "register";
  const submit = registering ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
  let registered = false;
  await run(async () => {
    const { user } = await submit(auth, $("email").value.trim(), $("password").value);
    registered = registering;
    if (!needsVerify(user)) return;
    try {
      await sendEmailVerification(user);
    } catch (err) {
      if (err.code !== "auth/too-many-requests") throw err;
      return "Email chưa xác minh. Hãy mở link trong thư đã gửi trước đó (xem cả mục Spam).";
    } finally {
      await signOut(auth);
    }
    return `Đã gửi link xác minh tới ${user.email}. Mở email (xem cả mục Spam), bấm link rồi đăng nhập.`;
  });
  if (registered) $("btn-switch").click(); // đăng ký xong thì chuyển sang form Đăng nhập
};

// 3. ĐĂNG NHẬP BẰNG GOOGLE
const loginGoogle = () =>
  run(async () => {
    await signInWithPopup(auth, new GoogleAuthProvider());
  });
$("btn-google").onclick = loginGoogle;
$("btn-google-header").onclick = async () => {
  await loginGoogle();
  if (msg.textContent) $("btn-show-login").click(); // có lỗi thì mở khung để người dùng thấy
};

// 4. ĐĂNG NHẬP BẰNG SỐ ĐIỆN THOẠI (OTP)
let confirmationResult = null;
let recaptcha = null;

$("phone-form").onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    const phone = $("phone").value.replace(/[\s.-]/g, "").replace(/^0/, "+84");
    recaptcha ??= new RecaptchaVerifier(auth, "recaptcha-container", { size: "invisible" });
    try {
      confirmationResult = await signInWithPhoneNumber(auth, phone, recaptcha);
    } catch (err) {
      recaptcha.clear(); // reCAPTCHA chỉ dùng được một lần, lỗi thì phải tạo lại
      recaptcha = null;
      throw err;
    }
    $("otp-form").hidden = false;
    return "Đã gửi OTP! Hãy nhập mã xác nhận.";
  });
};

$("otp-form").onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    await confirmationResult.confirm($("otp").value.trim());
  });
};

// 5. ĐĂNG XUẤT & TỰ ĐỔI NÚT TRÊN HEADER
$("btn-logout").onclick = () => signOut(auth);

if (auth) {
  auth.languageCode = "vi"; // email xác minh và SMS bằng tiếng Việt
  onAuthStateChanged(auth, (current) => {
    const user = current && !needsVerify(current) ? current : null;
    $("guest-btns").hidden = Boolean(user);
    $("user-box").hidden = !user;
    $("user-name").textContent = user ? user.displayName || user.email || user.phoneNumber : "";
    if (user) {
      $("password").value = $("otp").value = "";
      $("otp-form").hidden = true;
      window.closeAuth();
    }
  });
}
