// Chaves do Demo Day. Mude aqui; nenhum outro arquivo precisa mudar.

// true  = login, ativação, compra e doação são simulados (não falam com o back-end).
export const MODO_DEMO = true

// true  = o botão Transferir SIMULA o envio (plano B se o aparelho falhar no dia).
// false = transfere de verdade para o dispositivo, por cabo USB.
// Se usar a simulação na apresentação, diga isso.
export const TRANSFERENCIA_SIMULADA = false

// true  = depois de transferir, envia o ID do aparelho ao back-end para vincular ao usuário.
// Só ligue se o back-end tiver a rota /dispositivos/vincular. Se ligar, a Política de
// Privacidade precisa citar o identificador do dispositivo.
export const VINCULAR_DISPOSITIVO = false