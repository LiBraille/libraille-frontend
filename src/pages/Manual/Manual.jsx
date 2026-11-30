import { Link } from 'react-router-dom'
import { FaForward, FaBackward, FaPause } from 'react-icons/fa6'
import { usePageTitle } from '../../hooks/usePageTitle'
import { BOTOES, MODO_BOLSO, SINAIS } from '../../data/deviceControls'
import './manual.css'

const ICONES = { avancar: FaForward, retroceder: FaBackward, pausar: FaPause }

export default function Manual() {
  usePageTitle('Manual de uso')

  return (
    <div className="page-glow">
      <article className="manual" aria-labelledby="manual-titulo">
        <header className="manual-header">
          <h1 id="manual-titulo">Manual de <span>uso</span></h1>
          <p className="manual-lead">
            Aprenda a ligar o dispositivo, enviar um livro pelo site e ler com os três botões.
          </p>

          {/* Índice: ajuda quem usa leitor de tela a pular para a parte que quer */}
          <nav aria-label="Neste manual">
            <ul className="manual-index" role="list">
              <li><a href="#ligar">Ligando o aparelho</a></li>
              <li><a href="#enviar">Enviando um livro</a></li>
              <li><a href="#dispositivo">Conhecendo o dispositivo</a></li>
              <li><a href="#botoes">Os três botões</a></li>
              <li><a href="#modos">Modos de leitura</a></li>
              <li><a href="#extras">Funções extras</a></li>
              <li><a href="#sinais">Sinais táteis</a></li>
              <li><a href="#apagar">Apagando o livro</a></li>
            </ul>
          </nav>
        </header>

        <section id="ligar" aria-labelledby="ligar-titulo">
          <h2 id="ligar-titulo">1. Ligando o aparelho</h2>
          <ol className="manual-steps" role="list">
            <li>
              <strong>Ligue o cabo USB-C</strong> a uma fonte de energia de 5 V: um carregador de
              parede ou um power bank. Nesta versão, essa é a forma de manter o aparelho ligado
              sem o computador. A versão final deve funcionar com bateria interna.
            </li>
            <li>
              <strong>Espere a verificação inicial.</strong> Os 6 pinos sobem suavemente por 2
              segundos e voltam ao repouso. Isso confirma que o mecanismo está pronto.
            </li>
            <li>
              <strong>Comece a ler.</strong> O aparelho sempre inicia no modo manual, na última
              letra em que você parou na vez anterior.
            </li>
          </ol>
        </section>

        <section id="enviar" aria-labelledby="enviar-titulo">
          <h2 id="enviar-titulo">2. Enviando um livro</h2>
          <ol className="manual-steps" role="list">
            <li>
              <strong>Use o Google Chrome ou o Microsoft Edge, no computador.</strong> Outros
              navegadores não enviam livros por USB.
            </li>
            <li>
              <strong>Conecte o dispositivo ao computador</strong> com um cabo USB-C{' '}
              <strong>de dados</strong>. Alguns cabos de carregador só dão energia e não servem.
            </li>
            <li>
              <strong>Converta o livro.</strong> Abra o Conversor, escolha um arquivo{' '}
              <strong>TXT</strong> ou <strong>EPUB</strong> e aguarde. Quando terminar, toca um som
              e aparece o aviso em texto: Pronto para transferir.
            </li>
            <li>
              <strong>Clique em Transferir</strong> e, na janela do navegador, escolha a porta USB
              do dispositivo. O site avisa com texto cada etapa e, no fim, com som.
            </li>
            <li>
              <strong>Sinta a confirmação.</strong> Ao terminar de gravar, os pinos fazem uma onda
              dupla de baixo para cima e mostram a primeira cela do livro novo.
            </li>
            <li>
              <strong>Desconecte do computador</strong> e use o aparelho em qualquer tomada ou
              power bank.
            </li>
          </ol>
          <p className="manual-note">
            O aparelho guarda <strong>um livro por vez</strong>, de até{' '}
            <strong>65.536 caracteres</strong> (uma cela por caractere). Ao transferir um livro
            novo, ele ocupa o lugar do anterior. Se o livro for maior que o limite, o site avisa
            antes de enviar.
          </p>
          <p className="manual-note">
            A lista do Conversor vale só para a sessão: se você recarregar ou sair da página, ela
            é apagada. Isso não apaga o livro que já está no dispositivo.
          </p>
        </section>

        <section id="dispositivo" aria-labelledby="dispositivo-titulo">
          <h2 id="dispositivo-titulo">3. Conhecendo o dispositivo</h2>
          <p>
            O LiBraille tem <strong>uma célula de leitura</strong> no topo, com seis pinos em duas
            colunas de três. Ela mostra <strong>um caractere por vez</strong>: os pinos sobem e
            descem para formar cada letra em braille.
          </p>
          <p>
            Os pinos são numerados assim: <strong>1, 2 e 3</strong> na coluna da esquerda, de cima
            para baixo, e <strong>4, 5 e 6</strong> na coluna da direita, também de cima para
            baixo. Você vai precisar disso para entender os sinais táteis.
          </p>
          <p>
            Para ler, apoie a ponta do <strong>dedo indicador</strong> sobre a célula e deixe o
            dedo parado. Quem muda de caractere é o aparelho, não a sua mão.
          </p>
          <p>
            Na parte baixa da frente, em linha, ficam os <strong>três botões</strong>.
          </p>
        </section>

        <section id="botoes" aria-labelledby="botoes-titulo">
          <h2 id="botoes-titulo">4. Os três botões</h2>
          <p>
            Estão listados da esquerda para a direita. Você os reconhece pelo tato: os dois das
            pontas têm uma seta em relevo, e o do meio é totalmente liso.
          </p>

          <ul className="manual-buttons" role="list">
            {BOTOES.map(({ id, nome, tato, resumo, gestos }) => {
              const Icone = ICONES[id]
              return (
                <li key={id} className="manual-button">
                  <span className="manual-button__icon" aria-hidden="true"><Icone /></span>
                  <div>
                    <h3>{nome}</h3>
                    <p><em>{tato}</em></p>
                    <p>{resumo}</p>
                    <ul className="manual-gestures">
                      {gestos.map(({ quando, efeito }) => (
                        <li key={quando}>
                          <strong>{quando}:</strong> {efeito}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        <section id="modos" aria-labelledby="modos-titulo">
          <h2 id="modos-titulo">5. Modos de leitura</h2>

          <h3>Manual</h3>
          <p>
            É como o aparelho sempre começa. A célula fica parada, e você decide quando passar de
            um caractere para outro: <strong>Avançar</strong> vai para o próximo e{' '}
            <strong>Retroceder</strong> volta para o anterior, no seu tempo. Segurando um dos dois
            por 1 segundo, você pula de palavra em palavra.
          </p>

          <h3>Automático</h3>
          <p>
            Dê um toque rápido no botão do meio (o liso). A célula passa a trocar de caractere
            sozinha. Para pausar, toque no botão do meio de novo: o aparelho volta ao modo manual.
          </p>
          <p>
            No modo automático, <strong>Avançar</strong> aumenta a velocidade e{' '}
            <strong>Retroceder</strong> diminui. Cada troca de modo ou de velocidade é confirmada
            por 1 pulso rápido no pino 1.
          </p>
        </section>

        <section id="extras" aria-labelledby="extras-titulo">
          <h2 id="extras-titulo">6. Funções extras</h2>

          <h3>Marcador de página</h3>
          <p>
            Com a leitura pausada, dê <strong>dois toques rápidos</strong> no botão do meio. Os
            pinos 3 e 6 (a base da célula) ficam levantados por 3 segundos para confirmar.
          </p>

          <h3>Barra de progresso</h3>
          <p>
            Segure o botão do meio por <strong>1,5 segundo</strong>. Sobem de 1 a 6 pinos em
            sequência, mostrando quanto do livro você já leu. Por exemplo, 3 pinos significam
            metade do livro.
          </p>

          <h3>Modo bolso</h3>
          <p>
            <strong>{MODO_BOLSO.quando}:</strong> {MODO_BOLSO.efeito}
          </p>
        </section>

        <section id="sinais" aria-labelledby="sinais-titulo">
          <h2 id="sinais-titulo">7. Sinais táteis</h2>
          <p>
            O aparelho avisa o que está acontecendo movendo os pinos. Esta é a lista de sinais:
          </p>
          <div className="manual-table-wrap">
            <table className="manual-table">
              <caption className="sr-only">Sinais táteis do dispositivo</caption>
              <thead>
                <tr>
                  <th scope="col">Quando</th>
                  <th scope="col">O que você sente nos pinos</th>
                </tr>
              </thead>
              <tbody>
                {SINAIS.map(({ evento, sinal }) => (
                  <tr key={evento}>
                    <th scope="row">{evento}</th>
                    <td>{sinal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="apagar" aria-labelledby="apagar-titulo">
          <h2 id="apagar-titulo">8. Apagando o livro</h2>
          <p>
            Para apagar o livro, <strong>mantenha o botão do meio (o liso) pressionado por 10
            segundos</strong>. Se você soltar antes, nada acontece.
          </p>
          <p>
            O aparelho apaga o livro, volta ao texto padrão e confirma com{' '}
            <strong>3 pulsos rápidos nos 6 pinos juntos</strong>.
          </p>
          <p className="manual-note">
            Cuidado: depois de apagar, para ler o livro de novo será preciso converter e
            transferir outra vez. O site não apaga livros do dispositivo: só o botão físico faz
            isso.
          </p>
        </section>

        <footer className="manual-footer">
          <p>Pronto para ler um livro novo?</p>
          <div className="manual-footer__actions">
            <Link to="/conversor" className="btn btn--primary">Ir para o Conversor</Link>
            <Link to="/contato" className="btn btn--ghost">Falar com a equipe</Link>
          </div>
        </footer>
      </article>
    </div>
  )
}