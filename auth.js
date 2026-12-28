// File: auth.js - xử lý Đăng nhập / Đăng ký bằng Email, Google và số điện thoại
import { auth } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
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
    msg.textContent = ERRORS[err.code] || (err.code ? "Lỗi: " + err.code : err.message);
  } finally {
    buttons.forEach((b) => (b.disabled = false));
  }
}

// Hàm gửi mail chạy trên Vercel, Live Server không có nên gọi sang trang đã deploy.
const API = location.hostname.endsWith(".vercel.app") ? "" : "https://spck-chuong-67.vercel.app";

async function api(name, body) {
  const res = await fetch(`${API}/api/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok) throw new Error(data?.error || "Không kết nối được máy chủ gửi mã.");
  return data;
}

// Màn nhập OTP dùng chung cho Email và SĐT: { send, confirm } là cách gửi và cách kiểm tra mã.
let otpStep = null;
async function startOtp(target, hint, step) {
  await step.send();
  otpStep = step;
  $("otp-target").textContent = target;
  $("otp-hint").textContent = hint;
  window.showOtp();
}

$("otp-form").onsubmit = (e) => {
  e.preventDefault();
  run(() => otpStep.confirm($("otp").value));
};
$("btn-otp-resend").onclick = () =>
  run(async () => {
    await otpStep.send();
    return "Đã gửi lại mã. Hãy dùng mã mới nhất.";
  });

// 1 + 2. ĐĂNG KÝ / ĐĂNG NHẬP BẰNG EMAIL & MẬT KHẨU
// Đăng ký: gửi mã tới email, nhập đúng mã rồi mới tạo tài khoản.
$("email-form").onsubmit = (e) => {
  e.preventDefault();
  const email = $("email").value.trim();
  const password = $("password").value;
  run(async () => {
    if (box.dataset.mode === "login") {
      await signInWithEmailAndPassword(auth, email, password);
      return;
    }
    let token;
    await startOtp(email, "Không thấy thì xem cả mục Spam.", {
      send: async () => {
        token = (await api("send-otp", { email })).token;
      },
      confirm: async (code) => {
        await api("verify-otp", { email, code, token });
        await createUserWithEmailAndPassword(auth, email, password);
      }
    });
  });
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
$("phone-form").onsubmit = (e) => {
  e.preventDefault();
  const phone = $("phone").value.replace(/[\s.-]/g, "").replace(/^0/, "+84");
  let confirmationResult;
  run(() =>
    startOtp(phone, "", {
      send: async () => {
        // reCAPTCHA chỉ dùng được một lần, nên mỗi lần gửi tạo một ô mới.
        const slot = document.createElement("div");
        $("recaptcha-container").replaceChildren(slot);
        confirmationResult = await signInWithPhoneNumber(auth, phone, new RecaptchaVerifier(auth, slot, { size: "invisible" }));
      },
      confirm: async (code) => {
        await confirmationResult.confirm(code);
      }
    })
  );
};

// 5. ĐĂNG XUẤT & TỰ ĐỔI NÚT TRÊN HEADER
$("btn-logout").onclick = () => signOut(auth);

if (auth) {
  auth.languageCode = "vi"; // SMS và cửa sổ Google bằng tiếng Việt
  onAuthStateChanged(auth, (user) => {
    $("guest-btns").hidden = Boolean(user);
    $("user-box").hidden = !user;
    $("user-name").textContent = user ? user.displayName || user.email || user.phoneNumber : "";
    if (user) {
      $("password").value = $("otp").value = "";
      window.closeAuth();
    }
  });
}
