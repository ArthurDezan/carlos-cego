"use client";

import React, { useState } from 'react';
import { useLocalStorage } from './hooks/useLocalStorage';
import styles from './Dashboard.module.css';
// Importa TODOS os tipos que vamos usar
import type { Alerta, ItemEstoque, Movimentacao, Pedido } from './libs/types'; 

// Importa o Chart.js
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
  ArcElement 
} from 'chart.js';
// Bar (para os 2 gráficos de barra) e Doughnut (para o de pizza)
import { Bar, Doughnut } from 'react-chartjs-2'; 

// Registra os componentes do Chart.js
ChartJS.register(
  CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
  ArcElement
);

// --- Componente AlertaCard (Atualizado com Ações Inteligentes) ---
interface AlertaCardProps {
  alerta: Alerta;
  onAcao: (alerta: Alerta) => void; // Função de Ação Genérica
}

function AlertaCard({ alerta, onAcao }: AlertaCardProps) {
  
  const isSistema = alerta.tipo === 'Sistema';
  const cardClass = isSistema ? styles.cardSistema : styles.cardManual;
  
  // O texto do botão muda conforme o tipo de alerta
  const textoBotao = isSistema ? "Gerar Pedido de Reposição" : "Confirmar Verificação";
  const buttonClass = isSistema ? styles.acaoButtonSistema : styles.acaoButtonManual;

  return (
    <div className={`${styles.alertaCard} ${cardClass}`}>
      <h3>{alerta.produto} (ID: {alerta.produtoId || 'N/A'})</h3>
      <p className={styles.tipoAlerta}>Tipo: {alerta.tipo}</p>
      <p><strong>Mensagem:</strong> {alerta.mensagem}</p>
      <p>Data: {alerta.data}</p>
      
      <div className={styles.acoes}>
        <button className={`${styles.acaoButton} ${buttonClass}`} onClick={() => onAcao(alerta)}>
          {textoBotao}
        </button>
      </div>
    </div>
  );
}

// --- Componente Modal de Reposição (NOVO) ---
interface ModalReposicaoProps {
  alerta: Alerta;
  onClose: () => void;
  onConfirm: (produtoId: number, produtoNome: string, quantidade: number) => void;
}

function ModalReposicao({ alerta, onClose, onConfirm }: ModalReposicaoProps) {
  const [quantidade, setQuantidade] = useState(1); // Qtd mínima para pedir

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quantidade <= 0) {
      alert("Por favor, insira uma quantidade válida.");
      return;
    }
    onConfirm(alerta.produtoId, alerta.produto, quantidade);
  };

  return (
    // O "Backdrop" escuro
    <div className={styles.modalBackdrop} onClick={onClose}>
      {/* O Conteúdo do Modal */}
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <h3>Pedido de Reposição</h3>
        <p>Você está criando um pedido de reposição para: <strong>{alerta.produto}</strong>.</p>
        <p>Mensagem original: <em>"{alerta.mensagem}"</em></p>
        
        <form onSubmit={handleSubmit}>
          <label htmlFor="quantidade">Quantas unidades deseja encomendar?</label>
          <input
            type="number"
            id="quantidade"
            value={quantidade}
            onChange={(e) => setQuantidade(Number(e.target.value))}
            min="1"
            autoFocus // Foca no input automaticamente
          />
          <div className={styles.modalBotoes}>
            <button type="button" onClick={onClose} className={styles.btnCancelar}>Cancelar</button>
            <button type="submit" className={styles.btnConfirmar}>Confirmar Pedido</button>
          </div>
        </form>
      </div>
    </div>
  );
}


// --- Componente Principal (DashboardPage) ---

export default function DashboardPage() {
  const [alertas, setAlertas] = useLocalStorage<Alerta[]>('alertas', []);
  const [estoque] = useLocalStorage<ItemEstoque[]>('estoque', []); 
  const [movimentacoes] = useLocalStorage<Movimentacao[]>('movimentacoes', []);
  const [pedidos, setPedidos] = useLocalStorage<Pedido[]>('pedidos', []); // NOVO

  // NOVO: Estado para controlar o Modal
  const [modalAlerta, setModalAlerta] = useState<Alerta | null>(null);

  // --- Lógica de Ação (Abre o Modal ou Resolve direto) ---
  const handleAcao = (alerta: Alerta) => {
    if (alerta.tipo === 'Sistema') {
      // Abre o Modal de Reposição
      setModalAlerta(alerta);
    } else {
      // Resolve direto o Alerta Manual (Problema de processo)
      if (window.confirm('Confirmar que o problema de localização deste item foi verificado e resolvido?')) {
        setAlertas(alertas.filter(a => a.id !== alerta.id));
      }
    }
  };

  // --- NOVO: Lógica de Confirmação do Modal ---
  const handleConfirmarReposicao = (produtoId: number, produtoNome: string, quantidade: number) => {
    // 1. Cria o novo pedido
    const novoPedido: Pedido = {
      id: Date.now(),
      data: new Date().toLocaleString('pt-BR'),
      produtoId: produtoId,
      produtoNome: produtoNome,
      quantidadePedida: quantidade,
      status: 'Encomendado',
    };
    setPedidos(prevPedidos => [novoPedido, ...prevPedidos]);

    // 2. Remove o alerta de problema ativo
    if (modalAlerta) {
      setAlertas(alertas.filter(a => a.id !== modalAlerta.id));
    }
    
    // 3. Fecha o modal
    setModalAlerta(null);
    alert(`Pedido de ${quantidade}x ${produtoNome} gerado com sucesso!`);
  };


  // --- Lógica dos Gráficos ---

  // GRÁFICO 1: Níveis de Estoque (Barras)
  const chartEstoqueOptions = {
    responsive: true,
    plugins: {
      legend: { position: 'top' as const },
      title: { display: true, text: 'Níveis de Estoque Atuais vs. Mínimo' },
    },
  };
  const chartEstoqueData = {
    labels: estoque.map(item => item.nome),
    datasets: [
      {
        label: 'Qtd. Atual',
        data: estoque.map(item => item.qtd),
        backgroundColor: estoque.map(item => {
          if (item.qtd === 0) return '#e53935'; 
          if (item.qtd < item.minStock) return '#fdd835';
          return '#43a047'; 
        }),
      },
      { label: 'Qtd. Mínima', data: estoque.map(item => item.minStock), backgroundColor: 'rgba(54, 162, 235, 0.5)' },
    ],
  };
  
  // GRÁFICO 2: Origem dos Problemas (Pizza)
  const alertasSistema = alertas.filter(a => a.tipo === 'Sistema').length;
  const alertasManuais = alertas.filter(a => a.tipo === 'Manual').length;
  const chartTipoOptions = {
    responsive: true,
    plugins: {
      legend: { position: 'top' as const },
      title: { display: true, text: 'Origem dos Problemas Ativos' },
    },
  };
  const chartTipoData = {
    labels: ['Problemas de Sistema (Estoque)', 'Problemas Manuais (Processo)'],
    datasets: [{
      data: [alertasSistema, alertasManuais],
      backgroundColor: ['rgba(255, 99, 132, 0.8)', 'rgba(255, 206, 86, 0.8)'],
    }],
  };

  // GRÁFICO 3 (NOVO): Top 5 Produtos Problemáticos (Barras Horizontais)
  const problemasPorProduto = alertas.reduce((acc, alerta) => {
    const nome = alerta.produto;
    acc[nome] = (acc[nome] || 0) + 1;
    return acc;
  }, {} as { [key: string]: number });

  // Ordena e pega o Top 5
  const top5Problemas = Object.entries(problemasPorProduto)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  const chartTopProblemasOptions = {
    indexAxis: 'y' as const, // <-- Isso torna o gráfico horizontal
    responsive: true,
    plugins: {
      legend: { display: false }, // Não precisa de legenda aqui
      title: { display: true, text: 'Top 5 Produtos com Mais Alertas' },
    },
  };
  const chartTopProblemasData = {
    labels: top5Problemas.map(([nome]) => nome), // Nomes no eixo Y
    datasets: [{
      label: 'Nº de Alertas',
      data: top5Problemas.map(([, total]) => total),
      backgroundColor: 'rgba(153, 102, 255, 0.8)', // Roxo
    }],
  };

  
  return (
    <div className={styles.container}>
      {/* RENDERIZA O MODAL (se modalAlerta não for nulo) */}
      {modalAlerta && (
        <ModalReposicao 
          alerta={modalAlerta}
          onClose={() => setModalAlerta(null)}
          onConfirm={handleConfirmarReposicao}
        />
      )}

      <h1>Central de Comando da Expedição</h1>
      
      {/* Container dos Gráficos (Agora com 3) */}
      <section className={styles.secaoGraficosGrid}>
        <div className={styles.graficoContainer}>
          <Bar options={chartEstoqueOptions} data={chartEstoqueData} />
        </div>
        
        {/* Container para os 2 gráficos menores */}
        <div className={styles.gridGraficosMenores}>
          <div className={styles.graficoContainerMenor}>
            {alertas.length > 0 ? (
              <Doughnut options={chartTipoOptions} data={chartTipoData} />
            ) : (
              <div className={styles.graficoVazio}>
                <h3>Origem dos Problemas</h3>
                <p>Nenhum problema ativo!</p>
              </div>
            )}
          </div>
          <div className={styles.graficoContainerMenor}>
            {alertas.length > 0 ? (
              <Bar options={chartTopProblemasOptions} data={chartTopProblemasData} />
            ) : (
              <div className={styles.graficoVazio}>
                <h3>Produtos Problemáticos</h3>
                <p>Nenhum alerta para analisar.</p>
              </div>
            )}
          </div>
        </div>
      </section>
      
      {/* Container Principal (Alertas e Histórico) */}
      <div className={styles.mainGrid}>
        <section className={styles.secaoAlertas}>
          <h2>🔥 Problemas Ativos ({alertas.length})</h2>
          {alertas.length > 0 ? (
            <div className={styles.gridAlertas}>
              {alertas.map(alerta => (
                <AlertaCard 
                  key={alerta.id} 
                  alerta={alerta} 
                  onAcao={handleAcao} // Passa a nova função
                />
              ))}
            </div>
          ) : (
            <p className={styles.semAlertas}>Nenhum problema ativo. Tudo em ordem!</p>
          )}
        </section>

        {/* Feed de Operações (Histórico) */}
        <section className={styles.secaoHistorico}>
          <h2>Feed de Operações</h2>
          <ul className={styles.listaHistorico}>
            {movimentacoes.length === 0 && <li className={styles.itemHistorico}>Nenhuma movimentação.</li>}
            {movimentacoes.slice(0, 7).map(mov => (
              <li key={`mov-${mov.id}`} className={styles.itemHistorico}>
                <span className={mov.tipo === 'Entrada' ? styles.tipoEntrada : styles.tipoSaida}>
                  {mov.tipo}
                </span>
                <div>
                  <strong>{mov.quantidade}x {mov.produtoNome}</strong>
                  <small>{mov.data}</small>
                </div>
              </li>
            ))}
          </ul>
          {/* NOVO: Feed de Pedidos */}
          <h3 className={styles.h3Historico}>Pedidos Recentes</h3>
          <ul className={styles.listaHistorico}>
            {pedidos.length === 0 && <li className={styles.itemHistorico}>Nenhum pedido recente.</li>}
            {pedidos.filter(p => p.status === 'Encomendado').slice(0, 5).map(pedido => (
              <li key={`ped-${pedido.id}`} className={styles.itemHistorico}>
                <span className={styles.tipoPedido}>PEDIDO</span>
                <div>
                  <strong>{pedido.quantidadePedida}x {pedido.produtoNome}</strong>
                  <small>{pedido.data}</small>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}