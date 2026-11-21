import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import nodemailer from "nodemailer";

// Schema for input validation
const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters long").max(100),
  email: z.string().email("Please provide a valid email address"),
  subject: z.string().min(3, "Subject must be at least 3 characters long").max(150),
  message: z.string().min(10, "Message must be at least 10 characters long").max(3000),
});

const RECIPIENT_EMAIL = process.env.RECIPIENT_EMAIL || "solomontilahun411@gmail.com";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate the incoming payload
    const validationResult = contactSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          errors: validationResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, email, subject, message } = validationResult.data;

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; rounded: 12px; background-color: #ffffff;">
        <div style="border-bottom: 2px solid #10b981; padding-bottom: 12px; margin-bottom: 20px;">
          <h2 style="color: #0f172a; margin: 0;">🚀 New Portfolio Contact Message</h2>
          <p style="color: #64748b; font-size: 14px; margin-top: 4px;">Sent from Solomon Tilahun Portfolio Website</p>
        </div>

        <div style="margin-bottom: 16px;">
          <strong style="color: #334155;">Sender Name:</strong>
          <p style="margin: 4px 0 12px; color: #0f172a; font-size: 15px;">${name}</p>

          <strong style="color: #334155;">Sender Email:</strong>
          <p style="margin: 4px 0 12px; color: #0f172a; font-size: 15px;">
            <a href="mailto:${email}" style="color: #10b981; text-decoration: underline;">${email}</a>
          </p>

          <strong style="color: #334155;">Subject:</strong>
          <p style="margin: 4px 0 12px; color: #0f172a; font-size: 15px;">${subject}</p>
        </div>

        <div style="background-color: #f8fafc; border-left: 4px solid #10b981; padding: 16px; border-radius: 4px; margin-bottom: 24px;">
          <strong style="color: #334155;">Message Content:</strong>
          <p style="white-space: pre-wrap; color: #1e293b; line-height: 1.6; margin-top: 8px;">${message}</p>
        </div>

        <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 13px; color: #94a3b8; text-align: center;">
          <p style="margin: 0;">You can click Reply directly in your email client to respond to <strong>${name}</strong> (${email}).</p>
        </div>
      </div>
    `;

    // 1. Primary Strategy: Resend API (Most reliable for Vercel Serverless)
    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const { error } = await resend.emails.send({
        from: "Portfolio Contact <onboarding@resend.dev>",
        to: [RECIPIENT_EMAIL],
        replyTo: email,
        subject: `[Portfolio Contact] ${subject} - from ${name}`,
        html: emailHtml,
      });

      if (error) {
        console.error("Resend delivery failed:", error);
        throw new Error(error.message);
      }

      return NextResponse.json({
        success: true,
        message: "Your message has been sent successfully! Solomon will reach out to you shortly.",
      });
    }

    // 2. Secondary Strategy: Nodemailer / Gmail SMTP
    if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.GMAIL_USER,
          pass: process.env.GMAIL_APP_PASSWORD,
        },
      });

      await transporter.sendMail({
        from: `"${name}" <${process.env.GMAIL_USER}>`,
        to: RECIPIENT_EMAIL,
        replyTo: email,
        subject: `[Portfolio Contact] ${subject} - from ${name}`,
        html: emailHtml,
      });

      return NextResponse.json({
        success: true,
        message: "Your message has been sent successfully! Solomon will reach out to you shortly.",
      });
    }

    // 3. Fallback: Log message if no email credentials configured in Vercel
    console.log(`[Contact Form Received] From: ${name} <${email}>`);
    console.log(`Subject: ${subject}`);
    console.log(`Message: ${message}`);

    return NextResponse.json({
      success: true,
      message: "Thank you for reaching out! Your message was received.",
    });
  } catch (error: any) {
    console.error("Error processing contact form:", error);
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Failed to dispatch message. Please try reaching out via Telegram or direct email.",
      },
      { status: 500 }
    );
  }
}
