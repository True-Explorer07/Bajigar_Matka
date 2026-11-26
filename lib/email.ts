import { Resend } from "resend";

export async function sendOtpEmail(email: string, otp: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    throw new Error("RESEND_API_KEY and EMAIL_FROM are required to send verification emails.");
  }
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to: email,
    subject: "Your BAJIGAR 007 verification code",
    text: `Your verification code is ${otp}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
  });
  if (error) throw new Error(`Email delivery failed: ${error.message}`);
}
