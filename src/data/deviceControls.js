// Dados dos botões e dos sinais do dispositivo. Fonte: manual oficial do aparelho.
// Usado pelo Manual e pelo resumo da página Produto: mude aqui e as duas se atualizam.

// Botões na ORDEM FÍSICA (da esquerda para a direita, na parte baixa da frente)
export const BOTOES = [
    {
        id: 'retroceder',
        nome: 'Retroceder',
        tato: 'Botão da esquerda, com uma seta em relevo apontando para a esquerda.',
        resumo: 'Volta na leitura e, no modo automático, diminui a velocidade.',
        destaques: ['Toque rápido: volta uma cela.', 'No automático: diminui a velocidade.'],
        gestos: [
            { quando: 'Toque rápido', efeito: 'Volta uma cela (um caractere), para reler.' },
            { quando: 'Segurar por 1 segundo', efeito: 'Volta ao início da palavra atual (modo manual).' },
            { quando: 'No modo automático', efeito: 'Diminui a velocidade da leitura (mais tempo em cada letra).' },
        ],
    },
    {
        id: 'pausar',
        nome: 'Pausar',
        tato: 'Botão do meio, totalmente liso.',
        resumo: 'Alterna entre a leitura manual e a automática, e guarda a sua posição.',
        destaques: ['Toque rápido: liga ou pausa a leitura automática.', 'Segurar por 10 segundos: apaga o livro.'],
        gestos: [
            { quando: 'Toque rápido', efeito: 'Alterna entre o modo manual e o modo automático.' },
            { quando: 'Dois toques rápidos', efeito: 'Salva um marcador de página (com a leitura pausada).' },
            { quando: 'Segurar por 1,5 segundo', efeito: 'Mostra a barra de progresso tátil do livro.' },
            { quando: 'Segurar por 10 segundos', efeito: 'Apaga o livro do dispositivo e volta ao texto padrão.' },
        ],
    },
    {
        id: 'avancar',
        nome: 'Avançar',
        tato: 'Botão da direita, com uma seta em relevo apontando para a direita.',
        resumo: 'Avança na leitura e, no modo automático, aumenta a velocidade.',
        destaques: ['Toque rápido: avança uma cela.', 'No automático: aumenta a velocidade.'],
        gestos: [
            { quando: 'Toque rápido', efeito: 'Avança uma cela (um caractere), no modo manual.' },
            { quando: 'Segurar por 1 segundo', efeito: 'Pula direto para a próxima palavra (modo manual).' },
            { quando: 'No modo automático', efeito: 'Aumenta a velocidade da leitura, para leitores experientes.' },
        ],
    },
]

// Os três botões apertados juntos
export const MODO_BOLSO = {
    quando: 'Os três botões juntos (toque rápido)',
    efeito: 'Recolhe os 6 pinos e desliga os motores, para guardar o aparelho na mochila com segurança. Aperte Avançar ou Retroceder para voltar a ler.',
}

// Como o aparelho "conversa" com a pessoa pelos pinos
export const SINAIS = [
    { evento: 'Troca de modo ou de velocidade', sinal: '1 pulso rápido no pino 1 (canto superior esquerdo).' },
    { evento: 'Livro recebido com sucesso', sinal: '2 ondas rápidas subindo de baixo para cima (pinos 3 e 6, depois 2 e 5, depois 1 e 4).' },
    { evento: 'Marcador de página salvo', sinal: 'Os pinos 3 e 6 (base da cela) ficam levantados por 3 segundos.' },
    { evento: 'Barra de progresso', sinal: 'De 1 a 6 pinos sobem em sequência, mostrando quanto do livro já foi lido (3 pinos = 50%).' },
    { evento: 'Livro apagado', sinal: '3 pulsos rápidos nos 6 pinos juntos.' },
    { evento: 'Fim do texto', sinal: '2 pulsos rápidos nos pinos 1 e 4 (topo da cela). A leitura automática pausa sozinha.' },
]