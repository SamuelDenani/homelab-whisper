# homelab-whisper

Servidor de transcrição do homelab: [Speaches](https://github.com/speaches-ai/speaches)
(faster-whisper) com o modelo `large-v3-turbo`, atrás de uma API compatível com a da
OpenAI. Roda em um único Docker Compose, só no loopback: em CPU por padrão, ou na GPU
NVIDIA com a sobreposição `compose.gpu.yml`.

## Subir

```bash
cp .env.example .env   # preencha WHISPER_API_KEY (openssl rand -hex 32)
docker compose up -d
```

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
De outro container no desktop, o endereço é `http://host.docker.internal:8000`.
Sem a chave, a resposta é 403. `GET /health` responde sem autenticação.

## Conferir

```bash
npm run smoke
```

Transcreve `test/amostra.wav` (voz Luciana do macOS, 8 s) e falha se a taxa de erro por
palavra passar de 10%.

Medido em 2026-12-12 (Apple M5, Docker Desktop com 10 CPUs e 7,75 GiB, CPU int8):

| | |
|---|---|
| Taxa de erro na amostra | 0% |
| Velocidade | 4,2 s para 8,2 s de áudio (2x tempo real); 6,2 s na primeira, que carrega o modelo |
| RAM do container com o modelo carregado | 2,1 GiB |

Esses números são do Mac, onde o Docker não enxerga a GPU. No PC com NVIDIA, rode
`npm run smoke` e substitua a tabela pelo que ele medir.

O que está parado esperando você fica em [PENDENCIAS.md](PENDENCIAS.md).

## Desenvolver

```bash
npm install
npm test          # vitest
npm run typecheck
npm run lint
```

O quality gate é o [Loopwright](https://github.com/SamuelDenani/loopwright); veja `docs/loopwright/`.
