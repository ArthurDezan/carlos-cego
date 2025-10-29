"use client";

import React, { useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { ItemEstoque, Alerta, Movimentacao } from '../libs/types';
import styles from './Movimentacoes.module.css';

export default function MovimentacoesPage() {
  const [estoque, setEstoque] = useLocalStorage<ItemEstoque[]>('estoque', []);
  const [alertas, setAlertas] = useLocalStorage<Alerta[]>('alertas', []);
  const [movimentacoes, setMovimentacoes] = useLocalStorage<Movimentacao[]
>('movimentacoes', []);

  // --- MUDANÇA DE UX (Melhoria) ---
  // Começa com o primeiro item do estoque ou vazio
  const [produtoId, setProdutoId] = useState<string>(estoque[0]?.id.toString() || '');
  const [quantidade, setQuantidade] = useState<number>(1);
  const [tipoMov, setTipoMov] = useState<'Entrada' | 'Saida'>('Saida');

  const handleMovimentacao = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    const idNum = parseInt(produtoId);
    if (isNaN(idNum) || quantidade <= 0) {
      alert('Por favor, selecione um produto e uma quantidade positiva.');
      return;
    }

    const itemIndex = estoque.findIndex(item => item.id === idNum);
    if (itemIndex === -1) {
      alert('Produto não encontrado no estoque.');
      return;
    }

    const item = estoque[itemIndex];
    let novaQtd: number;
    let novaMensagem = '';

    // Lógica de ENTRADA (Compra de fornecedor)
    if (tipoMov === 'Entrada') {
      novaQtd = item.qtd + quantidade;
      novaMensagem = 'Estoque reabastecido.';
      
      // --- CORREÇÃO DE LÓGICA (NÃO MUDA STATUS, REMOVE ALERTA) ---
      // Auto-resolve (remove) alertas de *Sistema* para este produto,
      // já que a entrada de estoque resolve o problema.
      const alertasAtualizados: Alerta[] = alertas.filter(alerta => 
        !(alerta.produtoId === item.id && alerta.tipo === 'Sistema')
      );
      setAlertas(alertasAtualizados);
    } 
    // Lógica de SAÍDA (Pedido de cliente)
    else {
      if (item.qtd < quantidade) {
        alert(`Erro: Estoque insuficiente! Disponível: ${item.qtd}, Pedido: ${quantidade}`);
        return; // Bloqueia a saída
      }
      
      novaQtd = item.qtd - quantidade;
      novaMensagem = 'Pedido de cliente processado.';

      // LÓGICA DE ALERTA AUTOMÁTICO (só dispara se cruzou o limite)
      if (novaQtd === 0 && item.qtd > 0) { // Só se acabou de zerar
        criarAlertaAutomatico(item, 'Estoque ZERADO (Ruptura Total).');
      } else if (novaQtd < item.minStock && item.qtd >= item.minStock) { // Só se acabou de cruzar o mínimo
        criarAlertaAutomatico(item, `Estoque abaixo do mínimo (${novaQtd} / ${item.minStock}).`);
      }
    }

    // 1. Atualiza o estoque
    const novoEstoque: ItemEstoque[] = [...estoque];
    novoEstoque[itemIndex] = { ...item, qtd: novaQtd };
    setEstoque(novoEstoque);

    // 2. Cria o registro da movimentação
    const novaMov: Movimentacao = {
      id: Date.now(),
      data: new Date().toLocaleString('pt-BR'),
      tipo: tipoMov,
      produtoId: item.id,
      produtoNome: item.nome,
      quantidade: quantidade,
    };
    setMovimentacoes(prevMovs => [novaMov, ...prevMovs]); 

    alert(`Movimentação (${tipoMov}) de ${quantidade}x ${item.nome} registrada!`);
    
    // Limpa os campos
    setQuantidade(1);
    // Não limpa o produtoId, pois o operador pode querer registrar
    // múltiplas movimentações do mesmo item.
  };

  // Função auxiliar para criar alertas automáticos
  const criarAlertaAutomatico = (item: ItemEstoque, mensagem: string) => {
    
    // --- CORREÇÃO DE LÓGICA (Remove verificação de 'status') ---
    // Verifica se já existe um alerta de sistema ativo para este item
    const existeAlerta = alertas.some(a =>
      a.produtoId === item.id &&
      a.tipo === 'Sistema'
    );

    if (!existeAlerta) {
      // --- CORREÇÃO DE LÓGICA (Remove 'status' do novo alerta) ---
      const novoAlerta: Alerta = {
        id: Date.now() + 1, // +1 para evitar colisão de ID com a movimentação
        produtoId: item.id,
        produto: item.nome,
        data: new Date().toLocaleString('pt-BR'),
        tipo: 'Sistema',
        mensagem: mensagem,
      };
      setAlertas(prevAlertas => [novoAlerta, ...prevAlertas]);
    }
  };


  return (
    <div className={styles.container}>
      <h1>Gerenciamento de Estoque (Entradas e Saídas)</h1>

      <form onSubmit={handleMovimentacao} className={styles.form}>
        <h2>Registrar Movimentação</h2>
        
        <label htmlFor="tipo">Tipo de Movimentação:</label>
        <select 
          id="tipo" 
          value={tipoMov} 
          onChange={(e) => setTipoMov(e.target.value as 'Entrada' | 'Saida')}
        >
          <option value="Saida">Saída (Pedido de Cliente)</option>
          <option value="Entrada">Entrada (Compra de Fornecedor)</option>
        </select>

        {/* --- MELHORIA DE UX (Input -> Select) --- */}
        <label htmlFor="produtoId">Produto:</label>
        <select 
          id="produtoId"
          value={produtoId}
          onChange={(e) => setProdutoId(e.target.value)}
          required
        >
          <option value="" disabled>Selecione um produto</option>
          {estoque.map(item => (
            <option key={item.id} value={item.id}>
              {item.nome} (Atual: {item.qtd})
            </option>
          ))}
        </select>

        <label htmlFor="quantidade">Quantidade:</label>
        <input 
          type="number"
          id="quantidade"
          min="1"
          value={quantidade}
          onChange={(e) => setQuantidade(parseInt(e.target.value) || 1)}
          required
        />

        <button type="submit">Registrar {tipoMov}</button>
      </form>

      {/* O Histórico de Movimentações (Tabela) permanece igual */}
      <div className={styles.historico}>
        <h2>Histórico de Movimentações Recentes</h2>
        <table className={styles.tabelaMov}>
          <thead>
            <tr>
              <th>Data</th>
              <th>Tipo</th>
              <th>Produto</th>
              <th>Quantidade</th>
            </tr>
          </thead>
          <tbody>
            {movimentacoes.slice(0, 10).map(mov => ( // Mostra apenas as 10 últimas
              <tr key={mov.id} className={mov.tipo === 'Entrada' ? styles.entrada : styles.saida}>
                <td>{mov.data}</td>
                <td>{mov.tipo}</td>
                <td>{mov.produtoNome} (ID: {mov.produtoId})</td>
                <td>{mov.quantidade}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}