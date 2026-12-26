# Emmy Loves Christmas!

[![Emmy, a small grey tabby kitten in a red bow, sitting on a branch of a Christmas tree beside the words Emmy Loves Christmas!](img/share.jpg)](https://emmy.cat)

**Play it free in your browser: [emmy.cat](https://emmy.cat)**

Emmy is a very small tabby, loaded with hairballs. Help her climb ten famous Christmas trees and knock off the star. It works on computers and phones, with nothing to install. On a phone, tap **Add to Home Screen** on the title screen to give her an icon and the whole screen.

## Ways to play

- **Attack the trees:** ten of them, from the living room to the North Pole.
- **Jumping practice:** yoga pants, a sweatband and a living room full of furniture. Reach the highest shelf and make the longest leap.
- **Nap time:** nothing to do. Just watch Emmy sleep.
- **Dress up:** ten outfits, one earned at each tree. Try any of them on and turn her around for a look.

## Who else is there

- **Gravy**, a very fat cat, sleeps right where Emmy wants to go. Push him, or use him as a trampoline.
- **Biscuit**, a dog, puts up with Emmy from a distance. Come too close and he barks, then chases. Get up on something! If he catches her, he only licks her.

## Things to get into

None of these can cost Emmy a try. Ignore them all if you like.

- **The red dot:** somebody has a laser pointer. It runs up the tree ahead of her. Catch it five times and the battery dies.
- **Cardboard boxes:** if it fits, she sits. Nothing can hurt her in there. Jump to pop out, higher than usual.
- **Loose lights:** bump into the end of a string and keep climbing. The whole lot comes with her.
- **The robot vacuum:** choose Explore at the foot of the tree and walk into it to drive it. Biscuit is terrified of it.
- **The sleeping human:** he has cookies. Tiptoe while he snores, and freeze when the snoring stops.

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
node --test tests/gym.mjs tests/roam.mjs tests/mechanics.mjs tests/friends.mjs tests/toys.mjs
```
