"use client";

import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/hooks/i18n/useT";
import {
  useUpdateWebhookSource,
  type WebhookSourceEvent,
  type WebhookSourceRow,
} from "@/hooks/webhooks/useWebhookSources";
import {
  ALVOS_DO_MAPEAMENTO,
  acrescentarNome,
  lerFieldMap,
  montarFieldMap,
  nomesSugeridos,
  type AlvoDoMapeamento,
  type EstadoDoMapeamento,
} from "@/lib/webhooks/mapeamento-de-campos";

interface Props {
  source: WebhookSourceRow;
  events: readonly WebhookSourceEvent[];
}

/**
 * Qual campo do formulário vira nome, telefone, e-mail e autorização (#6607).
 *
 * Nome, telefone e e-mail já têm nomes padrão que a captação reconhece
 * sozinha; o que se digita aqui é lido ANTES deles. A autorização não tem
 * padrão de propósito: um campo com nome parecido que não é autorização
 * viraria concessão por engano.
 */
export function MapeamentoDosCampos({ source, events }: Props) {
  const t = useT();
  const update = useUpdateWebhookSource();
  /**
   * `source` é snapshot (ver `SourceDetail`): a resposta do PATCH é o dado
   * mais fresco. O id junto evita mostrar o mapa de uma fonte no painel de
   * outra.
   */
  const [salvo, setSalvo] = React.useState<{ id: string; fieldMap: Record<string, unknown> }>({
    id: source.id,
    fieldMap: source.field_map ?? {},
  });
  const fieldMapAtual = salvo.id === source.id ? salvo.fieldMap : source.field_map ?? {};
  const [rascunho, setRascunho] = React.useState<{ id: string; estado: EstadoDoMapeamento }>(() => ({
    id: source.id,
    estado: lerFieldMap(source.field_map),
  }));
  const estado = rascunho.id === source.id ? rascunho.estado : lerFieldMap(source.field_map);
  const sujo = JSON.stringify(estado) !== JSON.stringify(lerFieldMap(fieldMapAtual));
  const rotulos: Record<AlvoDoMapeamento, string> = {
    name: t("Campo do nome"),
    phone: t("Campo do telefone"),
    email: t("Campo do e-mail"),
    consent: t("Campo de autorização"),
  };
  const sugestoes = React.useMemo(() => nomesSugeridos(source.form_fields ?? [], events), [source.form_fields, events]);

  const mudarCampo = (alvo: AlvoDoMapeamento, texto: string) =>
    setRascunho({ id: source.id, estado: { ...estado, campos: { ...estado.campos, [alvo]: texto } } });
  const mudarVersao = (versao: string) =>
    setRascunho({ id: source.id, estado: { ...estado, versaoDoConsentimento: versao } });

  const salvar = async () => {
    const fieldMap = montarFieldMap(fieldMapAtual, estado);
    try {
      const res = await update.mutateAsync({ id: source.id, field_map: fieldMap });
      const gravado = res.data.field_map ?? fieldMap;
      setSalvo({ id: source.id, fieldMap: gravado });
      setRascunho({ id: source.id, estado: lerFieldMap(gravado) });
      toast.success(t("Mapeamento dos campos salvo."));
    } catch {
      /* erro já mostrado pelo showApiError */
    }
  };

  return (
    <section className="space-y-3">
      <div className="space-y-1">
        <p className="text-sm font-medium text-text">{t("Mapeamento dos campos")}</p>
        <p className="text-xs text-muted-foreground">
          {t("Diga qual campo do seu formulário traz cada dado. Separe mais de um nome por vírgula. Nome, telefone e e-mail também são reconhecidos pelos nomes comuns; o que você digitar aqui é lido antes deles.")}
        </p>
      </div>
      {ALVOS_DO_MAPEAMENTO.map((alvo) => (
        <div key={alvo} className="space-y-1">
          <Label htmlFor={`mapeamento-${alvo}`}>{rotulos[alvo]}</Label>
          <Input
            id={`mapeamento-${alvo}`}
            value={estado.campos[alvo]}
            maxLength={600}
            onChange={(event) => mudarCampo(alvo, event.target.value)}
            placeholder={alvo === "consent" ? "sms_consent" : undefined}
          />
          {alvo === "consent" ? (
            <p className="text-xs text-muted-foreground">
              {t("A resposta “sim” grava no contato a autorização de marketing, com esta fonte como origem, e a resposta “não” grava a recusa. Campo ausente ou vazio não grava nada. Sem campo de autorização, nada muda.")}
            </p>
          ) : null}
          {sugestoes.length > 0 ? (
            <div className="flex flex-wrap gap-1" aria-label={t("Campos que já chegaram")}>
              {sugestoes.map((nome) => (
                <Button
                  key={nome}
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs"
                  aria-label={`${rotulos[alvo]}: ${nome}`}
                  onClick={() => mudarCampo(alvo, acrescentarNome(estado.campos[alvo], nome))}
                >
                  {nome}
                </Button>
              ))}
            </div>
          ) : null}
        </div>
      ))}
      <div className="space-y-1">
        <Label htmlFor="mapeamento-versao-do-consentimento">{t("Versão do texto de autorização")}</Label>
        <Input
          id="mapeamento-versao-do-consentimento"
          value={estado.versaoDoConsentimento}
          maxLength={60}
          onChange={(event) => mudarVersao(event.target.value)}
          placeholder="site-2026-12"
        />
        <p className="text-xs text-muted-foreground">
          {t("Fica gravada junto com a autorização, para saber qual texto a pessoa leu. Troque quando mudar o texto do formulário.")}
        </p>
      </div>
      <Button
        type="button"
        variant="secondary"
        disabled={!sujo || update.isPending}
        onClick={() => void salvar()}
      >
        {update.isPending ? t("Salvando…") : t("Salvar mapeamento")}
      </Button>
    </section>
  );
}
