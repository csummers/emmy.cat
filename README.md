# Emmy Loves Christmas!

[![Emmy, a small grey tabby kitten in a red bow, sitting on a branch of a Christmas tree beside the words Emmy Loves Christmas!](img/share.jpg)](https://emmy.cat)

**Play it free in your browser: [emmy.cat](https://emmy.cat)**

Emmy is a very small tabby, loaded with hairballs. Help her climb ten famous Christmas trees and knock off the star. It works on computers and phones, with nothing to install.

## Ways to play

- **Attack the trees:** ten of them, from the living room to the North Pole.
- **Jumping practice:** yoga pants, a sweatband and a living room full of furniture. Reach the highest shelf and make the longest leap.
- **Nap time:** nothing to do. Just watch Emmy sleep.

## Controls

| | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move | WASD or the arrow keys (left and right arrows turn her) | Left thumb |
| Look | Mouse | Right thumb |
| Jump | Space, twice to go higher | Jump, twice to go higher |
| Big pounce | Hold V, then let go | Hold Pounce, then let go |
| Cough up a hairball | Click | Tap a target |

## Run it on your computer

The game is plain JavaScript and [three.js](https://threejs.org), which is included. There is no build step. Any simple web server will do:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

To run the quick tests, you need [Node.js](https://nodejs.org):

```bash
node --test tests/gym.mjs tests/roam.mjs tests/mechanics.mjs
```
