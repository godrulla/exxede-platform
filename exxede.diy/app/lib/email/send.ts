export const sendInvitationEmail = async ({ to, invitationId }: { to: string; invitationId: string }) => {
  const invitationLink = `${process.env.BASE_URL}/invitations/${invitationId}`;

  console.log(`Sending invitation to ${to} with link: ${invitationLink}`);

  /*
   * In a real application, you would use an email service to send the email.
   * For example, using Nodemailer and a service like SendGrid:
   */
  /*
   *const transporter = nodemailer.createTransport({
   *  host: process.env.EMAIL_SERVER_HOST,
   *  port: process.env.EMAIL_SERVER_PORT,
   *  auth: {
   *    user: process.env.EMAIL_SERVER_USER,
   *    pass: process.env.EMAIL_SERVER_PASSWORD,
   *  },
   *});
   *
   *await transporter.sendMail({
   *  from: process.env.EMAIL_FROM,
   *  to,
   *  subject: 'You have been invited to a project on Exxede',
   *  html: `You have been invited to a project. Click <a href="${invitationLink}">here</a> to accept.`,
   *});
   */

  return Promise.resolve();
};
