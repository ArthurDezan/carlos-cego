"use client";

import { useState, useEffect, Dispatch, SetStateAction } from 'react';

export function useLocalStorage<T>(
  key: string, 
  initialValue: T
): [T, Dispatch<SetStateAction<T>>] {
  
  // 1. O estado começa SEMPRE com o valor inicial.
  //    Isto é CRUCIAL para que o primeiro render do servidor e do cliente
  //    sejam IDÊNTICOS (ex: um array vazio []).
  const [storedValue, setStoredValue] = useState<T>(initialValue);

  // 2. Criamos um estado para saber se já estamos no cliente e
  //    se já lemos o localStorage.
  const [isInitialized, setIsInitialized] = useState(false);

  // 3. EFEITO DE LEITURA (Roda 1x, SÓ no cliente, DEPOIS da hidratação)
  //    Isto lê o valor guardado no localStorage e atualiza o estado.
  useEffect(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (item) {
        // Se encontramos um item, usamos esse valor
        setStoredValue(JSON.parse(item) as T);
      }
    } catch (error) {
      // Se houver um erro (ex: private browsing), usamos o valor inicial
      console.warn(`Erro ao ler a chave “${key}” do localStorage:`, error);
    }
    // Marcamos como inicializado DEPOIS de tentar ler.
    setIsInitialized(true);
  }, [key]); // A dependência [key] garante que isto só roda 1x por chave

  // 4. EFEITO DE ESCRITA (Roda sempre que 'storedValue' muda)
  //    Isto guarda as novas mudanças de volta no localStorage.
  useEffect(() => {
    // Só começamos a guardar no localStorage DEPOIS de termos
    // terminado a leitura inicial (passo 3).
    if (isInitialized) {
      try {
        window.localStorage.setItem(key, JSON.stringify(storedValue));
      } catch (error) {
        console.warn(`Erro ao salvar a chave “${key}” no localStorage:`, error);
      }
    }
  }, [key, storedValue, isInitialized]); // Depende do valor e do status de inicialização

  // 5. Retorna o valor e o setter, como o useState normal.
  return [storedValue, setStoredValue];
}