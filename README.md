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

## Installation

```bash
git clone https://github.com/<user>/gpg-paperkey-html.git
cd gpg-paperkey-html
mise install
pnpm install
```

## Usage

```bash
./paperkey-html.mjs <FINGERPRINT> [-o output.html]
```

export gpg public key:

``` bash
gpg --export <FINGERPRINT> > pub-key.gpg
```

### Dry run

from text:

```bash
grep 'paperkey-text' dist/paperkey-backup.html \
  | sed 's/.*<code[^>]*>//;s/<\/code>//' \
  | paperkey --pubring <path/to/file/public key.gpg> \
  | gpg --import --dry-run
```

from qr:

```bash
grep 'paperkey-qr' dist/paperkey-backup.html \
  | grep -o 'base64,[^"]*' \
  | sed 's/base64,//' \
  | base64 -d \
  | qrtool decode \
  | paperkey --input-type raw --pubring <path/to/file/public key.gpg> \
  | gpg --import --dry-run
```

### Restore

from text:

```bash
grep 'paperkey-text' dist/paperkey-backup.html \
  | sed 's/.*<code[^>]*>//;s/<\/code>//' \
  | paperkey --pubring <path/to/file/public key.gpg> \
  | gpg --import
```

from qr:

```bash
grep 'paperkey-qr' dist/paperkey-backup.html \
  | grep -o 'base64,[^"]*' \
  | sed 's/base64,//' \
  | base64 -d \
  | qrtool decode \
  | paperkey --input-type raw --pubring <path/to/file/public key.gpg> \
  | gpg --import
```

### 写真のQRから復元するには
[zbarimg](https://github.com/mchehab/zbar)

```bash
zbarimg --raw -q snapshot.jpg \
  | iconv -f utf-8 -t iso-8859-1 | perl -0777 -pe 'chop' \
  | paperkey --input-type raw --pubring <path/to/file/public key.gpg> \
  | gpg --import --dry-run
```

- iconv -f utf-8 -t iso-8859-1 : 0x7F超のバイトがUTF-8の2バイトに膨張するのを元に戻す
- perl -0777 -pe 'chop' : zbarimgが付加する末尾の改行(0x0A)を除去(macOSのheadは -c -1 不可)
