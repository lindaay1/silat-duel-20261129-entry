[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/lindaay1/silat-duel-20261129-entry/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/lindaay1/silat-duel-20261129-entry/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

# Silat Duel

Game fighting dua pemain dalam satu keyboard, di atas canvas 2D. Dua pesilat
bertarung di pendopo saat senja, di atas sawah berundak: **Raka** (pakaian
merah, ikat kepala) melawan **Sinta** (pakaian biru, sanggul). Semua gambar
digambar dari kode, semua suara disintesis dengan WebAudio — tanpa aset luar
dan tanpa permintaan jaringan.

## Cara main

Tekan **Enter** di layar judul, lalu bertarung. Best of 3, 60 detik per ronde.

| | Pemain 1 — Raka | Pemain 2 — Sinta |
|---|---|---|
| Bergerak | `A` / `D` | `←` / `→` |
| Lompat | `W` | `↑` |
| Menangkis | `S` | `↓` |
| Pukul | `F` | `,` |
| Tendang | `G` | `.` |
| Jurus kilat | `H` | `/` |

- **Pukulan**: cepat, jangkauan dekat, damage 6.
- **Tendangan**: lebih lambat, jangkauan lebih jauh, damage 10.
- **Jurus kilat**: dash cepat, damage 20 — hanya kalau meter jurus sudah penuh
  (meter terisi saat menyerang dan saat terkena serangan).
- **Menangkis**: damage yang masuk jadi 1 (chip damage).
- Ada hit-stop saat pukulan kena, percikan benturan, dan angka damage yang
  melayang. Ronde berakhir saat satu pesilat K.O. atau timer habis.

## Menjalankan

```sh
node serve.ts
# buka http://localhost:8080
```

## Screenshot

Empat adegan diambil dari kode game sendiri lewat headless Chrome:

```sh
node screenshot.mjs
# menulis screenshots/1-start.jpg … 4-ko.jpg
```

Adegan-adegannya ada di `shots.json` dan `game/src/shots.js`
(`?shot=start|fight|special|ko`, benih tetap 7).

## Playtest otomatis

```sh
node playtest.mjs
```

Menggerakkan game di headless Chrome: judul → Enter → intro → bertarung;
memeriksa pukulan mengurangi nyawa, tendangan yang ditangkis hanya 1 damage,
lompat terlihat, K.O. asli (banner, pose pemenang, pip ronde terisi), lalu
Enter lanjut ke ronde 2; tanpa error console.

## Menyerahkan (hand-in)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` menyalin `game/` dan `screenshots/` ke direktori output lalu menulis
`dossier.json` dengan library make.fun yang sudah di-vendor.

## Struktur

- `game/index.html` — halaman game.
- `game/src/config.js` — semua angka gameplay dan tombol.
- `game/src/random.js` — angka acak deterministik untuk adegan screenshot.
- `game/src/input.js` — keadaan keyboard (tahan + baru ditekan).
- `game/src/audio.js` — suara WebAudio: pukulan, tendangan, tangkisan,
  lompat, kendang ronde, gong K.O., jurus kilat.
- `game/src/world.js` — logika arena: fisika, serangan, tangkisan, meter,
  timer, ronde.
- `game/src/render.js` — semua gambar canvas: langit senja, sawah berundak,
  pendopo, pesilat, HUD, banner.
- `game/src/shots.js` — adegan otomatis deterministik untuk screenshot.
- `game/src/main.js` — loop utama dan alur pertandingan.
- `main.ts` — entrypoint penyerahan (menulis dossier.json).
- `serve.ts` — server lokal untuk mengetes.
- `screenshot.mjs` — pengambil screenshot (CDP, Node stdlib saja).
- `playtest.mjs` — playtest otomatis (CDP, Node stdlib saja).
