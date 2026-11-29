export const metadata = {
  title: 'Negara Simulator',
  description: 'Game simulator membangun negara'
}

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body style={{ margin: 0, fontFamily: 'sans-serif' }}>{children}</body>
    </html>
  )
}
