// Dados do produto e do pagamento. Mude aqui e o site inteiro se atualiza.
export const PRECO_UNITARIO = 800        // reais por dispositivo
export const FRETE = 0                   // reais; com 0, a linha de frete nem aparece
export const PARCELAS_MAX = 6            // parcelas sem juros no cartão (SIMULAÇÃO)
export const VENCIMENTO_BOLETO_DIAS = 3  // dias até o boleto vencer (SIMULAÇÃO)
export const PIX_VALIDADE_MIN = 30       // minutos de validade do código Pix (SIMULAÇÃO)
export const PAGAMENTO_NA_DOACAO = true  // a doação também é paga pelo formulário

export const FORMAS_PAGAMENTO = [
    { id: 'pix', nome: 'Pix', descricao: 'Pagamento na hora' },
    { id: 'cartao', nome: 'Cartão de crédito', descricao: `Em até ${PARCELAS_MAX}x` },
    { id: 'boleto', nome: 'Boleto bancário', descricao: `Vence em ${VENCIMENTO_BOLETO_DIAS} dias` },
]

// Calcula os valores do pedido. Devolve null se a quantidade não for válida.
export function calcularTotais(quantidade) {
    const q = Number(quantidade)
    if (!Number.isInteger(q) || q < 1) return null
    const subtotal = q * PRECO_UNITARIO
    return { quantidade: q, subtotal, frete: FRETE, total: subtotal + FRETE }
}