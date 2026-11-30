// Em desenvolvimento, o Vite repassa /traduzir ao back-end (veja vite.config.js).
// Em produção, defina VITE_API_URL no painel da hospedagem.
const API_URL = import.meta.env.VITE_API_URL ?? ''

// Envia o arquivo para o back-end converter em braille.
// Usa XMLHttpRequest porque o fetch não informa o progresso do envio.
export function converterArquivo(arquivo, { onProgress } = {}) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', `${API_URL}/traduzir?tabela=ptbr`)
        // Sem xhr.withCredentials: o cookie de login não é enviado (fase de demonstração).
        // Quando o conversor exigir sessão no back-end, volte com: xhr.withCredentials = true
        xhr.responseType = 'json'

        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) onProgress?.('upload', e.loaded / e.total)
        }
        xhr.upload.onload = () => onProgress?.('convertendo')   // enviado: o servidor está convertendo

        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) return resolve(xhr.response)
            const r = xhr.response
            reject(new Error(
                (typeof r?.detail === 'string' && r.detail) || r?.message ||
                (xhr.status === 401 ? 'Sua sessão expirou. Entre novamente.' : 'Não foi possível converter o arquivo.')
            ))
        }
        xhr.onerror = () => reject(new Error('Não foi possível conectar ao servidor. Verifique a internet e tente de novo.'))

        const form = new FormData()
        form.append('arquivo', arquivo)    // nome do campo combinado com o back-end
        xhr.send(form)
    })
}

// A transferência para o dispositivo (USB) fica em dispositivo.js
export { transferirParaDispositivo, contarCelas, LIMITE_CELAS } from './dispositivo'