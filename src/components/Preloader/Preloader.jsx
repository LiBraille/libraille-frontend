import { useEffect, useState } from 'react'
import './preloader.css'

// Ordem visual da grade 2x3: esquerda 1, 2, 3 e direita 4, 5, 6
const ORDEM_GRADE = [1, 4, 2, 5, 3, 6]

// Combinações de pinos para ir alternando durante o carregamento
const PADROES_ANIMACAO = [
    [1],
    [1, 2],
    [1, 2, 3],
    [1, 4],
    [1, 2, 4, 5],
    [2, 3, 4],
    [1, 3, 5],
    [1, 2, 3, 4, 5, 6],
]

export default function Preloader() {
    const [visivel, setVisivel] = useState(true)
    const [saindo, setSaindo] = useState(false)
    const [indicePadrao, setIndicePadrao] = useState(0)

    // Alterna os pinos levantados de tempos em tempos
    useEffect(() => {
        if (!visivel) return

        const intervalo = setInterval(() => {
            setIndicePadrao((atual) => (atual + 1) % PADROES_ANIMACAO.length)
        }, 280)

        return () => clearInterval(intervalo)
    }, [visivel])

    // Espera o carregamento da página para iniciar a saída suave
    useEffect(() => {
        const iniciarSaida = () => {
            setSaindo(true)
            const timer = setTimeout(() => {
                setVisivel(false)
            }, 450)
            return () => clearTimeout(timer)
        }

        if (document.readyState === 'complete') {
            return iniciarSaida()
        }

        window.addEventListener('load', iniciarSaida, { once: true })

        // Garantia caso algum recurso demore demais
        const fallback = setTimeout(iniciarSaida, 2500)

        return () => {
            window.removeEventListener('load', iniciarSaida)
            clearTimeout(fallback)
        }
    }, [])

    if (!visivel) return null

    const pinosAtivos = PADROES_ANIMACAO[indicePadrao]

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

                <span className="preloader__titulo">LiBraille</span>
                <span className="preloader__texto">Carregando…</span>
            </div>
        </div>
    )
}