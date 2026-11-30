import { useEffect, useState } from 'react'
import './preloader.css'

// Pontos Braille (1 a 6) de cada letra para soletrar "libraille"
const LETRAS_BRAILLE = {
    l: [1, 2, 3],
    i: [2, 4],
    b: [1, 2],
    r: [1, 2, 3, 5],
    a: [1],
    e: [1, 5],
}

// Ordem visual da grade 2x3: esquerda 1, 2, 3 e direita 4, 5, 6
const ORDEM_GRADE = [1, 4, 2, 5, 3, 6]

const PALAVRA = 'libraille'
const TEMPO_MINIMO_MS = 5000
const DURACAO_SAIDA_MS = 500

export default function Preloader() {
    const [visivel, setVisivel] = useState(true)
    const [saindo, setSaindo] = useState(false)
    const [indiceLetra, setIndiceLetra] = useState(0)

    // Passa suavemente pelas letras que formam "libraille"
    useEffect(() => {
        if (!visivel) return

        const intervalo = setInterval(() => {
            setIndiceLetra((atual) => (atual + 1) % PALAVRA.length)
        }, 420)

        return () => clearInterval(intervalo)
    }, [visivel])

    // Garante tempo mínimo na tela e aguarda o carregamento completo
    useEffect(() => {
        let timerMinimo
        let timerRemover
        let tempoMinimoCumprido = false
        let paginaCarregada = document.readyState === 'complete'

        const tentarFechar = () => {
            if (!tempoMinimoCumprido || !paginaCarregada) return
            setSaindo(true)
            timerRemover = setTimeout(() => {
                setVisivel(false)
            }, DURACAO_SAIDA_MS)
        }

        const aoCarregar = () => {
            paginaCarregada = true
            tentarFechar()
        }

        timerMinimo = setTimeout(() => {
            tempoMinimoCumprido = true
            tentarFechar()
        }, TEMPO_MINIMO_MS)

        if (!paginaCarregada) {
            window.addEventListener('load', aoCarregar, { once: true })
        }

        const fallback = setTimeout(() => {
            paginaCarregada = true
            tempoMinimoCumprido = true
            tentarFechar()
        }, 3500)

        return () => {
            clearTimeout(timerMinimo)
            clearTimeout(timerRemover)
            clearTimeout(fallback)
            window.removeEventListener('load', aoCarregar)
        }
    }, [])

    if (!visivel) return null

    const letraAtual = PALAVRA[indiceLetra]
    const pinosAtivos = LETRAS_BRAILLE[letraAtual] ?? []

    return (
        <div
            className={`preloader ${saindo ? 'preloader--saindo' : ''}`}
            role="status"
            aria-live="polite"
            aria-label="Carregando LiBraille"
        >
            <div className="preloader__conteudo">
                <div className="preloader__celula" aria-hidden="true">
                    {ORDEM_GRADE.map((ponto) => {
                        const levantado = pinosAtivos.includes(ponto)
                        return (
                            <span
                                key={ponto}
                                className={`preloader__pino ${levantado ? 'preloader__pino--ativo' : ''}`}
                            />
                        )
                    })}
                </div>

                <div className="preloader__textos">
                    <span className="preloader__titulo">LiBraille</span>
                    <span className="preloader__texto">Carregando...</span>
                </div>
            </div>
        </div>
    )
}