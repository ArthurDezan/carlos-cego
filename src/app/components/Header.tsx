"use client";

import Link from 'next/link';
import styles from './Header.module.css';

export default function Header() {
  return (
    <header className={styles.header}>
      <nav className={styles.nav}>
        <h2 className={styles.logo}>Painel de Expedição</h2>
        
        <div className={styles.links}>
          <Link href="/" className={styles.navLink}>
            Dashboard (Central)
          </Link>
          <Link href="/movimentacoes" className={styles.navLink}>
            Operações (Entrada/Saída)
          </Link>
          <Link href="/estoque" className={styles.navLink}>
            Gerenciar Catálogo
          </Link>
          <Link href="/funcionario" className={styles.navLink}>
            Reportar Ruptura (Funcionário)
          </Link>
        </div>
      </nav>
    </header>
  );
}