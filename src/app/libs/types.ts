// Define como um item de Estoque deve ser
export interface ItemEstoque {
    id: number;
    nome: string;
    qtd: number;
    minStock: number; // Nível mínimo de estoque para alerta
  }
  
  // Define os tipos de alerta
  export type AlertaTipo = 'Manual' | 'Sistema';
  
  // Define como um Alerta deve ser (A VERSÃO CORRETA, SEM STATUS)
  export interface Alerta {
    id: number;
    produtoId: number; 
    produto: string;
    data: string;
    tipo: AlertaTipo;
    mensagem: string; 
  }
  
  // Define o registro de uma movimentação
  export interface Movimentacao {
    id: number;
    data: string;
    tipo: 'Entrada' | 'Saida';
    produtoId: number;
    produtoNome: string;
    quantidade: number;
  }
  
  // Define um pedido de reposição feito ao fornecedor
  export interface Pedido {
    id: number;
    data: string;
    produtoId: number;
    produtoNome: string;
    quantidadePedida: number;
    status: 'Encomendado' | 'Recebido'; // Para rastrear o pedido
  }