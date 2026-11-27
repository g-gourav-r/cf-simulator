import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Build the Classroom',
  description:
    'An interactive volunteer orientation simulation exploring classroom funding.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col overflow-x-hidden bg-[#FBF9F5] text-stone-900 font-sans selection:bg-stone-200 selection:text-stone-900">
        {children}
      </body>
    </html>
  );
}
