const nodemailer = require('nodemailer');

const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASS,
  MAIL_FROM,
  CINEMA_NAME = 'CinemaX',
  CINEMA_ADDRESS = '96A Đ. Trần Phú, P. Mộ Lao, Hà Đông, Hà Nội, Việt Nam',
} = process.env;

let transporter = null;
if (SMTP_HOST && SMTP_PORT && SMTP_USER && SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465, // 465: SSL, 587: TLS
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
}

const buildEmailHtml = (payload) => {
  const {
    userName,
    movieTitle,
    showDate,
    showTime,
    room,
    seats = [],
    combos = [],
    totalAmount = 0,
    bookingCode,
  } = payload;

  const seatsText = seats.join(', ');
  const combosText = combos.length
    ? combos.map((c) => `${c.name || 'Combo'} x${c.quantity || 1}`).join(', ')
    : 'Không';

  const totalText = Number(totalAmount || 0).toLocaleString('vi-VN') + ' đ';

  return `
    <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; color: #111; line-height: 1.6;">
      <h2 style="color:#e63946;">🎬 Xác nhận đặt vé thành công</h2>
      <p>Chào ${userName || 'bạn'},</p>
      <p>Bạn đã đặt vé thành công tại <strong>${CINEMA_NAME}</strong>.</p>

      <h3>Thông tin vé</h3>
      <table style="width:100%; border-collapse: collapse;">
        <tr><td style="padding:6px 0; width:140px;">Phim</td><td><strong>${movieTitle || '---'}</strong></td></tr>
        <tr><td style="padding:6px 0;">Suất chiếu</td><td>${showDate || '--/--/----'} • ${showTime || '--:--'}</td></tr>
        <tr><td style="padding:6px 0;">Phòng</td><td>${room || '---'}</td></tr>
        <tr><td style="padding:6px 0;">Ghế</td><td>${seatsText || '---'}</td></tr>
        <tr><td style="padding:6px 0;">Combo</td><td>${combosText}</td></tr>
        <tr><td style="padding:6px 0;">Tổng tiền</td><td><strong>${totalText}</strong></td></tr>
        <tr><td style="padding:6px 0;">Mã vé</td><td><strong>${bookingCode || ''}</strong></td></tr>
      </table>

      <p style="margin-top:12px;">Địa chỉ rạp: ${CINEMA_ADDRESS}</p>
      <p>Bạn có thể xem lại vé trong mục <strong>"Vé của tôi"</strong> trên ứng dụng.</p>
      <p>Trân trọng,<br/>${CINEMA_NAME}</p>
    </div>
  `;
};

async function sendBookingEmail(payload) {
  if (!transporter) {
    return { success: false, reason: 'missing-smtp-config' };
  }
  const { userEmail } = payload;
  if (!userEmail) {
    return { success: false, reason: 'missing-user-email' };
  }

  const html = buildEmailHtml(payload);
  const mailOptions = {
    from: MAIL_FROM || SMTP_USER,
    to: userEmail,
    subject: `Xác nhận đặt vé – ${payload.movieTitle || ''} (${payload.showDate || ''} ${payload.showTime || ''})`,
    html,
  };

  await transporter.sendMail(mailOptions);
  return { success: true };
}

module.exports = {
  sendBookingEmail,
};

