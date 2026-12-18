import { describe, expect, it } from "vitest";

import {
  acrescentarNome,
  lerFieldMap,
  montarFieldMap,
  nomesSugeridos,
  separarNomes,
} from "./mapeamento-de-campos";
import { webhookFieldMapSchema } from "@/lib/schemas/webhooks";

const VAZIO = { campos: { name: "", phone: "", email: "", consent: "" }, versaoDoConsentimento: "" };

describe("mapeamento dos campos da entrada automática", () => {
  it("lê o field_map salvo para os campos da tela, ignorando o que não é lista de texto", () => {
    expect(
      lerFieldMap({ name: ["full_name"], phone: ["cel", 3, ""], consent: ["sms_consent"], consent_text_version: " site-2026-12 ", email: "x" }),
    ).toEqual({
      campos: { name: "full_name", phone: "cel", email: "", consent: "sms_consent" },
      versaoDoConsentimento: "site-2026-12",
    });
    expect(lerFieldMap(null)).toEqual(VAZIO);
  });

  it("separa por vírgula, tira espaço, vazio e repetido, e mantém a ordem", () => {
    expect(separarNomes(" b, a , ,b,c ")).toEqual(["b", "a", "c"]);
  });

  it("monta o field_map com só o que a tela tem, e alvo vazio sai do mapa", () => {
    const mapa = montarFieldMap(
      { name: ["antigo"], consent: ["antigo_consent"], consent_text_version: "v1" },
      { campos: { name: "", phone: "cel, celular", email: "", consent: "sms_consent" }, versaoDoConsentimento: " site-2026-12 " },
    );
    expect(mapa).toEqual({ phone: ["cel", "celular"], consent: ["sms_consent"], consent_text_version: "site-2026-12" });
    expect(webhookFieldMapSchema.safeParse(mapa).success).toBe(true);
  });

  it("mantém a chave que a tela não mostra, porque o PATCH grava o mapa inteiro", () => {
    expect(montarFieldMap({ chave_futura: ["x"], consent: ["velho"] }, { ...VAZIO, campos: { ...VAZIO.campos, consent: "novo" } })).toEqual({
      chave_futura: ["x"],
      consent: ["novo"],
    });
  });

  it("tirar o campo de autorização e a versão deixa o mapa sem consentimento", () => {
    expect(montarFieldMap({ consent: ["sms_consent"], consent_text_version: "v1" }, VAZIO)).toEqual({});
  });

  it("sugere as perguntas do formulário e as chaves que chegaram, sem nunca ler o valor", () => {
    const sugeridos = nomesSugeridos(
      [{ key: "servico" }],
      [{ payload_parsed: { phone: "+15555550142", sms_consent: "true" } }, { payload_parsed: "texto" }, { payload_parsed: ["x"] }, { payload_parsed: null }],
    );
    expect(sugeridos).toEqual(["phone", "servico", "sms_consent"]);
    expect(sugeridos.join(" ")).not.toContain("+1555");
  });

  it("acrescenta o nome sugerido sem repetir", () => {
    expect(acrescentarNome("", "sms_consent")).toBe("sms_consent");
    expect(acrescentarNome("a, sms_consent", "sms_consent")).toBe("a, sms_consent");
    expect(acrescentarNome("a", "b")).toBe("a, b");
  });
});
