"use client";

import React, { useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import styles from './Funcionario.module.css';
import type { Alerta, ItemEstoque } from '../libs/types'; // Importar tipos

export default function FuncionarioPage() {
  // MUDANÇA: 'produtoInput' agora é 'produtoIdSelecionado'
  const [produtoIdSelecionado, setProdutoIdSelecionado] = useState<string>('');
  
  const [alertas, setAlertas] = useLocalStorage<Alerta[]>('alertas', []);
  const [estoque] = useLocalStorage<ItemEstoque[]>('estoque', []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!produtoIdSelecionado) {
      alert('Por favor, selecione um produto da lista.');
      return;
    }

    // MUDANÇA: A validação agora é muito mais segura
    const idNum = parseInt(produtoIdSelecionado);
    const itemEncontrado = estoque.find(item => item.id === idNum);

    // Se o item não for encontrado (o que não deve acontecer com o <select>)
    if (!itemEncontrado) {
      alert('Erro: Produto selecionado não é válido.');
      return;
    }

    // CORREÇÃO DE BUG: Removido o campo 'status', que não existe mais
    // no nosso tipo 'Alerta' (conforme nossa última atualização)
    const novoAlerta: Alerta = {
      id: Date.now(), 
      produtoId: itemEncontrado.id, // ID garantido
      produto: itemEncontrado.nome, // Nome garantido
      data: new Date().toLocaleString('pt-BR'),
      tipo: 'Manual',
      mensagem: `Funcionário reportou ruptura física (item não encontrado no local).`
    };

    // Adiciona o alerta (usando a função de callback do useState)
    setAlertas(prevAlertas => [novoAlerta, ...prevAlertas]);

    // Limpa o formulário
    setProdutoIdSelecionado('');
    alert('Alerta de ruptura enviado com sucesso!');
  };

  return (
    <div className={styles.container}>
      <h1>Reportar Ruptura de Estoque</h1>
      <p>Funcionário, se não encontrou um item (mesmo que o sistema diga que há estoque), selecione-o abaixo.</p>
      
      <form onSubmit={handleSubmit} className={styles.form}>
        <label htmlFor="produto">Produto Faltante:</label>
        
        {/* --- AQUI ESTÁ A GRANDE MUDANÇA --- */}
        {/* Trocamos o <input> por um <select> */}
        <select
          id="produto"
          value={produtoIdSelecionado}
          onChange={(e) => setProdutoIdSelecionado(e.target.value)}
          required
        >
          {/* Opção inicial desabilitada */}
          <option value="" disabled>Selecione um produto da lista...</option>
          
          {/* Popula o dropdown com os itens do estoque */}
          {estoque.map(item => (
            <option key={item.id} value={item.id}>
              {item.nome} (ID: {item.id})
            </option>
          ))}
        </select>
        
        <button type="submit">Enviar Alerta Urgente</button>
      </form>
    </div>
  );
}