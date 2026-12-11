import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: false,
  auth: process.env.SMTP_USER
    ? {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      }
    : undefined,
});

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  if (!process.env.SMTP_HOST) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("SMTP_HOST not configured. Skipping outbound email in development.");
    }
    return null;
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || "no-reply@gatherly.events",
      to,
      subject: subject.replace(/[\r\n]/g, ""),
      html,
    });
    return info;
  } catch (error) {
    console.warn("Failed to dispatch email:", error instanceof Error ? error.message : "Unknown error");
    return null;
  }
}

export async function sendTicketEmail({
  to,
  subject,
  html,
  pdfBuffer,
  reference,
}: {
  to: string;
  subject: string;
  html: string;
  pdfBuffer: Buffer;
  reference: string;
}) {
  if (!process.env.SMTP_HOST) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("SMTP_HOST not configured. Skipping ticket email in development.");
    }
    return null;
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject: subject.replace(/[\r\n]/g, ""),
      html,
      attachments: [
        {
          filename: `ticket-${reference}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    });

    return info;
  } catch (error) {
    console.warn("Failed to send ticket email:", error instanceof Error ? error.message : "Unknown error");
    return null;
  }
}
