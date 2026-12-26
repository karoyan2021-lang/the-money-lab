# GeldWissen360 – Intro

| Datei | Zweck |
|---|---|
| `GeldWissen360_Intro.mp4` | Fertiges Intro: 7,8 s, 1920×1080, 30 fps, mit Sound |
| `GeldWissen360_Intro.blend` | Blender-Projekt zum Bearbeiten |
| `intro_einfuegen.py` | Setzt das Intro nach dem Hook in ein fertiges Video ein |

```bash
git clone --depth 1 --single-branch --branch geldwissen360-intro https://github.com/karoyan2021-lang/the-money-lab gw-intro
python3 gw-intro/GeldWissen360/intro/intro_einfuegen.py video.mp4 fertig.mp4 --nach 8.4
```

`--nach` ist die Sekunde, an der der Hook endet (Sprechpause). Kapitelmarken danach um 7,8 s nach hinten schieben.
Nur für Langvideos im Querformat, nicht für Shorts.
