import NextAuth from "next-auth";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import Google from "next-auth/providers/google";
import Nodemailer from "next-auth/providers/nodemailer";
import clientPromise from "@/lib/mongodb";

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: MongoDBAdapter(clientPromise),
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      allowDangerousEmailAccountLinking: true,
      authorization: {
        params: {
          prompt: "select_account",
        },
      },
    }),
    Nodemailer({
      server: {
        host: process.env.EMAIL_SERVER_HOST,
        port: Number(process.env.EMAIL_SERVER_PORT),
        secure: Number(process.env.EMAIL_SERVER_PORT) === 465,
        auth: {
          user: process.env.EMAIL_SERVER_USER,
          pass: process.env.EMAIL_SERVER_PASSWORD,
        },
        tls: { rejectUnauthorized: false },
      },
      from: process.env.EMAIL_FROM,
      async sendVerificationRequest({ identifier: to, url, provider }) {
        // Send email via Resend direct HTTP API using the environment variable directly
        const apiKey = process.env.EMAIL_SERVER_PASSWORD;
        console.log("DEBUG API KEY INFO: length =", apiKey?.length, "starts with 're_'?", apiKey?.startsWith("re_"));
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: provider.from,
            to,
            subject: "Sign in to ChatEra",
            html: `
              <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #E5E2D9; border-radius: 12px; background: #FAF9F5; color: #2D2A26;">
                <h2 style="color: #C1652F; margin-top: 0; font-size: 20px;">Welcome to ChatEra</h2>
                <p style="font-size: 15px; line-height: 1.5; color: #2D2A26;">Click the button below to log in securely to your premium AI workspace:</p>
                <div style="margin: 28px 0; text-align: center;">
                  <a href="${url}" style="background: #C1652F; color: #FFFFFF; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block; font-size: 15px;">Sign In to ChatEra</a>
                </div>
                <p style="font-size: 12px; color: #6B6862; border-top: 1px solid #E5E2D9; padding-top: 16px; margin-top: 24px;">
                  If you did not request this link, you can safely ignore this email.
                </p>
              </div>
            `,
            text: `Sign in to ChatEra:\n${url}\n\n`,
          }),
        });

        if (!response.ok) {
          const errText = await response.text();
          console.error("Resend API Error response:", errText);
          throw new Error(`Resend HTTPS API error: ${errText}`);
        }
      },
    }),
  ],
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
});
