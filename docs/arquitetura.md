# Como o Jump Tails funciona

## Pastas

```
src/
  core/     regras: pulo, obstáculos, gemas, colisão, dificuldade e placar
  engine/   navegador: loop, comandos, áudio, imagens, compartilhamento e armazenamento
  render/   desenho no canvas
  config.ts todos os números do jogo
  main.ts   liga as partes
```

O `core` não conhece o navegador. Ele recebe comandos e tempo, e devolve eventos como `jumped` e `died`. O `main.ts` reage aos eventos com som e texto. O ESLint barra o uso de DOM dentro do `core`.

## Decisões

- **Passo fixo de 1/60 s.** O jogo roda igual em telas de 60 e 144 Hz.
- **Desenho entre dois passos.** Cada quadro recua as posições conforme o tempo que falta para o próximo passo. Sem isso, a 144 Hz, mais da metade dos quadros repetia a imagem anterior.
- **Pulo definido por altura e duração.** Gravidade e impulso são calculados, então dá para ajustar o pulo sem tentativa e erro.
- **Distância mínima proporcional à velocidade.** Sempre há tempo de pousar e pular de novo. Um jogador automático sobrevive 2 minutos nos testes para conferir isso.
- **Pulo guardado.** Apertar até 0,1 s antes de pousar conta: Tails pula assim que toca o chão.
- **Volta da pausa com contagem.** São 3 s com tudo parado, para a pessoa se localizar.
- **Obstáculos altos entram aos poucos.** A pilha de 2 caixas aparece aos 15 s e a de 3 aos 30 s. A de 3 só passa com o pulo duplo, e um teste tenta todos os pulos simples para garantir.
- **Nem tudo pede pulo.** A águia entra aos 20 s e passa por cima de quem fica no chão. Os testes conferem que nenhum pulo simples passa por cima dela.
- **Gemas são opcionais.** Cada segundo vale 10 pontos, a gema roxa vale 5 e a dourada, 25. Todo obstáculo com gema passa com o pulo simples. Os testes conferem que a dourada exige o duplo e que dá para buscá-la e continuar vivo.
- **Sorteio por parâmetro.** Os testes repetem sempre a mesma partida.
- **Cena em 400x300, ampliada de uma vez.** Cada pixel da arte tem o mesmo tamanho na tela. O texto é desenhado depois, na resolução real.
- **Texto maior em tela estreita.** Ele cresce até 1,6 vez em relação à cena para continuar legível no celular.
- **Celular deitado mostra mais cenário.** O jogo preenche a tela, de 4:3 a 21:9, sem esticar a arte. Os obstáculos nascem sempre além da tela mais larga, então a partida é igual em qualquer formato: só muda o quanto se vê antes.
- **Tela cheia só onde o navegador deixa.** O iPhone não a oferece para páginas. Lá, basta deitar o aparelho.
- **Imagem do resultado feita no navegador.** Fica pronta antes do clique, porque o Safari pode barrar o menu de compartilhar se ele demorar a abrir. No computador, ou sem esse menu, a imagem é baixada.

## Comandos

| Comando             | O que faz                                         |
| ------------------- | ------------------------------------------------- |
| `npm test`          | Testes das regras do jogo                         |
| `npm run test:e2e`  | Joga o build no navegador, desktop e celular      |
| `npm run lint`      | ESLint e Prettier                                 |
| `npm run typecheck` | Checagem de tipos                                 |
| `npm run build`     | Gera a versão final em `dist/`                    |
| `npm run sprites`   | Refaz os spritesheets a partir de `assets-source` |

Para os testes de navegador, rode antes `npx playwright install chromium`.

## Antes e depois

Este foi um dos meus primeiros projetos. A versão original está no [primeiro commit](https://github.com/GabrielPontess/jump-tails-game/tree/71c0eae).

| Antes                                         | Depois                                        |
| --------------------------------------------- | --------------------------------------------- |
| Pulo e obstáculo em animações CSS             | Simulação própria, desenhada no canvas        |
| Colisão lida da posição dos elementos na tela | Colisão calculada no `core`, com testes       |
| Placar com erro, sempre em zero               | Placar, recorde salvo e dificuldade crescente |
| Recarregar a página para jogar de novo        | Reinício, pausa, som com mudo e toque         |
