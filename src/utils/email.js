const nodemailer = require('nodemailer');

const sendResetEmail = async (email, resetLink) => {
  const transporter = nodemailer.createTransport({
    service: 'Gmail',
    auth: {
      user: 'williamsanchez199923@gmail.com',
      pass: 'jxgd ohbg rihi jyck',
    },
  });

  const mailOptions = {
    from: 'williamsanchez199923@gmail.com',
    to: email,
    subject: 'Recuperación de contraseña',
    html: `<p>Haz clic en el siguiente enlace para restablecer tu contraseña de la App Móvil TurismoCotacachi:</p><a href="${resetLink}">${resetLink}</a>`,
  };

  await transporter.sendMail(mailOptions);
};

module.exports = { sendResetEmail };