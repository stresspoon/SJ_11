import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(request: NextRequest) {
  try {
    const { customerEmail, adminEmail, projectTitle, slotStart, slotEnd } = await request.json();

    // 이메일 전송 설정
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: Number(process.env.EMAIL_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const startDate = new Date(slotStart);
    const endDate = new Date(slotEnd);
    const dateStr = startDate.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    });
    const timeStr = `${startDate.toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
    })} - ${endDate.toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;

    // 고객에게 보내는 이메일
    const customerMailOptions = {
      from: process.env.EMAIL_FROM,
      to: customerEmail,
      subject: `[예약 확인] ${projectTitle} - 미팅이 예약되었습니다`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4F46E5;">미팅 예약이 완료되었습니다</h2>
          <p>안녕하세요,</p>
          <p><strong>${projectTitle}</strong> 미팅이 성공적으로 예약되었습니다.</p>
          
          <div style="background-color: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #1F2937;">예약 정보</h3>
            <p style="margin: 10px 0;"><strong>날짜:</strong> ${dateStr}</p>
            <p style="margin: 10px 0;"><strong>시간:</strong> ${timeStr}</p>
            <p style="margin: 10px 0;"><strong>담당자:</strong> ${adminEmail}</p>
          </div>
          
          <p style="color: #6B7280;">미팅 시간에 참석해주시기 바랍니다.</p>
          <p style="color: #6B7280;">문의사항이 있으시면 ${adminEmail}로 연락주세요.</p>
          
          <hr style="border: none; border-top: 1px solid #E5E7EB; margin: 30px 0;">
          <p style="color: #9CA3AF; font-size: 12px;">이 메일은 1:1 미팅 스케줄러에서 자동으로 발송되었습니다.</p>
        </div>
      `,
    };

    // 관리자에게 보내는 이메일
    const adminMailOptions = {
      from: process.env.EMAIL_FROM,
      to: adminEmail,
      subject: `[새 예약] ${projectTitle} - ${customerEmail}님이 예약했습니다`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4F46E5;">새로운 미팅 예약 알림</h2>
          <p>안녕하세요,</p>
          <p><strong>${customerEmail}</strong>님이 미팅을 예약했습니다.</p>
          
          <div style="background-color: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #1F2937;">예약 정보</h3>
            <p style="margin: 10px 0;"><strong>프로젝트:</strong> ${projectTitle}</p>
            <p style="margin: 10px 0;"><strong>날짜:</strong> ${dateStr}</p>
            <p style="margin: 10px 0;"><strong>시간:</strong> ${timeStr}</p>
            <p style="margin: 10px 0;"><strong>고객:</strong> ${customerEmail}</p>
          </div>
          
          <p style="color: #6B7280;">관리자 페이지에서 자세한 내용을 확인할 수 있습니다.</p>
          
          <hr style="border: none; border-top: 1px solid #E5E7EB; margin: 30px 0;">
          <p style="color: #9CA3AF; font-size: 12px;">이 메일은 1:1 미팅 스케줄러에서 자동으로 발송되었습니다.</p>
        </div>
      `,
    };

    // 이메일 발송
    await Promise.all([
      transporter.sendMail(customerMailOptions),
      transporter.sendMail(adminMailOptions),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('이메일 발송 실패:', error);
    return NextResponse.json(
      { success: false, error: '이메일 발송에 실패했습니다.' },
      { status: 500 }
    );
  }
}

