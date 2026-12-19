---
impacto: capacidade_nova
secao: adicionado
titulo: A entrada automática genérica grava no contato a autorização que a pessoa deu no formulário
---

Quem capta lead pelo formulário do próprio site, pela entrada automática genérica, pode escolher em `field_map.consent` qual campo traz a resposta de autorização. "Sim" grava a concessão de marketing no contato, com a entrada como fonte e, se a entrada declarar `field_map.consent_text_version`, o texto que a pessoa leu. "Não" grava a recusa e deixa a atividade na linha do tempo, como o Respondi já fazia. Campo vazio, ausente ou com resposta que não se entende não grava nada. Quem já era contato também recebe a resposta deste envio. Sem `field_map.consent`, nada muda para nenhuma entrada que já existe. A escolha fica na tela da entrada, em "Mapeamento dos campos", que também deixa apontar quais campos trazem nome, telefone e e-mail e sugere os nomes que já chegaram nos últimos envios. Na entrada que autoriza a IA na captação, a recusa deste campo também impede a autorização, como a do Respondi. Crédito: @edgariamaguti.
