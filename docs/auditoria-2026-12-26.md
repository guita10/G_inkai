# Auditoria ao modo de trabalhar no site (26 Dez 2026)

Pedido do Frede: "Audit the workflow of the website and optimize. Also create
an agent to keep me updated and suggest better solutions".

## Corrigido

| Antes | Agora |
| --- | --- |
| Publicar eram cinco comandos à mão; um esquecido não dava erro | Um comando, `novo/tools/publica.py`, que só diz PRONTO se tudo passou |
| Os testes corriam uns a seguir aos outros; só o da linha lenta passava dos dois minutos | Correm ao mesmo tempo: cerca de um minuto, mais um para a linha lenta (parte 9) |
| Comparar com o que está no ar era feito de cada vez, à mão | `publicado.json` guarda o que está no ar; a contagem tem de bater com a do Netlify |
| O site não mandava cabeçalhos de segurança além do HTTPS | `novo/_headers` (vai no próximo zip). Sem CSP |
| O `CLAUDE.md` tinha 82 mil caracteres, lidos em cada sessão | As notas das skills passaram para `docs/skills.md`, sem perder nada |

## Para o Frede decidir, por ordem de importância

1. **O `main` do GitHub não tem o site.** Só lá está um zip antigo. O site
   vive em dois pull requests por juntar (#1 e depois #2), por isso uma
   sessão nova que comece pelo `main` não encontra nada, nem as regras.
2. **A revisão de segurança** (`seguranca-2026-11-24.md`, "Para o Frede
   decidir"): rever a lista com ele.
3. **O conteúdo tem duas casas.** Edita-se no site antigo (a raiz) e copia-se
   para o `novo/`. Já ninguém vê o antigo desde 18 Nov. Passar o conteúdo
   para o `novo/dados.js` e arquivar a raiz poupava metade das regras e dos
   testes. É um trabalho para fazer com calma, depois de a loja abrir.
4. **A tarefa das comissões**: FEITO no mesmo dia. Uma tarefa nova só com
   Gmail, Notion e Drive; a antiga ficou desligada.
5. **O formulário das comissões** é um email já escrito, com as opções entre
   parênteses. Convém ver se um cliente a sério o preenche ou o manda em
   branco; até lá, não mexer.

## O agente

Uma tarefa agendada, todas as segundas de manhã, que só lê (Netlify, Shopify,
Gmail, Notion) e escreve um relatório curto: o que mudou, o que precisa do
Frede e no máximo duas sugestões. O texto que a guia vive na própria tarefa.
