# Pendências com o Samuel

Tudo aqui está parado esperando uma ação sua. Cada item diz o que fazer e por quê.
Quando resolver um, apague o item (ou avise, que eu apago e sigo o que ele destrava).

O servidor está no ar no Mac, em CPU, em `http://127.0.0.1:8000`, e a central do Aro já
transcreve por ele. A chave da API ainda está no `.env`, onde foi gerada; o item 4 a leva para o
Bitwarden. O destino final é o PC com GPU NVIDIA (item 1).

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
3. No `.env`, descomente `COMPOSE_FILE`. A chave não vai no `.env`: instale a `bws` no PC e
   use o mesmo token da conta de máquina `whisper` (item 4).
4. Suba e meça (o smoke precisa do Node 24):
   ```bash
   ./start.sh
   ```
   ```bash
   ./start.sh smoke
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

## 3. Decidir se o Whisper sai do desktop

**Por quê:** a porta só existe no loopback da máquina que roda o Compose (e em
`host.docker.internal:8000` para outros containers). Para o ESP32 ou o celular
transcreverem, é preciso expor, e isso depende de login em conta sua. Não fiz porque você
não pediu e porque é áudio seu trafegando.

- Pela tailnet (privado): mesmo desenho do `homelab-ponte` (serviço `tailscale` com
  `network_mode: service:whisper`). A auth key já existe: `TS_AUTHKEY` está em
  `~/Code/.env` desde 2026-12-12. Não copiei para o `.env` daqui porque o Compose ainda não
  tem o serviço que a usa.
- Pela rede local: trocar `127.0.0.1` por `0.0.0.0` em `ports` no `compose.yml`. A API key
  passa a ser a única barreira, em HTTP sem criptografia.

Me diga qual, que eu faço. Isso passa a ser necessário quando o item 1 estiver de pé: a central
do Aro roda no Mac e vai precisar alcançar o PC (lá basta trocar `WHISPER_URL`). Minha
recomendação, registrada na RFC #2, é a tailnet.

## 4. Levar a chave da API para o Bitwarden

**Por quê:** a `WHISPER_API_KEY` está no `.env` deste Mac, e segredo não fica em `.env`. O
`./start.sh` já lê a chave do Bitwarden Secrets Manager; falta ela estar lá. Criar projeto, segredo
e conta de máquina é na sua conta, então fica com você.

1. Siga [docs/bitwarden.md](docs/bitwarden.md): projeto `homelab-whisper`, segredo
   `WHISPER_API_KEY` com o valor de hoje do `.env`, conta de máquina `whisper` só com leitura.
2. No Mac, na pasta do repositório:
   ```bash
   git switch main && git pull && ./start.sh
   ```
   ```bash
   ./start.sh smoke
   ```
   O smoke agora confere os quatro formatos que a central do Aro manda (wav, webm, ogg e m4a).
3. Não apague a linha do `.env` ainda: a central do Aro sobe lendo esse arquivo até a [issue #16](https://github.com/SamuelDenani/echo-dot-firmware/issues/16) do
   `echo-dot-firmware` que a leva para o Bitwarden entrar.

**Destrava:** nenhum segredo em `.env` no Whisper, e a central do Aro pode seguir o mesmo caminho.
