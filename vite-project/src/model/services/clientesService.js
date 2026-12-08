import httpClient from '../api/httpClient.js'

// Clientes (GET /usuarios). O backend não pagina nem filtra: devolve todos os clientes, cada um com
// todos os seus pedidos e itens (clientes sem pedidos vêm com a lista vazia).
//
// Item: { idUsuario, nome, cpf, telefone, pedidos: [{ idPedido, dataHora, modalidade, statusPedido,
//   formaPagamento, valorTotal, pontosGerados, pontosGastos, observacoes, itens, combos }] }
//
// Busca, paginação e totais são calculados no front (ver model/entities/cliente.js).

export async function listar(signal) {
  const { data } = await httpClient.get('/usuarios', { signal })
  return Array.isArray(data) ? data : []
}
