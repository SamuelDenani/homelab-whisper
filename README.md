# homelab-whisper

Servidor de transcrição do homelab: [Speaches](https://github.com/speaches-ai/speaches)
(faster-whisper) com o modelo `large-v3-turbo`, atrás de uma API compatível com a da
OpenAI. Roda em um único Docker Compose, só no loopback: em CPU por padrão, ou na GPU
NVIDIA com a sobreposição `compose.gpu.yml`.

## Subir

```bash
cp .env.example .env   # só as opções; a chave não vai aqui
./start.sh             # pede o token de acesso do Bitwarden e roda docker compose up -d
```

A chave da API (`WHISPER_API_KEY`) vem do Bitwarden Secrets Manager, nunca do `.env`: passo a
passo em [docs/bitwarden.md](docs/bitwarden.md). Um `docker compose up` direto falha por falta
da chave; `logs`, `ps`, `restart` e `stop` funcionam como sempre.

No PC com GPU NVIDIA (com o [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html)
instalado), descomente `COMPOSE_FILE` no `.env` antes de subir. Essa sobreposição ainda não
foi testada em hardware; veja o [PENDENCIAS.md](PENDENCIAS.md).

A primeira subida baixa o modelo (1,6 GB) para o volume `modelos`; o container só fica
`healthy` depois disso.

## Usar

```bash
curl http://127.0.0.1:8000/v1/audio/transcriptions \
  -H "Authorization: Bearer $WHISPER_API_KEY" \
  -F file=@audio.wav -F model=deepdml/faster-whisper-large-v3-turbo-ct2 -F language=pt
```

Qualquer cliente da API da OpenAI funciona com `base_url=http://127.0.0.1:8000/v1`.

### Contrato com o Aro

A central do [Aro](https://github.com/SamuelDenani/echo-dot-firmware) (`hub/hub.ts`) é o cliente
principal. Ela chama `POST /v1/audio/transcriptions` com `model`, `language=pt`,
`response_format=json` e o arquivo `fala.<extensão>`, e lê só o campo `text`. O áudio chega em um
destes formatos, e o smoke confere os quatro:

| Quem grava | Content-Type | Arquivo |
|---|---|---|
| O aparelho | `audio/wav` | `fala.wav` |
| Chrome e Android | `audio/webm` | `fala.webm` |
| Firefox | `audio/ogg` | `fala.ogg` |
| Safari | `audio/mp4` | `fala.m4a` |

A central espera até 30 s pela resposta e ouve no máximo 4 falas de uma vez. Ela lê a mesma
`WHISPER_API_KEY` do Bitwarden e alcança o servidor em `http://host.docker.internal:8000`.
Desenho e decisões na RFC [#2](https://github.com/SamuelDenani/homelab-whisper/issues/2).
De outro container no desktop, o endereço é `http://host.docker.internal:8000`.
Sem a chave, a resposta é 403. `GET /health` responde sem autenticação.

## Conferir

```bash
./start.sh smoke
```

Transcreve a amostra (voz Luciana do macOS, 8 s) em wav, webm, ogg e m4a, do jeito que a central
do Aro manda, e falha se a taxa de erro por palavra de qualquer um passar de 10%. Os três
formatos comprimidos foram gerados do `test/amostra.wav` com o ffmpeg (opus a 32 kb/s nos dois
primeiros, AAC a 64 kb/s no m4a).

Medido em 2026-12-12 (Apple M5, Docker Desktop com 10 CPUs e 7,75 GiB, CPU int8):

| | |
|---|---|
| Taxa de erro na amostra | 0% |
| Velocidade | 4,2 s para 8,2 s de áudio (2x tempo real); 6,2 s na primeira, que carrega o modelo |
| RAM do container com o modelo carregado | 2,1 GiB |

Esses números são do Mac, onde o Docker não enxerga a GPU, e só do wav. No PC com NVIDIA, rode
`./start.sh smoke` e substitua a tabela pelo que ele medir.

O que está parado esperando você fica em [PENDENCIAS.md](PENDENCIAS.md).

## Desenvolver

```bash
npm install
npm test          # vitest
npm run typecheck
npm run lint
```

O quality gate é o [Loopwright](https://github.com/SamuelDenani/loopwright); veja `docs/loopwright/`.
