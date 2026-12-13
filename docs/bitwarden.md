# A chave da API no Bitwarden

A `WHISPER_API_KEY` mora no Bitwarden Secrets Manager. O `./start.sh` pede o token de acesso da
conta de máquina `whisper`, lê a chave com `bws run` e a entrega ao `docker compose up -d` (ou ao
smoke). É o mesmo desenho do `subir.sh` da `homelab-ponte`; a CLI `bws` é a mesma.

## Uma vez só

1. No Secrets Manager, crie o projeto `homelab-whisper` com um segredo de nome exatamente
   `WHISPER_API_KEY`. Use o valor que está hoje no `.env` daqui: a central do Aro já sobe com ele, e
   mantê-lo evita trocar a chave nos dois lados de uma vez.
2. Crie a conta de máquina `whisper`, com leitura só nesse projeto, e gere um token de acesso para
   ela. Guarde o token no seu cofre do Bitwarden.
3. A `bws` já instalada para a ponte serve (com `bws config state-opt-out true`). Se ainda não
   tiver, o passo a passo está no `docs/duet.md` da `homelab-ponte`.

## Toda vez que for subir ou recriar

```bash
./start.sh          # docker compose up -d
./start.sh smoke    # confere os quatro formatos do Aro
```

Cole o token quando ele pedir; nada aparece na tela. Se o segredo faltar no projeto, ele diz e não
mexe no container que está no ar.

## A central do Aro

A central lê a mesma chave. O desenho é uma conta de máquina própria, `aro-hub`, com leitura no
mesmo projeto, para que cada lado possa ser revogado sem derrubar o outro. A mudança é no
`echo-dot-firmware`, na issue [#16](https://github.com/SamuelDenani/echo-dot-firmware/issues/16). Até ela entrar, a central continua subindo com
`--env-file` apontando para o `.env` daqui.

Só depois disso apague a linha `WHISPER_API_KEY` do `.env`. O container da central guarda a chave
da última subida, então apagar antes só quebra a próxima reconstrução dela.

## O que saber

- Trocou a chave no Bitwarden? Rode `./start.sh` aqui e suba a central de novo: os dois só leem na
  subida.
- O Docker guarda o ambiente de cada container na configuração interna dele, em disco. Quem lê
  `docker inspect` vê a chave; isso vale para qualquer segredo passado a um container.
