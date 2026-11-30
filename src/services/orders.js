// Envio de pedidos (compra ou doação).
// No modo demonstração o pedido e o pagamento são SIMULADOS: nada é enviado, guardado ou cobrado.
import { api } from './api'
import { MODO_DEMO } from './config'
import { simularPagamento, confirmarPagamentoSimulado } from './pagamento'

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// dados:  o pedido (sem dados de cartão).
// opcoes: { cartao, total } só são usados na simulação.
export async function enviarPedido(dados, { cartao, total } = {}) {
    if (MODO_DEMO) {
        await esperar(500)
        const pagamento = dados.pagamento
            ? await simularPagamento({
                metodo: dados.pagamento.metodo,
                total,
                parcelas: dados.pagamento.parcelas,
                cartao,
            })
            : undefined

        const numero = Math.floor(1000 + Math.random() * 9000)
        console.warn('[LiBraille] Pedido simulado: nenhum dado foi enviado nem cobrado.')
        return { id: `DEMO-${numero}`, demo: true, total, pagamento }
    }

    // Pedido real. O preço deve ser calculado pelo back-end (o site só mostra). [BACK-END]
    // Dados de cartão NUNCA passam por aqui: use o formulário seguro da empresa de pagamento.
    return api('/pedidos', { method: 'POST', corpo: dados })
}

// Pix e boleto: confirma que o pagamento foi feito
export async function confirmarPagamento(pedido) {
    if (MODO_DEMO) return confirmarPagamentoSimulado(pedido.pagamento)

    // Pagamento real: consulta o back-end. A rota é uma suposição. [BACK-END]
    const resposta = await api(`/pedidos/${pedido.id}`)
    return resposta.pagamento
}