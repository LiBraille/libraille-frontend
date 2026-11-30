// 800 vira "R$ 800,00"
const formato = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const formatarReais = (valor) => formato.format(valor)