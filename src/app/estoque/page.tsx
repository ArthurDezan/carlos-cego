"use client";

import React, { useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import styles from './Estoque.module.css';
import type { ItemEstoque } from '../libs/types';

// Dados iniciais ATUALIZADOS com 'minStock'
const ESTOQUE_INICIAL: ItemEstoque[] = [
  { id: 101, nome: 'SKU 12345-B', qtd: 50, minStock: 10 },
  { id: 102, nome: 'Parafuso Sextavado M8', qtd: 1200, minStock: 500 },
  { id: 103, nome: 'Caixa de Papelão Média', qtd: 300, minStock: 50 },
  { id: 104, nome: 'Fita Adesiva Larga', qtd: 80, minStock: 20 },
  { id: 105, nome: 'Luva de Proteção (Par)', qtd: 0, minStock: 10 },
];

// --- NOVO: Componente do Formulário ---
interface FormProdutoProps {
  produto: ItemEstoque | null; // Null para 'Adicionar', objeto para 'Editar'
  onSave: (produto: ItemEstoque) => void;
  onCancel: () => void;
}

function FormularioProduto({ produto, onSave, onCancel }: FormProdutoProps) {
  // Estado local do formulário, inicializado com o produto em edição ou vazio
  const [nome, setNome] = useState(produto?.nome || '');
  const [qtd, setQtd] = useState(produto?.qtd || 0);
  const [minStock, setMinStock] = useState(produto?.minStock || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome || minStock < 0 || qtd < 0) {
      alert('Por favor, preencha todos os campos corretamente.');
      return;
    }
    
    onSave({
      id: produto?.id || Date.now(), // ID existente ou novo ID
      nome,
      qtd,
      minStock,
    });
  };

  return (
    <form onSubmit={handleSubmit} className={styles.formProduto}>
      <h3>{produto ? 'Editar Produto' : 'Adicionar Novo Produto'}</h3>
      <label>Nome do Produto:</label>
      <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} required />
      
      <label>Qtd. Inicial (para novo) / Atual (para editar):</label>
      <input type="number" min="0" value={qtd} onChange={(e) => setQtd(Number(e.target.value))} required />

      <label>Estoque Mínimo (para alertas):</label>
      <input type="number" min="0" value={minStock} onChange={(e) => setMinStock(Number(e.target.value))} required />

      <div className={styles.formBotoes}>
        <button type="submit">Salvar Produto</button>
        <button type="button" onClick={onCancel} className={styles.btnCancelar}>Cancelar</button>
      </div>
    </form>
  );
}

// --- Componente Principal da Página ---
export default function EstoquePage() {
  const [estoque, setEstoque] = useLocalStorage<ItemEstoque[]>('estoque', ESTOQUE_INICIAL);
  const [filtro, setFiltro] = useState<string>('');
  
  // NOVO: Estado para controlar o formulário (Adicionar/Editar)
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [produtoEmEdicao, setProdutoEmEdicao] = useState<ItemEstoque | null>(null);

  // Lógica de filtro
  const itensFiltrados = estoque.filter(item =>
    item.nome.toLowerCase().includes(filtro.toLowerCase())
  );

  // NOVO: Lógica de Salvar (Adicionar ou Editar)
  const handleSaveProduto = (produto: ItemEstoque) => {
    if (produtoEmEdicao) {
      // Editar
      setEstoque(estoque.map(item => item.id === produto.id ? produto : item));
    } else {
      // Adicionar
      setEstoque([...estoque, produto]);
    }
    setIsFormVisible(false);
    setProdutoEmEdicao(null);
  };

  // NOVO: Lógica de Remover
  const handleRemoveProduto = (id: number) => {
    if (window.confirm('Tem certeza que deseja remover este produto do catálogo?')) {
      setEstoque(estoque.filter(item => item.id !== id));
    }
  };

  // NOVO: Funções para abrir/fechar formulário
  const handleAbrirFormAdicionar = () => {
    setProdutoEmEdicao(null);
    setIsFormVisible(true);
  };

  const handleAbrirFormEditar = (produto: ItemEstoque) => {
    setProdutoEmEdicao(produto);
    setIsFormVisible(true);
  };

  return (
    <div className={styles.container}>
      {isFormVisible ? (
        <FormularioProduto 
          produto={produtoEmEdicao}
          onSave={handleSaveProduto}
          onCancel={() => setIsFormVisible(false)}
        />
      ) : (
        <>
          <div className={styles.headerEstoque}>
            <h1>Gerenciamento de Catálogo</h1>
            <button onClick={handleAbrirFormAdicionar} className={styles.btnAdicionar}>
              + Adicionar Novo Produto
            </button>
          </div>
          
          <input
            type="text"
            className={styles.filtroInput}
            placeholder="Pesquisar produto por nome..."
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
          />

          <table className={styles.tabelaEstoque}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nome do Produto</th>
                <th>Qtd. Disponível</th>
                <th>Qtd. Mínima</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {itensFiltrados.length > 0 ? (
                itensFiltrados.map(item => (
                  <tr 
                    key={item.id} 
                    className={item.qtd === 0 ? styles.ruptura : (item.qtd < item.minStock ? styles.atencao : '')}
                  >
                    <td>{item.id}</td>
                    <td>{item.nome}</td>
                    <td>{item.qtd}</td>
                    <td>{item.minStock}</td>
                    {/* NOVO: Botões de Ação */}
                    <td className={styles.acoesTabela}>
                      <button onClick={() => handleAbrirFormEditar(item)} className={styles.btnEditar}>Editar</button>
                      <button onClick={() => handleRemoveProduto(item.id)} className={styles.btnRemover}>Remover</button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5}>Nenhum item encontrado.</td>
                </tr>
              )}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}