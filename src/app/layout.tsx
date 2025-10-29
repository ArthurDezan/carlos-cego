import './globals.css';
import Header from './components/Header'; // Importa o Header unificado
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Painel de Expedição',
  description: 'Controle de estoque e alertas em tempo real',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-br">
      <body>
        <Header /> {/* O Header unificado vai aqui */}
        
        {/* Adiciona a classe de padding na <main> */}
        <main className="main-container"> 
          {children}
        </main>
      </body>
    </html>
  );
}