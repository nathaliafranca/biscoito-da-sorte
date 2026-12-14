# 🥠 biscoito da sorte

**[▶️ Abrir o biscoito](https://nathaliafranca.github.io/biscoito-da-sorte/)**

Uma sorte por dia. Toque no biscoito, ele treme, racha e se abre, e o papelzinho desenrola com a sua mensagem e os seus números da sorte.

## O que tem

- **A sorte de hoje + quantos quiser:** o primeiro biscoito do dia é "a sua sorte de hoje" e fica guardado (voltando no mesmo dia, ele continua aberto). Depois dá pra **abrir outro biscoito** à vontade. As últimas 40 sortes vistas não se repetem.
- **Tocar ou partir:** tocar/clicar abre; também dá pra **puxar as metades pros lados** com o dedo ou o mouse. No celular, ele vibra quando racha.
- **A mensagem surge como tinta:** as palavras aparecem uma a uma, como pincel secando no papel.
- **Seu signo no zodíaco chinês:** coloque o ano em que nasceu e o papel passa a dizer "sorte de hoje do Coelho 兔" (ou o seu animal).
- **📜 Caixinha das sortes:** todas as sortes do dia que você já tirou, por data.
- **Música e som:** cordas dedilhadas na escala pentatônica, lembrando um guzheng, sobre um som de fundo bem suave. A música começa no primeiro toque (os navegadores não deixam tocar antes) e o botão 🔇 desliga, com a escolha guardada.
- **Números da sorte:** sem o **4** (em chinês soa como "morte") e sempre com um **8** (o número da prosperidade).
- **Guardar / compartilhar:** gera uma imagem no tamanho dos stories (1080×1920). No celular abre o menu de compartilhar; no computador, baixa a imagem.

## Estética

Uma homenagem à arte chinesa: vermelho laca e dourado, lanternas de papel com 福 (sorte) e 吉 (auspicioso), nuvens auspiciosas (祥云), montanhas em pintura de tinta (水墨) sumindo na névoa e carimbos vermelhos (印章). O traço é levemente tremido, como pincel, e "ferve" de leve, como animação desenhada quadro a quadro. A data mostra o ano do zodíaco chinês.

Curiosidade: o biscoito da sorte nasceu em confeitarias japonesas na Califórnia e ficou famoso em restaurantes chineses dos EUA. Na China ele quase não existe.

## Prévia do link

Quando o link é compartilhado (WhatsApp, Instagram…), aparece a imagem `og.png` com o biscoito e o título. As etiquetas `og:` no `index.html` apontam para `https://nathaliafranca.github.io/biscoito-da-sorte/`. Se o repositório tiver outro nome, troque esse endereço lá.

## Editar as mensagens

Elas ficam em **`mensagens.txt`**, uma por linha. É só abrir, apagar, mudar ou acrescentar. Pra caber bem no papelzinho, frases de até ~90 letras.

Pra testar de novo no mesmo dia, abra o site com `?de-novo` no fim do endereço.

## Mudar o visual

Cores e fontes ficam todas no começo do `style.css` (`--laca`, `--vermelho`, `--ouro`, `--papel`, `--fonte-texto`…). O biscoito é um desenho SVG dentro do `index.html`, fácil de trocar por uma ilustração própria.

## 🔒 Privacidade

Nada sai do aparelho: a sorte do dia, a caixinha, o signo e a preferência de som ficam no `localStorage` do navegador (por isso a caixinha é de cada aparelho).

## Rodar localmente

```bash
python -m http.server 8000
# abra http://localhost:8000
```
