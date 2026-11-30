import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { FaXmark, FaCheck } from 'react-icons/fa6'
import { enviarPedido, confirmarPagamento } from '../../services/orders'
import { MODO_DEMO } from '../../services/config'
import { CODIGO_DEMO } from '../../services/auth'
import { CARTAO_TESTE } from '../../services/pagamento'
import { buscarEnderecoPorCep, buscarCepPorEndereco, formatarCep } from '../../services/cep'
import {
    PRECO_UNITARIO, FRETE, PARCELAS_MAX, PAGAMENTO_NA_DOACAO,
    FORMAS_PAGAMENTO, calcularTotais,
} from '../../data/produto'
import { formatarReais } from '../../utils/moeda'
import {
    formatarNumeroCartao, formatarValidade, numeroValido, validadeValida,
} from '../../utils/cartao'
import './orderModal.css'

const TIPOS = [
    { valor: 'compra', rotulo: 'Comprar para mim' },
    { valor: 'doacao', rotulo: 'Doar um dispositivo' },
]

const VAZIO = {
    nome: '', email: '', telefone: '', quantidade: '1',
    cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '',
    anonimo: false, mensagem: '',
    pagamento: 'pix', parcelas: '1',
    cartaoNumero: '', cartaoNome: '', cartaoValidade: '', cartaoCvv: '',
}

// A compra sempre é paga; a doação também, se PAGAMENTO_NA_DOACAO estiver ligado
const precisaPagar = (tipo) => tipo === 'compra' || PAGAMENTO_NA_DOACAO

function validar(tipo, v) {
    const e = {}
    if (v.nome.trim().length < 3) e.nome = 'Informe seu nome completo.'
    if (!/^\S+@\S+\.\S+$/.test(v.email)) e.email = 'Informe um e-mail válido.'

    const quantidade = Number(v.quantidade)
    if (!Number.isInteger(quantidade) || quantidade < 1) {
        e.quantidade = 'Informe uma quantidade inteira, a partir de 1.'
    }

    if (tipo === 'compra') {
        if (v.telefone.replace(/\D/g, '').length < 10) e.telefone = 'Informe um telefone com DDD.'
        if (v.cep.replace(/\D/g, '').length !== 8) e.cep = 'O CEP deve ter 8 números.'
        if (!v.rua.trim()) e.rua = 'Informe a rua.'
        if (!v.numero.trim()) e.numero = 'Informe o número.'
        if (!v.cidade.trim()) e.cidade = 'Informe a cidade.'
        if (!/^[A-Za-z]{2}$/.test(v.estado)) e.estado = 'Use a sigla, como SP.'
    }

    if (precisaPagar(tipo)) {
        if (!FORMAS_PAGAMENTO.some((f) => f.id === v.pagamento)) {
            e.pagamento = 'Escolha uma forma de pagamento.'
        }
        if (v.pagamento === 'cartao') {
            if (!numeroValido(v.cartaoNumero)) e.cartaoNumero = 'Confira o número do cartão.'
            if (v.cartaoNome.trim().length < 3) e.cartaoNome = 'Informe o nome como está no cartão.'
            if (!validadeValida(v.cartaoValidade)) e.cartaoValidade = 'Informe a validade (MM/AA), ainda dentro do prazo.'
            if (!/^\d{3,4}$/.test(v.cartaoCvv)) e.cartaoCvv = 'O código de segurança tem 3 ou 4 números.'
            const parcelas = Number(v.parcelas)
            if (!Number.isInteger(parcelas) || parcelas < 1 || parcelas > PARCELAS_MAX) {
                e.parcelas = 'Escolha o número de parcelas.'
            }
        }
    }
    return e
}

// Texto da forma de pagamento, para a tela final
function descreverPagamento(p) {
    if (p.metodo === 'cartao') {
        const parcelas = p.parcelas > 1
            ? `${p.parcelas}x de ${formatarReais(p.valorParcela)} sem juros`
            : 'à vista'
        return `Cartão de crédito com final ${p.final}, ${parcelas}`
    }
    return p.metodo === 'pix' ? 'Pix' : 'Boleto bancário'
}

// Junta label, campo e mensagem de erro
function Campo({ id, label, erro, opcional, className = '', ...props }) {
    return (
        <div className={`field ${className}`}>
            <label htmlFor={id}>
                {label}
                {opcional && <span className="field__opt"> (opcional)</span>}
            </label>
            <input
                id={id}
                aria-invalid={erro ? 'true' : undefined}
                aria-describedby={erro ? `${id}-erro` : undefined}
                {...props}
            />
            {erro && <p id={`${id}-erro`} className="field__error">{erro}</p>}
        </div>
    )
}

// Igual ao Campo, mas para listas de escolha (select)
function CampoSelect({ id, label, erro, children, className = '', ...props }) {
    return (
        <div className={`field ${className}`}>
            <label htmlFor={id}>{label}</label>
            <select
                id={id}
                aria-invalid={erro ? 'true' : undefined}
                aria-describedby={erro ? `${id}-erro` : undefined}
                {...props}
            >
                {children}
            </select>
            {erro && <p id={`${id}-erro`} className="field__error">{erro}</p>}
        </div>
    )
}

// "Não sei meu CEP": procura o CEP pelo estado, cidade e rua.
// <details> é um elemento do HTML que abre e fecha sozinho, e já funciona com teclado.
function BuscaCep({ aoEscolher }) {
    const base = useId()
    const [campos, setCampos] = useState({ estado: '', cidade: '', rua: '' })
    const [resultados, setResultados] = useState([])
    const [aviso, setAviso] = useState('')
    const [buscando, setBuscando] = useState(false)

    const mudar = (e) => setCampos((c) => ({ ...c, [e.target.name]: e.target.value }))

    const buscar = async () => {
        setBuscando(true)
        setAviso('')
        setResultados([])
        try {
            const lista = await buscarCepPorEndereco(campos)
            setResultados(lista)
            setAviso(
                lista.length
                    ? `${lista.length} endereço(s) encontrado(s). Escolha o seu.`
                    : 'Nenhum endereço encontrado. Confira a cidade e a rua.'
            )
        } catch (err) {
            setAviso(err.message)
        } finally {
            setBuscando(false)
        }
    }

    // Enter nestes campos faz a busca (e não envia o pedido inteiro)
    const aoTeclar = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault()
            buscar()
        }
    }

    return (
        <details className="cep-busca">
            <summary>Não sei meu CEP</summary>

            <div className="cep-busca__campos" onKeyDown={aoTeclar}>
                <Campo id={`${base}-uf`} name="estado" label="UF" maxLength={2}
                    value={campos.estado} onChange={mudar} />
                <Campo id={`${base}-cidade`} name="cidade" label="Cidade"
                    value={campos.cidade} onChange={mudar} />
                <Campo id={`${base}-rua`} name="rua" label="Rua (parte do nome)" className="is-wide"
                    value={campos.rua} onChange={mudar} />
            </div>

            <button type="button" className="btn btn--ghost" onClick={buscar} disabled={buscando}>
                {buscando ? 'Buscando…' : 'Buscar CEP'}
            </button>

            <p className="order-cep-status" role="status">{aviso}</p>

            {resultados.length > 0 && (
                <ul className="cep-busca__resultados" role="list">
                    {resultados.map((r) => (
                        <li key={`${r.cep}-${r.rua}`}>
                            <button type="button" className="cep-busca__item" onClick={() => aoEscolher(r)}>
                                {r.rua}{r.bairro ? `, ${r.bairro}` : ''} ({r.cidade}/{r.estado}) · CEP {r.cep}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </details>
    )
}

// Tela de Pix e boleto: mostra o código e espera o pagamento
function PagamentoPendente({ pedido, containerRef, aoPagar, aoFechar }) {
    const [copiado, setCopiado] = useState('')
    const [confirmando, setConfirmando] = useState(false)
    const [erro, setErro] = useState('')

    const { pagamento } = pedido
    const ehPix = pagamento.metodo === 'pix'
    const codigo = ehPix ? pagamento.codigo : pagamento.linhaDigitavel

    const copiar = async () => {
        try {
            await navigator.clipboard.writeText(codigo)
            setCopiado('Código copiado.')
        } catch {
            setCopiado('Não foi possível copiar sozinho. Selecione o código acima e copie.')
        }
    }

    const confirmar = async () => {
        setConfirmando(true)
        setErro('')
        try {
            aoPagar(await confirmarPagamento(pedido))
        } catch (err) {
            setErro(err.message)
        } finally {
            setConfirmando(false)
        }
    }

    return (
        <div className="order-pending" ref={containerRef} tabIndex={-1}>
            <h2>{ehPix ? 'Pague com Pix' : 'Pague o boleto'}</h2>
            <p className="order-pending__total">{formatarReais(pedido.total)}</p>

            {MODO_DEMO && (
                <p className="order-demo" role="note">
                    <strong>Modo demonstração.</strong> Este código é falso e nada será cobrado.
                </p>
            )}

            {ehPix && (
                <div className="pix-qr" aria-hidden="true">QR Code (simulado)</div>
            )}

            <p>{ehPix ? 'Pix copia e cola:' : 'Linha digitável do boleto:'}</p>
            <p className="pay-code"><code>{codigo}</code></p>

            <p>
                {ehPix
                    ? `O código vale por ${pagamento.validadeMin} minutos.`
                    : `Vencimento: ${new Date(pagamento.vencimento).toLocaleDateString('pt-BR')}.`}
            </p>

            <p className="order-pending__id">Código do pedido: {pedido.id}</p>

            <div className="pay-actions">
                <button type="button" className="btn btn--ghost" onClick={copiar}>Copiar código</button>
                <button type="button" className="btn btn--primary" onClick={confirmar} disabled={confirmando}>
                    {confirmando
                        ? 'Confirmando…'
                        : MODO_DEMO ? 'Simular pagamento realizado' : 'Já paguei, verificar'}
                </button>
            </div>

            <p className="order-cep-status" role="status">{copiado}</p>
            {erro && <p className="order-error" role="alert">{erro}</p>}

            <button type="button" className="btn btn--ghost" onClick={aoFechar}>Fechar</button>
        </div>
    )
}

// Tela final: pedido confirmado
function PedidoConfirmado({ pedido, compra, containerRef, aoFechar }) {
    const { pagamento } = pedido

    return (
        <div className="order-success" ref={containerRef} tabIndex={-1} role="status">
            <span className="order-success__icon" aria-hidden="true"><FaCheck /></span>
            <h2>
                {pagamento
                    ? 'Pagamento confirmado!'
                    : compra ? 'Pedido recebido!' : 'Obrigado pela doação!'}
            </h2>

            {pedido.demo ? (
                <p>
                    Este pedido foi <strong>simulado</strong> (modo demonstração): nada foi cobrado,
                    nenhum dado foi enviado ou guardado, e nenhum e-mail foi disparado.
                </p>
            ) : (
                <p>
                    {compra
                        ? 'Enviamos os próximos passos para o seu e-mail, incluindo o código para ativar a conta.'
                        : 'Entraremos em contato por e-mail para combinar os detalhes da doação.'}
                </p>
            )}

            <dl className="order-receipt">
                <div><dt>Pedido</dt><dd>{pedido.id}</dd></div>
                <div><dt>Quantidade</dt><dd>{pedido.quantidade}</dd></div>
                <div><dt>Total</dt><dd>{formatarReais(pedido.total)}</dd></div>
                {pagamento && <div><dt>Pagamento</dt><dd>{descreverPagamento(pagamento)}</dd></div>}
            </dl>

            {pedido.demo && (
                <p>
                    Para testar o resto do site,{' '}
                    <Link to="/ativar" onClick={aoFechar}>ative a conta de teste</Link> com o código{' '}
                    {CODIGO_DEMO}.
                </p>
            )}

            <button type="button" className="btn btn--primary" onClick={aoFechar}>Fechar</button>
        </div>
    )
}

function Formulario({ tipoInicial, aoFechar }) {
    const base = useId()
    const [tipo, setTipo] = useState(tipoInicial)
    const [v, setV] = useState(VAZIO)
    const [erros, setErros] = useState({})
    const [enviando, setEnviando] = useState(false)
    const [erroEnvio, setErroEnvio] = useState('')
    const [pedido, setPedido] = useState(null)   // preenchido quando o pedido é criado
    const [buscandoCep, setBuscandoCep] = useState(false)
    const [avisoCep, setAvisoCep] = useState(null)   // { tipo: 'ok' ou 'erro', texto }
    const resultadoRef = useRef(null)

    const id = (campo) => `${base}-${campo}`
    const compra = tipo === 'compra'
    const paga = precisaPagar(tipo)
    const totais = calcularTotais(v.quantidade)

    // Em que tela estamos: formulário, aguardando pagamento (Pix e boleto) ou pedido confirmado
    const etapa = !pedido ? 'form' : pedido.pagamento?.status === 'aguardando' ? 'aguardando' : 'ok'

    // Leva o foco para a tela nova, para leitores de tela anunciarem
    useEffect(() => { if (etapa !== 'form') resultadoRef.current?.focus() }, [etapa])

    const mudar = (e) => {
        const { name, type, checked, value } = e.target
        setV((atual) => ({ ...atual, [name]: type === 'checkbox' ? checked : value }))
    }

    // Campos com máscara (cartão e validade)
    const mudarComMascara = (formatador) => (e) => {
        const { name, value } = e.target
        setV((atual) => ({ ...atual, [name]: formatador(value) }))
    }

    const mudarCvv = (e) => setV((a) => ({ ...a, cartaoCvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))

    // Preenche o cartão de teste (só para a demonstração)
    const usarCartaoTeste = () => {
        setV((a) => ({
            ...a,
            cartaoNumero: CARTAO_TESTE.numero,
            cartaoNome: CARTAO_TESTE.nome,
            cartaoValidade: CARTAO_TESTE.validade,
            cartaoCvv: CARTAO_TESTE.cvv,
        }))
        setErros({})
    }

    // Consulta o CEP e preenche rua, bairro, cidade e UF (número e complemento a pessoa digita)
    const consultarCep = async (cep) => {
        setBuscandoCep(true)
        try {
            const end = await buscarEnderecoPorCep(cep)
            if (!end) {
                setAvisoCep({ tipo: 'erro', texto: 'CEP não encontrado. Confira o número ou preencha o endereço à mão.' })
                return
            }
            setV((a) => ({
                ...a,
                rua: end.rua || a.rua,
                bairro: end.bairro || a.bairro,
                cidade: end.cidade,
                estado: end.estado,
            }))
            setAvisoCep({ tipo: 'ok', texto: 'Endereço preenchido. Confira os dados e informe o número.' })
        } catch (err) {
            setAvisoCep({ tipo: 'erro', texto: err.message })
        } finally {
            setBuscandoCep(false)
        }
    }

    // Formata o CEP enquanto digita e consulta quando chega a 8 números
    const mudarCep = (e) => {
        const cep = formatarCep(e.target.value)
        setV((a) => ({ ...a, cep }))
        setAvisoCep(null)
        if (cep.replace(/\D/g, '').length === 8) consultarCep(cep)
    }

    // Escolheu um resultado da busca "Não sei meu CEP"
    const escolherEndereco = (end) => {
        setV((a) => ({
            ...a,
            cep: formatarCep(end.cep),
            rua: end.rua || '',
            bairro: end.bairro || '',
            cidade: end.cidade,
            estado: end.estado,
        }))
        setAvisoCep({ tipo: 'ok', texto: 'Endereço preenchido. Confira os dados e informe o número.' })
    }

    const trocarTipo = (novo) => {
        setTipo(novo)
        setErros({})
        setErroEnvio('')
    }

    const enviar = async (e) => {
        e.preventDefault()
        const novosErros = validar(tipo, v)
        setErros(novosErros)

        const primeiro = Object.keys(novosErros)[0]
        if (primeiro) {
            document.getElementById(id(primeiro))?.focus()
            return
        }

        setEnviando(true)
        setErroEnvio('')
        try {
            // Pedido SEM dados de cartão. O cartão vai separado e só é usado na simulação.
            const dados = {
                tipo,
                nome: v.nome.trim(),
                email: v.email.trim(),
                quantidade: Number(v.quantidade),
                ...(compra
                    ? {
                        telefone: v.telefone,
                        endereco: {
                            cep: v.cep, rua: v.rua, numero: v.numero,
                            complemento: v.complemento, bairro: v.bairro,
                            cidade: v.cidade, estado: v.estado.toUpperCase(),
                        },
                    }
                    : { anonimo: v.anonimo, mensagem: v.mensagem.trim() }),
                ...(paga && {
                    pagamento: {
                        metodo: v.pagamento,
                        parcelas: v.pagamento === 'cartao' ? Number(v.parcelas) : 1,
                    },
                }),
            }
            const cartao = v.pagamento === 'cartao'
                ? { numero: v.cartaoNumero, nome: v.cartaoNome, validade: v.cartaoValidade, cvv: v.cartaoCvv }
                : undefined

            const resposta = await enviarPedido(dados, { cartao, total: totais.total })
            setPedido({ ...resposta, quantidade: dados.quantidade, total: resposta.total ?? totais.total })

            // Apaga os dados do cartão da memória assim que o pedido foi criado
            setV((a) => ({ ...a, cartaoNumero: '', cartaoNome: '', cartaoValidade: '', cartaoCvv: '' }))
        } catch (err) {
            setErroEnvio(err.message)
        } finally {
            setEnviando(false)
        }
    }

    /* ---------- Pix e boleto: aguardando o pagamento ---------- */
    if (etapa === 'aguardando') {
        return (
            <PagamentoPendente
                pedido={pedido}
                containerRef={resultadoRef}
                aoPagar={(pagamento) => setPedido((p) => ({ ...p, pagamento }))}
                aoFechar={aoFechar}
            />
        )
    }

    /* ---------- Pedido confirmado ---------- */
    if (etapa === 'ok') {
        return <PedidoConfirmado pedido={pedido} compra={compra} containerRef={resultadoRef} aoFechar={aoFechar} />
    }

    /* ---------- Formulário ---------- */
    const rotuloBotao = !paga
        ? 'Confirmar doação'
        : !totais
            ? 'Finalizar pedido'
            : v.pagamento === 'pix'
                ? `Gerar Pix de ${formatarReais(totais.total)}`
                : v.pagamento === 'boleto'
                    ? `Gerar boleto de ${formatarReais(totais.total)}`
                    : `Pagar ${formatarReais(totais.total)}`

    return (
        <form className="order-form" onSubmit={enviar} noValidate>
            {MODO_DEMO && (
                <p className="order-demo" role="note">
                    <strong>Modo demonstração.</strong> O pedido e o pagamento são simulados: nada é
                    cobrado, e nenhum dado do formulário é enviado ou guardado. <strong>Não digite
                    dados de um cartão real.</strong> Só o CEP é consultado em um serviço público de
                    endereços.
                </p>
            )}

            <fieldset className="order-type">
                <legend className="sr-only">Tipo de pedido</legend>
                {TIPOS.map(({ valor, rotulo }) => (
                    <label key={valor} className="order-type__option">
                        <input
                            type="radio"
                            name="tipo"
                            value={valor}
                            checked={tipo === valor}
                            onChange={() => trocarTipo(valor)}
                        />
                        <span>{rotulo}</span>
                    </label>
                ))}
            </fieldset>

            <p className="order-intro">
                {compra
                    ? 'Preencha os dados para receber o dispositivo no seu endereço.'
                    : 'Sua doação leva um dispositivo a quem precisa. Nós cuidamos da entrega.'}
            </p>

            <div className="order-grid">
                <Campo id={id('nome')} name="nome" label="Nome completo" autoComplete="name"
                    value={v.nome} onChange={mudar} erro={erros.nome} className="is-wide" />
                <Campo id={id('email')} name="email" type="email" label="E-mail" autoComplete="email"
                    value={v.email} onChange={mudar} erro={erros.email} />

                {compra && (
                    <Campo id={id('telefone')} name="telefone" type="tel" inputMode="tel"
                        label="Telefone com DDD" autoComplete="tel"
                        value={v.telefone} onChange={mudar} erro={erros.telefone} />
                )}

                <Campo id={id('quantidade')} name="quantidade" type="number" min="1" step="1" inputMode="numeric"
                    label="Quantidade" value={v.quantidade} onChange={mudar} erro={erros.quantidade} />
            </div>

            {compra ? (
                <fieldset className="order-address">
                    <legend>Endereço de entrega</legend>

                    <Campo id={id('cep')} name="cep" inputMode="numeric" label="CEP"
                        autoComplete="postal-code" maxLength={9}
                        value={v.cep} onChange={mudarCep} erro={erros.cep} />

                    {/* Avisos da consulta de CEP: o leitor de tela anuncia */}
                    <p
                        className={`order-cep-status ${avisoCep?.tipo === 'erro' ? 'is-error' : ''}`}
                        role="status"
                    >
                        {buscandoCep ? 'Buscando endereço…' : avisoCep?.texto}
                    </p>

                    <BuscaCep aoEscolher={escolherEndereco} />

                    <div className="order-grid">
                        <Campo id={id('rua')} name="rua" label="Rua" autoComplete="address-line1"
                            value={v.rua} onChange={mudar} erro={erros.rua} className="is-wide" />
                        <Campo id={id('numero')} name="numero" label="Número"
                            value={v.numero} onChange={mudar} erro={erros.numero} />
                        <Campo id={id('complemento')} name="complemento" label="Complemento" opcional
                            autoComplete="address-line2" value={v.complemento} onChange={mudar} />
                        <Campo id={id('bairro')} name="bairro" label="Bairro" opcional
                            value={v.bairro} onChange={mudar} />
                        <Campo id={id('cidade')} name="cidade" label="Cidade"
                            autoComplete="address-level2" value={v.cidade} onChange={mudar} erro={erros.cidade} />
                        <Campo id={id('estado')} name="estado" label="UF" maxLength={2}
                            autoComplete="address-level1" value={v.estado} onChange={mudar} erro={erros.estado} />
                    </div>
                </fieldset>
            ) : (
                <>
                    <div className="field">
                        <label htmlFor={id('mensagem')}>
                            Mensagem para quem receber<span className="field__opt"> (opcional)</span>
                        </label>
                        <textarea id={id('mensagem')} name="mensagem" rows="3" maxLength={300}
                            value={v.mensagem} onChange={mudar} />
                    </div>
                    <label className="order-check">
                        <input type="checkbox" name="anonimo" checked={v.anonimo} onChange={mudar} />
                        <span>Quero doar de forma anônima (meu nome não será informado a quem receber)</span>
                    </label>
                </>
            )}

            {/* ---------- Pagamento ---------- */}
            {paga && (
                <fieldset className="order-pay">
                    <legend>Forma de pagamento</legend>

                    <div className="pay-options">
                        {FORMAS_PAGAMENTO.map(({ id: formaId, nome, descricao }, i) => (
                            <label key={formaId} className="pay-option">
                                <input
                                    type="radio"
                                    name="pagamento"
                                    value={formaId}
                                    id={i === 0 ? id('pagamento') : undefined}
                                    checked={v.pagamento === formaId}
                                    onChange={mudar}
                                />
                                <span className="pay-option__box">
                                    <strong>{nome}</strong>
                                    <small>{descricao}</small>
                                </span>
                            </label>
                        ))}
                    </div>
                    {erros.pagamento && <p className="field__error">{erros.pagamento}</p>}

                    {v.pagamento === 'pix' && (
                        <p className="pay-hint">Ao finalizar, mostramos o código Pix para você copiar e colar no app do seu banco.</p>
                    )}
                    {v.pagamento === 'boleto' && (
                        <p className="pay-hint">Ao finalizar, mostramos a linha digitável do boleto para você copiar.</p>
                    )}

                    {v.pagamento === 'cartao' && (
                        <>
                            {/* autoComplete="off": é uma simulação, o navegador não deve oferecer cartões salvos */}
                            <div className="order-grid">
                                <Campo id={id('cartaoNumero')} name="cartaoNumero" label="Número do cartão"
                                    inputMode="numeric" autoComplete="off" maxLength={23} className="is-wide"
                                    value={v.cartaoNumero} onChange={mudarComMascara(formatarNumeroCartao)}
                                    erro={erros.cartaoNumero} />
                                <Campo id={id('cartaoNome')} name="cartaoNome" label="Nome impresso no cartão"
                                    autoComplete="off" className="is-wide"
                                    value={v.cartaoNome} onChange={mudar} erro={erros.cartaoNome} />
                                <Campo id={id('cartaoValidade')} name="cartaoValidade" label="Validade (MM/AA)"
                                    inputMode="numeric" autoComplete="off" maxLength={5} placeholder="12/30"
                                    value={v.cartaoValidade} onChange={mudarComMascara(formatarValidade)}
                                    erro={erros.cartaoValidade} />
                                <Campo id={id('cartaoCvv')} name="cartaoCvv" label="Código de segurança"
                                    inputMode="numeric" autoComplete="off" maxLength={4}
                                    value={v.cartaoCvv} onChange={mudarCvv} erro={erros.cartaoCvv} />
                                <CampoSelect id={id('parcelas')} name="parcelas" label="Parcelas" className="is-wide"
                                    value={v.parcelas} onChange={mudar} erro={erros.parcelas}>
                                    {Array.from({ length: PARCELAS_MAX }, (_, i) => i + 1).map((n) => (
                                        <option key={n} value={n}>
                                            {totais
                                                ? `${n}x de ${formatarReais(Math.round((totais.total * 100) / n) / 100)} sem juros`
                                                : `${n}x`}
                                        </option>
                                    ))}
                                </CampoSelect>
                            </div>

                            {MODO_DEMO && (
                                <button type="button" className="btn btn--ghost" onClick={usarCartaoTeste}>
                                    Usar cartão de teste
                                </button>
                            )}
                        </>
                    )}
                </fieldset>
            )}

            {/* ---------- Resumo com o valor ---------- */}
            <div className="order-summary">
                <h3>Resumo do pedido</h3>
                <dl>
                    <div>
                        <dt>
                            Dispositivo LiBraille
                            {totais && ` (${totais.quantidade} × ${formatarReais(PRECO_UNITARIO)})`}
                        </dt>
                        <dd>{totais ? formatarReais(totais.subtotal) : '—'}</dd>
                    </div>
                    {FRETE > 0 && (
                        <div><dt>Frete</dt><dd>{formatarReais(FRETE)}</dd></div>
                    )}
                    <div className="order-summary__total">
                        <dt>Total</dt>
                        <dd aria-live="polite">{totais ? formatarReais(totais.total) : 'Informe a quantidade'}</dd>
                    </div>
                </dl>
            </div>

            {erroEnvio && <p className="order-error" role="alert">{erroEnvio}</p>}

            <button type="submit" className="btn btn--primary order-submit" disabled={enviando}>
                {enviando ? 'Processando…' : rotuloBotao}
            </button>
        </form>
    )
}

export default function OrderModal({ aberto, aoFechar, tipoInicial = 'compra' }) {
    const ref = useRef(null)
    const titleId = useId()

    useEffect(() => {
        const dialog = ref.current
        if (!dialog) return
        if (aberto && !dialog.open) dialog.showModal()
        if (!aberto && dialog.open) dialog.close()
    }, [aberto])

    return (
        <dialog
            ref={ref}
            className="order-modal"
            aria-labelledby={titleId}
            onClose={aoFechar}
            onClick={(e) => e.target === ref.current && aoFechar()}
        >
            <div className="order-modal__box">
                <header className="order-modal__header">
                    <h2 id={titleId}>Solicitar dispositivo</h2>
                    <button type="button" className="order-modal__close" onClick={aoFechar} aria-label="Fechar">
                        <FaXmark aria-hidden="true" />
                    </button>
                </header>

                {/* Só existe com o modal aberto: cada abertura começa com o formulário limpo */}
                {aberto && <Formulario tipoInicial={tipoInicial} aoFechar={aoFechar} />}
            </div>
        </dialog>
    )
}