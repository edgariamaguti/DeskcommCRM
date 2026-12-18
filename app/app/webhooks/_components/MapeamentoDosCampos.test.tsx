import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MapeamentoDosCampos } from "./MapeamentoDosCampos";
import type { WebhookSourceEvent, WebhookSourceRow } from "@/hooks/webhooks/useWebhookSources";

const mutateAsync = vi.fn();
vi.mock("@/hooks/webhooks/useWebhookSources", () => ({
  useUpdateWebhookSource: () => ({ isPending: false, mutateAsync }),
}));

const FONTE: WebhookSourceRow = {
  id: "src-1",
  organization_id: "org-1",
  name: "Site",
  path_token: "tok-abc",
  is_active: true,
  authorize_ai_on_capture: false,
  update_existing_lead_on_capture: false,
  reuse_open_lead_on_capture: false,
  kind: "lead_capture",
  last_received_at: null,
  default_pipeline_id: "p-1",
  default_stage_id: "s-1",
  redirect_to: null,
  field_map: { name: ["full_name"] },
  form_fields: [],
  has_secret: false,
  meta_page_id: null,
  meta_lead_retrieval: false,
  has_meta_page_token: false,
  created_at: "2026-12-18T10:00:00Z",
  updated_at: "2026-12-18T10:00:00Z",
  last_change_actor_kind: null,
  last_change_at: null,
};

const RECEBIDO: WebhookSourceEvent = {
  id: "ev-1",
  created_at: "2026-12-18T10:00:00Z",
  valid_signature: null,
  payload_parsed: { full_name: "Ana", sms_consent: "true" },
  status: "processed",
};

describe("a tela do mapeamento dos campos", () => {
  it("mostra o mapa salvo, sugere o campo que chegou e grava o mapa inteiro", async () => {
    mutateAsync.mockResolvedValue({ data: { ...FONTE, field_map: { name: ["full_name"], consent: ["sms_consent"], consent_text_version: "site-2026-12" } } });
    render(<MapeamentoDosCampos source={FONTE} events={[RECEBIDO]} />);

    expect((screen.getByLabelText("Campo do nome") as HTMLInputElement).value).toBe("full_name");
    const salvar = screen.getByRole("button", { name: "Salvar mapeamento" });
    expect(salvar).toHaveProperty("disabled", true);

    await userEvent.click(screen.getByRole("button", { name: "Campo de autorização: sms_consent" }));
    await userEvent.type(screen.getByLabelText("Versão do texto de autorização"), "site-2026-12");
    expect(salvar).toHaveProperty("disabled", false);
    await userEvent.click(salvar);

    expect(mutateAsync).toHaveBeenCalledWith({
      id: "src-1",
      field_map: { name: ["full_name"], consent: ["sms_consent"], consent_text_version: "site-2026-12" },
    });
    expect(await screen.findByRole("button", { name: "Salvar mapeamento" })).toHaveProperty("disabled", true);
  });
});
