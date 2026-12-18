/**
 * A tela do mapeamento da entrada automática (#6607): o que o operador digita
 * vira o `field_map` que o PATCH grava, e o `field_map` salvo volta para a
 * tela sem perder o que ela não conhece.
 *
 * O PATCH grava o `field_map` INTEIRO (não faz merge), então montar o objeto
 * a partir só do que a tela mostra apagaria uma chave que outro caminho
 * gravou. Por isso `montarFieldMap` parte do mapa atual e só troca as chaves
 * desta tela.
 */
import type { WebhookFieldMap } from "@/lib/schemas/webhooks";

/** As listas de nomes de campo que a tela edita, na ordem em que aparecem. */
export const ALVOS_DO_MAPEAMENTO = ["name", "phone", "email", "consent"] as const;
export type AlvoDoMapeamento = (typeof ALVOS_DO_MAPEAMENTO)[number];

export interface EstadoDoMapeamento {
  /** Os nomes de campo de cada alvo, como o operador os digitou (separados por vírgula). */
  campos: Record<AlvoDoMapeamento, string>;
  /** A versão do texto de autorização que a pessoa leu. Vazio = sem versão. */
  versaoDoConsentimento: string;
}

function listaDeNomes(valor: unknown): string[] {
  if (!Array.isArray(valor)) return [];
  return valor.filter((item): item is string => typeof item === "string" && item.trim() !== "").map((item) => item.trim());
}

/** O `field_map` salvo, em texto para os campos da tela. O que não é lista de texto é ignorado. */
export function lerFieldMap(fieldMap: Record<string, unknown> | null | undefined): EstadoDoMapeamento {
  const mapa = fieldMap ?? {};
  const versao = mapa.consent_text_version;
  return {
    campos: {
      name: listaDeNomes(mapa.name).join(", "),
      phone: listaDeNomes(mapa.phone).join(", "),
      email: listaDeNomes(mapa.email).join(", "),
      consent: listaDeNomes(mapa.consent).join(", "),
    },
    versaoDoConsentimento: typeof versao === "string" ? versao.trim() : "",
  };
}

/** "a, b , ,a" → ["a", "b"]: corta espaço, tira vazio e repetido, mantém a ordem. */
export function separarNomes(texto: string): string[] {
  const vistos = new Set<string>();
  const nomes: string[] = [];
  for (const parte of texto.split(",")) {
    const nome = parte.trim();
    if (!nome || vistos.has(nome)) continue;
    vistos.add(nome);
    nomes.push(nome);
  }
  return nomes;
}

/**
 * O `field_map` a gravar: o atual, com as chaves desta tela trocadas pelo que
 * está na tela. Alvo vazio sai do mapa (volta aos nomes padrão, ou, no caso da
 * autorização, a não gravar nada), em vez de ficar como lista vazia.
 */
export function montarFieldMap(
  atual: Record<string, unknown> | null | undefined,
  estado: EstadoDoMapeamento,
): WebhookFieldMap {
  const resto: Record<string, unknown> = { ...(atual ?? {}) };
  for (const alvo of ALVOS_DO_MAPEAMENTO) delete resto[alvo];
  delete resto.consent_text_version;

  const mapa: Record<string, unknown> = { ...resto };
  for (const alvo of ALVOS_DO_MAPEAMENTO) {
    const nomes = separarNomes(estado.campos[alvo]);
    if (nomes.length > 0) mapa[alvo] = nomes;
  }
  const versao = estado.versaoDoConsentimento.trim();
  if (versao) mapa.consent_text_version = versao;
  return mapa as WebhookFieldMap;
}

/**
 * Os nomes de campo que a tela sugere: as perguntas do formulário desta fonte
 * e as chaves de primeiro nível que chegaram nos últimos recebimentos. Só os
 * NOMES: o valor de quem preencheu nunca é lido aqui.
 */
export function nomesSugeridos(
  perguntas: ReadonlyArray<{ key: string }>,
  recebidos: ReadonlyArray<{ payload_parsed: unknown }>,
): string[] {
  const nomes = new Set<string>();
  for (const pergunta of perguntas) {
    if (pergunta.key.trim()) nomes.add(pergunta.key.trim());
  }
  for (const recebido of recebidos) {
    const corpo = recebido.payload_parsed;
    if (!corpo || typeof corpo !== "object" || Array.isArray(corpo)) continue;
    for (const chave of Object.keys(corpo)) {
      if (chave.trim()) nomes.add(chave.trim());
    }
  }
  return [...nomes].sort((a, b) => a.localeCompare(b));
}

/** Acrescenta um nome sugerido ao texto do alvo, sem repetir. */
export function acrescentarNome(texto: string, nome: string): string {
  const nomes = separarNomes(texto);
  if (nomes.includes(nome)) return nomes.join(", ");
  return [...nomes, nome].join(", ");
}
