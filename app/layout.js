import { Nunito } from 'next/font/google';
import './globals.css';

const nunito = Nunito({
  weight: ['400', '700', '900'],
  subsets: ['latin'],
  variable: '--font-nunito',
  display: 'swap',
});

export const metadata = {
  title: '💖 ぷよぷよ',
  description: 'モダンでかわいいぷよぷよ対戦ゲーム',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ja" className={nunito.variable}>
      <body>{children}</body>
    </html>
  );
}
