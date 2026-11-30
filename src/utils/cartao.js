// Ajudas para o campo de cartão. Nada aqui guarda ou envia dados.

// 4111111111111111 vira "4111 1111 1111 1111"
export function formatarNumeroCartao(valor) {
    return valor.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim()
}

// 1230 vira "12/30"
export function formatarValidade(valor) {
    const d = valor.replace(/\D/g, '').slice(0, 4)
    return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}

// Confere o número com o algoritmo de Luhn (o mesmo que os bancos usam para detectar digitação errada)
export function numeroValido(valor) {
    const d = valor.replace(/\D/g, '')
    if (d.length < 13 || d.length > 19) return false

    let soma = 0
    for (let i = 0; i < d.length; i++) {
        let n = Number(d[d.length - 1 - i])
        if (i % 2 === 1) {          // dobra um dígito sim, um não, da direita para a esquerda
            n *= 2
            if (n > 9) n -= 9
        }
        soma += n
    }
    return soma % 10 === 0
}

// "MM/AA" ainda dentro do prazo? O cartão vale até o fim do mês indicado.
export function validadeValida(valor) {
    const partes = valor.match(/^(\d{2})\/(\d{2})$/)
    if (!partes) return false

    const mes = Number(partes[1])
    const ano = 2000 + Number(partes[2])
    if (mes < 1 || mes > 12) return false

    const hoje = new Date()
    return ano > hoje.getFullYear() || (ano === hoje.getFullYear() && mes >= hoje.getMonth() + 1)
}