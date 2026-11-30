// PAGAMENTO SIMULADO (modo demonstração). Nada é cobrado nem enviado.
// Os dados do cartão só passam por estas funções e nunca são guardados nem registrados.
//
// Para a compra real, NÃO envie o número do cartão ao nosso back-end: use o formulário
// seguro de uma empresa de pagamento (Mercado Pago, Stripe...). [BACK-END / GRUPO]

import { PIX_VALIDADE_MIN, VENCIMENTO_BOLETO_DIAS } from '../data/produto'

// Cartões de teste para a apresentação
export const CARTAO_TESTE = {
    numero: '4111 1111 1111 1111',   // aprovado
    nome: 'TESTE LIBRAILLE',
    validade: '12/30',
    cvv: '123',
}
export const CARTAO_RECUSADO = '4000 0000 0000 0002'   // sempre recusado

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const digitos = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('')

export async function simularPagamento({ metodo, total, parcelas = 1, cartao }) {
    await esperar(1200)   // parece uma chamada de verdade

    if (metodo === 'cartao') {
        const numero = (cartao?.numero ?? '').replace(/\D/g, '')
        if (numero === CARTAO_RECUSADO.replace(/\D/g, '')) {
            throw new Error('Cartão recusado pela operadora. Tente outro cartão ou outra forma de pagamento.')
        }
        return {
            metodo,
            status: 'aprovado',
            final: numero.slice(-4),
            parcelas,
            valorParcela: Math.round((total * 100) / parcelas) / 100,
        }
    }

    if (metodo === 'pix') {
        return {
            metodo,
            status: 'aguardando',
            codigo: `SIMULADO-NAO-PAGUE-${digitos(24)}`,   // texto de propósito inválido
            validadeMin: PIX_VALIDADE_MIN,
        }
    }

    if (metodo === 'boleto') {
        const vencimento = new Date()
        vencimento.setDate(vencimento.getDate() + VENCIMENTO_BOLETO_DIAS)
        const linha = digitos(47)
        return {
            metodo,
            status: 'aguardando',
            // 47 dígitos no formato dos boletos, só que inventados
            linhaDigitavel: `${linha.slice(0, 5)}.${linha.slice(5, 10)} ${linha.slice(10, 15)}.${linha.slice(15, 21)} ${linha.slice(21, 26)}.${linha.slice(26, 32)} ${linha.slice(32, 33)} ${linha.slice(33)}`,
            vencimento: vencimento.toISOString(),
        }
    }

    throw new Error('Forma de pagamento inválida.')
}

// Simula a confirmação de um Pix ou de um boleto
export async function confirmarPagamentoSimulado(pagamento) {
    await esperar(1000)
    return { ...pagamento, status: 'pago' }
}