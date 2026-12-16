# Estudo de guitarra

Plano de estudo progressivo de 34 semanas (170 sessões) para guitarra rock e hard rock, com material próprio.

**Abrir o app:** https://stapperxl.github.io/estudo-guitarra/

## O que tem
- Dia de estudo com blocos cronometrados, sessão guiada, metrônomo com treinador de BPM, compassos mudos e explosão de velocidade.
- Player animado em cada exercício (bend, release, hammer-on, pull-off, slide, vibrato, tapping, palm mute, acordes e direção da palhetada) e página Técnicas.
- Entrada de som (Spark 2 por USB, microfone ou interface), afinador com presets, placar de notas (certa ou errada, atraso em ms) e medidor de bend.
- Gravação só quando você aperta Gravar (fica no aparelho) e comparação antes e depois.
- Progresso com gráficos semanais. Login Google com sincronização automática entre aparelhos (Firebase), funciona sem internet e pode ser instalado no celular.

## Estrutura
- `src/`: código-fonte (um arquivo por parte do app) e `shell.html` (HTML e estilos).
- `docs/`: site publicado pelo GitHub Pages (gerado; não editar à mão).
- `tools/build.py`: gera `docs/` e a versão do app do Claude. `tools/verify.js`: confere notas e casas de todos os diagramas, licks e acordes.
- `firestore.rules`: regras de segurança do banco (cada conta só acessa os próprios dados).

`docs/config.js` tem a configuração pública do Firebase. Ela não é senha: a proteção vem das regras do Firestore ([Firebase](https://firebase.google.com/docs/projects/api-keys)).
