// Transferência do livro convertido para o dispositivo, por cabo USB-C (Web Serial API).
//
// Protocolo definido pelo firmware do ESP32-C3 (porta serial a 115200 baud):
//   site     -> INFO\n                       aparelho -> ID:LBxxxxxxxxxxxx|BYTES:<n>\n
//   site     -> TRANSFER:<tamanho>\n         aparelho -> READY\n
//   site     -> <bytes do livro>             aparelho -> OK:TRANSFERIDO|ID:LBxxxxxxxxxxxx\n
//
// O navegador conversa direto com o aparelho: o back-end não participa.
// Só funciona no Chrome e no Edge, no computador, em https (ou localhost).

import { api } from './api'
import { TRANSFERENCIA_SIMULADA, VINCULAR_DISPOSITIVO } from './config'

const BAUD_RATE = 115200
export const LIMITE_CELAS = 65536   // tamanho máximo do livro no aparelho (1 byte = 1 cela)
const TAMANHO_PEDACO = 1024         // o livro vai aos pedaços, para não sobrecarregar a porta

// Se o aparelho não aparecer na lista de portas, filtre aqui. Exemplo: [{ usbVendorId: 0x303a }]
const FILTROS_USB = []

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Erro com mensagem pronta para mostrar a quem usa o site
class ErroAmigavel extends Error {}
// Erro interno: o aparelho não respondeu a tempo
class ErroTempo extends Error {}

// Converte o texto base64 devolvido pelo back-end em bytes (um byte = uma cela braille)
function base64ParaBytes(base64) {
    const texto = atob(base64)
    const bytes = new Uint8Array(texto.length)
    for (let i = 0; i < texto.length; i++) bytes[i] = texto.charCodeAt(i)
    return bytes
}

// Quantas celas tem o livro convertido (0 se não houver conteúdo)
export function contarCelas(resultado) {
    try {
        return resultado?.binario_base64 ? atob(resultado.binario_base64).length : 0
    } catch {
        return 0
    }
}

// Lê a porta serial linha por linha, com tempo limite.
class LeitorSerial {
    constructor(reader) {
        this.reader = reader
        this.decoder = new TextDecoder()
        this.texto = ''
        // Só uma leitura por vez. Se o tempo esgota, a leitura continua pendente e é
        // reaproveitada na próxima chamada: assim nenhum dado se perde.
        this.leituraPendente = null
    }

    async lerLinha(timeoutMs) {
        const limite = Date.now() + timeoutMs
        while (true) {
            const fim = this.texto.indexOf('\n')
            if (fim >= 0) {
                const linha = this.texto.slice(0, fim).trim()
                this.texto = this.texto.slice(fim + 1)
                return linha
            }

            const restante = limite - Date.now()
            if (restante <= 0) throw new ErroTempo()

            this.leituraPendente ??= this.reader.read()
            const resposta = await Promise.race([
                this.leituraPendente,
                esperar(restante).then(() => null),
            ])
            if (resposta === null) throw new ErroTempo()

            this.leituraPendente = null
            if (resposta.done) {
                throw new ErroAmigavel('A conexão com o dispositivo foi encerrada. Reconecte o cabo USB e tente de novo.')
            }
            this.texto += this.decoder.decode(resposta.value, { stream: true })
        }
    }

    // Cancela a leitura e solta a porta (obrigatório antes de fechá-la)
    async encerrar() {
        try { await this.reader.cancel() } catch { /* ignora */ }
        try { this.reader.releaseLock() } catch { /* ignora */ }
    }
}

// Espera uma linha que comece com um dos prefixos. Outras linhas (mensagens de
// inicialização da placa) são ignoradas. Se o aparelho responder ERR, falha na hora.
async function esperarLinha(leitor, prefixos, timeoutMs) {
    const limite = Date.now() + timeoutMs
    while (true) {
        const linha = await leitor.lerLinha(Math.max(limite - Date.now(), 1))
        if (linha.startsWith('ERR')) {
            console.warn('[LiBraille] O dispositivo respondeu:', linha)
            throw new ErroAmigavel('O dispositivo recusou o envio. Confira se o livro cabe na memória e tente de novo.')
        }
        if (prefixos.some((p) => linha.startsWith(p))) return linha
    }
}

// Pega o ID do aparelho. Aceita LB123... e LB-123...
function extrairId(linha) {
    const achou = linha.match(/ID:\s*(LB-?[0-9A-F]+)/i)
    return achou ? achou[1].toUpperCase() : null
}

// Pergunta quem é o aparelho (INFO). Tenta 3 vezes, porque a placa pode estar reiniciando
// depois que a porta foi aberta.
async function identificarDispositivo(escritor, leitor, codificador) {
    for (let tentativa = 0; tentativa < 3; tentativa++) {
        await escritor.write(codificador.encode('INFO\n'))
        try {
            const linha = await esperarLinha(leitor, ['ID:'], 2500)
            return extrairId(linha)
        } catch (e) {
            if (!(e instanceof ErroTempo)) throw e
        }
    }
    throw new ErroAmigavel(
        'O dispositivo não respondeu. Confira se você escolheu o LiBraille, se o cabo USB-C transmite dados e se o aparelho está ligado.'
    )
}

// Envia o livro. "onEtapa" avisa em que ponto está: 'conectado', 'enviando' ou 'gravando'.
// Devolve { deviceId, bytesEnviados }.
export async function transferirParaDispositivo(resultado, { onEtapa } = {}) {
    if (!resultado?.binario_base64) {
        throw new ErroAmigavel('O conteúdo convertido não está mais disponível. Converta o arquivo novamente.')
    }

    let bytes
    try {
        bytes = base64ParaBytes(resultado.binario_base64)
    } catch {
        throw new ErroAmigavel('O arquivo convertido está corrompido. Converta o arquivo novamente.')
    }
    if (bytes.length === 0) throw new ErroAmigavel('O arquivo convertido está vazio.')
    if (bytes.length > LIMITE_CELAS) {
        throw new ErroAmigavel(
            `Este livro tem ${bytes.length.toLocaleString('pt-BR')} celas, e o dispositivo guarda no máximo ${LIMITE_CELAS.toLocaleString('pt-BR')}. Use um texto menor.`
        )
    }
    // Cada cela tem 6 pontos, então os valores vão de 0 a 63. Fora disso, algo está estranho no conversor.
    if (bytes.some((b) => b > 63)) {
        console.warn('[LiBraille] O arquivo convertido tem valores acima de 63 (uma cela tem 6 bits).')
    }

    // Plano B do Demo Day (veja config.js)
    if (TRANSFERENCIA_SIMULADA) {
        await esperar(600)
        console.warn('[LiBraille] Transferência simulada: nenhum dado foi enviado ao dispositivo.')
        return { deviceId: 'LB-SIMULADO', bytesEnviados: bytes.length, simulada: true }
    }

    if (!window.isSecureContext || !('serial' in navigator)) {
        throw new ErroAmigavel('Este navegador não envia livros por USB. Use o Google Chrome ou o Microsoft Edge, no computador.')
    }

    // IMPORTANTE: requestPort precisa ser chamado logo após o clique da pessoa
    // (o navegador só abre a janela de escolha de porta nesse momento).
    let porta
    try {
        porta = await navigator.serial.requestPort(FILTROS_USB.length ? { filters: FILTROS_USB } : {})
    } catch (err) {
        if (err.name === 'NotFoundError') {
            throw new ErroAmigavel('Nenhum dispositivo foi escolhido. Clique em Transferir e selecione a porta do LiBraille.')
        }
        throw new ErroAmigavel('Não foi possível acessar as portas USB. Confira a permissão do navegador.')
    }

    try {
        await porta.open({ baudRate: BAUD_RATE })
    } catch {
        throw new ErroAmigavel(
            'Não foi possível abrir a porta USB. Ela pode estar em uso por outro programa (feche o Monitor Serial do Arduino IDE).'
        )
    }

    const escritor = porta.writable.getWriter()
    const leitor = new LeitorSerial(porta.readable.getReader())
    const codificador = new TextEncoder()

    try {
        // 1. Confirma que é o LiBraille e pega o ID
        const idInicial = await identificarDispositivo(escritor, leitor, codificador)
        onEtapa?.('conectado')

        // 2. Avisa o tamanho e espera o aparelho ficar pronto
        await escritor.write(codificador.encode(`TRANSFER:${bytes.length}\n`))
        await esperarLinha(leitor, ['READY'], 5000)

        // 3. Envia o livro aos pedaços
        onEtapa?.('enviando')
        for (let i = 0; i < bytes.length; i += TAMANHO_PEDACO) {
            await escritor.write(bytes.subarray(i, i + TAMANHO_PEDACO))
        }

        // 4. Espera a confirmação (o aparelho grava na memória Flash)
        onEtapa?.('gravando')
        const tempoGravacao = 10000 + Math.ceil(bytes.length / 1024) * 200
        const final = await esperarLinha(leitor, ['OK:TRANSFERIDO'], tempoGravacao)
        const deviceId = extrairId(final) ?? idInicial

        // 5. Opcional: vincula o aparelho ao usuário (desligado por padrão, veja config.js)
        if (VINCULAR_DISPOSITIVO && deviceId) {
            api('/dispositivos/vincular', { method: 'POST', corpo: { device_id: deviceId } }).catch(() => {})
        }

        return { deviceId, bytesEnviados: bytes.length }
    } catch (e) {
        if (e instanceof ErroAmigavel) throw e
        if (e instanceof ErroTempo) {
            throw new ErroAmigavel('O dispositivo demorou para responder. Verifique o cabo USB-C e tente de novo.')
        }
        console.error('[LiBraille] Falha na transferência:', e)
        throw new ErroAmigavel('A conexão com o dispositivo foi interrompida. Reconecte o cabo e tente de novo.')
    } finally {
        // Ordem importa: primeiro solta as leituras e a escrita, depois fecha a porta
        await leitor.encerrar()
        try { escritor.releaseLock() } catch { /* ignora */ }
        try { await porta.close() } catch { /* ignora */ }
    }
}