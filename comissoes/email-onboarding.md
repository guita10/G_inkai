# Email de aceitação — comissões

O email que sai quando um pedido passa de **📥 Pedido novo** para
**Draft 0 — Esboço & Refs** na base de dados *Comissões — Guita_Ink*.
Arrastar o cartão para Draft 0 É o gesto de aceitar: é ele que dispara tudo.

Os campos entre `{}` vêm do cartão do Notion. O `{link_pdf}` é o link do
PDF da língua do cartão no Drive (Guita_Ink_Comissoes_PT.pdf ou
Guita_Ink_Commissions_EN.pdf), partilhado com o email do cliente no momento
do envio — o documento nunca fica público.

**O texto em vigor é o do prompt da tarefa agendada**; este ficheiro é a sua
cópia legível. Atualizado a 22 Nov 2026 (Frede: "acerta o email pelo PDF"):
o parágrafo do pagamento passou a depender do formato, como no PDF e nos
Termos. Antes pedia um sinal de 50% antes do esboço em todos os formatos.

**Desde 26 Dez 2026 o email vai desenhado** (Frede): as personagens com o 墨 no
topo, os dados do cartão num quadro e o guia em PDF anexado, sem links (o
conector do Gmail troca-os por google.com/url e o cliente via um aviso de
redirecionamento). Monta-o `email/faz.py --cliente`, que a tarefa descarrega
deste repositório num commit fixo e confere pelo sha256: mudar o ficheiro aqui
não muda o email, é preciso atualizar também o prompt da tarefa. Se a montagem
falhar (por exemplo, se o repositório passar a privado), a tarefa envia o texto
simples abaixo, com o link. A frase do guia, no desenhado, é "Segue em anexo um
guia curto…" / "I have attached a short guide…", e a do link e da conta saem.

Escolhe-se PT ou EN pela propriedade **Idioma** do cartão. Sem ela, PT.

---

## PT

**Assunto:** A tua comissão está aceite · Guita_Ink

```
Olá {nome},

Obrigado pela confiança. A tua comissão está aceite e já tem lugar na fila.

O que ficou combinado
  Formato: {produto}
  Valor: {preco} €
  Prazo estimado: {prazo}

Deixo-te aqui um guia curto com o processo todo: as quatro etapas, o que
acontece em cada uma, como funcionam os pagamentos e as alterações.

  {link_pdf}

Partilhei-o com este endereço, por isso abre com a conta que estás a usar.

O próximo passo é meu: entro em contacto contigo para validar a comissão com
a informação que me enviaste, para termos a certeza de que estamos os dois
alinhados e podemos dar início à comissão.

{pagamento}

Se entretanto te lembrares de mais alguma referência, manda. Nunca é demais.

Até já,
Frede

Guita_Ink · frederico@guitaink.com · @guita_ink
```

---

## EN

**Subject:** Your commission is confirmed · Guita_Ink

```
Hi {nome},

Thank you for trusting me with this. Your commission is confirmed and has a
place in the queue.

What we agreed
  Format: {produto}
  Price: {preco} €
  Estimated timeline: {prazo}

Here is a short guide to the whole process: the four stages, what happens at
each one, and how payments and revisions work.

  {link_pdf}

I shared it with this address, so open it with the account you are using.

The next step is mine: I will get in touch to confirm the commission against
the information you sent, so we are both aligned and can get started on it.

{pagamento}

If you remember any more references in the meantime, send them over. There is
no such thing as too many.

Talk soon,
Frede

Guita_Ink · frederico@guitaink.com · @guita_ink
```

---

## O parágrafo `{pagamento}`

Escolhe-se pela propriedade **Produto** do cartão, como o PDF diz dos
pagamentos.

**Headshot / Bust** (tudo de uma vez, antes de começar)

```
Depois dessa validação, envio-te um link para pagares a peça de uma vez só,
antes de começar. É com esse pagamento que a peça entra em produção: começo
pelo esboço e envio-to para aprovares. Daí em diante só avanço depois do teu
OK em cada etapa, para podermos corrigir cedo se algo não for como
imaginavas.
```

```
Once that is settled, I will send you a link to pay for the piece in one go,
before I start. That payment is what puts the piece into production: I start
with the sketch and send it over for your approval. From there I only move on
once you have said yes to each stage, so we can fix things early if anything
is off.
```

**Half Body, Full Body, Character Sheet** (metade quando o esboço é
aprovado, metade antes do ficheiro final)

```
Depois dessa validação, começo pelo esboço e envio-to para aprovares. Quando
o aprovares, envio-te um link para pagares metade do valor; a outra metade
fica para antes de te enviar o ficheiro final. Daí em diante só avanço depois
do teu OK em cada etapa, para podermos corrigir cedo se algo não for como
imaginavas.
```

```
Once that is settled, I start with the sketch and send it over for your
approval. When you approve it, I will send you a link to pay half of the
price; the other half comes before I send you the final file. From there I
only move on once you have said yes to each stage, so we can fix things early
if anything is off.
```

**Produto vazio**

```
Depois dessa validação, combinamos o pagamento como o guia explica para o teu
formato, e começo pelo esboço, que te envio para aprovares. Daí em diante só
avanço depois do teu OK em cada etapa, para podermos corrigir cedo se algo
não for como imaginavas.
```

```
Once that is settled, we will sort out payment as the guide explains for your
format, and I start with the sketch, which I send over for your approval.
From there I only move on once you have said yes to each stage, so we can fix
things early if anything is off.
```

## Regras do envio

O sistema só envia quando **todas** estas condições se verificam:

1. A fase é exactamente `Draft 0 — Esboço & Refs`
2. O campo **Email** está preenchido
3. **Onboarding enviado** está vazio

Depois de enviar, escreve a data em **Onboarding enviado**. É isso que impede
o mesmo cliente de receber o email duas vezes se o cartão voltar atrás e
avançar outra vez.

Se faltar o Email, o cartão fica de fora e é reportado, não se inventa nada.
Se faltar o Preço ou o Prazo, a linha correspondente sai do email em vez de
ir vazia ou com um valor adivinhado.
