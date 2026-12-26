# WS502 robot cell with a KUKA KR 6 R700 sixx

An interactive 3D model and films of the Bosch Rexroth WS502, a robotics training cell with a KUKA robot. The films also show a concept circuit board for the gripper.

![Axes 1 to 3 moving in turn](docs/axes.gif)

> **Status: unofficial visual model.** This project is not affiliated with Bosch Rexroth or KUKA. Some dimensions are estimated, and the order of the cube moves is illustrative. The gripper board is a concept: it is not part of the real WS502, has no schematic, and cannot be manufactured from these files.

## Video

[Watch the preview](video/ws502-robot-and-pcb-preview.mp4) (1 min 25 s, 720p, no sound). The Full HD films are under [Releases](../../releases/latest).

| Cell | Axis 2 |
|---|---|
| ![The complete cell](docs/cell.jpg) | ![Axis 2 with joint angles](docs/axis-2.jpg) |
| **Gripper board (concept)** | **Board on the gripper** |
| ![Labelled circuit board](docs/board.jpg) | ![Board mounted on the gripper](docs/board-on-gripper.jpg) |

## Interactive 3D page

**Try it:** [open the 3D model in your browser](https://ahmedaljafari.github.io/kuka-ws502-robot-cell/web/). You can also download the repository and open [`web/index.html`](web/index.html); it still needs an internet connection, because three.js and the font load from the web.

The page has three chapters: a tour of the cell, the assembly, and a test run of the 4Block program with the operator screen. Drag to turn the view and scroll to zoom.

![Pick and place with simulated board signals](docs/pick-and-place.jpg)

## How it works

- **Everything is a function of time.** `setTime(t)` sets the whole scene, so the page can jump to any moment and the film renders frame by frame.
- **Robot geometry.** The arm uses the link lengths 400 / 25 / 315 / 35 / 365 / 80 mm, with inverse kinematics solved in closed form.
- **Simulated signals.** The joint angles and the open, closed, cube and clutch signals come from the animation, not from a real machine.

| Path | Content |
|---|---|
| `web/` | Interactive 3D page |
| `film/pcb.js` | 3D model of the concept gripper board |
| `film/edit.js` | Shot list, cameras and titles of the 1:25 film |
| `film/mk.py`, `film/render.js` | Film page builder and renderer |
| `docs/`, `video/` | Images and preview video |

## Render the film

You need Python 3, Node.js, Google Chrome and ffmpeg.

```
cd film
npm install
python mk.py ../web .
node render.js film ws502.mp4 0 2550
```

If Chrome or ffmpeg are not found, set the `CHROME` and `FFMPEG` environment variables to their full paths.

## License

[MIT](LICENSE). KUKA, Bosch Rexroth and other names are trademarks of their owners.
