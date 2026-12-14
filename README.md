# APEX GT · Glenmore Park

A browser driving game featuring the Lamborghini Temerario GT3 at Glenmore Park. Pick a braking point, ease the car into the corner, then see how early you can get back on the throttle. Switch views on the next lap to see how the same corner looks from a different angle.

**[Play APEX GT in your browser](https://davitos223.github.io/apex-gt/drive.html)**

## Driving controls

| Input | Action |
| --- | --- |
| W / S | Throttle / brake |
| A / D | Steer left / right |
| C | Change view |
| R | Recover the car |
| Esc | Pause |

## Run the development build

From the repository root, start the game with Python:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

On Windows, you can use `py` in place of `python`. Open the [driving session](http://127.0.0.1:8000/drive.html) in a WebGL-capable browser.

## Asset permissions

The car model, audio and artwork are used with permission for this game.
