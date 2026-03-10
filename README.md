# gpg backup by paperkey

Generate a printable HTML backup of your GPG secret key with paperkey text and QR code.

## Table of Contents

- [Requirements](#requirements)
- [Installation](#installation)
- [Usage](#usage)

## Requirements

- [mise](https://mise.jdx.dev/)
- [paperkey](https://www.jabberwocky.com/software/paperkey/)
- [qrtool](https://github.com/sorairolake/qrtool)
- [zbarimg](https://github.com/mchehab/zbar) (optional, for QR restore)
- [imagesnap](https://github.com/rharder/imagesnap) (optional, for QR snapshot)

## Installation

```bash
git clone https://github.com/<user>/gpg-paperkey-html.git
cd gpg-paperkey-html
mise install
pnpm install
pnpm build
```

## Usage

```bash
./paperkey-html.mjs <FINGERPRINT> [-o output.html]
```

export gpg public key:

``` bash
gpg --export <FINGERPRINT> > pub-key.gpg
```

### Restore

(optional) キーサーバからpublic keyを取得する場合:

```bash
gpg --keyserver keys.openpgp.org --recv-keys <FINGERPRINT>
gpg --export <FINGERPRINT> > pub-key.gpg
```

from text:

紙に印刷されたpaperkey textを `paperkey.txt` に書き出してからリストアする。

```bash
paperkey --pubring pub-key.gpg --secrets paperkey.txt | gpg --import
```

from QR:

QRコードを撮影した写真から zbarimg で読み取りリストアする。

```bash
zbarimg --raw -q --set '*.binary' snapshot.jpg \
  | head -c -1 \
  | paperkey --input-type raw --pubring pub-key.gpg \
  | gpg --import
```

- `--set '*.binary'` : バイナリモードで出力(UTF-8エンコーディング変換を回避)
- `head -c -1` : zbarimgが付加する末尾の改行(0x0A)を除去。macOSのBSD headは `-c -1` 非対応のため `perl -0777 -pe 'chop'` で代替

### Restore verification with podman (passコマンドで鍵を使う確認が含まれています)

QRコードの写真から復元できることをpodmanコンテナ内で検証する。

1. Take a snapshot of the printed QR code:

```bash
imagesnap -d 'FaceTime HD Camera' snapshot.jpg
```

2. Start a podman container with the required files mounted:

```bash
podman run -it --rm \
  -v ~/.password-store:/root/.password-store:ro \
  -v ./pub-key.gpg:/tmp/pub-key.gpg:ro \
  -v ./snapshot.jpg:/tmp/snapshot.jpg:ro \
  debian:bookworm bash
```

3. Inside the container, install dependencies and restore the key:

```bash
apt-get update && apt-get install -y paperkey zbar-tools gnupg pass

zbarimg --raw -q --set '*.binary' /tmp/snapshot.jpg \
  | head -c -1 \
  | paperkey --input-type raw --pubring /tmp/pub-key.gpg \
  | gpg --batch --pinentry-mode loopback --import
```

- `--set '*.binary'` : バイナリモードで出力(UTF-8エンコーディング変換を回避)
- `head -c -1` : zbarimgが付加する末尾の改行(0x0A)を除去

4. Verify with pass:

```bash
pass show <entry>
```
