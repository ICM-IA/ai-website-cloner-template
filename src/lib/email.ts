import { Resend } from 'resend';

const FROM = 'Lion GSC <noreply@liongsc.com>';

function getResend() {
  if (!process.env.RESEND_API_KEY) return null;
  return new Resend(process.env.RESEND_API_KEY);
}

export async function sendApprovalRequestEmail(params: {
  advisorEmail: string;
  advisorName: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  approveUrl: string;
  rejectUrl: string;
}) {
  const resend = getResend();
  if (!resend) return;
  await resend.emails.send({
    from: FROM,
    to: params.advisorEmail,
    subject: `Nuevo cliente solicita acceso — ${params.clientName}`,
    html: `
      <h2>Nueva solicitud de acceso</h2>
      <p><strong>${params.clientName}</strong> solicitó acceso al portal.</p>
      <ul>
        <li>Email: ${params.clientEmail}</li>
        <li>Teléfono: ${params.clientPhone}</li>
      </ul>
      <p>
        <a href="${params.approveUrl}" style="background:#C9922A;color:#fff;padding:10px 20px;text-decoration:none;border-radius:4px;">Aprobar acceso</a>
        &nbsp;&nbsp;
        <a href="${params.rejectUrl}" style="background:#333;color:#fff;padding:10px 20px;text-decoration:none;border-radius:4px;">Rechazar</a>
      </p>
    `,
  });
}

export async function sendWelcomeEmail(params: { clientEmail: string; clientName: string }) {
  const resend = getResend();
  if (!resend) return;
  await resend.emails.send({
    from: FROM,
    to: params.clientEmail,
    subject: '¡Bienvenido al Portal Lion GSC!',
    html: `
      <h2>¡Hola, ${params.clientName}!</h2>
      <p>Tu acceso al portal fue aprobado. Ya podés ingresar:</p>
      <p>
        <a href="${process.env.NEXTAUTH_URL}/login" style="background:#C9922A;color:#fff;padding:10px 20px;text-decoration:none;border-radius:4px;">Ingresar al portal</a>
      </p>
    `,
  });
}

export async function sendRejectionEmail(params: { clientEmail: string; clientName: string; advisorName: string; advisorPhone: string }) {
  const resend = getResend();
  if (!resend) return;
  await resend.emails.send({
    from: FROM,
    to: params.clientEmail,
    subject: 'Solicitud de acceso — Lion GSC',
    html: `
      <h2>Hola, ${params.clientName}</h2>
      <p>Tu solicitud de acceso fue procesada. Para más información contactá a tu asesor:</p>
      <p><strong>${params.advisorName}</strong> — ${params.advisorPhone}</p>
    `,
  });
}

export async function sendReferralRewardEmail(params: { clientEmail: string; clientName: string; referredName: string; reward: number }) {
  const resend = getResend();
  if (!resend) return;
  await resend.emails.send({
    from: FROM,
    to: params.clientEmail,
    subject: '¡Ganaste una recompensa por referido!',
    html: `
      <h2>¡Felicitaciones, ${params.clientName}!</h2>
      <p>Tu referido <strong>${params.referredName}</strong> cerró una operación.</p>
      <p>Ganaste <strong>USD ${params.reward}</strong>. Tu asesor te contactará para coordinar el pago.</p>
    `,
  });
}
