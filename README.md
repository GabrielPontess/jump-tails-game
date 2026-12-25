# Jump Tails!

Jogo de corrida infinita no navegador: pule caixas, espinhos e gambás, use o pulo duplo nas pilhas, pegue as gemas e bata o seu recorde. Feito em TypeScript e Canvas, sem motor de jogo.

**Jogar:** https://gabrielpontess.github.io/jump-tails-game/

![Tails pegando gemas e usando o pulo duplo para passar por uma pilha de caixas](docs/demo.gif)

| Ação                 | Comando                                 |
| -------------------- | --------------------------------------- |
| Começar e pular      | Espaço, seta para cima, clique ou toque |
| Pulo duplo           | O mesmo comando, no ar                  |
| Ligar e desligar som | `M` ou o botão na tela                  |

Cada segundo vale 10 pontos. A gema roxa vale 5. A dourada vale 25 e só sai com o pulo duplo.

## Como rodar

Precisa do Node 22.12 ou mais novo.

```
npm install
npm run dev
```

| Comando             | O que faz                                         |
| ------------------- | ------------------------------------------------- |
| `npm test`          | Testes das regras do jogo                         |
| `npm run test:e2e`  | Joga o build no navegador, desktop e celular      |
| `npm run lint`      | ESLint e Prettier                                 |
| `npm run typecheck` | Checagem de tipos                                 |
| `npm run build`     | Gera a versão final em `dist/`                    |
| `npm run sprites`   | Refaz os spritesheets a partir de `assets-source` |

Para os testes de navegador, rode antes `npx playwright install chromium`.

## Arquitetura

```
src/
  core/     regras: pulo, obstáculos, gemas, colisão, dificuldade e placar
  engine/   navegador: loop, comandos, áudio, imagens e armazenamento
  render/   desenho no canvas
  config.ts todos os números do jogo
  main.ts   liga as partes
```

O `core` não conhece o navegador. Ele recebe comandos e tempo, e devolve eventos como `jumped` e `died`. O `main.ts` reage aos eventos com som e texto. O ESLint barra o uso de DOM dentro do `core`.

## Decisões

- **Passo fixo de 1/60 s.** O jogo roda igual em telas de 60 e 144 Hz.
- **Pulo definido por altura e duração.** Gravidade e impulso são calculados, então dá para ajustar o pulo sem tentativa e erro.
- **Distância mínima proporcional à velocidade.** Sempre há tempo de pousar e pular de novo. Um jogador automático sobrevive 2 minutos nos testes para conferir isso.
- **Obstáculos altos entram aos poucos.** A pilha de 2 caixas aparece aos 15 s e a de 3 aos 30 s. A de 3 só passa com o pulo duplo, e um teste tenta todos os pulos simples para garantir.
- **Gemas são opcionais.** Todo obstáculo com gema passa com o pulo simples. Os testes conferem que a dourada exige o duplo e que dá para buscá-la e continuar vivo.
- **Sorteio por parâmetro.** Os testes repetem sempre a mesma partida.
- **Cena em 400x300, ampliada de uma vez.** Cada pixel da arte tem o mesmo tamanho na tela. O texto é desenhado depois, na resolução real.

Próximos passos possíveis: [lista de ideias](docs/ideias.md).

## Antes e depois

Este foi um dos meus primeiros projetos. A versão original está no [primeiro commit](https://github.com/GabrielPontess/jump-tails-game/tree/71c0eae).

| Antes                                         | Depois                                        |
| --------------------------------------------- | --------------------------------------------- |
| Pulo e obstáculo em animações CSS             | Simulação própria, desenhada no canvas        |
| Colisão lida da posição dos elementos na tela | Colisão calculada no `core`, com testes       |
| Placar com erro, sempre em zero               | Placar, recorde salvo e dificuldade crescente |
| Recarregar a página para jogar de novo        | Reinício, pausa, som com mudo e toque         |

## Créditos

Projeto de fã, sem fins comerciais e sem vínculo com a Sega. Tails e a franquia Sonic pertencem à Sega. Os sons pertencem aos seus autores.

Cenário e obstáculos: [Sunny Land](https://ansimuz.itch.io/sunny-land-pixel-game-art), de Luis Zuno (@ansimuz), em domínio público (CC0).

Fonte: [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P), licença OFL.
