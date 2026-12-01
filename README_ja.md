# Amical(Linux 移植版)

[English README](README.md)

このリポジトリは、音声入力アプリ [Amical](https://github.com/amicalhq/amical) を Linux で動くようにしたフォークです。
キーを押しながら話すと、その内容がカーソル位置に入力されます。

- 上流の Amical は macOS と Windows 向けで、Linux には対応していません。
- このフォークは、上流の `main` を取り込みながら、`develop_ubuntu` ブランチで Linux 対応を加えています。
- 動作を確認しているのは、Ubuntu 26.04 LTS(GNOME、Wayland セッション)です。

## ダウンロード

[Releases](https://github.com/tsdhgm/amical/releases) から `.deb` か AppImage を取得してください。
タグは `v<上流のバージョン>-linux.N` の形式です(例: `v1.13.4-linux.2`)。

```bash
sudo apt install ./amical_<version>_amd64.deb
```

## 必要な準備

```bash
sudo apt install wl-clipboard ydotool gstreamer1.0-plugins-good pulseaudio-utils
sudo usermod -aG input $USER          # 実行後、ログインし直す
systemctl --user enable --now ydotool
```

- Wayland セッションが必要です。X11 セッションには対応していません。
- 詳しい手順は、[README.md の「Linux Setup」](README.md#linux-setup)と [apps/desktop/docs/linux-setup.md](apps/desktop/docs/linux-setup.md) にあります(英語)。

## 1.1.0 系から上げる前に

Amical 1.13 は `~/.config/Amical` のデータベースを更新します。
更新後に 1.1.0 系(`v1.1.0-linux.N`)へ戻すと、設定が初期化され、音声を処理できなくなります。
戻す可能性がある場合は、先にバックアップしてください。

```bash
cp -a ~/.config/Amical ~/.config/Amical.backup
```

## 日本語の文書

- [Linux 移植の記事](apps/desktop/docs/linux-porting-article_ja.md)
- [上流を取り込むときの注意点](apps/desktop/docs/linux-upstream-sync-notes_ja.md)
- [.deb パッケージの作り方](apps/desktop/docs/linux-deb-packaging_ja.md)
- [ビルドスクリプトの記事](apps/desktop/docs/linux-build-scripts-article_ja.md)
- [サンドボックスの記事](apps/desktop/docs/linux-sandbox-article_ja.md)
- [OAuth まわりの変更の記事](apps/desktop/docs/linux-oauth-changes-article_ja.md)

## Linux の他の音声入力ソフト(2026 年 12 月時点)

2026 年のはじめには、Ubuntu で実用になる音声入力ソフトは見当たりませんでした。
2026 年 12 月に改めて検索したところ、Wayland で使えるとされるソフトが複数見つかりました。

以下は検索結果の要約です。**どれも実機では試していません。**
情報の多くは、開発元の説明や比較ブログの記述です。

### 見つかったソフト

| ソフト | 種類 | 概要 |
|---|---|---|
| [Vocalinux](https://github.com/VocaHQ/vocalinux) | オープンソース(AGPL-3.0) | 完全オフライン。whisper.cpp、Whisper、VOSK、Parakeet などを選べる。X11 と Wayland に対応。ベータ版。 |
| [Handy](https://github.com/cjpais/handy) | オープンソース(MIT) | Whisper をローカルで実行する。キーを押している間だけ録音する方式。 |
| [Voxtype](https://github.com/peteonrails/voxtype) | オープンソース | Wayland 向けに作られている。キーを押している間だけ録音する方式。 |
| Speech Note | オープンソース(Flatpak) | 音声入力、読み上げ、翻訳をまとめた GUI アプリ。Wayland では ydotool が必要。 |
| Superwhisper | 商用 | Linux 版がプレビュー中。Ubuntu 24.04 以降、Wayland、GNOME に対応とされる。 |
| Myna(Canonical 製) | 技術プレビュー | Ubuntu 26.10 以降向け。26.04 は対象外。 |
| Wispr Flow | 商用 | Linux 版はない。順番待ちリストのみ。 |

### 日本語の認識

Whisper 系のエンジンを使えるソフトなら、日本語の認識そのものはできるはずです。

| ソフト | 日本語の認識 | 根拠 |
|---|---|---|
| Voxtype | 対応を明記 | README が CJK(日中韓)対応をうたっている。日本語を含む SenseVoice エンジンと Whisper を選べる。 |
| Handy | Whisper モデルなら対応 | 言語欄で「Japanese」を選べる、という記事がある。Parakeet V3 は欧州 25 言語だけで、日本語は使えない。 |
| Vocalinux | 明記は見つからず | Whisper 系エンジンを使えるが、日本語に触れた資料はなかった。 |
| Speech Note | 明記は見つからず | 100 以上の言語のモデルを配布とあるが、日本語モデルの有無は確認できなかった。 |
| Superwhisper | 不明 | Linux 版での日本語対応に触れた資料はなかった。 |

### 日本語の入力で引っかかりそうな点

実用上の分かれ目は、認識した日本語をウィンドウに入れる部分です。

- Voxtype と Handy は、`wtype` を第一の入力手段にしています。Voxtype の資料は「CJK は wtype 経由で対応」と書いています。
- `wtype` は GNOME では動かないはずです。`wtype` が使う仮想キーボードの仕組みを、GNOME(Mutter)は実装していないためです。これは検索結果ではなく一般的な知識によるもので、Ubuntu 26.04 では確かめていません。
- GNOME では `ydotool` が使われます。`ydotool` はキーコードを送るだけなので、日本語の文字を直接は打てません。日本語を入れるには、クリップボードに入れて貼り付ける方式が必要です。

このフォークの Amical は、その貼り付け方式(`wl-clipboard` と Shift+Insert)を使っています。
Voxtype と Handy が GNOME で貼り付け方式に切り替えられるかは、確認できていません。

### Amical との違い

- 上のオープンソース製品は、ほとんどがローカル専用です。
- Amical は、ローカルのモデルに加えて、クラウドでの文字起こしも使えます(クラウドは有料です)。
- Ubuntu 26.04 の GNOME で、日本語の入力まで動くことをこのフォークの作者が確認できているのは、Amical だけです。

### 参考にした資料

- [Speech to Text on Linux: 7 Tools Compared in 2026](https://spokenly.app/blog/speech-to-text-linux)
- [Speech to Text on Linux (2026): What Actually Works](https://www.lightning-assist.com/blog/voice-dictation-on-linux)
- [7 Open Source Speech to Text Tools for Linux (It's FOSS)](https://itsfoss.com/voice-typing-tools-linux/)
- [Vocalinux Turns Your Speech Into Text Without Giving Away Voice Data (It's FOSS)](https://itsfoss.com/news/vocalinux-beta-release/)
- [Voxtype の README](https://github.com/peteonrails/voxtype) と [FAQ](https://github.com/peteonrails/voxtype/blob/main/docs/FAQ.md)
- [Handy の README](https://github.com/cjpais/handy)
- [Handy is a free, open-source app that converts speech to text offline (GIGAZINE)](https://gigazine.net/gsc_news/en/20250930-handy/)
- [Handy Speech-to-Text Review (2026)](https://usevoicy.com/blog/handy-review/)
- [Does Superwhisper Work on Linux? Honest Answer for 2026](https://vibetyper.com/blog/does-superwhisper-work-on-linux)
- [Wispr Flow for Linux: No Linux App, What Works Instead](https://www.blipai.app/blog/wispr-flow-for-linux)
- [Ubuntu speech to text and dictation: Vibe Typer and Myna (2026)](https://vibetyper.com/blog/dictation-software-ubuntu)
- [Linux Fu: Speak Up (Hackaday)](https://hackaday.com/2026/09/15/linux-fu-speak-up/)

## ライセンス

上流と同じ MIT ライセンスです。
