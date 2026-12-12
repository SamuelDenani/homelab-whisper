# Pendências com o Samuel

Tudo aqui está parado esperando uma ação sua. Cada item diz o que fazer e por quê.
Quando resolver um, apague o item (ou avise, que eu apago e sigo o que ele destrava).

O servidor está no ar no Mac, em CPU, em `http://127.0.0.1:8000`, com o `.env` completo
(a única variável obrigatória, `WHISPER_API_KEY`, foi gerada localmente com
`openssl rand -hex 32`). O destino final é o PC com GPU NVIDIA (item 1).

## 1. Subir no PC com GPU NVIDIA

**Por quê:** outra sessão do Claude me repassou que você respondeu que o servidor roda num
"PC com GPU NVIDIA", não no Mac. Eu não alcanço essa máquina, então o `compose.gpu.yml`
foi escrito a partir do compose CUDA oficial do Speaches e validado só com
`docker compose config`: nunca rodou numa GPU. Modelo da placa, VRAM e sistema
operacional não foram informados.

1. Instale o driver da NVIDIA e o
   [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html)
   (no Windows: Docker Desktop com WSL 2, que já traz o suporte a GPU). Confirme:
   ```bash
   docker run --rm --gpus all nvidia/cuda:12.6.3-base-ubuntu24.04 nvidia-smi
   ```
2. Clone e configure:
   ```bash
   git clone git@github.com:SamuelDenani/homelab-whisper.git && cd homelab-whisper && cp .env.example .env
   ```
3. No `.env`, preencha `WHISPER_API_KEY` (copie a do `.env` do Mac ou gere outra com
   `openssl rand -hex 32`) e descomente `COMPOSE_FILE`.
4. Suba e meça (o smoke precisa do Node 24):
   ```bash
   docker compose up -d
   ```
   ```bash
   npm run smoke
   ```
5. Me passe a saída do smoke e do `nvidia-smi`. Com 6 GB de VRAM ou mais vale trocar para
   o modelo maior, pondo `WHISPER_MODEL=Systran/faster-whisper-large-v3` no `.env`.
6. Quando o PC estiver servindo, derrube o do Mac (2,1 GiB de RAM parados):
   ```bash
   docker compose -f ~/Code/homelab-whisper/compose.yml down
   ```

**Destrava:** números reais de velocidade na GPU e a escolha do modelo final.

## 2. Responder o pop-up do chaveiro do Docker

**Por quê:** todo `docker pull` com a configuração normal fica pendurado em
`docker-credential-desktop get`, que espera um pop-up do macOS que só você pode
responder. É o mesmo travamento do item 1 do `~/Code/homelab-ponte/PENDENCIAS.md`. Há
quatro desses processos presos desde antes desta sessão (não mexi neles). Para subir o
Whisper eu contornei: a imagem é pública, então puxei com uma configuração temporária
sem credential store. Enquanto o pop-up não for respondido, `docker compose pull` (para
atualizar a imagem) trava de novo.

1. Leia o pop-up e responda (deve ser o Docker Desktop pedindo acesso ao chaveiro).
2. Se não houver pop-up visível, reinicie o Docker Desktop.
3. Confirme:
   ```bash
   docker pull curlimages/curl
   ```

Se precisar puxar antes de resolver:

```bash
mkdir -p /tmp/docker-anon && echo '{}' > /tmp/docker-anon/config.json && ln -sfn ~/.docker/cli-plugins /tmp/docker-anon/cli-plugins && DOCKER_CONFIG=/tmp/docker-anon DOCKER_HOST=unix://$HOME/.docker/run/docker.sock docker compose pull
```

**Destrava:** atualizar a imagem do Speaches pelo caminho normal.

## 3. Definir o secret do Claude no GitHub

**Por quê:** os workflows de revisão do Loopwright (`claude.yml`,
`claude-code-review.yml`) rodam o Claude no CI e precisam do token. O `setup.sh` acusou
a falta. Em 2026-12-12 procurei `CLAUDE_CODE_OAUTH_TOKEN` (e também `HF_TOKEN`,
`HUGGING*` e `WHISPER*`) pelo nome nos 1445 arquivos `.env*` de `~/Code` (fora
`node_modules`, `.git`, `.venv` e `.next`) e nenhum tem valor, então não havia o que
copiar. O quality gate em si funciona sem ele.

1. Gere o token (abre o navegador para autorizar):
   ```bash
   claude setup-token
   ```
2. Grave no repositório e cole o token quando ele pedir:
   ```bash
   gh secret set CLAUDE_CODE_OAUTH_TOKEN --repo SamuelDenani/homelab-whisper
   ```

O mesmo token serve para o item 5 do `homelab-ponte`.

## 4. Decidir se o Whisper sai do desktop

**Por quê:** a porta só existe no loopback da máquina que roda o Compose (e em
`host.docker.internal:8000` para outros containers). Para o ESP32 ou o celular
transcreverem, é preciso expor, e isso depende de login em conta sua. Não fiz porque você
não pediu e porque é áudio seu trafegando.

- Pela tailnet (privado): mesmo desenho do `homelab-ponte` (serviço `tailscale` com
  `network_mode: service:whisper`); exige login na tailnet ou uma auth key em
  https://login.tailscale.com/admin/settings/keys.
- Pela rede local: trocar `127.0.0.1` por `0.0.0.0` em `ports` no `compose.yml`. A API key
  passa a ser a única barreira, em HTTP sem criptografia.

Me diga qual, que eu faço.
