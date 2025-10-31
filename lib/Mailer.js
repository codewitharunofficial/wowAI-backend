import nodemailer from "nodemailer";
import "dotenv/config";

export const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    auth: {
        user: process.env.EMAIL,
        pass: process.env.EMAIL_PASSWORD,
    },
});


export async function sendOtpMail(email, otp) {
    const mailOptions = {
        from: `"WoW AI Studio" <${process.env.EMAIL}>`,
        to: email,
        subject: "OTP for WoWAI Studio Authentication",
        html: `
      <h2>WoW AI Studio Login</h2>
      <p>Your OTP code is:</p>
      <h1 style="color:#2563eb;">${otp}</h1>
      <p>This code will expire in <b>5 minutes</b>.</p>
    `,

    };

    await transporter.sendMail(mailOptions);
}