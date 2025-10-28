import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '1:1 미팅 스케줄러',
  description: '간편한 1:1 미팅 예약 시스템',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  )
}

