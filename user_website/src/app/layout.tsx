import type { Metadata } from 'next';
import './globals.css';
import { LanguageProvider } from '@/features/shared/LanguageContext';
import { CartProvider } from '@/features/cart/CartContext';
import { AuthProvider } from '@/features/auth/AuthContext';
import { FloatingChat } from '@/features/shared/FloatingChat';

export const metadata: Metadata = {
  metadataBase: new URL('https://mextanimstore.com'),
  title: 'Mex Tanim Store | Premium Gaming Gadgets Shop',
  description: 'Mex Tanim Store - Authentic gaming mice, mechanical keyboards, fast chargers, finger sleeves and headsets.',
};

const CANONICAL_REDIRECT_SCRIPT = `(function(){try{var h=window.location.hostname;if(h==='mcx-tanim.web.app'||h==='mcx-tanim.firebaseapp.com'){window.location.replace('https://mextanimstore.com'+window.location.pathname+window.location.search+window.location.hash);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: CANONICAL_REDIRECT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased" suppressHydrationWarning>
        <LanguageProvider>
          <AuthProvider>
            <CartProvider>
              {children}
              <FloatingChat />
            </CartProvider>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
